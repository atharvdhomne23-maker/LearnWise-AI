import { ArrowRight, BookOpen, CheckCircle2, Compass, FlaskConical, ShieldCheck } from 'lucide-react';
import { useUiTheme } from '../context/UiThemeContext';
import type { PublicConceptCard } from '../types/client';
import { BinarySearchVisualizer } from './BinarySearchVisualizer';
import {
  CheckpointVerticalBars,
  ConceptFoldersGrid,
  type FolderTargetAction,
  TurnCapsuleStrip,
} from './TactileVisuals';

interface LandingPageProps {
  conceptCard: PublicConceptCard | null;
  onStartLearning: (initialTab?: 'notes' | 'problem' | 'coding') => void;
  onOpenEvaluationLab: () => void;
  isCreatingSession: boolean;
}

export function LandingPage({
  conceptCard,
  onStartLearning,
  onOpenEvaluationLab,
  isCreatingSession,
}: LandingPageProps) {
  const { themeId, isDark } = useUiTheme();

  const checkpoints = conceptCard?.evaluationCheckpoints ?? [
    {
      id: 'sorted-precondition',
      label: 'Sorted Data Precondition',
      description: 'Why sorted order allows discarding half the array safely.',
    },
    {
      id: 'middle-selection',
      label: 'Middle Element Selection',
      description: 'Computing mid = floor((low + high) / 2) consistently.',
    },
    {
      id: 'range-reduction',
      label: 'Half-Space Reduction',
      description: 'Updating low = mid + 1 or high = mid - 1 to exclude mid.',
    },
    {
      id: 'termination-condition',
      label: 'Termination Condition',
      description: 'Stopping when target matches or when low > high.',
    },
    {
      id: 'logarithmic-rationale',
      label: 'Why It Works (Halving Rationale)',
      description: 'Explaining O(log n) step reduction over linear scan.',
    },
  ];

  const handleFolderSelect = (action: FolderTargetAction) => {
    if (action === 'evaluation') {
      onOpenEvaluationLab();
    } else {
      onStartLearning(action);
    }
  };

  if (themeId === 'midnight') {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-400">
              Teach, Don't Tell · Ephemeral Socratic Learning Companion
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Overview
            </h1>
          </div>
          <span className="text-xs text-slate-400">
            No registration required · Server-enforced 3 turns & 2 hints
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col gap-5 lg:col-span-5">
            <BinarySearchVisualizer compact />

            <section className="flex-1 rounded-2xl border border-white/10 bg-[#141221] p-5">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5">
                <div>
                  <h2 className="font-display text-sm font-semibold text-white">
                    Concept Card Flow
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Four core ideas evaluated during your tutoring session
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {conceptCard?.estimatedMinutes ?? 10} min
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {checkpoints.slice(0, 4).map((cp, index) => (
                  <div
                    key={cp.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#19162B] px-4 py-3"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span className="mt-0.5 font-mono text-xs font-semibold text-violet-300 tabular-nums shrink-0">
                        0{index + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white truncate">{cp.label}</div>
                        <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">{cp.description}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isCreatingSession}
                      onClick={() => onStartLearning('problem')}
                      className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-slate-200 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      Practice
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="flex flex-col gap-5 lg:col-span-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/10 bg-[#141221] p-4">
                <div className="font-mono text-2xl font-bold text-white tabular-nums">3</div>
                <div className="mt-1 text-xs font-medium text-slate-400">Max Learner Turns</div>
                <div className="mt-2 text-[11px] text-emerald-400">Enforced on server</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#141221] p-4">
                <div className="font-mono text-2xl font-bold text-white tabular-nums">2</div>
                <div className="mt-1 text-xs font-medium text-slate-400">Progressive Hints</div>
                <div className="mt-2 text-[11px] text-violet-300">Unlocked step by step</div>
              </div>
            </div>

            <section className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#141221] p-5">
              <div>
                <div className="font-mono text-xl font-bold text-white tabular-nums">
                  5 Checkpoints
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  Binary Search Understanding Rubric
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                  Clarifications stay neutral and never waste your 3 reasoning attempts.
                </p>
              </div>
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90" aria-hidden="true">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#8B5CF6" strokeWidth="10" strokeLinecap="round" strokeDasharray="251.2" strokeDashoffset="100" />
                </svg>
                <span className="absolute font-mono text-sm font-semibold text-white tabular-nums">0 / 5</span>
              </div>
            </section>

            <section className="flex-1 rounded-2xl border border-white/10 bg-[#141221] p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-white">Learning Activities</h2>
                <span className="text-xs text-slate-400">Ready to launch</span>
              </div>
              <div className="mt-4 space-y-3.5">
                <div className="rounded-xl border border-violet-500/25 bg-gradient-to-br from-violet-950/60 to-[#19162B] p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <BookOpen className="h-4 w-4 text-violet-300 shrink-0" />
                    <span>{conceptCard?.title ?? 'Binary Search: Divide-and-Conquer'}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Trace target 29 in [4, 9, 15, 22, 29, 36, 41, 50], explain sortedness, and prove termination.
                  </p>
                  <div className="mt-3.5 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-400">Algorithms · Foundational</span>
                    <button
                      type="button"
                      disabled={isCreatingSession}
                      onClick={() => onStartLearning('notes')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-slate-200 disabled:opacity-60 whitespace-nowrap"
                    >
                      <span>{isCreatingSession ? 'Starting...' : 'Continue'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-violet-500/20 bg-gradient-to-br from-indigo-950/50 to-[#171427] p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <FlaskConical className="h-4 w-4 text-violet-300 shrink-0" />
                    <span>Six Official Evaluation Scenarios</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Run live API scenarios covering correct reasoning, hints, 3-turn exhaustion, Show Solution, off-topic redirect, and prompt injection defense.
                  </p>
                  <div className="mt-3.5 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-400">Live API verification</span>
                    <button
                      type="button"
                      onClick={onOpenEvaluationLab}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-slate-200 whitespace-nowrap"
                    >
                      <span>Open Lab</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="flex flex-col gap-5 lg:col-span-3">
            <section className="rounded-2xl border border-white/10 bg-[#141221] p-5">
              <div className="flex items-center gap-2 text-xs font-medium text-violet-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Private Ephemeral Session</span>
              </div>
              <h2 className="mt-2.5 font-display text-xl font-bold leading-snug text-white text-balance">
                Don't just get the answer. Understand why.
              </h2>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                LearnWise AI acts as a patient Socratic tutor—spotting misconceptions, asking one focused question at a time, and never giving away the answer prematurely.
              </p>
              <button
                type="button"
                disabled={isCreatingSession}
                onClick={() => onStartLearning()}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500 disabled:opacity-60"
              >
                <span>{isCreatingSession ? 'Starting Activity...' : 'Start Learning'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </section>

            <section className="flex flex-1 flex-col justify-between rounded-2xl border border-white/10 bg-[#141221] p-5">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-white">Socratic AI Tutor</h2>
                  <Compass className="h-4 w-4 text-violet-300" />
                </div>
                <div className="my-5 flex items-center justify-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-violet-400/30 bg-gradient-to-br from-violet-600/30 via-indigo-600/20 to-transparent">
                    <svg viewBox="0 0 48 48" className="h-10 w-10 text-violet-300" fill="none" aria-hidden="true">
                      <circle cx="24" cy="24" r="17" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" />
                      <path d="M16 24h16M24 16v16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      <circle cx="24" cy="24" r="4" fill="currentColor" />
                    </svg>
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#19162B] p-3.5 text-xs leading-relaxed text-slate-300">
                  "Before we trace step 2, why does comparing <code className="font-mono text-violet-300">array[3] = 22</code> against <code className="font-mono text-violet-300">29</code> allow us to safely discard indices 0 through 3?"
                </div>
              </div>
              <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>Targeted misconception feedback</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>Show Solution exit anytime</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    );
  }

  // Editorial Mix (Default) & Warm Ivory UI
  const isEditorial = themeId === 'editorial';

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Top Row: Ink-Black Editorial Focus Split + Warm Capsule Turn/Checkpoint Tracker */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Editorial Ink-Black Focus Card (Image 1 "Today" inspiration) + White Lower Sheet */}
        <div
          className={`overflow-hidden rounded-3xl border lg:col-span-6 flex flex-col justify-between ${
            isEditorial
              ? 'border-stone-900 bg-[#111113] text-white shadow-sm'
              : 'border-orange-950/10 bg-white text-stone-950 shadow-xs'
          }`}
        >
          <div className="p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <span
                className={`font-display text-xs font-semibold ${
                  isEditorial ? 'text-amber-300' : 'text-[#F97316]'
                }`}
              >
                Today's Concept · Algorithms & Searching
              </span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isEditorial ? 'text-stone-400' : 'text-stone-500'
                }`}
              >
                {conceptCard?.estimatedMinutes ?? 10} min · No login
              </span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold leading-[1.15] tracking-tight sm:text-4xl text-balance">
              Don't just get the answer.{' '}
              <span className={isEditorial ? 'text-amber-300' : 'text-[#F97316]'}>
                Understand why
              </span>{' '}
              Binary Search works.
            </h1>

            <p
              className={`mt-4 max-w-xl text-sm leading-relaxed ${
                isEditorial ? 'text-stone-300' : 'text-stone-600'
              }`}
            >
              Reason through sortedness, midpoint selection, half-space elimination, and loop
              termination across 3 guided turns with up to 2 progressive hints.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isCreatingSession}
                onClick={() => onStartLearning('notes')}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap ${
                  isEditorial
                    ? 'bg-[#FACC15] text-stone-950 hover:bg-amber-300'
                    : 'bg-[#F97316] text-white hover:bg-orange-600'
                }`}
              >
                <span>{isCreatingSession ? 'Starting Activity...' : 'Start Learning'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onOpenEvaluationLab}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  isEditorial
                    ? 'border-white/20 bg-white/10 text-white hover:bg-white/15'
                    : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100'
                }`}
              >
                <span>Run 6 Scenarios</span>
              </button>
            </div>
          </div>

          {/* Lower Contrast Drawer (Image 1 "From your chats" bottom white sheet) */}
          <div
            className={`rounded-t-3xl p-5 sm:p-6 ${
              isEditorial
                ? 'bg-white text-stone-950'
                : 'border-t border-orange-950/10 bg-[#FFF9F6] text-stone-950'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
              <span>Live Socratic Dialogue Preview</span>
              <span className="font-mono tabular-nums">3 turns · 2 hints</span>
            </div>

            <div className="mt-3 space-y-2.5">
              <div className="rounded-2xl bg-[#3B82F6] px-4 py-2.5 text-xs font-medium text-white">
                <span className="font-bold">Learner:</span> We compare target 29 against the middle
                element 22, then search the right half.
              </div>
              <div className="rounded-2xl bg-[#FEF08A] px-4 py-2.5 text-xs font-medium text-stone-950">
                <span className="font-bold">LearnWise Tutor:</span> Good start identifying 22. Why
                must the array be sorted before discarding the left half, and what exact index does{' '}
                <code className="font-mono font-bold">low</code> move to?
              </div>
            </div>
          </div>
        </div>

        {/* Right: Warm Ivory Turn Capsules + Checkpoint Vertical Bars + Interactive Array */}
        <div className="flex flex-col gap-5 lg:col-span-6">
          <section
            className={`rounded-3xl border p-5 sm:p-6 ${
              isEditorial
                ? 'border-stone-900/15 bg-white shadow-xs'
                : 'border-orange-950/10 bg-white shadow-xs'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-stone-950">
                  Guided Turn & Checkpoint Structure
                </h2>
                <p className="mt-0.5 text-xs text-stone-600">
                  Server-enforced pacing with neutral clarification support
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-stone-500 tabular-nums">
                5 Checkpoints
              </span>
            </div>

            <div className="mt-4">
              <TurnCapsuleStrip
                turnCount={0}
                maxTurns={3}
                hintsUsed={0}
                maxHints={2}
                clarificationsUsed={0}
                maxClarifications={2}
              />
            </div>

            <div className="mt-5 border-t border-stone-200/80 pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-stone-800">
                  Binary Search Concept Checkpoints
                </span>
                <span className="text-stone-500">Evidenced during your run</span>
              </div>
              <CheckpointVerticalBars checkpoints={checkpoints} identifiedConcepts={[]} />
            </div>
          </section>

          <BinarySearchVisualizer compact />
        </div>
      </section>

      {/* Bottom Row: Tactile Colored Concept Folders (Image 1 "Saved" inspiration) */}
      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-stone-950">
              Concept Card Folders
            </h2>
            <p className="mt-0.5 text-xs text-stone-600">
              Jump directly into any section of the Binary Search learning companion
            </p>
          </div>
          <span className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
            4 interactive modules · Click any folder to open
          </span>
        </div>

        <ConceptFoldersGrid onSelectFolder={handleFolderSelect} />
      </section>
    </main>
  );
}
