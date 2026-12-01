import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Code2,
  FileWarning,
  GraduationCap,
  Layers,
  PlayCircle,
  Search,
  Sparkles,
  Terminal,
  Trophy,
} from 'lucide-react';
import type { CourseManifest, ModuleManifest } from '../types/course';
import { useProgress } from '../context/ProgressContext';
import { ArchitectureMap } from '../components/ArchitectureMap';
import { CertRoadmap } from '../components/CertRoadmap';

interface HomePageProps {
  manifest: CourseManifest | null;
  onOpenSearch: () => void;
}

type TrackFilter = 'all' | 'identity' | 'endpoints' | 'security' | 'automation';

const MODULE_TRACK: Record<number, TrackFilter> = {
  1: 'identity',
  2: 'identity',
  3: 'identity',
  4: 'endpoints',
  5: 'endpoints',
  6: 'security',
  7: 'endpoints',
  8: 'security',
  9: 'endpoints',
  10: 'automation',
  11: 'automation',
  12: 'automation',
};

const TRACK_LABELS: { id: TrackFilter; label: string }[] = [
  { id: 'all', label: 'All 12 Modules' },
  { id: 'identity', label: 'Foundation & Entra IAM (01–03)' },
  { id: 'endpoints', label: 'Intune, Apps & Autopilot (04, 05, 07, 09)' },
  { id: 'security', label: 'Security & Servicing (06, 08)' },
  { id: 'automation', label: 'Graph, Hybrid & Diagnostics (10–12)' },
];

