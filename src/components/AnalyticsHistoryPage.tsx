import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Eye,
  History,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useUiTheme } from '../context/UiThemeContext';
import type { PublicConceptCard, SessionHistoryEntry, SessionSummary } from '../types/client';
import { UnderstandingSummary } from './UnderstandingSummary';

interface AnalyticsHistoryPageProps {
  conceptCards: PublicConceptCard[];
  history: SessionHistoryEntry[];
  activeSummary: SessionSummary | null;
  hasActiveSession: boolean;
  onStartLearning: (cardId?: string) => void;
  onBackToWorkspace: () => void;
  onRestart: () => Promise<void>;
  onClearHistory: () => void;
  isRestarting: boolean;
}

export function AnalyticsHistoryPage({
  conceptCards,
  history,
  activeSummary,
  hasActiveSession,
  onStartLearning,
  onBackToWorkspace,
  onRestart,
  onClearHistory,
  isRestarting,
}: AnalyticsHistoryPageProps) {
  const { themeId, isDark } = useUiTheme();
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLETED' | 'ACTIVE' | 'TERMINAL'>('ALL');
  const [activeTab, setActiveTab] = useState<'analytics' | 'summary'>(
    activeSummary ? 'summary' : 'analytics',
  );

  const selectedEntry = history.find((h) => h.sessionId === selectedHistoryId) ?? null;
  const displayedSummary = selectedEntry?.summarySnapshot ?? activeSummary;

  const filteredHistory = history.filter((item) => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'COMPLETED') return item.status === 'COMPLETED';
    if (statusFilter === 'TERMINAL') {
      return (
        item.status === 'COMPLETED' ||
        item.status === 'EXHAUSTED' ||
        item.status === 'SOLUTION_REVEALED'
      );
    }
    return (
      item.status === 'READY' ||
      item.status === 'ACTIVE' ||
      item.status === 'WAITING_FOR_CLARIFICATION'
    );
  });

  const totalRuns = history.length;
  const completedRuns = history.filter((h) => h.status === 'COMPLETED').length;
  const totalCheckpointsProven = new Set(
    history.flatMap((h) => h.checkpointsDemonstrated),
  ).size;
  const avgTurns =
    totalRuns > 0
      ? (history.reduce((sum, h) => sum + h.turnsUsed, 0) / totalRuns).toFixed(1)
      : '0.0';

  const cardSurface = isDark
    ? 'border-white/10 bg-[#141221]'
    : themeId === 'editorial'
      ? 'border-indigo-950/10 bg-white shadow-xs'
      : 'border-orange-950/10 bg-white shadow-xs';

  const primaryBtn = isDark
    ? 'bg-violet-600 text-white hover:bg-violet-500'
    : themeId === 'editorial'
      ? 'bg-violet-600 text-white hover:bg-violet-700'
      : 'bg-[#F97316] text-white hover:bg-orange-600';

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8">
      <div className={`flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-end sm:justify-between ${isDark ? 'border-white/10' : 'border-stone-900/10'}`}>
        <div>
          <p className={`text-xs font-medium ${isDark ? 'text-violet-300' : 'text-violet-700'}`}>
            Mastery Metrics · Session History Track · Checkpoint Breakdown
          </p>
          <h1 className={`mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl ${isDark ? 'text-white' : 'text-stone-950'}`}>
            Analytics & Session History
          </h1>
          <p className={`mt-1 max-w-2xl text-sm ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
            Inspect every tutoring run, topic checkpoint coverage, hints consumed, and detailed
            Understanding Summaries across your active browser session.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Analytics sections"
          className={`flex items-center gap-1 rounded-xl border p-1 ${
            isDark ? 'border-white/10 bg-white/[0.04]' : 'border-stone-200 bg-white'
          }`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'analytics'}
            onClick={() => setActiveTab('analytics')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              activeTab === 'analytics' ? primaryBtn : isDark ? 'text-slate-300' : 'text-stone-700'
            }`}
          >
            History & Mastery
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'summary'}
            onClick={() => setActiveTab('summary')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              activeTab === 'summary' ? primaryBtn : isDark ? 'text-slate-300' : 'text-stone-700'
            }`}
          >
            Understanding Summary
          </button>
        </div>
      </div>

      {activeTab === 'summary' ? (
        <UnderstandingSummary
          summary={displayedSummary}
          hasActiveSession={hasActiveSession}
          onStartLearning={() => onStartLearning()}
          onBackToWorkspace={onBackToWorkspace}
          onRestart={onRestart}
          isRestarting={isRestarting}
        />
      ) : (
        <div className="mt-6 space-y-6">
          {/* Top KPI Row */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className={`rounded-2xl border p-5 ${cardSurface}`}>
              <div className="flex items-center gap-2 text-xs font-medium text-stone-500 dark:text-slate-400">
                <History className="h-3.5 w-3.5" />
                <span>Tracked Runs</span>
              </div>
              <div className={`mt-2 font-mono text-2xl font-bold tabular-nums ${isDark ? 'text-white' : 'text-stone-950'}`}>
                {totalRuns}
              </div>
            </div>
            <div className={`rounded-2xl border p-5 ${cardSurface}`}>
              <div className="flex items-center gap-2 text-xs font-medium text-stone-500 dark:text-slate-400">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span>Mastered Runs</span>
              </div>
              <div className={`mt-2 font-mono text-2xl font-bold tabular-nums ${isDark ? 'text-white' : 'text-stone-950'}`}>
                {completedRuns}
              </div>
            </div>
            <div className={`rounded-2xl border p-5 ${cardSurface}`}>
              <div className="flex items-center gap-2 text-xs font-medium text-stone-500 dark:text-slate-400">
                <Award className="h-3.5 w-3.5 text-violet-500" />
                <span>Unique Checkpoints Proven</span>
              </div>
              <div className={`mt-2 font-mono text-2xl font-bold tabular-nums ${isDark ? 'text-white' : 'text-stone-950'}`}>
                {totalCheckpointsProven}
              </div>
            </div>
            <div className={`rounded-2xl border p-5 ${cardSurface}`}>
              <div className="flex items-center gap-2 text-xs font-medium text-stone-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                <span>Avg Turns / Run</span>
              </div>
              <div className={`mt-2 font-mono text-2xl font-bold tabular-nums ${isDark ? 'text-white' : 'text-stone-950'}`}>
                {avgTurns} / 3
              </div>
            </div>
          </div>

          {/* Two-column Analytics + History Track */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Topic Coverage Bars */}
            <section className={`rounded-3xl border p-6 lg:col-span-5 ${cardSurface}`}>
              <div className="flex items-center gap-2">
                <BarChart3 className={`h-4 w-4 ${isDark ? 'text-violet-300' : 'text-violet-600'}`} />
                <h2 className={`font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                  Topic Mastery Breakdown
                </h2>
              </div>
              <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                Best checkpoint coverage achieved across all active tracks.
              </p>

              <div className="mt-5 space-y-4">
                {conceptCards.map((card) => {
                  const runsForCard = history.filter((h) => h.conceptCardId === card.id);
                  const bestCount = runsForCard.reduce(
                    (max, r) => Math.max(max, r.checkpointsDemonstrated.length),
                    0,
                  );
                  const total = Math.max(1, card.evaluationCheckpoints.length);
                  const pct = Math.round((bestCount / total) * 100);

                  return (
                    <div key={card.id}>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className={`font-semibold truncate ${isDark ? 'text-white' : 'text-stone-900'}`}>
                          {card.title.split(':')[0]}
                        </span>
                        <span className={`font-mono tabular-nums shrink-0 ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                          {bestCount}/{total} ({pct}%) · {runsForCard.length} run(s)
                        </span>
                      </div>
                      <div className={`mt-1.5 h-2.5 w-full overflow-hidden rounded-full ${isDark ? 'bg-white/10' : 'bg-stone-100'}`}>
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            pct === 100 ? 'bg-emerald-500' : 'bg-violet-600'
                          }`}
                          style={{ width: `${Math.max(pct, 4)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Session History Track */}
            <section className={`rounded-3xl border p-6 lg:col-span-7 ${cardSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className={`font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    Session History Track
                  </h2>
                  <p className={`mt-0.5 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                    Ephemeral log of Study Hub, Learning OS, and Evaluation Lab runs.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className={`flex items-center gap-1 rounded-lg border p-0.5 text-xs ${isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'}`}>
                    {(['ALL', 'COMPLETED', 'ACTIVE', 'TERMINAL'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setStatusFilter(f)}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                          statusFilter === f
                            ? primaryBtn
                            : isDark
                              ? 'text-slate-300'
                              : 'text-stone-700'
                        }`}
                      >
                        {f === 'ALL' ? 'All' : f === 'COMPLETED' ? 'Completed' : f === 'ACTIVE' ? 'Active' : 'Ended'}
                      </button>
                    ))}
                  </div>
                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearHistory}
                      aria-label="Clear session history"
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                        isDark ? 'border-white/10 text-slate-300 hover:bg-white/5' : 'border-stone-200 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              {filteredHistory.length === 0 ? (
                <div className={`mt-6 rounded-2xl border p-8 text-center ${isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'}`}>
                  <p className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                    No tutoring runs match this filter yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => onStartLearning()}
                    className={`mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${primaryBtn}`}
                  >
                    <span>Start a Learning Run</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="mt-4 space-y-2.5 max-h-[420px] overflow-y-auto custom-scroll pr-1">
                  {filteredHistory.map((item) => (
                    <div
                      key={item.sessionId}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                        isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className={`flex flex-wrap items-center gap-2 text-xs font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                          <span className="truncate">{item.conceptTitle.split(':')[0]}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-mono text-[11px] ${
                              item.status === 'COMPLETED'
                                ? 'text-emerald-600 dark:text-emerald-300'
                                : item.status === 'SOLUTION_REVEALED'
                                  ? 'text-amber-600 dark:text-amber-300'
                                  : 'text-violet-600 dark:text-violet-300'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <div className={`mt-1 flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                          <span>Turns: {item.turnsUsed}/{item.maxTurns}</span>
                          <span aria-hidden="true">·</span>
                          <span>Hints: {item.hintsUsed}/{item.maxHints}</span>
                          <span aria-hidden="true">·</span>
                          <span>Checkpoints: {item.checkpointsDemonstrated.length}/{item.totalCheckpoints}</span>
                          <span aria-hidden="true">·</span>
                          <span>{new Date(item.updatedAt).toLocaleTimeString()}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.summarySnapshot && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedHistoryId(item.sessionId);
                              setActiveTab('summary');
                            }}
                            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                              isDark ? 'border-white/15 bg-white/[0.05] text-white hover:bg-white/10' : 'border-stone-200 bg-white text-stone-900 hover:bg-stone-100'
                            }`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Inspect</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onStartLearning(item.conceptCardId)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${primaryBtn}`}
                        >
                          Replay Topic
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </main>
  );
}
