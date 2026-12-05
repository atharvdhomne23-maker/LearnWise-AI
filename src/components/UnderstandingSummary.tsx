import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Eye,
  RotateCcw,
} from 'lucide-react';
import { useUiTheme } from '../context/UiThemeContext';
import type { SessionSummary } from '../types/client';

interface UnderstandingSummaryProps {
  summary: SessionSummary | null;
  hasActiveSession: boolean;
  onStartLearning: () => void;
  onBackToWorkspace: () => void;
  onRestart: () => Promise<void>;
  isRestarting: boolean;
}

export function UnderstandingSummary({
  summary,
  hasActiveSession,
  onStartLearning,
  onBackToWorkspace,
  onRestart,
  isRestarting,
}: UnderstandingSummaryProps) {
  const { themeId, isDark } = useUiTheme();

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

  if (!summary) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <section className={`rounded-3xl border p-8 text-center ${cardSurface}`}>
          <div
            className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border ${
              isDark
                ? 'border-violet-400/30 bg-violet-600/20 text-violet-300'
                : themeId === 'editorial'
                  ? 'border-stone-900 bg-[#FACC15] text-stone-950'
                  : 'border-orange-300 bg-orange-100 text-[#F97316]'
            }`}
          >
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <h1 className={`mt-4 font-display text-2xl font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
            No Tutoring Run Yet
          </h1>
          <p className={`mx-auto mt-2 max-w-md text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
            Your Understanding Summary tracks the Binary Search checkpoints you prove during a
            session, any misconceptions spotted, and the worked solution once your run ends.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartLearning}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold ${primaryBtn}`}
            >
              <span>Start Binary Search Activity</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>
    );
  }

  const isRunInProgress =
    summary.status === 'READY' ||
    summary.status === 'ACTIVE' ||
    summary.status === 'WAITING_FOR_CLARIFICATION';

  const statusDisplay =
    summary.achievementStatus === 'achieved'
      ? {
          label: 'Learning Objective Achieved',
          Icon: CheckCircle2,
          textColor: isDark ? 'text-emerald-300' : 'text-emerald-700',
        }
      : summary.achievementStatus === 'partial'
        ? {
            label: isRunInProgress ? 'In Progress (Partially Demonstrated)' : 'Partially Achieved',
            Icon: AlertTriangle,
            textColor: isDark ? 'text-amber-300' : 'text-amber-700',
          }
        : {
            label: isRunInProgress ? 'In Progress' : 'Not Yet Achieved',
            Icon: AlertTriangle,
            textColor: isDark ? 'text-slate-300' : 'text-stone-700',
          };

  const StatusIcon = statusDisplay.Icon;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={hasActiveSession ? onBackToWorkspace : onStartLearning}
          className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
            isDark ? 'text-slate-300 hover:text-white' : 'text-stone-700 hover:text-stone-950'
          }`}
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isRunInProgress ? 'Resume Workspace' : 'Back to Workspace'}</span>
        </button>

        <button
          type="button"
          disabled={isRestarting}
          onClick={() => void onRestart()}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 whitespace-nowrap ${primaryBtn}`}
        >
          <RotateCcw className="h-4 w-4" />
          <span>{isRestarting ? 'Starting New Run...' : 'Start New Practice Run'}</span>
        </button>
      </div>

      {/* Header Outcome Card */}
      <section className={`rounded-3xl border p-6 sm:p-8 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className={`inline-flex items-center gap-2 text-sm font-semibold ${statusDisplay.textColor}`}>
            <StatusIcon className="h-4 w-4 shrink-0" />
            <span>{statusDisplay.label}</span>
          </div>
          <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
            Session status: {summary.status} · Solution revealed:{' '}
            {summary.solutionRevealed ? 'Yes' : 'No'}
          </span>
        </div>

        <h1 className={`mt-3 font-display text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-stone-950'}`}>
          Understanding Summary: {summary.conceptTitle}
        </h1>
        <p className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
          {summary.learningObjective}
        </p>

        <div
          className={`mt-6 grid grid-cols-2 gap-4 border-t pt-5 sm:grid-cols-4 ${
            isDark ? 'border-white/10' : 'border-stone-200'
          }`}
        >
          <div>
            <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>Turns Used</div>
            <div className={`mt-1 font-mono text-lg font-bold tabular-nums ${isDark ? 'text-white' : 'text-stone-950'}`}>
              {summary.turnsUsed} / {summary.maxTurns}
            </div>
          </div>
          <div>
            <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>Hints Used</div>
            <div className={`mt-1 font-mono text-lg font-bold tabular-nums ${isDark ? 'text-white' : 'text-stone-950'}`}>
              {summary.hintsUsed} / {summary.maxHints}
            </div>
          </div>
          <div>
            <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>Understanding Level</div>
            <div className={`mt-1 text-base font-bold capitalize ${isDark ? 'text-white' : 'text-stone-950'}`}>
              {summary.understandingLevel}
            </div>
          </div>
          <div>
            <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>Solution Revealed</div>
            <div className={`mt-1 flex items-center gap-1.5 text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              <Eye className={`h-4 w-4 ${isDark ? 'text-violet-300' : 'text-stone-500'}`} />
              <span>{summary.solutionRevealed ? 'Yes' : 'No'}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className={`rounded-3xl border p-6 ${cardSurface}`}>
          <h2 className={`font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
            Concepts Understood
          </h2>
          {summary.checkpointsDemonstrated.length > 0 ? (
            <ul className={`mt-3 space-y-2 text-sm ${isDark ? 'text-slate-200' : 'text-stone-800'}`}>
              {summary.checkpointsDemonstrated.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`mt-3 text-sm ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
              No evaluation checkpoints were evidenced yet during this run.
            </p>
          )}

          {summary.checkpointsRemaining.length > 0 && (
            <div className={`mt-5 border-t pt-4 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
              <h3 className={`text-xs font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                Checkpoints to Practice Next
              </h3>
              <ul className={`mt-2 list-disc space-y-1 pl-4 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                {summary.checkpointsRemaining.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className={`rounded-3xl border p-6 ${cardSurface}`}>
          <h2 className={`font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
            Feedback & Misconceptions Identified
          </h2>
          <p className={`mt-3 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
            {summary.reasoningFeedback}
          </p>

          <div className={`mt-5 border-t pt-4 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
            <h3 className={`text-xs font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Misconceptions Spotted
            </h3>
            {summary.misconceptionsIdentified.length > 0 ? (
              <ul className={`mt-2 list-disc space-y-1.5 pl-4 text-xs ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                {summary.misconceptionsIdentified.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            ) : (
              <p className={`mt-2 text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                No specific misconceptions were recorded in this run.
              </p>
            )}
          </div>
        </section>
      </div>

      {summary.completeSolution ? (
        <section className={`mt-6 rounded-3xl border p-6 sm:p-8 ${cardSurface}`}>
          <h2 className={`font-display text-lg font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
            Complete Worked Solution
          </h2>
          <p className={`mt-1 text-sm font-semibold ${isDark ? 'text-violet-200' : 'text-blue-700'}`}>
            {summary.completeSolution.answer}
          </p>

          <ol className={`mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
            {summary.completeSolution.stepByStepTrace.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>

          <div className={`mt-5 border-t pt-4 text-sm leading-relaxed ${isDark ? 'border-white/10 text-slate-300' : 'border-stone-200 text-stone-700'}`}>
            <p>{summary.completeSolution.reasoningExplanation}</p>
            <p className={`mt-2 font-mono text-xs ${isDark ? 'text-violet-300' : 'text-stone-600'}`}>
              {summary.completeSolution.complexityNote}
            </p>
          </div>

          {summary.codingExtensionReference && (
            <div className={`mt-5 border-t pt-4 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
              <h3 className={`text-xs font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                Reference Implementation (Non-Executing Study View)
              </h3>
              <pre className="mt-2 overflow-x-auto rounded-xl border border-stone-800 bg-[#090812] p-4 font-mono text-xs leading-relaxed text-slate-200">
                <code>{summary.codingExtensionReference}</code>
              </pre>
            </div>
          )}
        </section>
      ) : (
        <section className={`mt-6 flex flex-col gap-3 rounded-3xl border p-6 sm:flex-row sm:items-center sm:justify-between ${cardSurface}`}>
          <div>
            <h2 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Complete Worked Solution Locked During Active Reasoning
            </h2>
            <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Finish your remaining turns in the workspace or select Show Solution there to unlock
              the full step-by-step explanation.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToWorkspace}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${primaryBtn}`}
          >
            <span>Return to Workspace</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      )}

      <section className={`mt-6 flex flex-col gap-4 rounded-3xl border p-6 sm:flex-row sm:items-center sm:justify-between ${cardSurface}`}>
        <div className="flex items-start gap-3">
          <Compass className={`mt-0.5 h-5 w-5 shrink-0 ${isDark ? 'text-violet-400' : 'text-[#F97316]'}`} />
          <div>
            <h2 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Recommended Next Learning Activity
            </h2>
            <p className={`mt-1 text-sm ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
              {summary.nextLearningRecommendation}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={isRestarting}
          onClick={() => void onRestart()}
          className={`rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
            isDark
              ? 'bg-white text-slate-950 hover:bg-slate-200'
              : 'border border-stone-200 bg-stone-50 text-stone-900 hover:bg-stone-100'
          }`}
        >
          Try Again Fresh
        </button>
      </section>
    </main>
  );
}
