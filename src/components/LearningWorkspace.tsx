import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Eye,
  HelpCircle,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { z } from 'zod';
import { useUiTheme } from '../context/UiThemeContext';
import type { PublicConceptCard, PublicSessionView, SessionStatus } from '../types/client';
import { BinarySearchVisualizer } from './BinarySearchVisualizer';
import { CheckpointVerticalBars, TurnCapsuleStrip } from './TactileVisuals';

const attemptSchema = z
  .string()
  .trim()
  .min(3, 'Please write at least a brief explanation (minimum 3 characters).')
  .max(1500, 'Please keep your response under 1,500 characters.');

const clarificationSchema = z
  .string()
  .trim()
  .min(3, 'Please enter a brief question (minimum 3 characters).')
  .max(600, 'Clarification question must be 600 characters or fewer.');

interface LearningWorkspaceProps {
  conceptCard: PublicConceptCard;
  session: PublicSessionView;
  initialTab?: 'notes' | 'problem' | 'coding';
  isSubmitting: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onSubmitAttempt: (text: string) => Promise<void>;
  onSubmitClarification: (question: string) => Promise<void>;
  onShowSolution: () => Promise<void>;
  onRestart: () => Promise<void>;
  onViewSummary: () => Promise<void>;
}

function getStatusMeta(status: SessionStatus, isDark: boolean) {
  switch (status) {
    case 'READY':
      return {
        label: 'Ready for Turn 1',
        colorClass: isDark ? 'text-violet-300' : 'text-blue-700',
        Icon: BookOpen,
      };
    case 'ACTIVE':
      return {
        label: 'Active Tutoring',
        colorClass: isDark ? 'text-violet-300' : 'text-orange-700',
        Icon: MessageSquare,
      };
    case 'WAITING_FOR_CLARIFICATION':
      return {
        label: 'Clarification Needed',
        colorClass: isDark ? 'text-amber-300' : 'text-amber-700',
        Icon: HelpCircle,
      };
    case 'COMPLETED':
      return {
        label: 'Completed',
        colorClass: isDark ? 'text-emerald-300' : 'text-emerald-700',
        Icon: CheckCircle2,
      };
    case 'SOLUTION_REVEALED':
      return {
        label: 'Solution Revealed',
        colorClass: isDark ? 'text-slate-300' : 'text-stone-700',
        Icon: Eye,
      };
    case 'EXHAUSTED':
      return {
        label: 'Final Turn Reached',
        colorClass: isDark ? 'text-amber-300' : 'text-amber-700',
        Icon: ShieldAlert,
      };
  }
}

function getClassificationLabel(classification: string): string {
  switch (classification) {
    case 'correct':
      return 'Accurate Reasoning';
    case 'partially_correct':
      return 'Partially Correct';
    case 'incorrect':
      return 'Misconception Spotted';
    case 'unclear':
      return 'Clarification Requested';
    case 'off_topic':
      return 'Off-Topic Redirect';
    default:
      return 'Feedback';
  }
}

