import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Code2, Copy, ExternalLink, Search, Terminal } from 'lucide-react';
import { loadScripts, getLanguageLabel } from '../lib/data';
import { HighlightedCode } from '../lib/syntaxHighlight';
import type { CourseManifest, ScriptEntry } from '../types/course';

interface ScriptsVaultPageProps {
  manifest: CourseManifest | null;
}

export function ScriptsVaultPage({ manifest }: ScriptsVaultPageProps) {
  const [scripts, setScripts] = useState<ScriptEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState('all');
  const [modFilter, setModFilter] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    loadScripts()
      .then((data) => setScripts(data))
      .finally(() => setLoading(false));
  }, []);

  const languages = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of scripts) {
      counts.set(s.language, (counts.get(s.language) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [scripts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scripts.filter((s) => {
      if (langFilter !== 'all' && s.language !== langFilter) return false;
      if (modFilter !== 'all' && s.moduleId !== modFilter) return false;
      if (q) {
        const hay = `${s.title} ${s.sectionTitle} ${s.content} ${s.language}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scripts, query, langFilter, modFilter]);

  const copyScript = async (entry: ScriptEntry) => {
    try {
      await navigator.clipboard.writeText(entry.content);
      setCopiedId(entry.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="gloss-hero overflow-hidden rounded-2xl border border-[#274b60] p-6 sm:p-8 text-white">
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9de3cf]">
            <Terminal className="h-4 w-4" />
            <span>Production Automation &amp; Diagnostics</span>
          </div>
          <h1 className="mt-2 font-serif-editorial text-3xl sm:text-4xl font-semibold text-white">
            Script, Graph SDK &amp; KQL Vault
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#cce4df]">
            All {scripts.length} PowerShell lab scripts, Microsoft Graph SDK v2 automation cmdlets,
            Azure Log Analytics KQL queries, OMA-URI paths, and diagnostic CLI commands extracted
            from the 278-page workbook — syntax-highlighted and ready to copy.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel mt-6 rounded-2xl p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#006958]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by cmdlet, KQL table, OMA-URI, registry path..."
              className="w-full rounded-xl border border-[#d2e2dd] bg-[#f8fbfa] py-2 pl-9 pr-3 text-sm text-[#132634] placeholder:text-[#7c94a3] focus:border-[#006958] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={modFilter}
              onChange={(e) => setModFilter(e.target.value)}
              className="w-full rounded-xl border border-[#d2e2dd] bg-[#f8fbfa] px-3 py-2 text-sm text-[#132634] focus:border-[#006958] focus:bg-white focus:outline-none"
            >
              <option value="all">All Modules ({scripts.length} scripts)</option>
              {(manifest?.modules ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.isCapstone ? 'Grand Capstone' : `Module ${m.code}`} — {m.title} ({m.scriptCount})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center justify-end text-xs font-semibold text-[#546e7e]">
            Showing {filtered.length} of {scripts.length} scripts
          </div>
        </div>

        {/* Language Pills */}
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#ecf3f1] pt-3">
          <button
            type="button"
            onClick={() => setLangFilter('all')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
              langFilter === 'all'
                ? 'bg-[#006958] text-white'
                : 'bg-[#f1f6f5] text-[#3d5767] hover:bg-[#e4efec]'
            }`}
          >
            All Languages
          </button>
          {languages.map(([lang, count]) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLangFilter(lang)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                langFilter === lang
                  ? 'bg-[#006958] text-white'
                  : 'bg-[#f1f6f5] text-[#3d5767] hover:bg-[#e4efec]'
              }`}
            >
              {getLanguageLabel(lang)} ({count})
            </button>
          ))}
        </div>
      </div>

      {/* Scripts Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm text-[#5d7686]">Loading Script Vault...</div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#d6e4e0] bg-white p-10 text-center">
          <Code2 className="mx-auto h-8 w-8 text-[#8ba5b3]" />
          <p className="mt-2 text-sm font-semibold text-[#132634]">No scripts match your filters</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="overflow-hidden rounded-2xl border border-[#223c4d] bg-[#0e1d28] shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1c3242] bg-[#132634] px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#006958] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#cbf5e8]">
                      {s.moduleCode === 'CAPSTONE' ? 'CAPSTONE' : `MOD ${s.moduleCode}`}
                    </span>
                    <span className="rounded bg-[#1e3a4c] px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-[#a9e0d0]">
                      {getLanguageLabel(s.language)}
                    </span>
                    <span className="font-mono-tech text-[11px] text-[#8ea9ba]">p.{s.page}</span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-white">
                    {s.sectionCode ? `${s.sectionCode}: ` : ''}
                    {s.sectionTitle}
                    {s.title && s.title !== s.sectionTitle ? (
                      <span className="font-normal text-[#9ab5c5]"> — {s.title}</span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/course/${s.moduleId}/${s.sectionId}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#2c4b5f] bg-[#193243] px-2.5 py-1.5 text-xs font-medium text-[#cbe4df] hover:border-[#8ad9c5] hover:text-white"
                  >
                    <span>Open Lesson</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => copyScript(s)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#00806b] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#009980]"
                  >
                    {copiedId === s.id ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedId === s.id ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="max-h-96 overflow-auto">
                <HighlightedCode content={s.content} language={s.language} showLineNumbers />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
