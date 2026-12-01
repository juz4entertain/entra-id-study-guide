import React from 'react';

interface Token {
  type: 'plain' | 'comment' | 'string' | 'variable' | 'cmdlet' | 'param' | 'keyword' | 'number' | 'pipe';
  value: string;
}

const TOKEN_CLASSES: Record<Token['type'], string> = {
  plain: 'text-[#e6f1ef]',
  comment: 'text-[#6c9288] italic',
  string: 'text-[#f3c97b]',
  variable: 'text-[#7dd3fc]',
  cmdlet: 'text-[#5eead4] font-medium',
  param: 'text-[#c4b5fd]',
  keyword: 'text-[#fda4af] font-medium',
  number: 'text-[#fbbf24]',
  pipe: 'text-[#38bdf8] font-semibold',
};

const PS_KEYWORDS = new Set([
  'if',
  'else',
  'elseif',
  'foreach',
  'for',
  'while',
  'switch',
  'function',
  'param',
  'return',
  'exit',
  'try',
  'catch',
  'finally',
  'throw',
  'in',
]);

const KQL_KEYWORDS = new Set([
  'where',
  'project',
  'summarize',
  'extend',
  'order',
  'sort',
  'by',
  'desc',
  'asc',
  'top',
  'take',
  'limit',
  'count',
  'distinct',
  'join',
  'on',
  'and',
  'or',
  'not',
  'has_any',
  'contains',
  'startswith',
  'endswith',
  'ago',
  'bin',
  'render',
  'let',
]);

function tokenizeLine(line: string, language: string): Token[] {
  const isKql = language === 'kql';
  const isJson = language === 'json';
  const isXml = language === 'xml';
  const isPs =
    language === 'powershell' ||
    language === 'powershell-graph' ||
    language === 'cli' ||
    language === 'bash' ||
    language === 'entra-rule';

  // Full line comment check
  const trimmed = line.trimStart();
  if ((isKql && trimmed.startsWith('//')) || (!isKql && !isJson && !isXml && trimmed.startsWith('#'))) {
    return [{ type: 'comment', value: line }];
  }

  const tokens: Token[] = [];
  let i = 0;

  while (i < line.length) {
    const rest = line.slice(i);

    // Inline comments
    if (isKql && rest.startsWith('//')) {
      tokens.push({ type: 'comment', value: rest });
      break;
    }
    if (isPs && rest.startsWith('#') && (i === 0 || /\s/.test(line[i - 1]))) {
      tokens.push({ type: 'comment', value: rest });
      break;
    }

    // Quoted strings ("..." or '...')
    if (rest[0] === '"' || rest[0] === "'") {
      const q = rest[0];
      let j = 1;
      while (j < rest.length && rest[j] !== q) {
        if (rest[j] === '\\' || rest[j] === '`') j += 2;
        else j += 1;
      }
      const str = rest.slice(0, Math.min(j + 1, rest.length));
      // JSON property keys
      if (isJson && rest.slice(str.length).trimStart().startsWith(':')) {
        tokens.push({ type: 'cmdlet', value: str });
      } else {
        tokens.push({ type: 'string', value: str });
      }
      i += str.length;
      continue;
    }

    // XML tags
    if (isXml && rest[0] === '<') {
      const m = rest.match(/^<\/?[a-zA-Z0-9_:-]+|\/?>/);
      if (m) {
        tokens.push({ type: 'cmdlet', value: m[0] });
        i += m[0].length;
        continue;
      }
    }

    // PowerShell $variable
    if (isPs && rest[0] === '$') {
      const m = rest.match(/^\$[a-zA-Z0-9_:.]+/);
      if (m) {
        tokens.push({ type: 'variable', value: m[0] });
        i += m[0].length;
        continue;
      }
    }

    // PowerShell Verb-Noun cmdlet
    if (isPs) {
      const cmdMatch = rest.match(/^[A-Z][a-z]+-[A-Z][a-zA-Z0-9]+/);
      if (cmdMatch && (i === 0 || /[\s|(=(]/.test(line[i - 1]))) {
        tokens.push({ type: 'cmdlet', value: cmdMatch[0] });
        i += cmdMatch[0].length;
        continue;
      }

      // -Parameter flags
      const paramMatch = rest.match(/^-[a-zA-Z][a-zA-Z0-9_-]*/);
      if (paramMatch && (i === 0 || /\s/.test(line[i - 1]))) {
        tokens.push({ type: 'param', value: paramMatch[0] });
        i += paramMatch[0].length;
        continue;
      }
    }

    // Pipe operator
    if (rest[0] === '|') {
      tokens.push({ type: 'pipe', value: '|' });
      i += 1;
      continue;
    }

    // Identifiers / Keywords
    const wordMatch = rest.match(/^[a-zA-Z_][a-zA-Z0-9_]*/);
    if (wordMatch) {
      const w = wordMatch[0];
      const low = w.toLowerCase();
      if (isKql && KQL_KEYWORDS.has(low)) {
        tokens.push({ type: 'keyword', value: w });
      } else if (isKql && /^(Intune[A-Z]\w+|SigninLogs|AuditLogs|Device\w+)$/.test(w)) {
        tokens.push({ type: 'cmdlet', value: w });
      } else if (isPs && PS_KEYWORDS.has(low)) {
        tokens.push({ type: 'keyword', value: w });
      } else if (isJson && (w === 'true' || w === 'false' || w === 'null')) {
        tokens.push({ type: 'keyword', value: w });
      } else {
        tokens.push({ type: 'plain', value: w });
      }
      i += w.length;
      continue;
    }

    // Numbers / IPs
    const numMatch = rest.match(/^\b\d+(\.\d+)*\b/);
    if (numMatch && (i === 0 || !/[a-zA-Z_]/.test(line[i - 1]))) {
      tokens.push({ type: 'number', value: numMatch[0] });
      i += numMatch[0].length;
      continue;
    }

    // Fallback single char
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === 'plain') {
      prev.value += rest[0];
    } else {
      tokens.push({ type: 'plain', value: rest[0] });
    }
    i += 1;
  }

  return tokens;
}

export function HighlightedCode({
  content,
  language,
  showLineNumbers = false,
  wrap = false,
}: {
  content: string;
  language: string;
  showLineNumbers?: boolean;
  wrap?: boolean;
}) {
  const lines = content.split('\n');

  return (
    <pre
      className={`overflow-x-auto p-4 font-mono-tech text-[12.5px] leading-[1.6] ${
        wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
      }`}
    >
      <code>
        {lines.map((line, li) => {
          const tokens = tokenizeLine(line, language);
          return (
            <div key={li} className={showLineNumbers ? 'flex' : ''}>
              {showLineNumbers && (
                <span className="mr-4 inline-block w-7 shrink-0 select-none text-right text-[11px] text-[#4c6b7c]">
                  {li + 1}
                </span>
              )}
              <span className="min-w-0 flex-1">
                {tokens.length === 0 ? (
                  '\u00A0'
                ) : (
                  tokens.map((tok, ti) => (
                    <span key={ti} className={TOKEN_CLASSES[tok.type]}>
                      {tok.value}
                    </span>
                  ))
                )}
              </span>
            </div>
          );
        })}
      </code>
    </pre>
  );
}
