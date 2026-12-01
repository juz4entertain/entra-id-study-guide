import pymupdf
import json
import re
import os
from collections import defaultdict

PDF_PATH = '1796043166933_s3vemiwwy.pdf'
OUT_DIR = 'public/data'

def rgb_hex(c):
    if c is None:
        return None
    if isinstance(c, int):
        return f'#{c:06x}'
    r, g, b = [round(x * 255) for x in c]
    return f'#{r:02x}{g:02x}{b:02x}'

def clean_str(s):
    if not s:
        return ''
    # Remove replacement / private use / null glyphs like \x00 or stray tofu chars
    s = s.replace('\x00', '').replace('\ufeff', '').replace('\u200b', '')
    return s

def is_ascii_diagram(text):
    lines = text.split('\n')
    if len(lines) < 2:
        return False
    box_chars = sum(1 for l in lines if any(ch in l for ch in ['+---', '+===', '├──', '└──', '│', '──>', '===>', '|   ', '▼', '▲', '┌', '└']))
    # Check if mostly box-drawing or banner
    if box_chars >= 2:
        return True
    if any(l.strip().startswith('===') and len(l.strip()) >= 20 for l in lines):
        return True
    if sum(1 for l in lines if l.strip().startswith('|') and l.strip().endswith('|')) >= 2:
        return True
    return False

def detect_code_language(code):
    low = code.lower()
    # KQL detection
    if any(k in code for k in ['IntuneAuditLogs', 'IntuneOperationalLogs', 'IntuneDevices', '| where ', '| summarize ', '| project ', '| render ', 'TimeGenerated']):
        return 'kql'
    # XML detection
    if code.strip().startswith('<') and ('</' in code or '/>' in code):
        return 'xml'
    # JSON detection
    if (code.strip().startswith('{') or code.strip().startswith('[')) and '":' in code:
        return 'json'
    # OMA-URI / Registry / Path
    if './Device/Vendor/MSFT/' in code or './User/Vendor/MSFT/' in code:
        return 'oma-uri'
    # Graph REST API
    if any(code.strip().startswith(m) for m in ['GET https://graph.microsoft.com', 'POST https://graph.microsoft.com', 'PATCH https://graph.microsoft.com', 'DELETE https://graph.microsoft.com', 'https://graph.microsoft.com']):
        return 'http'
    # Bash / macOS / Linux shell
    if code.strip().startswith('#!/bin/') or any(k in low for k in ['sudo apt', 'sudo dnf', 'chmod +x', 'curl -', 'systemctl ', 'brew ', '/usr/local/']):
        return 'bash'
    # PowerShell / Graph SDK
    if 'MgGraph' in code or re.search(r'\b(Get|Set|New|Update|Remove|Add|Invoke|Connect|Disconnect)-Mg[A-Z]', code):
        return 'powershell-graph'
    if (
        re.search(r'\b(Get|Set|New|Add|Remove|Enable|Disable|Install|Update|Invoke|Start|Stop|Restart|Connect|Import|Export|Test|Rename|Register|Unregister|Write|Select|Where|Format|Out|Read|Resolve|Clear|Copy|Move|Find)-[A-Z][a-zA-Z]+', code)
        or any(k in code for k in ['HKLM:', 'HKCU:', 'param(', '$_', '-ErrorAction', 'IntuneWinAppUtil', 'msiexec', '$env:'])
    ):
        return 'powershell'
    if any(k in low for k in ['dsregcmd', 'gpupdate', 'ipconfig', 'nslookup', 'manage-bde', 'mdmdiagnosticstool', 'certutil', 'whoami', 'netsh', 'winget', 'gpresult', 'w32tm', 'reg query', 'cmd.exe']):
        return 'cli'
    if re.search(r'\((user|device)\.[a-zA-Z0-9_]+\s+-(eq|ne|contains|startswith|match|in)\b', code):
        return 'entra-rule'
    return 'text'

def unwrap_code_lines(lines):
    """Fix PDF printed-page hard wraps inside code blocks where a long line split mid-token."""
    if not lines:
        return ''
    out = []
    for line in lines:
        # Preserve original indentation
        out.append(line)
    # Rejoin obvious mid-word wraps from PDF line width (~90-95 chars)
    merged = []
    i = 0
    while i < len(out):
        cur = out[i]
        # If current line is very long (>=86 chars) and next line starts without indent and not a comment/command start
        while (
            i + 1 < len(out)
            and len(cur.rstrip()) >= 86
            and not cur.rstrip().endswith('`')
            and not cur.rstrip().endswith('{')
            and not cur.rstrip().endswith('}')
            and not cur.rstrip().endswith(';')
            and out[i + 1]
            and not out[i + 1].startswith(' ')
            and not out[i + 1].startswith('#')
            and not out[i + 1].startswith('//')
            and not out[i + 1].startswith('|')
        ):
            nxt = out[i + 1]
            # Check if split mid-word or mid-flag
            cur = cur.rstrip() + nxt
            i += 1
        merged.append(cur)
        i += 1
    return '\n'.join(merged)

def slugify(text):
    s = re.sub(r'[^a-zA-Z0-9]+', '-', text.lower()).strip('-')
    return s[:64]

