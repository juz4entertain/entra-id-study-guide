import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BookOpen, ExternalLink, Search } from 'lucide-react';
import { loadReferences } from '../lib/data';
import type { ReferencesData } from '../types/course';

export function ReferencesPage() {
  const [data, setData] = useState<ReferencesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'corrections' | 'learn'>('corrections');
  const [query, setQuery] = useState('');

  useEffect(() => {
    loadReferences()
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  const filteredCorrections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.corrections ?? []).filter((c) => {
      if (!q) return true;
      return `${c.text} ${c.moduleTitle} ${c.sectionTitle}`.toLowerCase().includes(q);
    });
  }, [data, query]);

  const filteredLinks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.learnLinks ?? []).filter((l) => {
      if (!q) return true;
      return `${l.label} ${l.url} ${l.moduleTitle} ${l.sectionTitle}`.toLowerCase().includes(q);
    });
  }, [data, query]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="gloss-hero overflow-hidden rounded-2xl border border-[#274b60] p-6 sm:p-8 text-white">
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9de3cf]">
            <AlertTriangle className="h-4 w-4 text-[#fbbf24]" />
            <span>Annotated 30 November 2026 Edition</span>
          </div>
          <h1 className="mt-2 font-serif-editorial text-3xl sm:text-4xl font-semibold text-white">
            Technical Corrections &amp; Microsoft Learn Directory
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#cce4df]">
            Cross-reference all {data?.corrections.length ?? 28} inline technical corrections and{' '}
            {data?.learnLinks.length ?? 79} official Microsoft Learn documentation links cited
            throughout the course and study companions.
          </p>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="glass-panel mt-6 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-[#d2e2dd] bg-[#f4f8f7] p-1">
          <button
            type="button"
            onClick={() => setTab('corrections')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'corrections'
                ? 'bg-[#132634] text-white'
                : 'text-[#445e6e] hover:text-[#132634]'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-[#f59e0b]" />
            <span>Technical Corrections ({data?.corrections.length ?? 28})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('learn')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'learn' ? 'bg-[#132634] text-white' : 'text-[#445e6e] hover:text-[#132634]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-[#006958]" />
            <span>Microsoft Learn Index ({data?.learnLinks.length ?? 79})</span>
          </button>
        </div>

        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#006958]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter corrections or docs..."
            className="w-full rounded-xl border border-[#d2e2dd] bg-[#f8fbfa] py-1.5 pl-9 pr-3 text-sm text-[#132634] focus:border-[#006958] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#5d7686]">Loading References...</div>
      ) : tab === 'corrections' ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {filteredCorrections.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-2xl border border-[#f2d08a] border-l-4 border-l-[#d97706] bg-[#fffdf7] p-5 shadow-xs"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded bg-[#132634] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#9de3cf]">
                    {c.moduleCode === 'CAPSTONE' ? 'CAPSTONE' : `MOD ${c.moduleCode}`}
                  </span>
                  <span className="font-mono-tech text-[11px] text-[#7c6131]">p.{c.page}</span>
                </div>
                <div className="mt-2 text-xs font-semibold text-[#92400e]">
                  {c.sectionCode ? `${c.sectionCode}: ` : ''}
                  {c.sectionTitle}
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-[#3d2909]">{c.text}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f3e3bd] pt-3">
                <Link
                  to={`/course/${c.moduleId}/${c.sectionId}`}
                  className="text-xs font-semibold text-[#006958] hover:underline"
                >
                  View in lesson →
                </Link>
                <div className="flex flex-wrap gap-2">
                  {c.links.map((lnk, i) => (
                    <a
                      key={i}
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#fef3c7] px-2.5 py-1 text-xs font-semibold text-[#92400e] hover:bg-[#fde68a]"
                    >
                      <span>Microsoft Learn</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-[#d4e3df] bg-white shadow-xs">
          <div className="divide-y divide-[#edf3f1]">
            {filteredLinks.map((lnk) => (
              <div
                key={lnk.url}
                className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-[#f7fbfa] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#e8f3ef] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#006958]">
                      {lnk.moduleCode === 'CAPSTONE' ? 'CAPSTONE' : `MOD ${lnk.moduleCode}`}
                    </span>
                    <span className="text-xs text-[#5d7787]">
                      {lnk.sectionTitle} (p.{lnk.page})
                    </span>
                  </div>
                  <a
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#132634] hover:text-[#006958]"
                  >
                    <span>{lnk.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#006958]" />
                  </a>
                  <div className="truncate font-mono-tech text-[11px] text-[#6d8796]">{lnk.url}</div>
                </div>
                <Link
                  to={`/course/${lnk.moduleId}/${lnk.sectionId}`}
                  className="shrink-0 rounded-lg border border-[#d2e2dd] bg-white px-3 py-1.5 text-xs font-semibold text-[#006958] hover:border-[#006958]"
                >
                  Open Section
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
