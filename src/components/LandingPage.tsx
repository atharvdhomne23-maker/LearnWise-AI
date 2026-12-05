import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useState } from 'react';
import { useUiTheme } from '../context/UiThemeContext';
import type { PublicConceptCard, SessionHistoryEntry } from '../types/client';
import { ConceptFoldersGrid, type FolderTargetAction } from './TactileVisuals';

interface LandingPageProps {
  conceptCards: PublicConceptCard[];
  selectedCardId: string;
  history: SessionHistoryEntry[];
  onSelectCard: (cardId: string) => void;
  onStartLearning: (initialTab?: 'notes' | 'problem' | 'coding', overrideCardId?: string) => void;
  onOpenLearningOs: () => void;
  onOpenAnalytics: () => void;
  onOpenTech: () => void;
  isCreatingSession: boolean;
}

const MINI_TRACE_STEPS = [
  { idx: 3, val: 22, range: 'low = 0, high = 7', note: 'mid = 3 (22 < 29) -> discard left half.' },
  { idx: 5, val: 36, range: 'low = 4, high = 7', note: 'mid = 5 (36 > 29) -> discard right half.' },
  { idx: 4, val: 29, range: 'low = 4, high = 4', note: 'mid = 4 (29 === 29) -> found target!' },
];

export function LandingPage({
  conceptCards,
  selectedCardId,
  history,
  onSelectCard,
  onStartLearning,
  onOpenLearningOs,
  onOpenAnalytics,
  onOpenTech,
  isCreatingSession,
}: LandingPageProps) {
  const { themeId, isDark } = useUiTheme();
  const [traceIdx, setTraceIdx] = useState(0);
  const [showSampleHint, setShowSampleHint] = useState(false);

  const conceptCard =
    conceptCards.find((c) => c.id === selectedCardId) ?? conceptCards[0] ?? null;

  const shortTopic = conceptCard?.title.split(':')[0] ?? 'Binary Search';
  const checkpoints = conceptCard?.evaluationCheckpoints ?? [];
  const currentTrace = MINI_TRACE_STEPS[traceIdx];

  const handleFolderSelect = (action: FolderTargetAction) => {
    if (action === 'evaluation') {
      onOpenTech();
    } else {
      onStartLearning(action, conceptCard?.id);
    }
  };

  const completedCount = history.filter((h) => h.status === 'COMPLETED').length;
  const latestRun = history[0] ?? null;

  const primaryCtaClass = isDark
    ? 'bg-violet-600 text-white hover:bg-violet-500 shadow-sm'
    : themeId === 'editorial'
      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-700 hover:to-indigo-700 shadow-sm'
      : 'bg-[#F97316] text-white hover:bg-orange-600 shadow-sm';

  const secondaryCtaClass = isDark
    ? 'border-white/15 bg-white/[0.06] text-white hover:bg-white/10'
    : 'border-stone-200 bg-white text-stone-900 hover:bg-stone-50 shadow-xs';

  const cardSurface = isDark
    ? 'border-white/12 bg-[#141221] shadow-xl'
    : 'border-indigo-950/10 bg-white shadow-lg shadow-indigo-950/5';

  return (
    <main className="overflow-x-hidden">
      {/* Showcase Hero Section inspired by crisp grid + pastel aurora + 3-card interactive trio */}
      <section className={`relative border-b ${isDark ? 'border-white/10' : 'border-indigo-950/10 bg-hero-aurora'}`}>
        <div className="mx-auto max-w-[1320px] px-4 pt-10 pb-12 sm:px-6 lg:px-8 lg:pt-14 lg:pb-16">
          {/* Interactive Announcement Bar */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onOpenLearningOs}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                isDark
                  ? 'border-violet-400/30 bg-violet-600/15 text-violet-200 hover:bg-violet-600/25'
                  : themeId === 'editorial'
                    ? 'border-amber-300 bg-[#FEF08A] text-stone-950 hover:bg-amber-200'
                    : 'border-orange-300 bg-orange-100 text-stone-950 hover:bg-orange-200'
              }`}
            >
              <span>Interactive Learning OS & 5 Socratic Topics live</span>
              <span className="font-bold">Explore OS →</span>
            </button>
          </div>

          {/* Centered Hero Display Headline */}
          <div className="mx-auto mt-6 max-w-3xl text-center">
            <h1
              className={`font-display text-4xl font-bold tracking-tight leading-[1.08] sm:text-5xl lg:text-[3.5rem] text-balance ${
                isDark ? 'text-white' : 'text-stone-950'
              }`}
            >
              Understand Why, Reason Deeply with AI
            </h1>
            <p
              className={`mx-auto mt-4 max-w-xl text-sm leading-relaxed sm:text-base ${
                isDark ? 'text-slate-300' : 'text-stone-600'
              }`}
            >
              Master algorithms and Operating Systems with Socratic AI feedback that pinpoints
              misconceptions, guides step-by-step reasoning, and tracks every checkpoint—without
              spoiling the answer.
            </p>

            {/* Two Primary Hero Actions — Website Focused (No App Download) */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenLearningOs}
                className={`inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${secondaryCtaClass}`}
              >
                <Cpu className="h-4 w-4" />
                <span>Explore Learning OS</span>
              </button>

              <button
                type="button"
                disabled={isCreatingSession}
                onClick={() => onStartLearning('notes', conceptCard?.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap ${primaryCtaClass}`}
              >
                <span>{isCreatingSession ? 'Starting Session...' : 'Start Learning'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Three Layered Interactive Product Showcase Cards */}
          <div className="relative mt-11 grid grid-cols-1 items-center gap-5 lg:grid-cols-12 lg:gap-4">
            {/* Left Tilted Card: Interactive Trace & Hint Preview */}
            <div
              className={`rounded-3xl border p-5 transition-transform duration-200 lg:col-span-4 lg:-rotate-3 lg:hover:rotate-0 ${cardSurface}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                  Step through what happens next
                </h2>
                <button
                  type="button"
                  aria-label="Reset home trace preview"
                  onClick={() => setTraceIdx(0)}
                  className={`rounded-lg p-1.5 ${isDark ? 'text-slate-400 hover:bg-white/10' : 'text-stone-500 hover:bg-stone-100'}`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Interactive Mini Array Trace */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                {MINI_TRACE_STEPS.map((st, idx) => (
                  <button
                    key={st.idx}
                    type="button"
                    onClick={() => setTraceIdx(idx)}
                    className={`rounded-2xl border p-2.5 text-center font-mono transition-colors ${
                      idx === traceIdx
                        ? isDark
                          ? 'border-violet-400 bg-violet-600/25 text-white'
                          : 'border-violet-600 bg-violet-50 text-violet-950'
                        : isDark
                          ? 'border-white/10 bg-[#0D0C17] text-slate-400'
                          : 'border-stone-200 bg-stone-50 text-stone-600'
                    }`}
                  >
                    <div className="text-[10px]">mid={st.idx}</div>
                    <div className="mt-0.5 text-sm font-bold tabular-nums">{st.val}</div>
                  </button>
                ))}
              </div>

              <div className={`mt-3 rounded-2xl border px-3.5 py-2.5 text-xs ${isDark ? 'border-white/10 bg-[#0D0C17] text-slate-300' : 'border-stone-200 bg-stone-50 text-stone-700'}`}>
                <div className="font-mono text-[11px] font-semibold text-violet-600 dark:text-violet-300">
                  {currentTrace.range}
                </div>
                <p className="mt-1">{currentTrace.note}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTraceIdx((i) => (i + 1) % MINI_TRACE_STEPS.length)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${primaryCtaClass}`}
                >
                  <Play className="h-3 w-3" />
                  <span>Next Step</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSampleHint((s) => !s)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${secondaryCtaClass}`}
                >
                  {showSampleHint ? 'Hide Hint 1' : 'Preview Hint 1'}
                </button>
              </div>

              {showSampleHint && (
                <p className={`mt-3 rounded-xl border px-3 py-2 text-xs ${isDark ? 'border-amber-400/30 bg-amber-500/10 text-amber-100' : 'border-amber-300 bg-[#FEF08A]/70 text-stone-900'}`}>
                  Socratic Hint: Compare the middle index first—because the array is sorted, any larger target eliminates the left half.
                </p>
              )}
            </div>

            {/* Center Focal Interactive Card: Active Track + Topic Selector + Launch */}
            <div
              className={`relative z-10 rounded-[28px] border-2 p-6 lg:col-span-4 ${
                isDark
                  ? 'border-violet-400/40 bg-[#181529] shadow-2xl'
                  : 'border-stone-900/15 bg-white shadow-xl'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                    Active Workspace
                  </div>
                  <div className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    LearnWise Companion
                  </div>
                </div>
                <div className="font-mono text-xs font-bold tabular-nums text-violet-600 dark:text-violet-300">
                  {history.length} Runs · {completedCount} Won
                </div>
              </div>

              {/* Interactive Topic Pills */}
              <div
                role="group"
                aria-label="Select Concept Card Topic"
                className="mt-4 flex flex-wrap gap-1.5"
              >
                {conceptCards.map((card) => {
                  const active = card.id === (conceptCard?.id ?? selectedCardId);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectCard(card.id)}
                      className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? primaryCtaClass
                          : isDark
                            ? 'bg-white/[0.06] text-slate-300 hover:bg-white/10'
                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                      }`}
                    >
                      {card.title.split(':')[0]}
                    </button>
                  );
                })}
              </div>

              {/* Daily Socratic Challenge Box */}
              <div
                className={`mt-4 rounded-2xl border p-4 ${
                  isDark
                    ? 'border-violet-500/30 bg-gradient-to-br from-violet-950/60 to-[#121020]'
                    : 'border-violet-200 bg-gradient-to-br from-violet-50/80 via-white to-indigo-50/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    Today's Socratic Challenge
                  </span>
                  <span className={`font-mono text-[11px] tabular-nums ${isDark ? 'text-violet-300' : 'text-violet-700'}`}>
                    {checkpoints.length || 5} Checkpoints
                  </span>
                </div>

                <div className={`mt-1.5 text-xs font-semibold ${isDark ? 'text-violet-200' : 'text-violet-900'}`}>
                  {conceptCard?.title ?? 'Binary Search: Divide-and-Conquer'}
                </div>

                <p className={`mt-1.5 text-xs leading-relaxed line-clamp-2 ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
                  {conceptCard?.learningObjective ??
                    'Explain preconditions, midpoint step logic, and termination across 3 guided turns.'}
                </p>

                <button
                  type="button"
                  disabled={isCreatingSession}
                  onClick={() => onStartLearning('notes', conceptCard?.id)}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-60 ${primaryCtaClass}`}
                >
                  <span>{isCreatingSession ? 'Launching Study Hub...' : `Continue ${shortTopic}`}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs">
                <span className={isDark ? 'text-slate-400' : 'text-stone-600'}>
                  Max 3 turns · 2 hints · Neutral clarify
                </span>
                <button
                  type="button"
                  onClick={onOpenAnalytics}
                  className={`font-semibold hover:underline ${isDark ? 'text-violet-300' : 'text-violet-700'}`}
                >
                  Analytics →
                </button>
              </div>
            </div>

            {/* Right Tilted Card: Analytics & History Snapshot */}
            <div
              className={`rounded-3xl border p-5 transition-transform duration-200 lg:col-span-4 lg:rotate-3 lg:hover:rotate-0 ${cardSurface}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                  This Session
                </h2>
                <BarChart3 className={`h-4 w-4 ${isDark ? 'text-violet-300' : 'text-violet-600'}`} />
              </div>

              <div className="mt-2 flex items-baseline gap-2">
                <span className={`font-mono text-2xl font-bold tabular-nums ${isDark ? 'text-white' : 'text-stone-950'}`}>
                  {history.length > 0 ? `${completedCount}/${history.length}` : '0/5'}
                </span>
                <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                  {history.length > 0 ? 'runs mastered in history' : 'checkpoints ready to prove'}
                </span>
              </div>

              {/* Dynamic Bar Snapshot */}
              <div className="mt-4 grid grid-cols-5 items-end gap-2 h-24 pt-2">
                {(checkpoints.length > 0 ? checkpoints.slice(0, 5) : MINI_TRACE_STEPS).map((item, idx) => {
                  const cpLabel = 'label' in item ? item.label : `Step ${idx + 1}`;
                  const proven = latestRun?.checkpointsDemonstrated.includes(cpLabel) ?? false;
                  const barHeights = ['h-12', 'h-16', 'h-20', 'h-14', 'h-18'];
                  return (
                    <div key={idx} className="flex flex-col items-center gap-1">
                      <div
                        className={`w-full rounded-t-xl transition-colors ${
                          proven
                            ? 'h-20 bg-emerald-500'
                            : `${barHeights[idx % barHeights.length]} ${isDark ? 'bg-violet-500/40' : 'bg-violet-200'}`
                        }`}
                      />
                      <span className="font-mono text-[10px] opacity-75">C{idx + 1}</span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs border-stone-200/70 dark:border-white/10">
                <span className={isDark ? 'text-slate-400' : 'text-stone-600'}>
                  {latestRun ? `Latest: ${latestRun.status}` : 'Ready to record runs'}
                </span>
                <button
                  type="button"
                  onClick={onOpenAnalytics}
                  className={`inline-flex items-center gap-1 font-semibold ${isDark ? 'text-violet-300' : 'text-violet-700'}`}
                >
                  <span>History</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Below Hero: Differentiated Interactive Pages + Tactile Concept Card Folders */}
      <section className="mx-auto max-w-[1320px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className={`font-display text-xl font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Dedicated Learning Modules
            </h2>
            <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Jump straight into Socratic Study Hub, Interactive Learning OS, History Analytics, or Tech Scenarios
            </p>
          </div>
          <span className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
            Click any module or folder to open
          </span>
        </div>

        {/* Differentiated Page Cards */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onStartLearning('notes', conceptCard?.id)}
            className={`group rounded-2xl border p-5 text-left transition-transform hover:-translate-y-0.5 ${cardSurface}`}
          >
            <div className="flex items-center justify-between">
              <BookOpen className="h-5 w-5 text-violet-600 dark:text-violet-300" />
              <ArrowRight className="h-4 w-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <h3 className={`mt-3 font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Study Hub
            </h3>
            <p className={`mt-1 text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              3-turn Socratic tutor, progressive hints, concept notes, visualizers, and Web Worker code sandbox.
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenLearningOs}
            className={`group rounded-2xl border p-5 text-left transition-transform hover:-translate-y-0.5 ${cardSurface}`}
          >
            <div className="flex items-center justify-between">
              <Cpu className="h-5 w-5 text-blue-600 dark:text-blue-300" />
              <ArrowRight className="h-4 w-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <h3 className={`mt-3 font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Learning OS
            </h3>
            <p className={`mt-1 text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Interactive CPU scheduling Gantt charts, LRU/FIFO paging simulator, PCB state machine, and console.
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenAnalytics}
            className={`group rounded-2xl border p-5 text-left transition-transform hover:-translate-y-0.5 ${cardSurface}`}
          >
            <div className="flex items-center justify-between">
              <BarChart3 className="h-5 w-5 text-emerald-600 dark:text-emerald-300" />
              <ArrowRight className="h-4 w-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <h3 className={`mt-3 font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Analytics & History
            </h3>
            <p className={`mt-1 text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Track completed runs, replay topics, inspect checkpoints proven, and review full summaries.
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenTech}
            className={`group rounded-2xl border p-5 text-left transition-transform hover:-translate-y-0.5 ${cardSurface}`}
          >
            <div className="flex items-center justify-between">
              <FlaskConical className="h-5 w-5 text-amber-600 dark:text-amber-300" />
              <ArrowRight className="h-4 w-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <h3 className={`mt-3 font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Tech & Scenarios
            </h3>
            <p className={`mt-1 text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Run all 6 official Gemini evaluation scenarios live and publish custom Concept Cards in Studio.
            </p>
          </button>
        </div>

        {/* Tactile Concept Card Folders */}
        <div className="mb-3 flex items-center justify-between">
          <h3 className={`font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
            Concept Card Folders · {shortTopic}
          </h3>
          <div className={`inline-flex items-center gap-1.5 text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            <span>No registration required</span>
          </div>
        </div>
        <ConceptFoldersGrid onSelectFolder={handleFolderSelect} />
      </section>
    </main>
  );
}