def extract_page_elements(page, pno):
    """Extract ordered structured elements from a single PDF page."""
    # 1. Get external links with bboxes
    links = []
    for lnk in page.get_links():
        if 'uri' in lnk and lnk.get('from'):
            links.append((pymupdf.Rect(lnk['from']), lnk['uri']))

    # 2. Get filled rectangles for tables and code blocks
    table_header_rects = []
    table_row_rects = []
    code_rects = []
    for d in page.get_drawings():
        fill = d.get('fill')
        r = d['rect']
        if not fill or r.height <= 5:
            continue
        hx = rgb_hex(fill)
        if hx == '#d9ebe6':
            table_header_rects.append(r)
        elif hx == '#f4f7f6':
            table_row_rects.append(r)
        elif hx == '#edf2f3':
            code_rects.append(r)

    # Sort table rows vertically
    all_table_rows = [(r, True) for r in table_header_rects] + [(r, False) for r in table_row_rects]
    all_table_rows.sort(key=lambda x: x[0].y0)

    # Group contiguous table rows into tables on this page
    page_tables = []
    for r, is_hdr in all_table_rows:
        if page_tables and abs(r.y0 - page_tables[-1]['y1']) < 12 and not is_hdr:
            page_tables[-1]['rows'].append((r, is_hdr))
            page_tables[-1]['y1'] = max(page_tables[-1]['y1'], r.y1)
        else:
            page_tables.append({
                'y0': r.y0,
                'y1': r.y1,
                'rows': [(r, is_hdr)],
                'has_header': is_hdr
            })

    # Extract text dict
    tdict = page.get_text('dict', flags=pymupdf.TEXTFLAGS_SEARCH)

    # Helper: find URI matching span bbox
    def find_link_for_bbox(bbox):
        sb = pymupdf.Rect(bbox)
        for lr, uri in links:
            inter = sb & lr
            if not inter.is_empty and (inter.width * inter.height) > 0.25 * (sb.width * sb.height):
                return uri
        return None

    # Helper: check if y falls in table
    def table_idx_for_y(y_mid):
        for idx, tb in enumerate(page_tables):
            if tb['y0'] - 2 <= y_mid <= tb['y1'] + 2:
                return idx
        return -1

    # Helper: check if line is inside code rect
    def in_code_rect(lrect):
        ymid = (lrect.y0 + lrect.y1) / 2
        for cr in code_rects:
            if cr.y0 - 2 <= ymid <= cr.y1 + 2 and lrect.x0 >= cr.x0 - 6:
                return True
        return False

    # Collect lines outside header/footer
    # Page height is ~842 (A4). Running header is y < 44, running footer is y > 800
    items = []
    table_lines = defaultdict(list)

    for b in tdict['blocks']:
        if b['type'] != 0:
            continue
        for l in b['lines']:
            lrect = pymupdf.Rect(l['bbox'])
            # Skip running header and footer
            if lrect.y1 < 45 or lrect.y0 > 800:
                continue
            spans = []
            raw_text_parts = []
            for s in l['spans']:
                txt = clean_str(s['text'])
                if not txt:
                    continue
                uri = find_link_for_bbox(s['bbox'])
                spans.append({
                    'text': txt,
                    'font': s['font'],
                    'size': round(s['size'], 1),
                    'color': rgb_hex(s['color']),
                    'x0': s['bbox'][0],
                    'x1': s['bbox'][2],
                    'uri': uri
                })
                raw_text_parts.append(txt)
            raw_text = ''.join(raw_text_parts)
            if not raw_text.strip():
                continue

            ymid = (lrect.y0 + lrect.y1) / 2
            tidx = table_idx_for_y(ymid)
            if tidx != -1:
                table_lines[tidx].append((lrect, spans, raw_text))
                continue

            is_mono = all('Mono' in s['font'] for s in spans if s['text'].strip())
            is_code = in_code_rect(lrect) or (is_mono and len(raw_text.strip()) > 0 and spans[0]['size'] <= 9.0)

            items.append({
                'kind': 'line',
                'y0': lrect.y0,
                'y1': lrect.y1,
                'x0': lrect.x0,
                'spans': spans,
                'text': raw_text,
                'is_code': is_code,
                'is_mono': is_mono,
                'page': pno + 1
            })

    # Reconstruct each table into structured rows/cols
    for tidx, tb in enumerate(page_tables):
        tlines = table_lines.get(tidx, [])
        if not tlines:
            continue
        # Detect column x-boundaries from header row or all rows
        # Group spans by x0 clusters
        row_data = []
        for rrect, is_hdr in tb['rows']:
            rlines = [tl for tl in tlines if rrect.y0 - 2 <= (tl[0].y0 + tl[0].y1)/2 <= rrect.y1 + 2]
            rlines.sort(key=lambda tl: (round(tl[0].y0, 1), tl[0].x0))
            row_data.append((is_hdr, rrect, rlines))

        # Infer column starts from x0 of spans across rows
        # Cluster x0 positions that are >= 18pt apart
        all_x0s = []
        for is_hdr, rrect, rlines in row_data:
            for lrect, spans, raw in rlines:
                all_x0s.append(round(lrect.x0, 1))
        if not all_x0s:
            continue
        all_x0s.sort()
        col_starts = []
        for x in all_x0s:
            if not col_starts or x - col_starts[-1] > 28:
                col_starts.append(x)

        parsed_rows = []
        for is_hdr, rrect, rlines in row_data:
            cells = [[] for _ in col_starts]
            for lrect, spans, raw in rlines:
                # Assign to nearest col_start <= lrect.x0 + 10
                cidx = 0
                for ci, cx in enumerate(col_starts):
                    if lrect.x0 >= cx - 12:
                        cidx = ci
                cells[cidx].append(raw.strip())
            parsed_rows.append({
                'is_header': is_hdr,
                'cells': [' '.join(c).strip() for c in cells]
            })

        items.append({
            'kind': 'table',
            'y0': tb['y0'],
            'y1': tb['y1'],
            'rows': parsed_rows,
            'has_header': tb['has_header'],
            'page': pno + 1
        })

    items.sort(key=lambda it: (it['y0'], it.get('x0', 0)))
    return items

def format_inline_runs(spans):
    """Convert PDF spans into rich inline runs: text, bold, code, link."""
    runs = []
    for s in spans:
        txt = s['text']
        if not txt:
            continue
        is_bold = 'Bold' in s['font']
        is_code = 'Mono' in s['font']
        uri = s.get('uri')
        if runs and runs[-1]['bold'] == is_bold and runs[-1]['code'] == is_code and runs[-1]['uri'] == uri:
            runs[-1]['text'] += txt
        else:
            runs.append({
                'text': txt,
                'bold': is_bold,
                'code': is_code,
                'uri': uri
            })
    # Clean redundant fields
    clean_runs = []
    for r in runs:
        obj = {'t': r['text']}
        if r['bold']:
            obj['b'] = True
        if r['code']:
            obj['c'] = True
        if r['uri']:
            obj['u'] = r['uri']
        clean_runs.append(obj)
    return clean_runs

