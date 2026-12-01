import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Layers,
  List,
  Search,
  Shuffle,
  ExternalLink,
} from 'lucide-react';
import { loadQaDeck } from '../lib/data';
import type { CourseManifest, QaEntry } from '../types/course';
import { useProgress } from '../context/ProgressContext';

interface QaPrepPageProps {
  manifest: CourseManifest | null;
}

export function QaPrepPage({ manifest }: QaPrepPageProps) {
  const { masteredQa, toggleMasteredQa } = useProgress();
  const [deck, setDeck] = useState<QaEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'flashcard' | 'list'>('flashcard');
  const [modFilter, setModFilter] = useState('all');
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [query, setQuery] = useState('');
  const [cardIdx, setCardIdx] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>({});
  const [shuffledIds, setShuffledIds] = useState<string[] | null>(null);

  useEffect(() => {
    loadQaDeck()
      .then((data) => setDeck(data))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let base = deck.filter((item) => {
      if (modFilter !== 'all' && item.moduleId !== modFilter) return false;
      if (onlyUnmastered && masteredQa.includes(item.id)) return false;
      if (q) {
        const hay = `${item.question} ${item.answer} ${item.sectionTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (shuffledIds) {
      const order = new Map(shuffledIds.map((id, i) => [id, i]));
      base = [...base].sort((a, b) => (order.get(a.id) ?? 9999) - (order.get(b.id) ?? 9999));
    }
    return base;
  }, [deck, modFilter, onlyUnmastered, query, masteredQa, shuffledIds]);

  useEffect(() => {
    setCardIdx(0);
    setShowAnswer(false);
  }, [modFilter, onlyUnmastered, query, shuffledIds]);

  const currentCard = filtered[cardIdx] ?? null;

  // Keyboard shortcuts in flashcard mode
  useEffect(() => {
    if (mode !== 'flashcard' || !currentCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setShowAnswer((v) => !v);
      } else if (e.key === 'ArrowRight') {
        setShowAnswer(false);
        setCardIdx((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setShowAnswer(false);
        setCardIdx((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === 'm') {
        toggleMasteredQa(currentCard.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, currentCard, filtered.length, toggleMasteredQa]);

  const handleShuffle = () => {
    const ids = deck.map((d) => d.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledIds(ids);
  };

  const masteredCount = deck.filter((d) => masteredQa.includes(d.id)).length;
  const pct = deck.length > 0 ? Math.round((masteredCount / deck.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="gloss-hero overflow-hidden rounded-2xl border border-[#274b60] p-6 sm:p-8 text-white">
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9de3cf]">
              <GraduationCap className="h-4 w-4" />
              <span>MD-102, SC-300 &amp; Enterprise Interview Prep</span>
            </div>
            <h1 className="mt-2 font-serif-editorial text-3xl sm:text-4xl font-semibold text-white">
              Exam &amp; Interview Q&amp;A Deck
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#cce4df]">
              Drill all {deck.length} architectural interview questions and certification scenarios
              across Modules 01–12 and the Grand Capstone. Use Focus Flashcard Mode or browse the
              full Q&amp;A directory.
            </p>
          </div>
          <div className="rounded-xl border border-[#27495d] bg-[#0e1e2a] px-4 py-3 text-right shrink-0">
            <div className="font-mono-tech text-2xl font-bold text-[#9de3cf]">
              {masteredCount} / {deck.length}
            </div>
            <div className="text-xs text-[#9cb8c7]">Mastered ({pct}%)</div>
            <div className="mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-[#223e50]">
              <div className="h-full rounded-full bg-[#38b89a]" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="glass-panel mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-[#d2e2dd] bg-[#f4f8f7] p-1">
            <button
              type="button"
              onClick={() => setMode('flashcard')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'flashcard'
                  ? 'bg-[#132634] text-white'
                  : 'text-[#445e6e] hover:text-[#132634]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Flashcard Focus</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'list' ? 'bg-[#132634] text-white' : 'text-[#445e6e] hover:text-[#132634]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>All Q&amp;A List</span>
            </button>
          </div>

          <select
            value={modFilter}
            onChange={(e) => setModFilter(e.target.value)}
            className="rounded-xl border border-[#d2e2dd] bg-[#f8fbfa] px-3 py-1.5 text-xs font-medium text-[#132634] focus:border-[#006958] focus:bg-white focus:outline-none"
          >
            <option value="all">All Modules ({deck.length})</option>
            {(manifest?.modules ?? [])
              .filter((m) => m.qaCount > 0)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  Module {m.code}: {m.title} ({m.qaCount})
                </option>
              ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#3b5565]">
            <input
              type="checkbox"
              checked={onlyUnmastered}
              onChange={(e) => setOnlyUnmastered(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#006958]"
            />
            <span>Needs Review Only</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#006958]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search questions..."
              className="w-44 rounded-xl border border-[#d2e2dd] bg-[#f8fbfa] py-1.5 pl-8 pr-3 text-xs text-[#132634] focus:border-[#006958] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d2e2dd] bg-white px-3 py-1.5 text-xs font-semibold text-[#1b3647] hover:border-[#006958] hover:text-[#006958]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Shuffle</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#5d7686]">Loading Q&amp;A Deck...</div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#d6e4e0] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#132634]">No questions match these filters.</p>
          {onlyUnmastered && (
            <p className="mt-1 text-xs text-[#006958]">
              Great job! You have mastered every question in this filter.
            </p>
          )}
        </div>
      ) : mode === 'flashcard' && currentCard ? (
        <div className="mt-6">
          <div className="glass-panel overflow-hidden rounded-2xl">
            {/* Card top metadata */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5efec] bg-[#f5faf8] px-6 py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#132634] px-2 py-0.5 font-mono-tech text-[10.5px] font-bold text-[#9de3cf]">
                  MOD {currentCard.moduleCode}
                </span>
                <span className="text-xs font-semibold text-[#006958]">
                  {currentCard.sectionCode ? `Lesson ${currentCard.sectionCode}` : ''} •{' '}
                  {currentCard.sectionTitle}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono-tech text-xs font-semibold text-[#556f7f]">
                  Card {cardIdx + 1} of {filtered.length}
                </span>
                <Link
                  to={`/course/${currentCard.moduleId}/${currentCard.sectionId}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#006958] hover:underline"
                >
                  <span>Source Lesson</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {/* Question Body */}
            <div className="p-6 sm:p-10">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#006958]">
                Question
              </div>
              <h2 className="mt-2 font-serif-editorial text-2xl sm:text-[27px] font-semibold leading-snug text-[#132634]">
                {currentCard.question}
              </h2>

              {/* Answer Panel */}
              <div className="mt-8">
                {!showAnswer ? (
                  <button
                    type="button"
                    onClick={() => setShowAnswer(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#bad5cd] bg-[#f6fbf9] px-6 py-8 text-sm font-semibold text-[#006958] transition-colors hover:border-[#006958] hover:bg-[#ebf6f2]"
                  >
                    <Eye className="h-4 w-4" />
                    <span>Reveal Model Answer (or press Space)</span>
                  </button>
                ) : (
                  <div className="rounded-xl border border-[#cce0da] bg-[#f4faf8] p-5 sm:p-6">
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-[#006958] px-2 py-0.5 font-mono-tech text-[10.5px] font-bold uppercase text-white">
                        Model Architectural Answer
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAnswer(false)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#4f6b7a] hover:text-[#132634]"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Hide</span>
                      </button>
                    </div>
                    <p className="mt-3 text-[15px] leading-[1.75] text-[#1a3140] whitespace-pre-line">
                      {currentCard.answer}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Card Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5efec] bg-[#fafcfb] px-6 py-4">
              <button
                type="button"
                disabled={cardIdx === 0}
                onClick={() => {
                  setShowAnswer(false);
                  setCardIdx((i) => Math.max(0, i - 1));
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfe0dc] bg-white px-4 py-2 text-xs font-semibold text-[#132634] hover:border-[#006958] disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={() => toggleMasteredQa(currentCard.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  masteredQa.includes(currentCard.id)
                    ? 'bg-[#006958] text-white'
                    : 'border border-[#cfe0dc] bg-white text-[#132634] hover:border-[#006958] hover:text-[#006958]'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {masteredQa.includes(currentCard.id) ? 'Mastered ✓' : 'Mark as Mastered (M)'}
                </span>
              </button>

              <button
                type="button"
                disabled={cardIdx >= filtered.length - 1}
                onClick={() => {
                  setShowAnswer(false);
                  setCardIdx((i) => Math.min(filtered.length - 1, i + 1));
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#132634] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e384b] disabled:opacity-40"
              >
                <span>Next Card</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="mt-3 text-center font-mono-tech text-[11px] text-[#647d8d]">
            Keyboard: Space = Reveal/Hide • ← / → = Prev/Next • M = Toggle Mastered
          </div>
        </div>
      ) : (
        /* List Browse Mode */
        <div className="mt-6 space-y-3">
          {filtered.map((item, idx) => {
            const open = Boolean(revealedMap[item.id]);
            const mastered = masteredQa.includes(item.id);
            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-xl border border-[#d4e3df] bg-white shadow-xs"
              >
                <div className="flex items-start justify-between gap-3 px-5 py-4">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedMap((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                    }
                    className="flex flex-1 items-start gap-3 text-left"
                  >
                    <span className="mt-0.5 rounded bg-[#132634] px-1.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#9de3cf]">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="text-[11px] font-semibold text-[#006958]">
                        Module {item.moduleCode} • {item.sectionCode} {item.sectionTitle}
                      </div>
                      <div className="mt-0.5 text-[15px] font-semibold text-[#132634]">
                        {item.question}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleMasteredQa(item.id)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      mastered
                        ? 'bg-[#e6f5ef] text-[#006958]'
                        : 'bg-[#f3f6f5] text-[#5c7686] hover:text-[#132634]'
                    }`}
                  >
                    {mastered ? 'Mastered' : 'Mark'}
                  </button>
                </div>
                {open && (
                  <div className="border-t border-[#e7f0ee] bg-[#f5faf8] px-5 py-4 text-sm leading-relaxed text-[#1f3647]">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
