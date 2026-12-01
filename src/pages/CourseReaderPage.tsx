import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookMarked,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Circle,
  FileText,
  List,
  NotebookPen,
  Sparkles,
  Terminal,
  Trophy,
  Wrench,
  PanelLeft,
  X,
  Maximize2,
  Minimize2,
  Type,
} from 'lucide-react';
import type { CourseManifest, ModuleData, SectionKind } from '../types/course';
import { loadModule, getSectionKindLabel } from '../lib/data';
import { useProgress } from '../context/ProgressContext';
import { BlockRenderer } from '../components/BlockRenderer';

interface CourseReaderPageProps {
  manifest: CourseManifest | null;
}

export function CourseReaderPage({ manifest }: CourseReaderPageProps) {
  const { moduleId = 'module-01', sectionId } = useParams();
  const navigate = useNavigate();
  const {
    completedSections,
    bookmarkedSections,
    toggleSectionComplete,
    markSectionComplete,
    toggleBookmark,
    sectionNotes,
    setSectionNote,
    recordLastVisited,
  } = useProgress();

  const [moduleData, setModuleData] = useState<ModuleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({
    [moduleId]: true,
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [textScale, setTextScale] = useState<'normal' | 'large'>('normal');
  const [sidebarTab, setSidebarTab] = useState<'all' | 'bookmarked'>('all');
  const [readProgress, setReadProgress] = useState(0);

  // Load module JSON
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setExpandedModules((prev) => ({ ...prev, [moduleId]: true }));

    loadModule(moduleId)
      .then((data) => {
        if (!cancelled) {
          setModuleData(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load module');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [moduleId]);

  const activeSection = useMemo(() => {
    if (!moduleData || moduleData.sections.length === 0) return null;
    if (sectionId) {
      const found = moduleData.sections.find((s) => s.id === sectionId);
      if (found) return found;
    }
    return moduleData.sections[0];
  }, [moduleData, sectionId]);

  // Scroll to top and record last visited when section changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    if (moduleData && activeSection) {
      recordLastVisited({
        moduleId: moduleData.id,
        sectionId: activeSection.id,
        title: activeSection.code ? `${activeSection.code}: ${activeSection.title}` : activeSection.title,
        moduleCode: moduleData.code,
      });
    }
  }, [moduleData, activeSection, recordLastVisited]);

  // Track vertical reading scroll progress
  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
      } else {
        setReadProgress(Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100))));
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeSection]);

  // Flat list of all (moduleId, sectionId, title, code) across course for Prev/Next
  const flatNav = useMemo(() => {
    const list: { moduleId: string; moduleCode: string; sectionId: string; title: string; code: string }[] = [];
    for (const m of manifest?.modules ?? []) {
      for (const s of m.sections) {
        list.push({
          moduleId: m.id,
          moduleCode: m.code,
          sectionId: s.id,
          title: s.title,
          code: s.code,
        });
      }
    }
    return list;
  }, [manifest]);

  const currentFlatIdx = useMemo(() => {
    if (!activeSection) return -1;
    return flatNav.findIndex((item) => item.sectionId === activeSection.id);
  }, [flatNav, activeSection]);

  const prevNav = currentFlatIdx > 0 ? flatNav[currentFlatIdx - 1] : null;
  const nextNav = currentFlatIdx >= 0 && currentFlatIdx + 1 < flatNav.length ? flatNav[currentFlatIdx + 1] : null;

  // On-page headings for right outline
  const headings = useMemo(() => {
    if (!activeSection) return [];
    return activeSection.blocks.filter(
      (b): b is Extract<typeof b, { type: 'heading' }> => b.type === 'heading'
    );
  }, [activeSection]);

  const sectionKindIcon = (kind: SectionKind) => {
    switch (kind) {
      case 'lab':
        return <Terminal className="h-3.5 w-3.5 shrink-0 text-[#006958]" />;
      case 'troubleshooting':
        return <Wrench className="h-3.5 w-3.5 shrink-0 text-[#b45309]" />;
      case 'checklist':
        return <CheckSquare className="h-3.5 w-3.5 shrink-0 text-[#006958]" />;
      case 'companion':
        return <BookMarked className="h-3.5 w-3.5 shrink-0 text-[#0f5b78]" />;
      case 'capstone-phase':
        return <Trophy className="h-3.5 w-3.5 shrink-0 text-[#006958]" />;
      default:
        return <FileText className="h-3.5 w-3.5 shrink-0 text-[#607a8a]" />;
    }
  };

  const isCompleted = activeSection ? completedSections.includes(activeSection.id) : false;
  const isBookmarked = activeSection ? bookmarkedSections.includes(activeSection.id) : false;
  const isFirstSectionOfModule = moduleData && activeSection && moduleData.sections[0]?.id === activeSection.id;

  const sidebarContent = (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-1 px-1 pb-1">
        <div className="text-[11px] font-bold uppercase tracking-[0.13em] text-[#587282]">
          Modules ({manifest?.modules.length ?? 13})
        </div>
        <div className="inline-flex rounded-lg border border-[#d6e4e0] bg-[#f4f8f7] p-0.5 text-[10.5px] font-semibold">
          <button
            type="button"
            onClick={() => setSidebarTab('all')}
            className={`rounded-md px-2 py-0.5 transition-colors ${
              sidebarTab === 'all' ? 'bg-white text-[#132634] shadow-2xs' : 'text-[#5c7686]'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setSidebarTab('bookmarked')}
            className={`rounded-md px-2 py-0.5 transition-colors ${
              sidebarTab === 'bookmarked'
                ? 'bg-white text-[#b45309] shadow-2xs'
                : 'text-[#5c7686]'
            }`}
          >
            Saved ({bookmarkedSections.length})
          </button>
        </div>
      </div>

      {sidebarTab === 'bookmarked' ? (
        bookmarkedSections.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#d2e2dd] bg-[#f8fbfa] px-3 py-6 text-center text-xs text-[#607a8a]">
            No bookmarked lessons yet. Click <strong>Bookmark</strong> on any section to pin it
            here.
          </div>
        ) : (
          <div className="space-y-1">
            {flatNav
              .filter((item) => bookmarkedSections.includes(item.sectionId))
              .map((item) => (
                <Link
                  key={item.sectionId}
                  to={`/course/${item.moduleId}/${item.sectionId}`}
                  onClick={() => setMobileNavOpen(false)}
                  className={`flex items-start gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                    activeSection?.id === item.sectionId
                      ? 'bg-[#132634] text-white'
                      : 'bg-[#fffdf6] text-[#22394a] hover:bg-[#fef6df]'
                  }`}
                >
                  <Bookmark className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-current text-[#d97706]" />
                  <div className="min-w-0">
                    <div className="font-mono-tech text-[10px] font-semibold text-[#006958]">
                      {item.moduleCode === 'CAPSTONE' ? 'CAPSTONE' : `MOD ${item.moduleCode}`}{' '}
                      {item.code}
                    </div>
                    <div className="line-clamp-2 font-medium">{item.title}</div>
                  </div>
                </Link>
              ))}
          </div>
        )
      ) : (
        (manifest?.modules ?? []).map((m) => {
        const isExpanded = Boolean(expandedModules[m.id]);
        const isCurrentMod = m.id === moduleId;
        const doneCount = m.sections.filter((s) => completedSections.includes(s.id)).length;

        return (
          <div key={m.id} className="rounded-xl border border-transparent">
            <button
              type="button"
              onClick={() =>
                setExpandedModules((prev) => ({ ...prev, [m.id]: !prev[m.id] }))
              }
              className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors ${
                isCurrentMod
                  ? 'bg-[#e7f3ef] text-[#00594a]'
                  : 'text-[#213847] hover:bg-[#f0f5f4]'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md px-1 font-mono-tech text-[10px] font-bold ${
                    isCurrentMod
                      ? 'bg-[#006958] text-white'
                      : m.isCapstone
                        ? 'bg-[#132634] text-[#9de3cf]'
                        : 'bg-[#e2ece9] text-[#284454]'
                  }`}
                >
                  {m.isCapstone ? 'CAP' : m.code}
                </span>
                <span className="truncate text-[12.5px] font-semibold">{m.title}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-mono-tech text-[10px] text-[#607a8a]">
                  {doneCount}/{m.sections.length}
                </span>
                {isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5 text-[#5b7585]" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-[#5b7585]" />
                )}
              </div>
            </button>

            {isExpanded && (
              <div className="mt-1 ml-3 space-y-0.5 border-l border-[#d7e5e1] pl-2.5 pb-1">
                {m.sections.map((sec) => {
                  const active = activeSection?.id === sec.id;
                  const done = completedSections.includes(sec.id);
                  return (
                    <Link
                      key={sec.id}
                      to={`/course/${m.id}/${sec.id}`}
                      onClick={() => setMobileNavOpen(false)}
                      className={`flex items-start gap-2 rounded-lg px-2 py-1.5 text-[12px] leading-snug transition-colors ${
                        active
                          ? 'bg-[#132634] font-medium text-white'
                          : 'text-[#395363] hover:bg-[#eef5f3] hover:text-[#132634]'
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">
                        {done ? (
                          <CheckCircle2
                            className={`h-3.5 w-3.5 ${active ? 'text-[#8ad9c5]' : 'text-[#006958]'}`}
                          />
                        ) : (
                          sectionKindIcon(sec.kind)
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        {sec.code && sec.kind !== 'checklist' && sec.kind !== 'companion' && (
                          <span
                            className={`mr-1 font-mono-tech text-[10.5px] font-semibold ${
                              active ? 'text-[#9de3cf]' : 'text-[#006958]'
                            }`}
                          >
                            {sec.code}
                          </span>
                        )}
                        <span>{sec.title}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })
      )}
    </div>
  );

  return (
    <div className="relative mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      {/* Live Reading Progress Bar */}
      <div className="fixed left-0 top-[60px] z-30 h-[3px] w-full bg-transparent">
        <div
          className="h-full bg-gradient-to-r from-[#008570] via-[#14b89c] to-[#38bdf8] shadow-[0_0_10px_rgba(20,184,156,0.65)] transition-[width] duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>
      {/* Mobile Sidebar Toggle Bar */}
      <div className="mb-4 flex items-center justify-between lg:hidden">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-[#cfe0dc] bg-white px-3 py-2 text-xs font-semibold text-[#132634] shadow-xs"
        >
          <PanelLeft className="h-4 w-4 text-[#006958]" />
          <span>Curriculum Navigator</span>
        </button>
        {moduleData && (
          <span className="font-mono-tech text-xs font-semibold text-[#006958]">
            {moduleData.isCapstone ? 'CAPSTONE' : `MOD ${moduleData.code}`} • p.
            {activeSection?.startPage}
          </span>
        )}
      </div>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#0d1c27]/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="h-full w-80 max-w-[85vw] overflow-y-auto bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#e4efec] pb-3">
              <span className="font-serif-editorial text-base font-semibold text-[#132634]">
                Workbook Modules
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1.5 text-[#536c7c] hover:bg-[#f1f6f5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Sidebar: Curriculum Tree */}
        {!focusMode && (
          <aside className="hidden lg:block lg:col-span-3">
            <div className="glass-panel sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl p-3.5">
              {sidebarContent}
            </div>
          </aside>
        )}

        {/* Center Main Reading & Lab Surface */}
        <main className={`min-w-0 ${focusMode ? 'lg:col-span-10 lg:col-start-2' : 'lg:col-span-6'}`}>
          {loading && (
            <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[#5c7585]">
              Loading module workbook content...
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
              {error}
            </div>
          )}

          {!loading && !error && moduleData && activeSection && (
            <article className="glass-panel overflow-hidden rounded-2xl">
              {/* Top Section Meta Header */}
              <div className="border-b border-[#ddebe7] bg-gradient-to-b from-white/85 to-[#f3faf8]/75 px-6 py-5 sm:px-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Link
                      to="/"
                      className="font-medium text-[#526c7c] hover:text-[#006958] hover:underline"
                    >
                      Curriculum
                    </Link>
                    <span className="text-[#9eb4c1]">/</span>
                    <span className="font-mono-tech font-semibold text-[#006958]">
                      {moduleData.isCapstone ? 'GRAND CAPSTONE' : `MODULE ${moduleData.code}`}
                    </span>
                    <span className="rounded-full bg-[#e8f3ef] px-2.5 py-0.5 text-[11px] font-semibold text-[#005f50]">
                      {getSectionKindLabel(activeSection.kind)}
                    </span>
                    {activeSection.isIntuneSuite && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#132634] px-2.5 py-0.5 text-[11px] font-semibold text-[#9de3cf]">
                        <Sparkles className="h-3 w-3" />
                        Intune Suite
                      </span>
                    )}
                  </div>
                  <span className="font-mono-tech text-[11px] text-[#5d7787]">
                    Workbook pp. {activeSection.startPage}
                    {activeSection.endPage > activeSection.startPage
                      ? `–${activeSection.endPage}`
                      : ''}
                  </span>
                </div>

                <h1 className="mt-3 font-serif-editorial text-2xl sm:text-3xl font-semibold leading-tight text-[#132634]">
                  {activeSection.code &&
                  activeSection.kind !== 'checklist' &&
                  activeSection.kind !== 'companion' ? (
                    <>
                      <span className="mr-2 font-mono-tech text-lg font-semibold text-[#006958]">
                        {activeSection.code}
                      </span>
                      {activeSection.title}
                    </>
                  ) : (
                    activeSection.title
                  )}
                </h1>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleSectionComplete(activeSection.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isCompleted
                        ? 'bg-[#006958] text-white'
                        : 'border border-[#c9dcd6] bg-white text-[#1b3647] hover:border-[#006958] hover:text-[#006958]'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Circle className="h-3.5 w-3.5" />
                    )}
                    <span>{isCompleted ? 'Completed' : 'Mark Section Complete'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleBookmark(activeSection.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isBookmarked
                        ? 'border-[#d97706] bg-[#fffbeb] text-[#b45309]'
                        : 'border-[#c9dcd6] bg-white text-[#3d5666] hover:border-[#006958]'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                    <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                  </button>

                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTextScale((s) => (s === 'normal' ? 'large' : 'normal'))}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        textScale === 'large'
                          ? 'border-[#006958] bg-[#e8f3ef] text-[#006958]'
                          : 'border-[#c9dcd6] bg-white text-[#3d5666] hover:border-[#006958]'
                      }`}
                      title="Toggle larger reading typography"
                    >
                      <Type className="h-3.5 w-3.5" />
                      <span>{textScale === 'large' ? 'A+' : 'A'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFocusMode((f) => !f)}
                      className={`hidden lg:inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        focusMode
                          ? 'border-[#132634] bg-[#132634] text-white'
                          : 'border-[#c9dcd6] bg-white text-[#3d5666] hover:border-[#006958]'
                      }`}
                      title="Toggle distraction-free wide Focus Mode"
                    >
                      {focusMode ? (
                        <Minimize2 className="h-3.5 w-3.5" />
                      ) : (
                        <Maximize2 className="h-3.5 w-3.5" />
                      )}
                      <span>{focusMode ? 'Exit Focus' : 'Focus Mode'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Module Overview / Blueprint Banner (shown on first section of module or Capstone) */}
              {isFirstSectionOfModule &&
                (() => {
                  const cleanIntro = moduleData.introBlocks.filter((b) => {
                    if (
                      b.type === 'kicker' &&
                      (b.text.startsWith('MODULE ') || b.text === 'LESSONS IN THIS MODULE')
                    ) {
                      return false;
                    }
                    if (
                      b.type === 'heading' &&
                      b.text.toLowerCase() === moduleData.title.toLowerCase()
                    ) {
                      return false;
                    }
                    if (b.type === 'paragraph') {
                      const t = b.text.trim();
                      if (/^MODULE\s+\d+$/i.test(t)) return false;
                      // Skip concatenated PDF lesson list paragraph (already shown in left sidebar)
                      if (/^\d+\.\d+\s+.+\d+\.\d+\s+/.test(t)) return false;
                    }
                    return true;
                  });
                  if (cleanIntro.length === 0) return null;
                  return (
                    <div className="border-b border-[#e5efec] bg-[#f4f9f7] px-6 py-5 sm:px-8">
                      <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#006958]">
                        {moduleData.isCapstone
                          ? 'Enterprise Architecture Blueprint'
                          : `Module ${moduleData.code} Overview`}
                      </div>
                      <BlockRenderer blocks={cleanIntro} />
                    </div>
                  );
                })()}

              {/* Section Body Blocks */}
              <div
                className={`px-6 py-6 sm:px-8 ${
                  textScale === 'large' ? '[&_p]:text-[16.5px] [&_li]:text-[16px]' : ''
                }`}
              >
                <BlockRenderer blocks={activeSection.blocks} />
              </div>

              {/* Bottom Prev / Next Footer */}
              <div className="border-t border-[#e4efec] bg-[#fafcfb] px-6 py-5 rounded-b-2xl sm:px-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  {prevNav ? (
                    <Link
                      to={`/course/${prevNav.moduleId}/${prevNav.sectionId}`}
                      className="flex items-center gap-2.5 rounded-xl border border-[#d2e2dd] bg-white px-4 py-2.5 text-left transition-colors hover:border-[#006958]"
                    >
                      <ArrowLeft className="h-4 w-4 shrink-0 text-[#006958]" />
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#627b8b]">
                          Previous
                        </div>
                        <div className="max-w-[200px] truncate text-xs font-semibold text-[#132634]">
                          {prevNav.code ? `${prevNav.code} ` : ''}
                          {prevNav.title}
                        </div>
                      </div>
                    </Link>
                  ) : (
                    <div />
                  )}

                  {nextNav && (
                    <button
                      type="button"
                      onClick={() => {
                        markSectionComplete(activeSection.id);
                        navigate(`/course/${nextNav.moduleId}/${nextNav.sectionId}`);
                      }}
                      className="flex items-center justify-end gap-2.5 rounded-xl bg-[#006958] px-4 py-2.5 text-right text-white shadow-xs transition-colors hover:bg-[#005547]"
                    >
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#a9e4d3]">
                          Complete &amp; Next
                        </div>
                        <div className="max-w-[220px] truncate text-xs font-semibold text-white">
                          {nextNav.code ? `${nextNav.code} ` : ''}
                          {nextNav.title}
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#a9e4d3]" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          )}
        </main>

        {/* Right Sidebar: On-Page Outline & Lab Notes */}
        {!focusMode && (
          <aside className="lg:col-span-3">
            <div className="sticky top-20 space-y-4">
            {/* On-page outline */}
            {headings.length > 0 && (
              <div className="glass-panel rounded-2xl p-4">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.13em] text-[#006958]">
                  <List className="h-3.5 w-3.5" />
                  <span>On This Page</span>
                </div>
                <nav className="mt-3 max-h-[40vh] space-y-1.5 overflow-y-auto pr-1">
                  {headings.map((h, i) => (
                    <a
                      key={`${h.id}-${i}`}
                      href={`#${h.id}`}
                      className={`block text-xs leading-snug text-[#405b6b] transition-colors hover:text-[#006958] ${
                        h.level === 3 ? 'pl-3 text-[#5b7484]' : 'font-medium'
                      }`}
                    >
                      {h.text}
                    </a>
                  ))}
                </nav>
              </div>
            )}

            {/* Personal Lab Scratchpad */}
            {activeSection && (
              <div className="glass-panel rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.13em] text-[#132634]">
                    <NotebookPen className="h-3.5 w-3.5 text-[#006958]" />
                    <span>Pilot Lab Scratchpad</span>
                  </div>
                  <span className="text-[10px] font-medium text-[#6c8594]">Auto-saved</span>
                </div>
                <p className="mt-1 text-[11.5px] text-[#5c7585]">
                  Capture tenant IDs, test UPNs, device IDs, or diagnostic error codes for this
                  section.
                </p>
                <textarea
                  value={sectionNotes[activeSection.id] ?? ''}
                  onChange={(e) => setSectionNote(activeSection.id, e.target.value)}
                  rows={5}
                  placeholder="e.g. Tenant: contosolab.onmicrosoft.com&#10;DC01 IP: 192.168.50.10&#10;Verified CA sign-in correlation ID..."
                  className="mt-2.5 w-full rounded-xl border border-[#d3e2dd] bg-[#f8fbfa] p-2.5 font-mono-tech text-[11.5px] leading-relaxed text-[#132634] placeholder:text-[#899fae] focus:border-[#006958] focus:bg-white focus:outline-none"
                />
              </div>
            )}
          </div>
        </aside>
        )}
      </div>
    </div>
  );
}
