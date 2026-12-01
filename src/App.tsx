import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { ProgressProvider } from './context/ProgressContext';
import { loadManifest } from './lib/data';
import type { CourseManifest } from './types/course';
import { TopNav } from './components/TopNav';
import { SearchModal } from './components/SearchModal';
import { HomePage } from './pages/HomePage';
import { CourseReaderPage } from './pages/CourseReaderPage';
import { ScriptsVaultPage } from './pages/ScriptsVaultPage';
import { ChecklistsPage } from './pages/ChecklistsPage';
import { QaPrepPage } from './pages/QaPrepPage';
import { ReferencesPage } from './pages/ReferencesPage';

function AppShell() {
  const [manifest, setManifest] = useState<CourseManifest | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    loadManifest()
      .then((m) => setManifest(m))
      .catch(() => {
        // Handled per page
      });
  }, []);

  // Global Ctrl+K / Cmd+K search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="flex min-h-screen flex-col text-[#132634]">
      <TopNav manifest={manifest} onOpenSearch={() => setSearchOpen(true)} />

      <div className="flex-1">
        <Routes>
          <Route
            path="/"
            element={<HomePage manifest={manifest} onOpenSearch={() => setSearchOpen(true)} />}
          />
          <Route path="/course/:moduleId" element={<CourseReaderPage manifest={manifest} />} />
          <Route
            path="/course/:moduleId/:sectionId"
            element={<CourseReaderPage manifest={manifest} />}
          />
          <Route path="/scripts" element={<ScriptsVaultPage manifest={manifest} />} />
          <Route path="/checklists" element={<ChecklistsPage manifest={manifest} />} />
          <Route path="/qa" element={<QaPrepPage manifest={manifest} />} />
          <Route path="/references" element={<ReferencesPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <footer className="glass-nav mt-8 border-t border-white/80 py-6 text-xs text-[#4f6979]">
        <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-medium text-[#132634]">
            <span>INTUNE / ENTRA ID</span>
            <span className="text-[#9cb4c2]">•</span>
            <span className="text-[#006958]">COMPLETE TECHNICAL STUDY GUIDE &amp; LAB WORKBOOK</span>
          </div>
          <div>Annotated Course Edition • 30 November 2026 • 278 Pages • 12 Modules + Capstone</div>
        </div>
      </footer>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ProgressProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </ProgressProvider>
  );
}
