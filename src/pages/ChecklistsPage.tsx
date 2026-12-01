import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckSquare,
  Download,
  ExternalLink,
  FileEdit,
  Filter,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { loadChecklists } from '../lib/data';
import type { ChecklistRegistryEntry, CourseManifest } from '../types/course';
import { useProgress } from '../context/ProgressContext';

interface ChecklistsPageProps {
  manifest: CourseManifest | null;
}

export function ChecklistsPage({ manifest }: ChecklistsPageProps) {
  const { checkedItems, toggleChecklistItem, evidenceNotes, setEvidenceNote, resetAllProgress } =
    useProgress();
  const [items, setItems] = useState<ChecklistRegistryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [modFilter, setModFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'verified'>('all');
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadChecklists()
      .then((data) => setItems(data))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (modFilter !== 'all' && item.moduleId !== modFilter) return false;
      const isChecked = checkedItems.includes(item.id);
      if (statusFilter === 'verified' && !isChecked) return false;
      if (statusFilter === 'pending' && isChecked) return false;
      return true;
    });
  }, [items, modFilter, statusFilter, checkedItems]);

  const grouped = useMemo(() => {
    const map = new Map<
      string,
      { moduleId: string; moduleCode: string; moduleTitle: string; items: ChecklistRegistryEntry[] }
    >();
    for (const item of filtered) {
      if (!map.has(item.moduleId)) {
        map.set(item.moduleId, {
          moduleId: item.moduleId,
          moduleCode: item.moduleCode,
          moduleTitle: item.moduleTitle,
          items: [],
        });
      }
      map.get(item.moduleId)!.items.push(item);
    }
    return Array.from(map.values());
  }, [filtered]);

  const totalVerified = items.filter((i) => checkedItems.includes(i.id)).length;
  const pct = items.length > 0 ? Math.round((totalVerified / items.length) * 100) : 0;

  const exportMarkdownReport = () => {
    const lines: string[] = [
      '# Microsoft Intune & Entra ID — Pilot Tenant Verification Evidence Report',
      `Generated: ${new Date().toISOString()}`,
      `Verified: ${totalVerified} / ${items.length} (${pct}%)`,
      '',
    ];
    const byMod = new Map<string, ChecklistRegistryEntry[]>();
    for (const it of items) {
      if (!byMod.has(it.moduleId)) byMod.set(it.moduleId, []);
      byMod.get(it.moduleId)!.push(it);
    }
    for (const [, list] of byMod) {
      const first = list[0];
      lines.push(
        `## ${first.moduleCode === 'CAPSTONE' ? 'Grand Capstone Project' : `Module ${first.moduleCode}`} — ${first.moduleTitle}`
      );
      for (const it of list) {
        const mark = checkedItems.includes(it.id) ? 'x' : ' ';
        lines.push(`- [${mark}] ${it.text} *(p.${it.page})*`);
        const note = evidenceNotes[it.id]?.trim();
        if (note) {
          lines.push(`  - **Evidence:** ${note.replace(/\n/g, ' | ')}`);
        }
      }
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'intune-entra-lab-verification-report.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="gloss-hero overflow-hidden rounded-2xl border border-[#274b60] p-6 sm:p-8 text-white">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9de3cf]">
              <CheckSquare className="h-4 w-4" />
              <span>Pilot Tenant Evidence &amp; Sign-Off</span>
            </div>
            <h1 className="mt-2 font-serif-editorial text-3xl sm:text-4xl font-semibold text-white">
              Lab Verification Checklists
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#c6ded9]">
              Verify outcomes in your pilot tenant and record evidence (Entra Sign-in IDs, Intune
              Device IDs, UTC timestamps, BitLocker Key IDs) across all 12 modules and the Grand
              Capstone Acceptance Sign-Off.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 sm:items-end">
            <div className="rounded-xl border border-[#27495d] bg-[#0e1e2a] px-4 py-3 text-right">
              <div className="font-mono-tech text-2xl font-bold text-[#9de3cf]">
                {totalVerified} / {items.length}{' '}
                <span className="text-sm font-medium text-white">({pct}%)</span>
              </div>
              <div className="mt-1.5 h-2 w-48 overflow-hidden rounded-full bg-[#223e50]">
                <div
                  className="h-full rounded-full bg-[#38b89a] transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportMarkdownReport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00806b] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#009980]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Markdown Evidence Report</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Reset all local progress, checklists, and notes?')) {
                    resetAllProgress();
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-medium text-[#cce0dc] hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="glass-panel mt-6 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-[#006958]" />
          <select
            value={modFilter}
            onChange={(e) => setModFilter(e.target.value)}
            className="rounded-xl border border-[#d2e2dd] bg-[#f8fbfa] px-3 py-1.5 text-sm text-[#132634] focus:border-[#006958] focus:bg-white focus:outline-none"
          >
            <option value="all">All Modules &amp; Grand Capstone</option>
            {(manifest?.modules ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                {m.isCapstone ? 'Grand Capstone Sign-Off' : `Module ${m.code}: ${m.title}`} (
                {m.checklistCount})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          {(['all', 'pending', 'verified'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                statusFilter === st
                  ? 'bg-[#132634] text-white'
                  : 'bg-[#f1f6f5] text-[#415b6b] hover:bg-[#e5efec]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped Checklists */}
      {loading ? (
        <div className="py-12 text-center text-sm text-[#5d7686]">Loading Checklists...</div>
      ) : grouped.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#d6e4e0] bg-white p-10 text-center text-sm text-[#5a7383]">
          No checklist items match this filter.
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {grouped.map((group) => {
            const doneInGroup = group.items.filter((i) => checkedItems.includes(i.id)).length;
            const isCap = group.moduleCode === 'CAPSTONE';
            return (
              <div
                key={group.moduleId}
                className={`overflow-hidden rounded-2xl border bg-white shadow-xs ${
                  isCap ? 'border-[#006958]' : 'border-[#d4e3df]'
                }`}
              >
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5 ${
                    isCap
                      ? 'border-[#1f4254] bg-[#132634] text-white'
                      : 'border-[#e4efec] bg-[#f4f9f7] text-[#132634]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {isCap ? (
                      <Trophy className="h-4 w-4 text-[#9de3cf]" />
                    ) : (
                      <span className="rounded-md bg-[#006958] px-2 py-0.5 font-mono-tech text-[11px] font-bold text-white">
                        MOD {group.moduleCode}
                      </span>
                    )}
                    <h2 className="font-serif-editorial text-lg font-semibold">
                      {group.moduleTitle}
                    </h2>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono-tech text-xs font-semibold ${
                        isCap ? 'text-[#9de3cf]' : 'text-[#006958]'
                      }`}
                    >
                      {doneInGroup} / {group.items.length} verified
                    </span>
                    <Link
                      to={`/course/${group.moduleId}/${group.items[0].sectionId}`}
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        isCap
                          ? 'text-[#cde7e1] hover:text-white'
                          : 'text-[#006958] hover:underline'
                      }`}
                    >
                      <span>Open in Reader</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>

                <div className="divide-y divide-[#edf3f1]">
                  {group.items.map((item) => {
                    const checked = checkedItems.includes(item.id);
                    const note = evidenceNotes[item.id] ?? '';
                    const showNote = expandedNotes[item.id] || Boolean(note);

                    return (
                      <div
                        key={item.id}
                        className={`px-5 py-3.5 transition-colors ${
                          checked ? 'bg-[#f6fbf9]' : 'bg-white'
                        }`}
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
                          >
                            {checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-[14.5px] leading-relaxed ${
                                checked
                                  ? 'text-[#48675f] line-through decoration-[#006958]/40'
                                  : 'text-[#182f3f]'
                              }`}
                            >
                              {item.text}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11.5px] text-[#607989]">
                              <span className="font-mono-tech">p.{item.page}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedNotes((prev) => ({
                                    ...prev,
                                    [item.id]: !prev[item.id],
                                  }))
                                }
                                className="inline-flex items-center gap-1 font-medium text-[#006958] hover:underline"
                              >
                                <FileEdit className="h-3 w-3" />
                                <span>{note ? 'Edit evidence' : 'Add tenant evidence'}</span>
                              </button>
                            </div>
                            {showNote && (
                              <textarea
                                value={note}
                                onChange={(e) => setEvidenceNote(item.id, e.target.value)}
                                rows={2}
                                placeholder="Record pilot tenant verification evidence (device ID, Entra correlation ID, UTC timestamp)..."
                                className="mt-2 w-full rounded-lg border border-[#d1e1dc] bg-[#f9fcfb] px-3 py-2 font-mono-tech text-xs text-[#132634] placeholder:text-[#869ba8] focus:border-[#006958] focus:bg-white focus:outline-none"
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
          })}
        </div>
      )}
    </div>
  );
}