def merge_runs(runs_list):
    """Join lines' runs with space and merge adjacent identical style runs."""
    out = []
    for idx, runs in enumerate(runs_list):
        if idx > 0 and out:
            # Add space between wrapped lines unless previous ends with hyphen or space
            prev_t = out[-1]['t']
            if not prev_t.endswith(' ') and not prev_t.endswith('-'):
                out[-1]['t'] += ' '
        for r in runs:
            if out and out[-1].get('b') == r.get('b') and out[-1].get('c') == r.get('c') and out[-1].get('u') == r.get('u'):
                out[-1]['t'] += r['t']
            else:
                out.append(dict(r))
    return out

def runs_to_plain(runs):
    return ''.join(r['t'] for r in runs).strip()

def build_blocks_from_items(items):
    """Convert raw sorted line/table items for a section into clean semantic blocks."""
    blocks = []
    i = 0
    n = len(items)

    while i < n:
        it = items[i]

        # 1. Table (merge continuation tables across page breaks!)
        if it['kind'] == 'table':
            rows = list(it['rows'])
            page_start = it['page']
            i += 1
            while i < n and items[i]['kind'] == 'table' and not items[i]['has_header']:
                rows.extend(items[i]['rows'])
                i += 1
            headers = []
            body = []
            for r in rows:
                if r['is_header'] and not headers:
                    headers = r['cells']
                else:
                    body.append(r['cells'])
            if not headers and body:
                headers = body[0]
                body = body[1:]
            blocks.append({
                'type': 'table',
                'headers': headers,
                'rows': body,
                'page': page_start
            })
            continue

        # 2. Code / Diagram block
        if it['is_code']:
            code_lines = []
            page_start = it['page']
            # Find minimum x0 to preserve relative indentation
            raw_chunk = []
            while i < n and items[i]['kind'] == 'line' and items[i]['is_code']:
                raw_chunk.append(items[i])
                i += 1
            min_x = min(c['x0'] for c in raw_chunk) if raw_chunk else 40
            for c in raw_chunk:
                indent_spaces = max(0, round((c['x0'] - min_x) / 5.0))
                line_txt = (' ' * indent_spaces) + c['text'].rstrip()
                code_lines.append(line_txt)
            raw_joined = '\n'.join(code_lines)
            if is_ascii_diagram(raw_joined):
                blocks.append({
                    'type': 'diagram',
                    'content': raw_joined,
                    'page': page_start
                })
            else:
                unwrapped = unwrap_code_lines(code_lines)
                lang = detect_code_language(unwrapped)
                blocks.append({
                    'type': 'code',
                    'language': lang,
                    'content': unwrapped,
                    'page': page_start
                })
            continue

        # 3. Inspect typography of non-code line
        spans = it['spans']
        first = spans[0]
        txt = it['text'].strip()
        size = first['size']
        color = first['color']
        is_bold = 'Bold' in first['font']
        is_serif = 'Serif' in first['font']

        # Skip leftover chat transition footer from original course ("Reply with 'Confirm' or 'Next'...")
        if txt.startswith('Reply with "Confirm"') or txt.startswith('Reply with “Confirm”'):
            i += 1
            continue

        # Technical Correction Callout
        if txt.upper().startswith('TECHNICAL CORRECTION'):
            page_start = it['page']
            i += 1
            corr_runs = []
            corr_links = []
            # Collect subsequent indented or normal paragraph lines belonging to the correction (usually 1-4 lines until next heading/bullet/normal break)
            while i < n and items[i]['kind'] == 'line' and not items[i]['is_code']:
                nxt = items[i]
                ntxt = nxt['text'].strip()
                nfirst = nxt['spans'][0]
                # Stop if hitting a heading, new bullet at left margin, numbered item, or another correction
                if nfirst['size'] >= 11.0 or ('Bold' in nfirst['font'] and nfirst['color'] == '#006958' and nfirst['size'] >= 9.0):
                    break
                if ntxt.upper().startswith('TECHNICAL CORRECTION'):
                    break
                # Stop at numbered step or bullet unless indented inside correction
                if re.match(r'^(\d+\.|•|-)\s', ntxt) and nxt['x0'] < 55:
                    break
                # Check vertical gap on same page (callout ends after a gap > 18pt)
                if corr_runs and nxt['page'] == items[i-1]['page'] and (nxt['y0'] - items[i-1]['y1']) > 16:
                    break
                runs = format_inline_runs(nxt['spans'])
                for r in runs:
                    if r.get('u'):
                        corr_links.append({'label': r['t'].strip() or 'Official reference', 'url': r['u']})
                corr_runs.append(runs)
                i += 1
            merged = merge_runs(corr_runs)
            blocks.append({
                'type': 'correction',
                'runs': merged,
                'text': runs_to_plain(merged),
                'links': corr_links,
                'page': page_start
            })
            continue

        # Headings: Teal bold >= 10.5pt or Serif >= 16pt
        if (color == '#006958' and is_bold and size >= 10.5) or (is_serif and size >= 16.0):
            # Merge wrapped multi-line heading
            h_lines = [txt]
            page_start = it['page']
            h_level = 2 if (size >= 14.0 or is_serif) else 3
            i += 1
            while i < n and items[i]['kind'] == 'line' and not items[i]['is_code']:
                nxt = items[i]
                nf = nxt['spans'][0]
                if (
                    nxt['page'] == items[i-1]['page']
                    and (nxt['y0'] - items[i-1]['y1']) < 12
                    and abs(nf['size'] - size) < 0.6
                    and nf['color'] == color
                    and ('Serif' in nf['font']) == is_serif
                    and ('Bold' in nf['font']) == is_bold
                ):
                    h_lines.append(nxt['text'].strip())
                    i += 1
                else:
                    break
            heading_text = ' '.join(h_lines).strip()
            blocks.append({
                'type': 'heading',
                'level': h_level,
                'text': heading_text,
                'id': slugify(heading_text),
                'page': page_start
            })
            continue

        # Small teal uppercase kicker label (e.g. "ADDED STUDY MATERIAL", "LESSONS IN THIS MODULE", "LESSON 1.1")
        if color == '#006958' and is_bold and size <= 9.5 and txt.isupper() and len(txt) < 60:
            blocks.append({
                'type': 'kicker',
                'text': txt,
                'page': it['page']
            })
            i += 1
            continue

        # Checklist item: starts with • [ ] or [ ]
        if re.match(r'^(•\s*)?\[\s*\]\s*', txt):
            check_items = []
            page_start = it['page']
            while i < n and items[i]['kind'] == 'line' and not items[i]['is_code']:
                cur = items[i]
                ctxt = cur['text'].strip()
                if re.match(r'^(•\s*)?\[\s*\]\s*', ctxt):
                    # Strip leading bullet & checkbox
                    cleaned_spans = []
                    stripped_prefix = False
                    for sp in cur['spans']:
                        t = sp['text']
                        if not stripped_prefix:
                            t = re.sub(r'^(•\s*)?\[\s*\]\s*', '', t)
                            stripped_prefix = True
                        if t:
                            cleaned_spans.append({**sp, 'text': t})
                    item_runs = [format_inline_runs(cleaned_spans)]
                    i += 1
                    # Continuation lines for this checklist item
                    while i < n and items[i]['kind'] == 'line' and not items[i]['is_code']:
                        nxt = items[i]
                        ntxt = nxt['text'].strip()
                        nf = nxt['spans'][0]
                        if re.match(r'^(•\s*)?\[\s*\]\s*', ntxt) or nf['size'] >= 10.5 or ntxt.startswith('Reply with'):
                            break
                        if nxt['page'] == items[i-1]['page'] and (nxt['y0'] - items[i-1]['y1']) > 14:
                            break
                        item_runs.append(format_inline_runs(nxt['spans']))
                        i += 1
                    merged = merge_runs(item_runs)
                    check_items.append({
                        'runs': merged,
                        'text': runs_to_plain(merged)
                    })
                else:
                    break
            blocks.append({
                'type': 'checklist',
                'items': check_items,
                'page': page_start
            })
            continue

        # Bullet or Numbered List
        bullet_match = re.match(r'^(•|-)\s+', txt)
        num_match = re.match(r'^(\d+)\.\s+', txt)
        if bullet_match or num_match:
            ordered = bool(num_match)
            list_items = []
            page_start = it['page']
            while i < n and items[i]['kind'] == 'line' and not items[i]['is_code']:
                cur = items[i]
                ctxt = cur['text'].strip()
                cf = cur['spans'][0]
                if cf['size'] >= 10.5 or ctxt.upper().startswith('TECHNICAL CORRECTION') or re.match(r'^(•\s*)?\[\s*\]\s*', ctxt):
                    break
                m_b = re.match(r'^(•|-)\s+', ctxt)
                m_n = re.match(r'^(\d+)\.\s+', ctxt)
                # Keep same list type or nested bullets inside numbered steps
                if (ordered and m_n) or (not ordered and m_b) or (ordered and m_b and cur['x0'] > it['x0'] + 4):
                    is_nested = bool(ordered and m_b)
                    # Strip leading marker
                    cleaned_spans = []
                    stripped = False
                    for sp in cur['spans']:
                        t = sp['text']
                        if not stripped:
                            if is_nested or not ordered:
                                t = re.sub(r'^(•|-)\s+', '', t)
                            else:
                                t = re.sub(r'^\d+\.\s+', '', t)
                            stripped = True
                        if t:
                            cleaned_spans.append({**sp, 'text': t})
                    item_runs = [format_inline_runs(cleaned_spans)]
                    item_x0 = cur['x0']
                    i += 1
                    while i < n and items[i]['kind'] == 'line' and not items[i]['is_code']:
                        nxt = items[i]
                        ntxt = nxt['text'].strip()
                        nf = nxt['spans'][0]
                        if (
                            nf['size'] >= 10.5
                            or ntxt.upper().startswith('TECHNICAL CORRECTION')
                            or re.match(r'^(•|-)\s+', ntxt)
                            or re.match(r'^(\d+)\.\s+', ntxt)
                            or re.match(r'^(•\s*)?\[\s*\]\s*', ntxt)
                            or ntxt.startswith('Reply with')
                        ):
                            break
                        if nxt['page'] == items[i-1]['page'] and (nxt['y0'] - items[i-1]['y1']) > 12:
                            break
                        # If next line is a teal label or Q1:/Answer: break
                        if nf['color'] == '#006958' and 'Bold' in nf['font']:
                            break
                        if re.match(r'^Q\d*:', ntxt):
                            break
                        item_runs.append(format_inline_runs(nxt['spans']))
                        i += 1
                    merged = merge_runs(item_runs)
                    list_items.append({
                        'runs': merged,
                        'text': runs_to_plain(merged),
                        'nested': is_nested
                    })
                else:
                    break
            blocks.append({
                'type': 'list',
                'ordered': ordered,
                'items': list_items,
                'page': page_start
            })
            continue

        # Normal Paragraph (merge consecutive body lines with small vertical gap)
        para_runs = [format_inline_runs(spans)]
        page_start = it['page']
        i += 1
        while i < n and items[i]['kind'] == 'line' and not items[i]['is_code']:
            nxt = items[i]
            ntxt = nxt['text'].strip()
            nf = nxt['spans'][0]
            if (
                nf['size'] >= 10.5
                or ('Serif' in nf['font'] and nf['size'] >= 15.0)
                or (nf['color'] == '#006958' and 'Bold' in nf['font'] and (nf['size'] >= 9.5 or ntxt.isupper()))
                or ntxt.upper().startswith('TECHNICAL CORRECTION')
                or re.match(r'^(•|-)\s+', ntxt)
                or re.match(r'^(\d+)\.\s+', ntxt)
                or re.match(r'^(•\s*)?\[\s*\]\s*', ntxt)
                or ntxt.startswith('Reply with')
            ):
                break
            if nxt['page'] == items[i-1]['page'] and (nxt['y0'] - items[i-1]['y1']) > 10.5:
                break
            # Break before Answer: or Q1:
            if re.match(r'^(Q\d*:|Answer:)', ntxt):
                break
            para_runs.append(format_inline_runs(nxt['spans']))
            i += 1
        merged = merge_runs(para_runs)
        blocks.append({
            'type': 'paragraph',
            'runs': merged,
            'text': runs_to_plain(merged),
            'page': page_start
        })

    # Post-process blocks to detect Q&A pairs and Troubleshooting cards cleanly!
    return postprocess_blocks(blocks)