export function HomePage({ manifest, onOpenSearch }: HomePageProps) {
  const { completedSections, checkedItems, masteredQa, lastVisited } = useProgress();
  const [track, setTrack] = useState<TrackFilter>('all');

  const regularModules = useMemo(
    () => (manifest?.modules ?? []).filter((m) => !m.isCapstone),
    [manifest]
  );

  const capstoneModule = useMemo(
    () => (manifest?.modules ?? []).find((m) => m.isCapstone) ?? null,
    [manifest]
  );

  const filteredModules = useMemo(() => {
    if (track === 'all') return regularModules;
    return regularModules.filter((m) => MODULE_TRACK[m.number] === track);
  }, [regularModules, track]);

  const stats = manifest?.stats;
  const completedCount = completedSections.length;
  const totalSections = stats?.sections ?? 141;
  const totalChecklists = stats?.checklists ?? 98;
  const totalQa = stats?.qaItems ?? 144;

  const getModuleProgress = (mod: ModuleManifest) => {
    const done = mod.sections.filter((s) => completedSections.includes(s.id)).length;
    const pct = mod.sections.length > 0 ? Math.round((done / mod.sections.length) * 100) : 0;
    return { done, total: mod.sections.length, pct };
  };

  const resumeUrl = lastVisited
    ? `/course/${lastVisited.moduleId}/${lastVisited.sectionId}`
    : '/course/module-01';

  return (
    <div className="min-h-screen pb-20">
      {/* Editorial Glossy Hero — Midnight Emerald Glass */}
      <section className="gloss-hero overflow-hidden text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #9de3cf 1px, transparent 1px), linear-gradient(to bottom, #9de3cf 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
        <div className="relative z-10 mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="glass-dark-tile inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.15em] text-[#a6f0db]">
                <span>Technical Study Guide</span>
                <span className="text-[#5d96a8]">/</span>
                <span>Full Course Edition • 30 November 2026</span>
              </div>

              <h1 className="mt-5 font-serif-editorial text-4xl font-semibold leading-[1.1] tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-[54px]">
                Microsoft Intune and
                <br />
                Microsoft Entra ID
              </h1>

              <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-[#d4eae6]">
                Complete 278-page annotated course &amp; hands-on lab workbook transformed into an
                interactive engineering workspace — featuring every lesson, split-horizon Hyper-V lab
                procedure, PowerShell &amp; Microsoft Graph script, KQL query, expanded
                troubleshooting playbooks, exam Q&amp;As, and the 8-phase Grand Capstone Project.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to={resumeUrl}
                  className="gloss-btn inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white"
                >
                  <PlayCircle className="h-4 w-4" />
                  <span>{lastVisited ? 'Continue Studying' : 'Start Module 01'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/course/capstone"
                  className="glass-dark-tile inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-[#e3f5f1] transition-all hover:-translate-y-0.5 hover:border-[#8ad9c5]/50 hover:text-white"
                >
                  <Trophy className="h-4 w-4 text-[#8ad9c5]" />
                  <span>Grand Capstone Project</span>
                </Link>
                <button
                  type="button"
                  onClick={onOpenSearch}
                  className="glass-dark-tile inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-[#cde4ec] transition-all hover:-translate-y-0.5 hover:text-white"
                >
                  <Search className="h-4 w-4 text-[#8ad9c5]" />
                  <span>Search Workbook</span>
                </button>
              </div>
            </div>

            {/* Right Glossy Glass Telemetry HUD */}
            <div className="lg:col-span-4">
              <div className="glass-dark-tile rounded-2xl p-5">
                <div className="flex items-center justify-between border-b border-white/12 pb-3">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#9de3cf]">
                    Workbook Corpus
                  </span>
                  <span className="font-mono-tech text-xs text-[#b5d2df]">
                    {manifest?.totalPages ?? 278} Pages
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                    <div className="font-mono-tech text-2xl font-semibold text-white">
                      {stats?.modules ?? 12}
                      <span className="text-sm text-[#8ad9c5]">+1</span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#b9d2df]">Modules &amp; Capstone</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                    <div className="font-mono-tech text-2xl font-semibold text-white">
                      {stats?.sections ?? 141}
                    </div>
                    <div className="mt-0.5 text-xs text-[#b9d2df]">Lessons &amp; Companions</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                    <div className="font-mono-tech text-2xl font-semibold text-[#8ad9c5]">
                      {stats?.scripts ?? 156}
                    </div>
                    <div className="mt-0.5 text-xs text-[#b9d2df]">PS / Graph / KQL Scripts</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                    <div className="font-mono-tech text-2xl font-semibold text-[#8ad9c5]">
                      {totalQa}
                    </div>
                    <div className="mt-0.5 text-xs text-[#b9d2df]">Interview &amp; Exam Q&amp;As</div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-[11.5px] text-[#c7dfe8]">
                  <span>{stats?.checklists ?? 98} Checks</span>
                  <span>•</span>
                  <span>109 Fixes</span>
                  <span>•</span>
                  <span>{stats?.diagrams ?? 132} Diagrams</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1360px] space-y-10 px-4 pt-8 sm:px-6">
        {/* Live Personal Progress & Quick Study Tools */}
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Link
            to={resumeUrl}
            className="glass-card group rounded-2xl p-4 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e8f3ef] text-[#006958]">
                <BookOpen className="h-4 w-4" />
              </span>
              <span className="font-mono-tech text-xs font-semibold text-[#006958]">
                {completedCount}/{totalSections}
              </span>
            </div>
            <div className="mt-3 text-sm font-semibold text-[#132634]">Course Progress</div>
            <div className="mt-1 truncate text-xs text-[#5d7585]">
              {lastVisited ? `Last: ${lastVisited.title}` : 'Start from Module 01 Lesson 1.1'}
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#e6efec]">
              <div
                className="h-full rounded-full bg-[#006958] transition-all"
                style={{ width: `${Math.round((completedCount / totalSections) * 100)}%` }}
              />
            </div>
          </Link>

          <Link
            to="/checklists"
            className="glass-card group rounded-2xl p-4 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e8f3ef] text-[#006958]">
                <CheckSquare className="h-4 w-4" />
              </span>
              <span className="font-mono-tech text-xs font-semibold text-[#006958]">
                {checkedItems.length}/{totalChecklists}
              </span>
            </div>
            <div className="mt-3 text-sm font-semibold text-[#132634]">Lab Checklists</div>
            <div className="mt-1 text-xs text-[#5d7585]">
              Verify pilot tenant outcomes &amp; log evidence
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#e6efec]">
              <div
                className="h-full rounded-full bg-[#006958] transition-all"
                style={{ width: `${Math.round((checkedItems.length / totalChecklists) * 100)}%` }}
              />
            </div>
          </Link>

          <Link
            to="/scripts"
            className="glass-card group rounded-2xl p-4 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e8f3ef] text-[#006958]">
                <Code2 className="h-4 w-4" />
              </span>
              <span className="font-mono-tech text-xs font-semibold text-[#006958]">
                {stats?.scripts ?? 156} scripts
              </span>
            </div>
            <div className="mt-3 text-sm font-semibold text-[#132634]">Script &amp; KQL Vault</div>
            <div className="mt-1 text-xs text-[#5d7585]">
              PowerShell, Graph SDK v2, KQL, OMA-URI &amp; CLI
            </div>
            <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#006958] group-hover:translate-x-0.5 transition-transform">
              <span>Browse Vault</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          <Link
            to="/qa"
            className="glass-card group rounded-2xl p-4 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e8f3ef] text-[#006958]">
                <GraduationCap className="h-4 w-4" />
              </span>
              <span className="font-mono-tech text-xs font-semibold text-[#006958]">
                {masteredQa.length}/{totalQa} mastered
              </span>
            </div>
            <div className="mt-3 text-sm font-semibold text-[#132634]">Exam &amp; Interview Prep</div>
            <div className="mt-1 text-xs text-[#5d7585]">
              Flashcards &amp; enterprise architecture Q&amp;As
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#e6efec]">
              <div
                className="h-full rounded-full bg-[#006958] transition-all"
                style={{ width: `${Math.round((masteredQa.length / totalQa) * 100)}%` }}
              />
            </div>
          </Link>
        </section>

        {/* Interactive Control Planes & Hybrid Lab Architecture */}
        <ArchitectureMap />

        {/* Certification Readiness Roadmap (MD-102, SC-300, SC-500) */}
        <CertRoadmap manifest={manifest} />

        {/* Module Directory */}
        <section>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#006958]">
                Complete Curriculum
              </div>
              <h2 className="mt-1 font-serif-editorial text-3xl font-semibold text-[#132634]">
                Module Directory
              </h2>
            </div>

            {/* Track Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {TRACK_LABELS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTrack(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    track === t.id
                      ? 'bg-[#132634] text-white'
                      : 'border border-[#d5e3df] bg-white text-[#415b6b] hover:border-[#006958] hover:text-[#006958]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredModules.map((mod) => {
              const prog = getModuleProgress(mod);
              const previewLessons = mod.sections
                .filter((s) => s.kind !== 'checklist' && s.kind !== 'companion')
                .slice(0, 4);

              return (
                <div
                  key={mod.id}
                  className="glass-card group flex flex-col justify-between rounded-2xl p-5 hover:-translate-y-0.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#132634] font-mono-tech text-sm font-bold text-[#9de3cf] group-hover:bg-[#006958] group-hover:text-white transition-colors">
                          {mod.code}
                        </span>
                        <div>
                          <div className="font-mono-tech text-[11px] font-semibold text-[#5a7484]">
                            pp. {mod.startPage}–{mod.endPage}
                          </div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#006958]">
                            {mod.lessonCount} lessons • {mod.scriptCount} scripts
                          </div>
                        </div>
                      </div>
                      {prog.pct === 100 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f5ef] px-2 py-0.5 text-[11px] font-semibold text-[#006958]">
                          <CheckCircle2 className="h-3 w-3" />
                          Done
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 font-serif-editorial text-xl font-semibold leading-snug text-[#132634] group-hover:text-[#006958] transition-colors">
                      <Link to={`/course/${mod.id}`}>{mod.title}</Link>
                    </h3>

                    {/* Lesson preview list */}
                    <ul className="mt-3.5 space-y-1.5 border-t border-[#edf3f1] pt-3">
                      {previewLessons.map((s) => (
                        <li key={s.id} className="flex items-baseline gap-2 text-xs text-[#425c6c]">
                          <span className="shrink-0 font-mono-tech text-[10.5px] font-semibold text-[#006958]">
                            {s.code}
                          </span>
                          <Link
                            to={`/course/${mod.id}/${s.id}`}
                            className="truncate hover:text-[#006958] hover:underline"
                          >
                            {s.title}
                          </Link>
                        </li>
                      ))}
                      {mod.lessonCount > 4 && (
                        <li className="text-[11.5px] font-medium text-[#6c8594]">
                          + {mod.lessonCount - 4} more lessons, verification checklist &amp; study
                          companion
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="mt-5 pt-3 border-t border-[#edf3f1]">
                    <div className="flex items-center justify-between text-[11px] text-[#587181]">
                      <span>
                        {prog.done}/{prog.total} sections completed
                      </span>
                      <span className="font-mono-tech font-semibold text-[#006958]">
                        {prog.pct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e7f0ed]">
                      <div
                        className="h-full rounded-full bg-[#006958] transition-all"
                        style={{ width: `${prog.pct}%` }}
                      />
                    </div>
                    <div className="mt-3.5 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-[11px] text-[#5c7686]">
                        {mod.checklistCount > 0 && (
                          <span className="rounded bg-[#f1f7f5] px-1.5 py-0.5 font-medium">
                            {mod.checklistCount} checks
                          </span>
                        )}
                        {mod.qaCount > 0 && (
                          <span className="rounded bg-[#f1f7f5] px-1.5 py-0.5 font-medium">
                            {mod.qaCount} Q&amp;A
                          </span>
                        )}
                        {mod.correctionCount > 0 && (
                          <span className="rounded bg-[#fef6e4] px-1.5 py-0.5 font-medium text-[#9a5806]">
                            {mod.correctionCount} notes
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/course/${mod.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#006958] hover:text-[#004c3f]"
                      >
                        <span>Open Module</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Featured Grand Capstone Project Card */}
        {capstoneModule && (
          <section className="gloss-hero overflow-hidden rounded-2xl border border-[#2a5064] p-6 sm:p-8 text-white">
            <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#006958]/40 border border-[#32a88e]/40 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9de3cf]">
                  <Trophy className="h-3.5 w-3.5" />
                  <span>Enterprise Capstone • Pages 269–278</span>
                </div>
                <h2 className="mt-4 font-serif-editorial text-3xl font-semibold text-white">
                  The Grand Capstone Project
                </h2>
                <p className="mt-2 text-[15px] leading-relaxed text-[#cce2de]">
                  Enterprise-Grade Hybrid Zero Trust Infrastructure Deployment — synthesize all 12
                  modules across 8 end-to-end execution phases and 11 Final Acceptance Sign-Off
                  verification tests.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    to="/course/capstone"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#008570] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#00a087]"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Launch Capstone Blueprint</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/checklists"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/15"
                  >
                    <CheckSquare className="h-4 w-4 text-[#9de3cf]" />
                    <span>Open Acceptance Sign-Off</span>
                  </Link>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 lg:col-span-5">
                {capstoneModule.sections.map((phase) => (
                  <Link
                    key={phase.id}
                    to={`/course/capstone/${phase.id}`}
                    className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 text-left transition-colors hover:border-[#8ad9c5]/50 hover:bg-white/10"
                  >
                    <span className="shrink-0 rounded bg-[#006958] px-1.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#c7f7e9]">
                      {phase.code}
                    </span>
                    <span className="line-clamp-2 text-xs font-medium leading-snug text-[#e2f2ef]">
                      {phase.title}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Workbook Edition Notes & Reference Links Footer Banner */}
        <section className="grid gap-4 md:grid-cols-3">
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#006958]">
              <Layers className="h-4 w-4" />
              <span>How To Use This Edition</span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#476070]">
              Work through the numbered lessons in sequence or jump directly to any module,
              verification checklist, or study companion. Portal mock-ups, timelines, and example
              outputs are teaching examples — verify outcomes in your pilot tenant and record
              evidence in the interactive checklists.
            </p>
          </div>
          <div className="rounded-2xl border border-[#d6e4e0] bg-white p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#b45309]">
              <FileWarning className="h-4 w-4" />
              <span>Technical Corrections (2026)</span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#476070]">
              Includes {stats?.corrections ?? 28} inline technical corrections referencing official
              Microsoft Learn documentation — covering Windows 11 vTPM vs physical TPM attestation,
              E5/Suite entitlements, and the August 2026 AZ-500 → SC-500 pathway update.
            </p>
            <Link
              to="/references"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#006958] hover:underline"
            >
              <span>Inspect all {stats?.corrections ?? 28} corrections &amp; {stats?.learnLinks ?? 79} docs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="rounded-2xl border border-[#d6e4e0] bg-white p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#132634]">
              <Terminal className="h-4 w-4 text-[#006958]" />
              <span>Zero Printed-Page Code Wrapping</span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#476070]">
              Every PowerShell script, Microsoft Graph SDK v2 command, KQL query, and OMA-URI path
              has been extracted into copy-ready code studios with horizontal scroll and optional
              wrapping so scripts run cleanly in your lab.
            </p>
            <Link
              to="/scripts"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#006958] hover:underline"
            >
              <span>Open Script &amp; KQL Vault</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
