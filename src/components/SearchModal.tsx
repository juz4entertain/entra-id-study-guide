import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  ArrowRight,
  FileText,
  Terminal,
  CheckSquare,
  BookMarked,
  Code2,
  GraduationCap,
  Copy,
  Check,
} from 'lucide-react';
import {
  loadSearchIndex,
  loadScripts,
  loadQaDeck,
  getSectionKindLabel,
  getLanguageLabel,
} from '../lib/data';
import type { QaEntry, ScriptEntry, SearchIndexEntry } from '../types/course';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

type SearchTab = 'all' | 'sections' | 'scripts' | 'qa';

interface UnifiedResult {
  key: string;
  category: 'section' | 'script' | 'qa';
  moduleId: string;
  moduleCode: string;
  sectionId: string;
  code: string;
  title: string;
  subtitle: string;
  meta: string;
  score: number;
  copyContent?: string;
}

const SUGGESTED_QUERIES = [
  'Autopilot',
  'BitLocker',
  'Conditional Access',
  'Break-Glass',
  'IntuneAuditLogs',
  'OMA-URI',
  'Cloud LAPS',
  'dsregcmd',
  'PIM',
];

export function SearchModal({ open, onClose }: SearchModalProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<SearchTab>('all');
  const [sections, setSections] = useState<SearchIndexEntry[]>([]);
  const [scripts, setScripts] = useState<ScriptEntry[]>([]);
  const [qaItems, setQaItems] = useState<QaEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    Promise.all([loadSearchIndex(), loadScripts(), loadQaDeck()])
      .then(([secData, scriptData, qaData]) => {
        setSections(secData);
        setScripts(scriptData);
        setQaItems(qaData);
      })
      .finally(() => setLoading(false));
    setTimeout(() => inputRef.current?.focus(), 40);
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];
    const out: UnifiedResult[] = [];

    // 1. Sections
    if (tab === 'all' || tab === 'sections') {
      for (const entry of sections) {
        if (!terms.length) {
          if (out.length < 8) {
            out.push({
              key: `sec-${entry.sectionId}`,
              category: 'section',
              moduleId: entry.moduleId,
              moduleCode: entry.moduleCode,
              sectionId: entry.sectionId,
              code: entry.code,
              title: entry.title,
              subtitle: entry.snippet,
              meta: `${getSectionKindLabel(entry.kind)} • p.${entry.page} • ${entry.moduleTitle}`,
              score: 5,
            });
          }
          continue;
        }
        const titleLow = entry.title.toLowerCase();
        const modLow = entry.moduleTitle.toLowerCase();
        const codeLow = entry.code.toLowerCase();
        let score = 0;
        let allMatch = true;
        for (const term of terms) {
          if (titleLow.includes(term)) score += 12;
          else if (codeLow.includes(term)) score += 9;
          else if (modLow.includes(term)) score += 5;
          else if (entry.keywords.includes(term)) score += 2;
          else {
            allMatch = false;
            break;
          }
        }
        if (allMatch && score > 0) {
          out.push({
            key: `sec-${entry.sectionId}`,
            category: 'section',
            moduleId: entry.moduleId,
            moduleCode: entry.moduleCode,
            sectionId: entry.sectionId,
            code: entry.code,
            title: entry.title,
            subtitle: entry.snippet,
            meta: `${getSectionKindLabel(entry.kind)} • p.${entry.page} • ${entry.moduleTitle}`,
            score,
          });
        }
      }
    }

    // 2. Scripts
    if ((tab === 'all' || tab === 'scripts') && (terms.length > 0 || tab === 'scripts')) {
      for (const s of scripts) {
        if (!terms.length) {
          if (out.length < 12) {
            out.push({
              key: `scr-${s.id}`,
              category: 'script',
              moduleId: s.moduleId,
              moduleCode: s.moduleCode,
              sectionId: s.sectionId,
              code: getLanguageLabel(s.language),
              title: `${s.sectionCode ? `${s.sectionCode}: ` : ''}${s.sectionTitle}`,
              subtitle: s.content.split('\n')[0] ?? '',
              meta: `Script • p.${s.page} • ${s.title}`,
              score: 4,
              copyContent: s.content,
            });
          }
          continue;
        }
        const hay = `${s.title} ${s.sectionTitle} ${s.content} ${s.language}`.toLowerCase();
        if (terms.every((t) => hay.includes(t))) {
          const score = terms.some((t) => s.content.toLowerCase().includes(t)) ? 10 : 6;
          out.push({
            key: `scr-${s.id}`,
            category: 'script',
            moduleId: s.moduleId,
            moduleCode: s.moduleCode,
            sectionId: s.sectionId,
            code: getLanguageLabel(s.language),
            title: `${s.sectionCode ? `${s.sectionCode}: ` : ''}${s.sectionTitle}`,
            subtitle: s.content.replace(/\s+/g, ' ').slice(0, 140),
            meta: `Script • p.${s.page} • ${s.title}`,
            score,
            copyContent: s.content,
          });
        }
      }
    }

    // 3. Exam Q&A
    if ((tab === 'all' || tab === 'qa') && (terms.length > 0 || tab === 'qa')) {
      for (const qa of qaItems) {
        if (!terms.length) {
          if (out.length < 12) {
            out.push({
              key: `qa-${qa.id}`,
              category: 'qa',
              moduleId: qa.moduleId,
              moduleCode: qa.moduleCode,
              sectionId: qa.sectionId,
              code: 'Q&A',
              title: qa.question,
              subtitle: qa.answer.slice(0, 150),
              meta: `Exam Q&A • p.${qa.page} • ${qa.sectionTitle}`,
              score: 4,
            });
          }
          continue;
        }
        const hay = `${qa.question} ${qa.answer} ${qa.sectionTitle}`.toLowerCase();
        if (terms.every((t) => hay.includes(t))) {
          const score = terms.some((t) => qa.question.toLowerCase().includes(t)) ? 11 : 5;
          out.push({
            key: `qa-${qa.id}`,
            category: 'qa',
            moduleId: qa.moduleId,
            moduleCode: qa.moduleCode,
            sectionId: qa.sectionId,
            code: 'Q&A',
            title: qa.question,
            subtitle: qa.answer.slice(0, 150),
            meta: `Exam Q&A • p.${qa.page} • ${qa.sectionTitle}`,
            score,
          });
        }
      }
    }

    out.sort((a, b) => b.score - a.score);
    return out.slice(0, 26);
  }, [sections, scripts, qaItems, query, tab]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, tab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((prev) => Math.min(prev + 1, Math.max(0, results.length - 1)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter' && results[activeIdx]) {
        e.preventDefault();
        const r = results[activeIdx];
        navigate(`/course/${r.moduleId}/${r.sectionId}`);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, results, activeIdx, navigate, onClose]);

  if (!open) return null;

  const getIcon = (r: UnifiedResult) => {
    if (r.category === 'script') return <Code2 className="h-4 w-4 text-[#006958]" />;
    if (r.category === 'qa') return <GraduationCap className="h-4 w-4 text-[#b45309]" />;
    if (r.meta.startsWith('Hands-On Lab')) return <Terminal className="h-4 w-4 text-[#006958]" />;
    if (r.meta.startsWith('Verification')) return <CheckSquare className="h-4 w-4 text-[#006958]" />;
    if (r.meta.startsWith('Study Companion')) return <BookMarked className="h-4 w-4 text-[#006958]" />;
    return <FileText className="h-4 w-4 text-[#4a6272]" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#0d1c27]/55 px-4 pt-[9vh] backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#cfe0dc] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-[#e2ece9] px-4 py-3.5">
          <Search className="h-5 w-5 text-[#006958] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons, PowerShell cmdlets, KQL queries, Q&A, error codes..."
            className="w-full bg-transparent text-[15px] text-[#132634] placeholder:text-[#7c92a0] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-md p-1 text-[#607786] hover:bg-[#f1f6f5]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#d8e4e0] px-2 py-0.5 font-mono-tech text-[11px] text-[#556d7c] hover:bg-[#f1f6f5]"
          >
            ESC
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf3f1] bg-[#f8fbfa] px-4 py-2">
          <div className="flex items-center gap-1">
            {(
              [
                ['all', 'All'],
                ['sections', 'Lessons & Labs'],
                ['scripts', 'Scripts & KQL'],
                ['qa', 'Exam Q&A'],
              ] as [SearchTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  tab === id
                    ? 'bg-[#132634] text-white'
                    : 'text-[#4c6676] hover:bg-[#e8f2ef] hover:text-[#132634]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {!query && (
            <div className="hidden sm:flex items-center gap-1">
              {SUGGESTED_QUERIES.slice(0, 4).map((sq) => (
                <button
                  key={sq}
                  type="button"
                  onClick={() => setQuery(sq)}
                  className="rounded-full border border-[#d6e4e0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#2c4657] hover:border-[#006958] hover:text-[#006958]"
                >
                  {sq}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Results */}
        <div className="max-h-[56vh] overflow-y-auto p-2">
          {loading && (
            <div className="py-10 text-center text-sm text-[#5b7483]">
              Loading lessons, scripts &amp; Q&amp;A index...
            </div>
          )}
          {!loading && results.length === 0 && (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#132634]">No results matched "{query}"</p>
              <p className="mt-1 text-xs text-[#647b8a]">
                Try a PowerShell verb, KQL table (IntuneAuditLogs), policy name, or module topic.
              </p>
            </div>
          )}
          {!loading &&
            results.map((r, idx) => (
              <div
                key={r.key}
                onMouseEnter={() => setActiveIdx(idx)}
                className={`flex w-full items-start gap-3 rounded-xl px-3.5 py-2.5 transition-colors ${
                  idx === activeIdx ? 'bg-[#ebf5f2]' : 'hover:bg-[#f6faf9]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    navigate(`/course/${r.moduleId}/${r.sectionId}`);
                    onClose();
                  }}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left"
                >
                  <div className="mt-0.5 shrink-0">{getIcon(r)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-[#132634] px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[#9de3cf]">
                        {r.moduleCode === 'CAPSTONE' ? 'CAPSTONE' : `MOD ${r.moduleCode}`}
                      </span>
                      {r.code && (
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold ${
                            r.category === 'script'
                              ? 'bg-[#d9eee8] text-[#00584a]'
                              : r.category === 'qa'
                                ? 'bg-[#fef3c7] text-[#92400e]'
                                : 'text-[#006958]'
                          }`}
                        >
                          {r.code}
                        </span>
                      )}
                      <span className="truncate text-[13.5px] font-semibold text-[#132634]">
                        {r.title}
                      </span>
                    </div>
                    <p
                      className={`mt-1 line-clamp-1 text-xs ${
                        r.category === 'script'
                          ? 'font-mono-tech text-[#19404f]'
                          : 'text-[#546d7d]'
                      }`}
                    >
                      {r.subtitle}
                    </p>
                    <div className="mt-1 text-[11px] text-[#6d8493]">{r.meta}</div>
                  </div>
                </button>

                <div className="mt-0.5 flex items-center gap-1 shrink-0">
                  {r.copyContent && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(r.copyContent!);
                          setCopiedKey(r.key);
                          setTimeout(() => setCopiedKey(null), 1500);
                        } catch {
                          // ignore
                        }
                      }}
                      className="rounded-lg border border-[#cbe0da] bg-white px-2 py-1 text-[11px] font-semibold text-[#006958] hover:bg-[#006958] hover:text-white"
                      title="Copy script directly"
                    >
                      {copiedKey === r.key ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  <ArrowRight
                    className={`h-4 w-4 transition-opacity ${
                      idx === activeIdx ? 'text-[#006958] opacity-100' : 'opacity-0'
                    }`}
                  />
                </div>
              </div>
            ))}
        </div>

        <div className="flex items-center justify-between border-t border-[#e8f0ee] bg-[#f8fbfa] px-4 py-2 text-[11px] text-[#607786]">
          <span>
            Unified search across {sections.length || 141} sections, {scripts.length || 156} scripts
            &amp; {qaItems.length || 144} Exam Q&amp;As
          </span>
          <span className="hidden sm:inline font-mono-tech">↑↓ Navigate • ↵ Open</span>
        </div>
      </div>
    </div>
  );
}