def postprocess_blocks(blocks):
    """Identify Q&A blocks (both list-based Q:/A: and heading/para Q1:/Answer:) cleanly."""
    out = []
    i = 0
    n = len(blocks)
    while i < n:
        b = blocks[i]
        # Pattern A: List of Q: / A: bullet items (Modules 1-5)
        if b['type'] == 'list' and not b['ordered'] and len(b['items']) >= 2:
            if any(it['text'].startswith('Q:') for it in b['items']) and any(it['text'].startswith('A:') for it in b['items']):
                qa_pairs = []
                cur_q = None
                for it in b['items']:
                    t = it['text']
                    if t.startswith('Q:'):
                        if cur_q:
                            qa_pairs.append(cur_q)
                        cur_q = {'q': t[2:].strip(), 'a': ''}
                    elif t.startswith('A:') and cur_q:
                        cur_q['a'] = (cur_q['a'] + ' ' + t[2:].strip()).strip()
                    elif cur_q:
                        cur_q['a'] = (cur_q['a'] + ' ' + t).strip()
                if cur_q:
                    qa_pairs.append(cur_q)
                if qa_pairs:
                    out.append({
                        'type': 'qa',
                        'items': qa_pairs,
                        'page': b['page']
                    })
                    i += 1
                    continue

        # Pattern B: Heading "Q1: ..." followed by Paragraph "Answer: ..." (Modules 6-12)
        if b['type'] == 'heading' and re.match(r'^Q\d+:\s*', b['text']):
            qa_pairs = []
            page_start = b['page']
            while i < n and blocks[i]['type'] == 'heading' and re.match(r'^Q\d+:\s*', blocks[i]['text']):
                q_text = re.sub(r'^Q\d+:\s*', '', blocks[i]['text']).strip()
                i += 1
                ans_parts = []
                while i < n and blocks[i]['type'] in ('paragraph', 'list'):
                    if blocks[i]['type'] == 'paragraph':
                        pt = blocks[i]['text']
                        if pt.startswith('Answer:'):
                            ans_parts.append(pt[7:].strip())
                        else:
                            ans_parts.append(pt.strip())
                    elif blocks[i]['type'] == 'list':
                        for li in blocks[i]['items']:
                            ans_parts.append('• ' + li['text'])
                    i += 1
                    if i < n and blocks[i]['type'] == 'heading':
                        break
                qa_pairs.append({'q': q_text, 'a': ' '.join(ans_parts).strip()})
            out.append({
                'type': 'qa',
                'items': qa_pairs,
                'page': page_start
            })
            continue

        # Pattern C: Troubleshooting list (Issue X: / Cause: / Fix:)
        if b['type'] == 'list' and not b['ordered'] and len(b['items']) >= 3:
            if any(re.match(r'^Issue\s*\d*:', it['text']) for it in b['items']) and any(it['text'].startswith('Cause:') for it in b['items']):
                issues = []
                cur = None
                for it in b['items']:
                    t = it['text']
                    if re.match(r'^Issue\s*\d*:', t):
                        if cur:
                            issues.append(cur)
                        cur = {'issue': re.sub(r'^Issue\s*\d*:\s*', '', t), 'cause': '', 'fix': ''}
                    elif t.startswith('Cause:') and cur:
                        cur['cause'] = t[6:].strip()
                    elif t.startswith('Fix:') and cur:
                        cur['fix'] = t[4:].strip()
                    elif cur:
                        if cur['fix']:
                            cur['fix'] += ' ' + t
                        elif cur['cause']:
                            cur['cause'] += ' ' + t
                        else:
                            cur['issue'] += ' ' + t
                if cur:
                    issues.append(cur)
                if issues:
                    out.append({
                        'type': 'troubleshooting',
                        'items': issues,
                        'page': b['page']
                    })
                    i += 1
                    continue

        out.append(b)
        i += 1
    return out


