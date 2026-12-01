import { useState } from 'react';
import {
  Check,
  Copy,
  AlertTriangle,
  ExternalLink,
  Maximize2,
  X,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Wrench,
  WrapText,
  FileEdit,
  Eye,
  EyeOff,
  Hash,
} from 'lucide-react';
import type { ContentBlock, TextRun } from '../types/course';
import { getLanguageLabel } from '../lib/data';
import { HighlightedCode } from '../lib/syntaxHighlight';
import { useProgress } from '../context/ProgressContext';

function InlineRuns({ runs }: { runs: TextRun[] }) {
  return (
    <>
      {runs.map((r, i) => {
        if (r.u) {
          return (
            <a
              key={i}
              href={r.u}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-medium text-[#006958] underline decoration-[#006958]/40 underline-offset-2 hover:text-[#004c3f] hover:decoration-[#006958]"
            >
              <span>{r.t}</span>
              <ExternalLink className="inline h-3 w-3 shrink-0" />
            </a>
          );
        }
        if (r.c) {
          return (
            <code
              key={i}
              className="rounded bg-[#eaf1ef] px-1.5 py-0.5 font-mono-tech text-[0.84em] font-medium text-[#113140] break-words"
            >
              {r.t}
            </code>
          );
        }
        if (r.b) {
          return (
            <strong key={i} className="font-semibold text-[#112433]">
              {r.t}
            </strong>
          );
        }
        return <span key={i}>{r.t}</span>;
      })}
    </>
  );
}

function CodeCard({ content, language }: { content: string; language: string }) {
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [lineNums, setLineNums] = useState(true);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="my-5 overflow-hidden rounded-xl border border-[#244356] bg-[#0c1a25] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_14px_30px_-16px_rgba(8,24,34,0.55)]">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-[#132939] via-[#153144] to-[#0f2b31] px-3.5 py-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#38b89a]" />
          <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-[#9de3cf]">
            {getLanguageLabel(language)}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLineNums((n) => !n)}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
              lineNums
                ? 'bg-[#1f3b4d] text-[#9de3cf]'
                : 'text-[#8ea8b8] hover:bg-[#1d3445] hover:text-white'
            }`}
            title="Toggle line numbers"
          >
            <Hash className="h-3 w-3" />
            <span className="hidden sm:inline">Lines</span>
          </button>
          <button
            type="button"
            onClick={() => setWrap((w) => !w)}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
              wrap
                ? 'bg-[#006958] text-white'
                : 'text-[#9ab2c2] hover:bg-[#1d3445] hover:text-white'
            }`}
            title="Toggle line wrapping"
          >
            <WrapText className="h-3 w-3" />
            <span className="hidden sm:inline">{wrap ? 'Wrapped' : 'Wrap'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md bg-[#1c3546] px-2.5 py-1 text-[11px] font-medium text-[#d6ebe4] transition-colors hover:bg-[#006958] hover:text-white"
          >
            {copied ? <Check className="h-3 w-3 text-[#6ee7c8]" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
      <HighlightedCode content={content} language={language} showLineNumbers={lineNums} wrap={wrap} />
    </div>
  );
}

function DiagramCard({ content }: { content: string }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <div className="my-5 overflow-hidden rounded-xl border border-[#c9ddd7] bg-blueprint-grid shadow-xs">
        <div className="flex items-center justify-between border-b border-[#d4e4df] bg-[#e6f1ee]/90 px-3.5 py-2">
          <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-[#00584a]">
            Architecture Blueprint / Lab Topology
          </span>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex items-center gap-1 rounded-md bg-white/80 px-2 py-1 text-[11px] font-medium text-[#1b3a4b] shadow-xs hover:bg-white hover:text-[#006958]"
          >
            <Maximize2 className="h-3 w-3" />
            <span>Expand</span>
          </button>
        </div>
        <div className="overflow-x-auto p-4">
          <pre className="font-mono-tech text-[11.5px] sm:text-[12px] leading-[1.45] text-[#152d3e] whitespace-pre">
            {content}
          </pre>
        </div>
      </div>

      {expanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1c27]/75 p-4 backdrop-blur-xs"
          onClick={() => setExpanded(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-6xl overflow-hidden rounded-2xl border border-[#c9ddd7] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#d4e4df] bg-[#132634] px-5 py-3">
              <span className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[#9de3cf]">
                Architecture Blueprint — Expanded View
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[calc(90vh-52px)] overflow-auto bg-blueprint-grid p-6">
              <pre className="font-mono-tech text-[13px] leading-[1.5] text-[#132634] whitespace-pre">
                {content}
              </pre>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function InteractiveChecklist({
  items,
}: {
  items: { id: string; runs: TextRun[]; text: string }[];
}) {
  const { checkedItems, toggleChecklistItem, evidenceNotes, setEvidenceNote } = useProgress();
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({});

  const completedCount = items.filter((it) => checkedItems.includes(it.id)).length;

  return (
    <div className="my-5 overflow-hidden rounded-xl border border-[#cce0da] bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-[#e2eeea] bg-[#f1f8f6] px-4 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#005e4f]">
          Pilot Tenant Verification Checklist
        </span>
        <span className="rounded-full bg-[#006958] px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-white">
          {completedCount} / {items.length} verified
        </span>
      </div>
      <div className="divide-y divide-[#edf3f1]">
        {items.map((item) => {
          const checked = checkedItems.includes(item.id);
          const note = evidenceNotes[item.id] ?? '';
          const showNote = openNotes[item.id] || Boolean(note);

          return (
            <div
              key={item.id}
              className={`px-4 py-3 transition-colors ${checked ? 'bg-[#f6fbf9]' : 'bg-white'}`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => toggleChecklistItem(item.id)}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    checked
                      ? 'border-[#006958] bg-[#006958] text-white'
                      : 'border-[#9eb7c3] bg-white hover:border-[#006958]'
                  }`}
                  aria-label={checked ? 'Uncheck verification item' : 'Mark verification item complete'}
                >
                  {checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                </button>
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-[14.5px] leading-relaxed ${
                      checked ? 'text-[#48675f] line-through decoration-[#006958]/40' : 'text-[#1c3140]'
                    }`}
                  >
                    <InlineRuns runs={item.runs} />
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenNotes((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#4a6b63] hover:text-[#006958]"
                    >
                      <FileEdit className="h-3 w-3" />
                      <span>{note ? 'Edit evidence log' : 'Record tenant evidence'}</span>
                    </button>
                  </div>
                  {showNote && (
                    <textarea
                      value={note}
                      onChange={(e) => setEvidenceNote(item.id, e.target.value)}
                      placeholder="Record pilot tenant verification evidence (e.g., Entra Sign-in ID, Intune Device ID, UTC timestamp, BitLocker Key ID)..."
                      rows={2}
                      className="mt-2 w-full rounded-lg border border-[#d2e2dd] bg-[#fafcfb] px-3 py-2 font-mono-tech text-xs text-[#193040] placeholder:text-[#869ba8] focus:border-[#006958] focus:bg-white focus:outline-none"
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InteractiveQaList({ items }: { items: { q: string; a: string }[] }) {
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const allShown = items.length > 0 && items.every((_, idx) => revealed[idx]);

  const toggleAll = () => {
    const next: Record<number, boolean> = {};
    items.forEach((_, idx) => {
      next[idx] = !allShown;
    });
    setRevealed(next);
  };

  return (
    <div className="my-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#006958]">
          <HelpCircle className="h-4 w-4" />
          <span>Interview &amp; Exam Prep ({items.length} questions)</span>
        </div>
        <button
          type="button"
          onClick={toggleAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#cde0da] bg-white px-2.5 py-1 text-xs font-medium text-[#1b3a4b] hover:border-[#006958] hover:text-[#006958]"
        >
          {allShown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{allShown ? 'Hide All Answers' : 'Reveal All Answers'}</span>
        </button>
      </div>

      {items.map((pair, idx) => {
        const open = Boolean(revealed[idx]);
        return (
          <div
            key={idx}
            className="overflow-hidden rounded-xl border border-[#d5e3df] bg-white shadow-xs transition-shadow hover:shadow-sm"
          >
            <button
              type="button"
              onClick={() => setRevealed((prev) => ({ ...prev, [idx]: !prev[idx] }))}
              className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left"
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#132634] font-mono-tech text-[10px] font-semibold text-[#9de3cf]">
                  Q{idx + 1}
                </span>
                <span className="text-[14.5px] font-semibold leading-snug text-[#132634]">
                  {pair.q}
                </span>
              </div>
              {open ? (
                <ChevronUp className="mt-0.5 h-4 w-4 shrink-0 text-[#006958]" />
              ) : (
                <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-[#5d7686]" />
              )}
            </button>
            {open && (
              <div className="border-t border-[#e8f0ee] bg-[#f5faf8] px-4 py-3.5 text-[14px] leading-relaxed text-[#22394a]">
                <span className="mr-2 inline-block rounded bg-[#006958] px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold uppercase text-white">
                  Answer
                </span>
                {pair.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function TroubleshootingCards({
  items,
}: {
  items: { issue: string; cause: string; fix: string }[];
}) {
  return (
    <div className="my-5 space-y-3">
      {items.map((item, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-xl border border-[#dce4e7] bg-white shadow-xs"
        >
          <div className="flex items-start gap-2.5 border-b border-[#edf2f4] bg-[#f7f9fa] px-4 py-3">
            <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-[#b45309]" />
            <div>
              <span className="mr-2 rounded bg-[#fef3c7] px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold uppercase text-[#92400e]">
                Issue {idx + 1}
              </span>
              <span className="text-[14.5px] font-semibold text-[#132634]">{item.issue}</span>
            </div>
          </div>
          <div className="space-y-2.5 px-4 py-3 text-[14px] leading-relaxed">
            {item.cause && (
              <div>
                <span className="mr-2 font-semibold text-[#9a3412]">Cause:</span>
                <span className="text-[#2c4353]">{item.cause}</span>
              </div>
            )}
            {item.fix && (
              <div className="rounded-lg bg-[#f0f8f5] px-3 py-2 text-[#16362f]">
                <span className="mr-2 font-semibold text-[#006958]">Fix:</span>
                <span>{item.fix}</span>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function BlockRenderer({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="space-y-3.5">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'kicker':
            return (
              <div
                key={idx}
                className="pt-4 font-sans text-[11px] font-bold uppercase tracking-[0.13em] text-[#006958]"
              >
                {block.text}
              </div>
            );

          case 'heading':
            if (block.level === 2) {
              return (
                <h2
                  key={idx}
                  id={block.id}
                  className="scroll-mt-24 pt-5 pb-1 font-serif-editorial text-[22px] sm:text-[24px] font-semibold tracking-tight text-[#005f50] border-b border-[#e5efec]"
                >
                  {block.text}
                </h2>
              );
            }
            return (
              <h3
                key={idx}
                id={block.id}
                className="scroll-mt-24 pt-3 text-[16.5px] font-bold tracking-tight text-[#006958]"
              >
                {block.text}
              </h3>
            );

          case 'paragraph':
            return (
              <p key={idx} className="text-[15px] leading-[1.72] text-[#223848]">
                <InlineRuns runs={block.runs} />
              </p>
            );

          case 'list':
            if (block.ordered) {
              let stepNum = 0;
              return (
                <ol key={idx} className="my-3 space-y-2 pl-1">
                  {block.items.map((item, li) => {
                    if (!item.nested) stepNum += 1;
                    return (
                      <li
                        key={li}
                        className={`flex items-start gap-2.5 text-[14.8px] leading-[1.68] text-[#223848] ${
                          item.nested ? 'ml-7' : ''
                        }`}
                      >
                        {item.nested ? (
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#006958]" />
                        ) : (
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e6f2ee] font-mono-tech text-[11px] font-semibold text-[#006958]">
                            {stepNum}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <InlineRuns runs={item.runs} />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              );
            }
            return (
              <ul key={idx} className="my-3 space-y-2 pl-1">
                {block.items.map((item, li) => (
                  <li
                    key={li}
                    className="flex items-start gap-2.5 text-[14.8px] leading-[1.68] text-[#223848]"
                  >
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#006958]" />
                    <div className="min-w-0 flex-1">
                      <InlineRuns runs={item.runs} />
                    </div>
                  </li>
                ))}
              </ul>
            );

          case 'table':
            return (
              <div
                key={idx}
                className="my-5 overflow-x-auto rounded-xl border border-[#cfe0dc] bg-white shadow-xs"
              >
                <table className="w-full border-collapse text-left text-[13.5px]">
                  <thead>
                    <tr className="bg-[#dceee9] text-[#112c38]">
                      {block.headers.map((h, hi) => (
                        <th
                          key={hi}
                          className="border-b border-[#c2dbd4] px-3.5 py-2.5 font-semibold"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e9f1ef]">
                    {block.rows.map((row, ri) => (
                      <tr key={ri} className={ri % 2 === 0 ? 'bg-white' : 'bg-[#f6faf9]'}>
                        {row.map((cell, ci) => (
                          <td
                            key={ci}
                            className={`px-3.5 py-2.5 align-top leading-snug ${
                              ci === 0 ? 'font-medium text-[#132634]' : 'text-[#2c4454]'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case 'code':
            return <CodeCard key={idx} content={block.content} language={block.language} />;

          case 'diagram':
            return <DiagramCard key={idx} content={block.content} />;

          case 'correction':
            return (
              <div
                key={idx}
                className="my-5 rounded-xl border border-[#f2d08a] border-l-4 border-l-[#d97706] bg-[#fffbf2] p-4 shadow-xs"
              >
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#b45309]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Technical Correction / Microsoft Learn</span>
                </div>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#422a08]">
                  <InlineRuns runs={block.runs} />
                </p>
              </div>
            );

          case 'checklist':
            return <InteractiveChecklist key={idx} items={block.items} />;

          case 'qa':
            return <InteractiveQaList key={idx} items={block.items} />;

          case 'troubleshooting':
            return <TroubleshootingCards key={idx} items={block.items} />;

          default:
            return null;
        }
      })}
    </div>
  );
}