export function LearningWorkspace({
  conceptCard,
  session,
  initialTab = 'notes',
  isSubmitting,
  errorMessage,
  onDismissError,
  onSubmitAttempt,
  onSubmitClarification,
  onShowSolution,
  onRestart,
  onViewSummary,
}: LearningWorkspaceProps) {
  const { themeId, isDark } = useUiTheme();
  const [activeTab, setActiveTab] = useState<'notes' | 'problem' | 'coding'>(initialTab);
  const [responseInput, setResponseInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [clarifyMode, setClarifyMode] = useState(false);
  const [clarifyInput, setClarifyInput] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const isTerminal =
    session.status === 'COMPLETED' ||
    session.status === 'SOLUTION_REVEALED' ||
    session.status === 'EXHAUSTED';

  const statusMeta = getStatusMeta(session.status, isDark);
  const StatusIcon = statusMeta.Icon;

  const demonstratedCount = conceptCard.evaluationCheckpoints.filter((cp) =>
    session.identifiedConcepts.some((c) => c.toLowerCase() === cp.label.toLowerCase()),
  ).length;
  const totalCheckpoints = conceptCard.evaluationCheckpoints.length || 5;
  const circumference = 2 * Math.PI * 38;
  const dashOffset = circumference - (demonstratedCount / totalCheckpoints) * circumference;

  const cardSurface = isDark
    ? 'border-white/10 bg-[#141221]'
    : themeId === 'editorial'
      ? 'border-stone-900/15 bg-white shadow-xs'
      : 'border-orange-950/10 bg-white shadow-xs';

  const primaryBtn = isDark
    ? 'bg-violet-600 text-white hover:bg-violet-500'
    : themeId === 'editorial'
      ? 'bg-[#111113] text-white hover:bg-stone-800'
      : 'bg-[#F97316] text-white hover:bg-orange-600';

  const secondaryBtn = isDark
    ? 'border-white/10 bg-white/[0.05] text-slate-200 hover:bg-white/10'
    : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100';

  const handleAttemptSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    onDismissError();

    const parsed = attemptSchema.safeParse(responseInput);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Invalid response.');
      return;
    }

    await onSubmitAttempt(parsed.data);
    setResponseInput('');
  };

  const handleClarificationSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    onDismissError();

    const parsed = clarificationSchema.safeParse(clarifyInput);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Invalid question.');
      return;
    }

    await onSubmitClarification(parsed.data);
    setClarifyInput('');
    setClarifyMode(false);
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Workspace Header */}
      <div
        className={`mb-6 flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-end sm:justify-between ${
          isDark ? 'border-white/10' : 'border-stone-900/10'
        }`}
      >
        <div>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
            {conceptCard.topic} · {conceptCard.difficulty} · {conceptCard.estimatedMinutes} min
          </p>
          <h1
            className={`mt-1 font-display text-2xl font-bold tracking-tight ${
              isDark ? 'text-white' : 'text-stone-950'
            }`}
          >
            {conceptCard.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void onRestart()}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold disabled:opacity-50 whitespace-nowrap ${secondaryBtn}`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restart Activity</span>
          </button>
          {isTerminal && (
            <button
              type="button"
              onClick={() => void onViewSummary()}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap ${primaryBtn}`}
            >
              <span>View Understanding Summary</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 3-Column Bento Workspace */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 xl:items-start">
        {/* Column 1: Interactive Visualizer + Concept Card Notes */}
        <div className="space-y-5 xl:col-span-4">
          <BinarySearchVisualizer />

          <section aria-label="Concept Card Material" className={`rounded-2xl border p-5 ${cardSurface}`}>
            <div
              className={`border-b pb-3.5 ${
                isDark ? 'border-white/10' : 'border-stone-200'
              }`}
            >
              <div
                role="tablist"
                aria-label="Concept Card sections"
                className={`flex items-center gap-1 rounded-lg p-1 ${
                  isDark ? 'bg-white/[0.05]' : 'bg-stone-100'
                }`}
              >
                {(['notes', 'problem', 'coding'] as const).map((tabId) => {
                  const labels = {
                    notes: 'Notes',
                    problem: 'Practice Task',
                    coding: 'Code Study',
                  };
                  const active = activeTab === tabId;
                  return (
                    <button
                      key={tabId}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tabId)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        active
                          ? primaryBtn
                          : isDark
                            ? 'text-slate-400 hover:text-white'
                            : 'text-stone-600 hover:text-stone-950'
                      }`}
                    >
                      {labels[tabId]}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeTab === 'notes' && (
              <div
                className={`custom-scroll mt-4 max-h-[420px] space-y-4 overflow-y-auto pr-1 text-xs leading-relaxed ${
                  isDark ? 'text-slate-300' : 'text-stone-700'
                }`}
              >
                <div>
                  <h2 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    Learning Objective
                  </h2>
                  <p className="mt-1.5">{conceptCard.learningObjective}</p>
                </div>

                <div className={`border-t pt-3.5 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
                  <h3 className={`font-display text-xs font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    How Binary Search Works
                  </h3>
                  <p className="mt-1">{conceptCard.learningNotes.whatItIs}</p>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-4">
                    {conceptCard.learningNotes.howItWorks.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className={`space-y-3 border-t pt-3.5 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
                  <div>
                    <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                      Why Sorted Data Is Required
                    </h3>
                    <p className={`mt-1 ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                      {conceptCard.learningNotes.whySortedRequired}
                    </p>
                  </div>
                  <div>
                    <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                      Range Reduction & Termination
                    </h3>
                    <p className={`mt-1 ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                      {conceptCard.learningNotes.rangeReduction} {conceptCard.learningNotes.termination}
                    </p>
                  </div>
                  <div>
                    <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                      Time Complexity
                    </h3>
                    <p className={`mt-1 ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                      {conceptCard.learningNotes.timeComplexity}
                    </p>
                  </div>
                </div>

                <div className={`border-t pt-3.5 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
                  <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    Common Misconceptions
                  </h3>
                  <ul className={`mt-1 list-disc space-y-1 pl-4 ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                    {conceptCard.learningNotes.commonMisconceptions.map((mc, i) => (
                      <li key={i}>{mc}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'problem' && (
              <div className={`mt-4 space-y-4 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                <div>
                  <h2 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    Practice Problem
                  </h2>
                  <p
                    className={`mt-2 rounded-xl border p-3.5 ${
                      isDark
                        ? 'border-white/10 bg-[#0D0C17] text-slate-200'
                        : 'border-stone-200 bg-stone-50 text-stone-900'
                    }`}
                  >
                    {conceptCard.practiceProblem.prompt}
                  </p>
                  <p className={`mt-2 ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                    Focus: {conceptCard.practiceProblem.questionFocus}
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'coding' && (
              <div className={`mt-4 space-y-3 text-xs ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                <div className={`flex items-center gap-2 ${isDark ? 'text-white' : 'text-stone-950'}`}>
                  <Code2 className={`h-4 w-4 shrink-0 ${isDark ? 'text-violet-300' : 'text-blue-700'}`} />
                  <h2 className="font-display text-sm font-bold">
                    {conceptCard.codingExtension.title}
                  </h2>
                </div>
                <p className={`leading-relaxed ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                  {conceptCard.codingExtension.prompt} (Non-executing study view.)
                </p>
                <pre className="overflow-x-auto rounded-xl border border-stone-800 bg-[#0D0C17] p-3.5 font-mono text-[11px] leading-relaxed text-slate-200">
                  <code>{conceptCard.codingExtension.starterSnippet}</code>
                </pre>
                <ul className={`list-disc space-y-1 pl-4 ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                  {conceptCard.codingExtension.keyInvariantNotes.map((note, i) => (
                    <li key={i}>{note}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        {/* Column 2: Progress Telemetry, Capsules/Ring & Checkpoints */}
        <div className="space-y-5 xl:col-span-3">
          {themeId === 'midnight' ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className={`rounded-2xl border p-4 ${cardSurface}`}>
                  <div className="font-mono text-2xl font-bold text-white tabular-nums">
                    {session.turnCount} / {session.maxTurns}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">Learner Turns</div>
                </div>
                <div className={`rounded-2xl border p-4 ${cardSurface}`}>
                  <div className="font-mono text-2xl font-bold text-white tabular-nums">
                    {session.hintsUsed} / {session.maxHints}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">Hints Used</div>
                </div>
              </div>

              <section className={`rounded-2xl border p-5 ${cardSurface}`}>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-400">Session Status</div>
                    <div className={`mt-1 flex items-center gap-1.5 text-sm font-semibold ${statusMeta.colorClass}`}>
                      <StatusIcon className="h-4 w-4 shrink-0" />
                      <span>{statusMeta.label}</span>
                    </div>
                    <div className="mt-3 font-mono text-xs text-slate-400 tabular-nums">
                      Clarifications: {session.clarificationsUsed} / {session.maxClarifications}
                    </div>
                  </div>

                  <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                    <svg viewBox="0 0 96 96" className="h-20 w-20 -rotate-90" aria-hidden="true">
                      <circle cx="48" cy="48" r="38" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="9" />
                      <circle
                        cx="48"
                        cy="48"
                        r="38"
                        fill="none"
                        stroke="#8B5CF6"
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                      />
                    </svg>
                    <span className="absolute font-mono text-xs font-semibold text-white tabular-nums">
                      {demonstratedCount}/{totalCheckpoints}
                    </span>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <section className={`rounded-2xl border p-5 ${cardSurface}`}>
              <div className="flex items-center justify-between gap-2">
                <div className={`flex items-center gap-1.5 text-xs font-bold ${statusMeta.colorClass}`}>
                  <StatusIcon className="h-4 w-4 shrink-0" />
                  <span>{statusMeta.label}</span>
                </div>
                <span className="font-mono text-xs font-semibold text-stone-500 tabular-nums">
                  {demonstratedCount} / {totalCheckpoints} proven
                </span>
              </div>

              <div className="mt-4">
                <TurnCapsuleStrip
                  turnCount={session.turnCount}
                  maxTurns={session.maxTurns}
                  hintsUsed={session.hintsUsed}
                  maxHints={session.maxHints}
                  clarificationsUsed={session.clarificationsUsed}
                  maxClarifications={session.maxClarifications}
                />
              </div>

              <div className="mt-4 border-t border-stone-200 pt-3">
                <CheckpointVerticalBars
                  checkpoints={conceptCard.evaluationCheckpoints}
                  identifiedConcepts={session.identifiedConcepts}
                />
              </div>
            </section>
          )}

          {/* Checkpoints List */}
          <section className={`rounded-2xl border p-5 ${cardSurface}`}>
            <h2 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Evaluation Checkpoints
            </h2>
            <p className={`mt-0.5 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Verified automatically from your reasoning
            </p>
            <ul className="mt-4 space-y-2.5">
              {conceptCard.evaluationCheckpoints.map((cp) => {
                const mastered = session.identifiedConcepts.some(
                  (c) => c.toLowerCase() === cp.label.toLowerCase(),
                );
                return (
                  <li
                    key={cp.id}
                    className={`rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
                      mastered
                        ? isDark
                          ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100'
                          : 'border-emerald-600/30 bg-emerald-50 text-emerald-950'
                        : isDark
                          ? 'border-white/10 bg-[#19162B] text-slate-300'
                          : 'border-stone-200 bg-stone-50 text-stone-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-medium">
                      {mastered ? (
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isDark ? 'text-emerald-400' : 'text-emerald-600'
                          }`}
                        />
                      ) : (
                        <span
                          className={`h-2.5 w-2.5 rounded-full border shrink-0 ${
                            isDark ? 'border-slate-500' : 'border-stone-400'
                          }`}
                        />
                      )}
                      <span>{cp.label}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* Column 3: Socratic AI Tutor Conversation & Input */}
        <div className="xl:col-span-5">
          <section aria-label="Socratic Tutoring Panel" className={`flex flex-col rounded-2xl border ${cardSurface}`}>
            {/* Active Problem Header */}
            <div
              className={`rounded-t-2xl border-b px-5 py-4 ${
                isDark
                  ? 'border-white/10 bg-[#19162B]/70'
                  : themeId === 'editorial'
                    ? 'border-stone-900 bg-[#111113] text-white'
                    : 'border-orange-950/10 bg-[#FFF0E8]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  className={`font-display text-sm font-bold ${
                    isDark || themeId === 'editorial' ? 'text-white' : 'text-stone-950'
                  }`}
                >
                  Socratic AI Tutor
                </h2>
                <span
                  className={`font-mono text-[11px] font-semibold tabular-nums ${
                    isDark
                      ? 'text-slate-400'
                      : themeId === 'editorial'
                        ? 'text-amber-300'
                        : 'text-orange-700'
                  }`}
                >
                  Turn {Math.min(session.turnCount + (isTerminal ? 0 : 1), session.maxTurns)} of{' '}
                  {session.maxTurns}
                </span>
              </div>
              <p
                className={`mt-1.5 text-xs leading-relaxed ${
                  isDark
                    ? 'text-slate-300'
                    : themeId === 'editorial'
                      ? 'text-stone-300'
                      : 'text-stone-700'
                }`}
              >
                Trace binary search for target{' '}
                <code className="font-mono font-bold">29</code> in{' '}
                <code className="font-mono">[4, 9, 15, 22, 29, 36, 41, 50]</code>, explain why
                sortedness is required, and describe termination.
              </p>
            </div>

            {/* Conversation Feed */}
            <div className="custom-scroll max-h-[460px] space-y-4 overflow-y-auto px-5 py-5">
              {session.messages.map((msg) => {
                const isLearner = msg.role === 'learner';

                let bubbleStyle = '';
                if (isDark) {
                  bubbleStyle = isLearner
                    ? 'bg-violet-600 text-white'
                    : 'border border-white/10 bg-[#1B182C] text-slate-200';
                } else if (themeId === 'editorial') {
                  bubbleStyle = isLearner
                    ? 'bg-[#3B82F6] text-white'
                    : msg.evaluation?.classification === 'correct'
                      ? 'bg-[#34D399] text-stone-950'
                      : 'border border-stone-900/10 bg-[#F6F1E7] text-stone-950';
                } else {
                  bubbleStyle = isLearner
                    ? 'bg-[#F97316] text-white'
                    : 'border border-orange-950/10 bg-[#FFF6F1] text-stone-950';
                }

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isLearner ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`mb-1 flex items-center gap-2 text-[11px] ${
                        isDark ? 'text-slate-400' : 'text-stone-500'
                      }`}
                    >
                      <span className={`font-semibold ${isDark ? 'text-slate-300' : 'text-stone-800'}`}>
                        {isLearner ? 'You' : 'LearnWise Tutor'}
                      </span>
                      {msg.turnNumber > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">Turn {msg.turnNumber}</span>
                        </>
                      )}
                      {msg.evaluation && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{getClassificationLabel(msg.evaluation.classification)}</span>
                        </>
                      )}
                    </div>

                    <div
                      className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isLearner ? 'rounded-br-sm' : 'rounded-bl-sm'
                      } ${bubbleStyle}`}
                    >
                      <p className="whitespace-pre-line">{msg.content}</p>

                      {msg.evaluation && msg.evaluation.misconceptions.length > 0 && (
                        <div
                          className={`mt-3 border-t pt-2.5 text-xs ${
                            isDark
                              ? 'border-white/10 text-slate-200'
                              : 'border-stone-900/10 text-stone-900'
                          }`}
                        >
                          <span className={`font-bold ${isDark ? 'text-amber-300' : 'text-rose-700'}`}>
                            Points to reconsider:{' '}
                          </span>
                          <span>{msg.evaluation.misconceptions.join(' ')}</span>
                        </div>
                      )}

                      {msg.evaluation?.hintDelivered && (
                        <div
                          className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                            isDark
                              ? 'border-amber-400/30 bg-amber-500/10 text-amber-100'
                              : 'border-amber-400 bg-[#FEF08A] text-stone-950'
                          }`}
                        >
                          <div
                            className={`flex items-center gap-1.5 font-bold ${
                              isDark ? 'text-amber-300' : 'text-stone-950'
                            }`}
                          >
                            <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              Progressive Hint {msg.evaluation.hintNumber ?? ''} of {session.maxHints}
                            </span>
                          </div>
                          <p className="mt-1 leading-relaxed">{msg.evaluation.hintDelivered}</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {session.completeSolution && (
                <div
                  className={`rounded-2xl border p-4 text-sm ${
                    isDark
                      ? 'border-violet-400/30 bg-violet-950/35 text-slate-100'
                      : 'border-stone-900/15 bg-stone-50 text-stone-900'
                  }`}
                >
                  <div className="font-display text-sm font-bold">
                    Worked Solution: {session.completeSolution.answer}
                  </div>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed">
                    {session.completeSolution.stepByStepTrace.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                  <p className="mt-2.5 font-mono text-xs opacity-80">
                    {session.completeSolution.complexityNote}
                  </p>
                </div>
              )}
            </div>

            {/* Error Alert */}
            {(errorMessage || validationError) && (
              <div
                role="alert"
                className={`mx-5 mb-4 flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                  isDark
                    ? 'border-red-400/30 bg-red-500/10 text-red-200'
                    : 'border-red-300 bg-red-50 text-red-900'
                }`}
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{validationError ?? errorMessage}</span>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss message"
                  onClick={() => {
                    setValidationError(null);
                    onDismissError();
                  }}
                >
                  <XCircle className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Composer & Controls */}
            <div className={`border-t p-5 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
              {isTerminal ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
                    {session.status === 'COMPLETED'
                      ? 'Reasoning completed. Open your Understanding Summary for a checkpoint review.'
                      : session.status === 'SOLUTION_REVEALED'
                        ? 'Solution revealed—further attempts in this run are disabled.'
                        : 'All 3 turns completed. Review your Understanding Summary or restart.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void onRestart()}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${secondaryBtn}`}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Restart</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onViewSummary()}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap ${primaryBtn}`}
                    >
                      <span>View Summary</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : clarifyMode ? (
                <form onSubmit={(e) => void handleClarificationSubmit(e)} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="clarification-input"
                      className={`text-xs font-semibold ${isDark ? 'text-slate-200' : 'text-stone-800'}`}
                    >
                      Ask a concept clarification (preserves your turns)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setClarifyMode(false);
                        setValidationError(null);
                      }}
                      className={`text-xs font-medium ${
                        isDark ? 'text-slate-400 hover:text-white' : 'text-stone-500 hover:text-stone-950'
                      }`}
                    >
                      Back to attempt
                    </button>
                  </div>
                  <textarea
                    id="clarification-input"
                    rows={2}
                    value={clarifyInput}
                    onChange={(e) => setClarifyInput(e.target.value)}
                    placeholder="e.g., What does Math.floor((low + high) / 2) pick for an even-length range?"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none ${
                      isDark
                        ? 'border-white/15 bg-[#0D0C17] text-white placeholder:text-slate-500 focus:border-violet-500'
                        : 'border-stone-300 bg-white text-stone-950 placeholder:text-stone-400 focus:border-stone-900'
                    }`}
                  />
                  <div className="flex items-center justify-end">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-50 whitespace-nowrap ${primaryBtn}`}
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>{isSubmitting ? 'Asking...' : 'Ask Clarification'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={(e) => void handleAttemptSubmit(e)} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="learner-attempt-input"
                      className={`text-xs font-semibold ${isDark ? 'text-slate-200' : 'text-stone-800'}`}
                    >
                      {session.status === 'WAITING_FOR_CLARIFICATION'
                        ? 'Clarify your reasoning (does not consume a turn)'
                        : `Explain your reasoning — Turn ${session.turnCount + 1} of ${session.maxTurns}`}
                    </label>
                    <span className={`font-mono text-[11px] tabular-nums ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                      {responseInput.length} / 1500
                    </span>
                  </div>

                  <textarea
                    id="learner-attempt-input"
                    rows={3}
                    value={responseInput}
                    onChange={(e) => setResponseInput(e.target.value)}
                    placeholder="Explain why sorted order is needed, how mid updates for 29, and how the loop terminates..."
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none ${
                      isDark
                        ? 'border-white/15 bg-[#0D0C17] text-white placeholder:text-slate-500 focus:border-violet-500'
                        : 'border-stone-300 bg-white text-stone-950 placeholder:text-stone-400 focus:border-stone-900'
                    }`}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={
                          isSubmitting ||
                          session.clarificationsUsed >= session.maxClarifications
                        }
                        onClick={() => {
                          setClarifyMode(true);
                          setValidationError(null);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-40 whitespace-nowrap ${secondaryBtn}`}
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                        <span>Clarify Concept</span>
                      </button>

                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => void onShowSolution()}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-40 whitespace-nowrap ${secondaryBtn}`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Show Solution (Ends Run)</span>
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap ${primaryBtn}`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{isSubmitting ? 'Evaluating...' : 'Submit Attempt'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