def main():
    doc = pymupdf.open(PDF_PATH)
    toc = doc.get_toc()  # list of [level, title, page_1based]

    # Extract all page elements once
    print(f'Extracting elements from {len(doc)} pages...')
    page_items = {}
    for pno in range(len(doc)):
        page_items[pno + 1] = extract_page_elements(doc[pno], pno)

    # Parse TOC into hierarchical modules and sections
    # Note: In TOC, level 1 are Modules 1..12 and THE GRAND CAPSTONE PROJECT
    # Special case: "Study companion • Module 12" appears at the end after Capstone Phase 8 — we'll move it back under Module 12 or keep cleanly labeled!
    raw_modules = []
    for level, title, page in toc:
        if level == 1:
            raw_modules.append({
                'title': title.strip(),
                'start_page': page,
                'children': []
            })
        elif level == 2 and raw_modules:
            raw_modules[-1]['children'].append({
                'title': title.strip(),
                'start_page': page
            })

    # Flatten all section anchors (level 1 & level 2) with exact page and matching heading position!
    # Build ordered list of section spans: (module_idx, section_idx_or_intro, title, start_page)
    anchors = []
    for mi, m in enumerate(raw_modules):
        anchors.append({'mi': mi, 'si': -1, 'title': m['title'], 'page': m['start_page'], 'is_mod': True})
        for si, ch in enumerate(m['children']):
            anchors.append({'mi': mi, 'si': si, 'title': ch['title'], 'page': ch['start_page'], 'is_mod': False})

    # For each anchor, find its exact item index on its start_page
    def norm_title(s):
        s = re.sub(r'\*+\([^)]*\)\*+', '', s)
        s = re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()
        return s

    def match_anchor_on_page(title, page_no, min_idx=0):
        items = page_items.get(page_no, [])
        nt = norm_title(title)
        # Extract key prefix like "lesson 1 1" or "capstone phase 1" or "study companion" or "final verification checklist"
        lesson_m = re.match(r'^(lesson\s+\d+\.\d+)', title.lower())
        phase_m = re.match(r'^(capstone\s+phase\s+\d+)', title.lower())
        mod_m = re.match(r'^module\s+(\d+)', title.lower())

        for idx in range(min_idx, len(items)):
            it = items[idx]
            if it['kind'] != 'line':
                continue
            txt = it['text'].strip()
            ntxt = norm_title(txt)
            # Match Lesson X.Y kicker
            if lesson_m and txt.lower() == lesson_m.group(1):
                return idx
            # Match Capstone Phase X heading
            if phase_m and txt.lower().startswith(phase_m.group(1)):
                return idx
            # Match Module XX kicker
            if mod_m and re.match(rf'^module\s+0?{mod_m.group(1)}$', txt.lower()):
                return idx
            # Match Grand Capstone
            if 'the grand capstone project' in nt and 'the grand capstone project' in ntxt:
                return idx
            # Match Study companion
            if 'study companion' in nt and ('added study material' in ntxt or 'study companion for' in ntxt):
                return idx
            # Match Final Verification Checklist
            if 'verification checklist' in nt and 'verification checklist' in ntxt:
                return idx
            # General substring match for headings
            if it['spans'] and it['spans'][0]['size'] >= 12.0 and len(ntxt) > 8 and (ntxt in nt or nt in ntxt):
                return idx
        return min_idx

    # Compute exact (page, item_idx) cursor for every anchor
    cursors = []
    last_page = 0
    last_idx = 0
    for a in anchors:
        p = a['page']
        start_search = last_idx if p == last_page else 0
        idx = match_anchor_on_page(a['title'], p, start_search)
        cursors.append((p, idx))
        last_page = p
        last_idx = idx + 1

    # Slice items between consecutive cursors
    def slice_items(start_cur, end_cur):
        sp, si = start_cur
        ep, ei = end_cur
        collected = []
        for p in range(sp, ep + 1):
            p_it = page_items.get(p, [])
            a_i = si if p == sp else 0
            b_i = ei if p == ep else len(p_it)
            collected.extend(p_it[a_i:b_i])
        return collected

    # Assemble structured modules
    modules_full = []
    for mi, m in enumerate(raw_modules):
        is_capstone = m['title'].upper().startswith('THE GRAND CAPSTONE')
        mod_num = 13 if is_capstone else mi + 1
        mod_id = 'capstone' if is_capstone else f'module-{mod_num:02d}'

        # Clean title
        if is_capstone:
            short_title = 'Grand Capstone Project'
            subtitle = 'Enterprise-Grade Hybrid Zero Trust Infrastructure Deployment'
        else:
            parts = m['title'].split('•', 1)
            short_title = parts[1].strip() if len(parts) > 1 else m['title']
            subtitle = f'Module {mod_num:02d} • Complete Lessons, Labs & Verification'

        modules_full.append({
            'id': mod_id,
            'number': mod_num,
            'code': 'CAPSTONE' if is_capstone else f'{mod_num:02d}',
            'title': short_title,
            'fullTitle': m['title'],
            'subtitle': subtitle,
            'isCapstone': is_capstone,
            'startPage': m['start_page'],
            'endPage': m['start_page'],
            'introBlocks': [],
            'sections': []
        })

    for ai, a in enumerate(anchors):
        start_cur = cursors[ai]
        if ai + 1 < len(anchors):
            end_cur = cursors[ai + 1]
        else:
            last_p = len(doc)
            end_cur = (last_p, len(page_items[last_p]))

        raw_slice = slice_items(start_cur, end_cur)
        blocks = build_blocks_from_items(raw_slice)
        start_p = start_cur[0]
        end_p = end_cur[0] if end_cur[1] > 0 else max(start_p, end_cur[0] - 1)

        mod = modules_full[a['mi']]
        mod['endPage'] = max(mod['endPage'], end_p)

        if a['is_mod']:
            mod['introBlocks'] = blocks
        else:
            stitle = a['title']
            # Classify section kind
            low = stitle.lower()
            if 'study companion' in low:
                kind = 'companion'
            elif 'verification checklist' in low:
                kind = 'checklist'
            elif low.startswith('capstone phase'):
                kind = 'capstone-phase'
            elif 'hands-on lab' in low:
                kind = 'lab'
            elif 'troubleshooting' in low:
                kind = 'troubleshooting'
            elif 'enterprise review' in low or 'q&a' in low:
                kind = 'review'
            else:
                kind = 'lesson'

            # Clean title & extract code (e.g. "1.1", "Phase 1")
            code = ''
            clean_title = stitle.replace('*(Intune Suite)*', '').strip()
            is_suite = 'Intune Suite' in stitle
            lm = re.match(r'^Lesson\s+(\d+\.\d+):\s*(.+)$', clean_title)
            pm = re.match(r'^Capstone\s+(Phase\s+\d+):\s*(.+)$', clean_title)
            if lm:
                code = lm.group(1)
                clean_title = lm.group(2).strip()
            elif pm:
                code = pm.group(1)
                clean_title = pm.group(2).strip()
            elif kind == 'checklist':
                code = 'CHECKLIST'
            elif kind == 'companion':
                code = 'COMPANION'

            sec_id = slugify(f'{mod["id"]}-{code or kind}-{clean_title}')[:56]

            # Remove redundant first kicker/title block if it exactly duplicates section title
            if blocks and blocks[0]['type'] == 'kicker' and (blocks[0]['text'].startswith('LESSON ') or blocks[0]['text'] == 'ADDED STUDY MATERIAL'):
                blocks = blocks[1:]
            if blocks and blocks[0]['type'] == 'heading' and norm_title(blocks[0]['text']) in norm_title(stitle):
                blocks = blocks[1:]

            # Assign stable IDs to checklist items
            chk_counter = 0
            for blk in blocks:
                if blk['type'] == 'checklist':
                    for ci in blk['items']:
                        chk_counter += 1
                        ci['id'] = f'{sec_id}-chk-{chk_counter}'

            # Special case: Move "Study companion • Module 12" from capstone back to module-12!
            target_mod = mod
            if 'study companion • module 12' in low and mod['isCapstone']:
                target_mod = modules_full[11]  # Module 12

            target_mod['sections'].append({
                'id': sec_id,
                'code': code,
                'title': clean_title,
                'fullTitle': stitle,
                'kind': kind,
                'isIntuneSuite': is_suite,
                'startPage': start_p,
                'endPage': end_p,
                'blocks': blocks
            })

    # Extract Cover page intro text
    cover_items = page_items[1]
    cover_blocks = build_blocks_from_items(cover_items)

    # Build Global Indexes: Scripts Vault, Q&A Prep Deck, Checklists Registry, Corrections & Learn Links, Search Index
    scripts_vault = []
    qa_deck = []
    checklists_registry = []
    corrections_list = []
    learn_links_map = {}
    search_index = []
    manifest_modules = []

    total_lessons = 0
    total_checklists = 0
    total_scripts = 0
    total_qa = 0
    total_corrections = 0
    total_diagrams = 0
    total_tables = 0

    for mod in modules_full:
        mod_scripts = 0
        mod_checklists = 0
        mod_qa = 0
        mod_corrections = 0
        mod_lessons = 0
        sec_summaries = []

        # Also check introBlocks (e.g. Capstone architecture blueprint!)
        for blk in mod['introBlocks']:
            if blk['type'] == 'diagram':
                total_diagrams += 1

        for sec in mod['sections']:
            if sec['kind'] in ('lesson', 'lab', 'troubleshooting', 'review', 'capstone-phase'):
                mod_lessons += 1
            sec_chk = 0
            sec_scripts = 0
            sec_qa = 0
            sec_text_parts = [sec['title']]

            # Extract any checklist boxes inside Capstone diagrams (like Phase 8 final signoff!)
            if mod['isCapstone'] and sec['code'] == 'Phase 8':
                extra_checks = []
                for blk in sec['blocks']:
                    if blk['type'] == 'diagram':
                        for line in blk['content'].split('\n'):
                            m = re.search(r'\[\s*\]\s+(.+?)(\s*\||\s*$)', line)
                            if m:
                                item_txt = m.group(1).strip().rstrip('|').strip()
                                if len(item_txt) > 5:
                                    extra_checks.append({
                                        'id': f'{sec["id"]}-cap-chk-{len(extra_checks)+1}',
                                        'text': item_txt,
                                        'runs': [{'t': item_txt}]
                                    })
                if extra_checks:
                    sec['blocks'].append({
                        'type': 'checklist',
                        'items': extra_checks,
                        'page': sec['endPage']
                    })

            last_heading = sec['title']
            for bidx, blk in enumerate(sec['blocks']):
                bt = blk['type']
                if bt == 'heading':
                    last_heading = blk['text']
                    sec_text_parts.append(blk['text'])
                elif bt == 'paragraph':
                    sec_text_parts.append(blk['text'])
                    for r in blk.get('runs', []):
                        if r.get('u') and 'learn.microsoft.com' in r['u']:
                            learn_links_map.setdefault(r['u'], {
                                'url': r['u'],
                                'label': r['t'].strip() or r['u'],
                                'moduleId': mod['id'],
                                'moduleCode': mod['code'],
                                'moduleTitle': mod['title'],
                                'sectionId': sec['id'],
                                'sectionTitle': sec['title'],
                                'page': blk['page']
                            })
                elif bt == 'list':
                    for li in blk['items']:
                        sec_text_parts.append(li['text'])
                        for r in li.get('runs', []):
                            if r.get('u') and 'learn.microsoft.com' in r['u']:
                                learn_links_map.setdefault(r['u'], {
                                    'url': r['u'],
                                    'label': r['t'].strip() or r['u'],
                                    'moduleId': mod['id'],
                                    'moduleCode': mod['code'],
                                    'moduleTitle': mod['title'],
                                    'sectionId': sec['id'],
                                    'sectionTitle': sec['title'],
                                    'page': blk['page']
                                })
                elif bt == 'table':
                    total_tables += 1
                    sec_text_parts.append(' '.join(blk['headers']))
                elif bt == 'diagram':
                    total_diagrams += 1
                elif bt == 'code':
                    # Only include substantial scripts/commands (>= 18 chars) in Vault
                    if len(blk['content'].strip()) >= 18:
                        sec_scripts += 1
                        mod_scripts += 1
                        total_scripts += 1
                        scripts_vault.append({
                            'id': f'script-{total_scripts}',
                            'title': last_heading,
                            'language': blk['language'],
                            'content': blk['content'],
                            'moduleId': mod['id'],
                            'moduleCode': mod['code'],
                            'moduleTitle': mod['title'],
                            'sectionId': sec['id'],
                            'sectionCode': sec['code'],
                            'sectionTitle': sec['title'],
                            'page': blk['page']
                        })
                    sec_text_parts.append(blk['content'][:300])
                elif bt == 'checklist':
                    for ci in blk['items']:
                        sec_chk += 1
                        mod_checklists += 1
                        total_checklists += 1
                        checklists_registry.append({
                            'id': ci['id'],
                            'text': ci['text'],
                            'moduleId': mod['id'],
                            'moduleCode': mod['code'],
                            'moduleTitle': mod['title'],
                            'sectionId': sec['id'],
                            'sectionTitle': sec['title'],
                            'page': blk['page']
                        })
                elif bt == 'qa':
                    for qi, pair in enumerate(blk['items']):
                        if not pair['q'] or not pair['a']:
                            continue
                        sec_qa += 1
                        mod_qa += 1
                        total_qa += 1
                        qa_deck.append({
                            'id': f'qa-{total_qa}',
                            'question': pair['q'],
                            'answer': pair['a'],
                            'moduleId': mod['id'],
                            'moduleCode': mod['code'],
                            'moduleTitle': mod['title'],
                            'sectionId': sec['id'],
                            'sectionCode': sec['code'],
                            'sectionTitle': sec['title'],
                            'page': blk['page']
                        })
                        sec_text_parts.append(pair['q'])
                elif bt == 'correction':
                    mod_corrections += 1
                    total_corrections += 1
                    corrections_list.append({
                        'id': f'corr-{total_corrections}',
                        'text': blk['text'],
                        'links': blk['links'],
                        'moduleId': mod['id'],
                        'moduleCode': mod['code'],
                        'moduleTitle': mod['title'],
                        'sectionId': sec['id'],
                        'sectionCode': sec['code'],
                        'sectionTitle': sec['title'],
                        'page': blk['page']
                    })
                    for lnk in blk['links']:
                        if 'learn.microsoft.com' in lnk['url']:
                            learn_links_map.setdefault(lnk['url'], {
                                'url': lnk['url'],
                                'label': f'Technical Correction ({sec["code"] or mod["code"]}): {blk["text"][:72]}...',
                                'moduleId': mod['id'],
                                'moduleCode': mod['code'],
                                'moduleTitle': mod['title'],
                                'sectionId': sec['id'],
                                'sectionTitle': sec['title'],
                                'page': blk['page']
                            })
                    sec_text_parts.append(blk['text'])
                elif bt == 'troubleshooting':
                    for ti in blk['items']:
                        sec_text_parts.append(ti['issue'] + ' ' + ti['cause'])

            full_search_blob = re.sub(r'\s+', ' ', ' '.join(sec_text_parts)).strip()
            snippet = full_search_blob[:260]
            search_index.append({
                'moduleId': mod['id'],
                'moduleCode': mod['code'],
                'moduleTitle': mod['title'],
                'sectionId': sec['id'],
                'code': sec['code'],
                'title': sec['title'],
                'kind': sec['kind'],
                'page': sec['startPage'],
                'snippet': snippet,
                'keywords': full_search_blob[:1400].lower()
            })

            sec_summaries.append({
                'id': sec['id'],
                'code': sec['code'],
                'title': sec['title'],
                'kind': sec['kind'],
                'isIntuneSuite': sec['isIntuneSuite'],
                'startPage': sec['startPage'],
                'endPage': sec['endPage'],
                'checklistCount': sec_chk,
                'scriptCount': sec_scripts,
                'qaCount': sec_qa
            })

        total_lessons += mod_lessons
        manifest_modules.append({
            'id': mod['id'],
            'number': mod['number'],
            'code': mod['code'],
            'title': mod['title'],
            'subtitle': mod['subtitle'],
            'isCapstone': mod['isCapstone'],
            'startPage': mod['startPage'],
            'endPage': mod['endPage'],
            'lessonCount': mod_lessons,
            'sectionCount': len(mod['sections']),
            'scriptCount': mod_scripts,
            'checklistCount': mod_checklists,
            'qaCount': mod_qa,
            'correctionCount': mod_corrections,
            'sections': sec_summaries
        })

        # Write individual module JSON
        with open(os.path.join(OUT_DIR, f'{mod["id"]}.json'), 'w') as f:
            json.dump(mod, f, ensure_ascii=False)

    manifest = {
        'title': 'Microsoft Intune and Microsoft Entra ID',
        'subtitle': 'Annotated Course and Lab Workbook',
        'edition': 'Full Course Edition • 30 November 2026',
        'totalPages': len(doc),
        'stats': {
            'modules': 12,
            'capstonePhases': len([s for s in modules_full[-1]['sections'] if s['kind'] == 'capstone-phase']),
            'lessons': total_lessons,
            'sections': sum(len(m['sections']) for m in modules_full),
            'scripts': total_scripts,
            'checklists': total_checklists,
            'qaItems': total_qa,
            'corrections': total_corrections,
            'diagrams': total_diagrams,
            'tables': total_tables,
            'learnLinks': len(learn_links_map)
        },
        'modules': manifest_modules
    }

    with open(os.path.join(OUT_DIR, 'manifest.json'), 'w') as f:
        json.dump(manifest, f, ensure_ascii=False)
    with open(os.path.join(OUT_DIR, 'scripts.json'), 'w') as f:
        json.dump(scripts_vault, f, ensure_ascii=False)
    with open(os.path.join(OUT_DIR, 'qa.json'), 'w') as f:
        json.dump(qa_deck, f, ensure_ascii=False)
    with open(os.path.join(OUT_DIR, 'checklists.json'), 'w') as f:
        json.dump(checklists_registry, f, ensure_ascii=False)
    with open(os.path.join(OUT_DIR, 'references.json'), 'w') as f:
        json.dump({
            'corrections': corrections_list,
            'learnLinks': list(learn_links_map.values())
        }, f, ensure_ascii=False)
    with open(os.path.join(OUT_DIR, 'search-index.json'), 'w') as f:
        json.dump(search_index, f, ensure_ascii=False)

    print('=== EXTRACTION COMPLETE ===')
    print(json.dumps(manifest['stats'], indent=2))
    for m in manifest_modules:
        print(f"  {m['code']:8s} | p.{m['startPage']:3d}-{m['endPage']:3d} | {m['sectionCount']:2d} secs | {m['scriptCount']:2d} scripts | {m['checklistCount']:2d} checks | {m['qaCount']:2d} Q&A | {m['title']}")

if __name__ == '__main__':
    main()
