import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface LastVisited {
  moduleId: string;
  sectionId: string;
  title: string;
  moduleCode: string;
  timestamp: number;
}

interface ProgressState {
  completedSections: string[];
  bookmarkedSections: string[];
  checkedItems: string[];
  evidenceNotes: Record<string, string>;
  sectionNotes: Record<string, string>;
  masteredQa: string[];
  lastVisited: LastVisited | null;
}

const STORAGE_KEY = 'intune-entra-workbook-progress-v1';

const defaultState: ProgressState = {
  completedSections: [],
  bookmarkedSections: [],
  checkedItems: [],
  evidenceNotes: {},
  sectionNotes: {},
  masteredQa: [],
  lastVisited: null,
};

function loadInitialState(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      completedSections: Array.isArray(parsed.completedSections) ? parsed.completedSections : [],
      bookmarkedSections: Array.isArray(parsed.bookmarkedSections) ? parsed.bookmarkedSections : [],
      checkedItems: Array.isArray(parsed.checkedItems) ? parsed.checkedItems : [],
      evidenceNotes: parsed.evidenceNotes && typeof parsed.evidenceNotes === 'object' ? parsed.evidenceNotes : {},
      sectionNotes: parsed.sectionNotes && typeof parsed.sectionNotes === 'object' ? parsed.sectionNotes : {},
      masteredQa: Array.isArray(parsed.masteredQa) ? parsed.masteredQa : [],
      lastVisited: parsed.lastVisited ?? null,
    };
  } catch {
    return defaultState;
  }
}

interface ProgressContextValue extends ProgressState {
  toggleSectionComplete: (sectionId: string) => void;
  markSectionComplete: (sectionId: string) => void;
  toggleBookmark: (sectionId: string) => void;
  toggleChecklistItem: (itemId: string) => void;
  setEvidenceNote: (itemId: string, note: string) => void;
  setSectionNote: (sectionId: string, note: string) => void;
  toggleMasteredQa: (qaId: string) => void;
  recordLastVisited: (info: Omit<LastVisited, 'timestamp'>) => void;
  resetAllProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ProgressState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const toggleSectionComplete = useCallback((sectionId: string) => {
    setState((prev) => {
      const exists = prev.completedSections.includes(sectionId);
      return {
        ...prev,
        completedSections: exists
          ? prev.completedSections.filter((id) => id !== sectionId)
          : [...prev.completedSections, sectionId],
      };
    });
  }, []);

  const markSectionComplete = useCallback((sectionId: string) => {
    setState((prev) => {
      if (prev.completedSections.includes(sectionId)) return prev;
      return {
        ...prev,
        completedSections: [...prev.completedSections, sectionId],
      };
    });
  }, []);

  const toggleBookmark = useCallback((sectionId: string) => {
    setState((prev) => {
      const exists = prev.bookmarkedSections.includes(sectionId);
      return {
        ...prev,
        bookmarkedSections: exists
          ? prev.bookmarkedSections.filter((id) => id !== sectionId)
          : [...prev.bookmarkedSections, sectionId],
      };
    });
  }, []);

  const toggleChecklistItem = useCallback((itemId: string) => {
    setState((prev) => {
      const exists = prev.checkedItems.includes(itemId);
      return {
        ...prev,
        checkedItems: exists
          ? prev.checkedItems.filter((id) => id !== itemId)
          : [...prev.checkedItems, itemId],
      };
    });
  }, []);

  const setEvidenceNote = useCallback((itemId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      evidenceNotes: { ...prev.evidenceNotes, [itemId]: note },
    }));
  }, []);

  const setSectionNote = useCallback((sectionId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      sectionNotes: { ...prev.sectionNotes, [sectionId]: note },
    }));
  }, []);

  const toggleMasteredQa = useCallback((qaId: string) => {
    setState((prev) => {
      const exists = prev.masteredQa.includes(qaId);
      return {
        ...prev,
        masteredQa: exists
          ? prev.masteredQa.filter((id) => id !== qaId)
          : [...prev.masteredQa, qaId],
      };
    });
  }, []);

  const recordLastVisited = useCallback((info: Omit<LastVisited, 'timestamp'>) => {
    setState((prev) => ({
      ...prev,
      lastVisited: { ...info, timestamp: Date.now() },
    }));
  }, []);

  const resetAllProgress = useCallback(() => {
    setState(defaultState);
  }, []);

  return (
    <ProgressContext.Provider
      value={{
        ...state,
        toggleSectionComplete,
        markSectionComplete,
        toggleBookmark,
        toggleChecklistItem,
        setEvidenceNote,
        setSectionNote,
        toggleMasteredQa,
        recordLastVisited,
        resetAllProgress,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}
