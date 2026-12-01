import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  CheckSquare,
  Code2,
  GraduationCap,
  Search,
  ShieldCheck,
  FileWarning,
  Menu,
  X,
  Compass,
} from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import type { CourseManifest } from '../types/course';

interface TopNavProps {
  manifest: CourseManifest | null;
  onOpenSearch: () => void;
}

export function TopNav({ manifest, onOpenSearch }: TopNavProps) {
  const location = useLocation();
  const { completedSections, checkedItems } = useProgress();
  const [mobileOpen, setMobileOpen] = useState(false);

  const totalSections = manifest?.stats.sections ?? 141;
  const totalChecklists = manifest?.stats.checklists ?? 98;
  const pct = totalSections > 0 ? Math.round((completedSections.length / totalSections) * 100) : 0;

  const navItems = [
    { to: '/', label: 'Curriculum', icon: Compass, match: (p: string) => p === '/' },
    {
      to: '/course/module-01',
      label: 'Workbook Reader',
      icon: BookOpen,
      match: (p: string) => p.startsWith('/course'),
    },
    {
      to: '/checklists',
      label: 'Lab Checklists',
      icon: CheckSquare,
      badge: `${checkedItems.length}/${totalChecklists}`,
      match: (p: string) => p === '/checklists',
    },
    {
      to: '/scripts',
      label: 'Script Vault',
      icon: Code2,
      match: (p: string) => p === '/scripts',
    },
    {
      to: '/qa',
      label: 'Exam Q&A',
      icon: GraduationCap,
      match: (p: string) => p === '/qa',
    },
    {
      to: '/references',
      label: 'Corrections & Docs',
      icon: FileWarning,
      match: (p: string) => p === '/references',
    },
  ];

  return (
    <header className="glass-nav sticky top-0 z-40 border-b border-white/75">
      <div className="mx-auto flex h-15 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0e2230] via-[#153447] to-[#006958] text-[#9de3cf] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_18px_-8px_rgba(0,105,88,0.65)] transition-transform group-hover:scale-105">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="font-serif-editorial text-[15px] font-semibold tracking-tight text-[#132634]">
              Intune &amp; Entra ID
            </div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.11em] text-[#006958]">
              Technical Study Guide
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden xl:flex items-center gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.match(location.pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  active
                    ? 'bg-[#e8f3ef] text-[#006958]'
                    : 'text-[#395060] hover:bg-[#f2f6f5] hover:text-[#132634]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      active ? 'bg-[#006958] text-white' : 'bg-[#e8f0ee] text-[#395060]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#d1dfdb] bg-[#f5f8f7] px-3 py-1.5 text-[12.5px] text-[#4a6272] transition-colors hover:border-[#006958]/40 hover:bg-white hover:text-[#132634]"
            aria-label="Search entire workbook"
          >
            <Search className="h-3.5 w-3.5 shrink-0 text-[#006958]" />
            <span className="hidden sm:inline">Search workbook...</span>
            <kbd className="hidden md:inline-flex items-center rounded border border-[#cddbd7] bg-white px-1.5 py-0.5 font-mono-tech text-[10px] font-medium text-[#526978]">
              ⌘K
            </kbd>
          </button>

          <Link
            to="/checklists"
            className="hidden sm:flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#d9e5e1] bg-[#fafcfb] px-2.5 py-1.5 text-xs font-medium text-[#132634] hover:border-[#006958]/40"
            title="Overall course completion"
          >
            <div className="h-2 w-12 overflow-hidden rounded-full bg-[#e2ece9]">
              <div
                className="h-full rounded-full bg-[#006958] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="font-mono-tech text-[11px] font-semibold text-[#006958]">{pct}%</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex xl:hidden items-center justify-center rounded-lg border border-[#d1dfdb] p-2 text-[#132634] hover:bg-[#f2f6f5]"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Dropdown */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#d9e5e1] bg-white px-4 py-3 shadow-lg">
          <div className="grid grid-cols-2 gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.match(location.pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                    active ? 'bg-[#e8f3ef] text-[#006958]' : 'text-[#395060] hover:bg-[#f2f6f5]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
