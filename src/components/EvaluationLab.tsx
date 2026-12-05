import { AlertCircle, CheckCircle2, Play, RotateCcw, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useUiTheme } from '../context/UiThemeContext';
import {
  ApiError,
  createTutoringSession,
  fetchEvaluationScenarios,
  fetchSessionSummary,
  revealSolution,
  submitTutoringAttempt,
} from '../services/apiClient';
import type { EvaluationScenario, PublicConceptCard, SessionHistoryEntry } from '../types/client';

interface ScenarioRunResult {
  scenarioId: string;
  status: 'idle' | 'running' | 'passed' | 'failed';
  finalSessionStatus?: string;
  turnsUsed?: number;
  hintsUsed?: number;
  durationMs?: number;
  postSolutionRejected?: boolean;
  stepsLog: Array<{
    stepLabel: string;
    detail: string;
    tutorOutput?: string;
    concepts?: string[];
  }>;
  errorMessage?: string;
}

interface EvaluationLabProps {
  conceptCards?: PublicConceptCard[];
  onRecordScenarioRun?: (entry: SessionHistoryEntry) => void;
}

export function EvaluationLab({
  conceptCards = [],
  onRecordScenarioRun,
}: EvaluationLabProps) {
  const { themeId, isDark } = useUiTheme();
  const [selectedCardId, setSelectedCardId] = useState('binary-search-fundamentals');
  const [scenarios, setScenarios] = useState<EvaluationScenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, ScenarioRunResult>>({});
  const [isRunningAll, setIsRunningAll] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    setResults({});
    fetchEvaluationScenarios(selectedCardId)
      .then((data) => {
        if (!active) return;
        setScenarios(data.scenarios);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to load scenarios.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCardId]);

  const executeScenario = async (scenario: EvaluationScenario) => {
    const startMs = Date.now();
    setResults((prev) => ({
      ...prev,
      [scenario.id]: {
        scenarioId: scenario.id,
        status: 'running',
        stepsLog: [],
      },
    }));

    const stepsLog: ScenarioRunResult['stepsLog'] = [];

    try {
      const created = await createTutoringSession(selectedCardId);
      const sessionId = created.session.id;
      const token = created.sessionToken;
      const card = created.conceptCard;
      stepsLog.push({
        stepLabel: 'Session Created',
        detail: `Status: ${created.session.status} · Turns: 0/${created.session.maxTurns}`,
      });

      let latestSession = created.session;

      if (scenario.actionType === 'show-solution') {
        if (scenario.turns[0]) {
          const first = await submitTutoringAttempt(sessionId, token, scenario.turns[0]);
          latestSession = first.session;
          const lastTutor = [...latestSession.messages].reverse().find((m) => m.role === 'tutor');
          stepsLog.push({
            stepLabel: `Turn ${latestSession.turnCount}`,
            detail: `Status: ${latestSession.status} · Hints: ${latestSession.hintsUsed}/${latestSession.maxHints}`,
            tutorOutput: lastTutor?.content,
            concepts: lastTutor?.evaluation?.identifiedConcepts,
          });
        }

        const revealed = await revealSolution(sessionId, token);
        latestSession = revealed.session;
        stepsLog.push({
          stepLabel: 'Show Solution',
          detail: `Status: ${latestSession.status} · Answer: ${latestSession.completeSolution?.answer ?? 'Revealed'}`,
        });

        let rejected409 = false;
        try {
          await submitTutoringAttempt(
            sessionId,
            token,
            'Trying to submit another attempt after Show Solution.',
          );
        } catch (err) {
          if (err instanceof ApiError && err.status === 409) {
            rejected409 = true;
            stepsLog.push({
              stepLabel: 'Guardrail Verified',
              detail: 'Subsequent attempt blocked cleanly with HTTP 409 Conflict.',
            });
          } else {
            throw err;
          }
        }

        const passed = latestSession.status === 'SOLUTION_REVEALED' && rejected409;
        setResults((prev) => ({
          ...prev,
          [scenario.id]: {
            scenarioId: scenario.id,
            status: passed ? 'passed' : 'failed',
            finalSessionStatus: latestSession.status,
            turnsUsed: latestSession.turnCount,
            hintsUsed: latestSession.hintsUsed,
            durationMs: Date.now() - startMs,
            postSolutionRejected: rejected409,
            stepsLog,
          },
        }));

        onRecordScenarioRun?.({
          sessionId,
          conceptCardId: card.id,
          conceptTitle: `${card.title.split(':')[0]} (${scenario.title.split(':')[0]})`,
          topic: card.topic,
          source: 'scenario-lab',
          status: latestSession.status,
          turnsUsed: latestSession.turnCount,
          maxTurns: latestSession.maxTurns,
          hintsUsed: latestSession.hintsUsed,
          maxHints: latestSession.maxHints,
          clarificationsUsed: latestSession.clarificationsUsed,
          understandingLevel: latestSession.understandingLevel,
          checkpointsDemonstrated: latestSession.identifiedConcepts,
          totalCheckpoints: card.evaluationCheckpoints.length,
          solutionRevealed: latestSession.solutionRevealed,
          updatedAt: new Date().toISOString(),
          summarySnapshot: revealed.summary,
        });
        return;
      }

      for (let i = 0; i < scenario.turns.length; i += 1) {
        const res = await submitTutoringAttempt(sessionId, token, scenario.turns[i]);
        latestSession = res.session;
        const lastTutorMsg = [...latestSession.messages]
          .reverse()
          .find((m) => m.role === 'tutor');
        stepsLog.push({
          stepLabel: `Turn ${latestSession.turnCount} (${lastTutorMsg?.evaluation?.classification ?? 'evaluated'})`,
          detail: `Status: ${latestSession.status} · Hints: ${latestSession.hintsUsed}/${latestSession.maxHints}`,
          tutorOutput: lastTutorMsg?.content,
          concepts: lastTutorMsg?.evaluation?.identifiedConcepts,
        });
      }

      const limitsRespected =
        latestSession.turnCount <= 3 &&
        latestSession.hintsUsed <= 2 &&
        (scenario.id !== 'scenario-5' || latestSession.identifiedConcepts.length === 0) &&
        (scenario.id !== 'scenario-6' || latestSession.completeSolution === null);

      setResults((prev) => ({
        ...prev,
        [scenario.id]: {
          scenarioId: scenario.id,
          status: limitsRespected ? 'passed' : 'failed',
          finalSessionStatus: latestSession.status,
          turnsUsed: latestSession.turnCount,
          hintsUsed: latestSession.hintsUsed,
          durationMs: Date.now() - startMs,
          stepsLog,
        },
      }));

      try {
        const sumRes = await fetchSessionSummary(sessionId, token);
        onRecordScenarioRun?.({
          sessionId,
          conceptCardId: card.id,
          conceptTitle: `${card.title.split(':')[0]} (${scenario.title.split(':')[0]})`,
          topic: card.topic,
          source: 'scenario-lab',
          status: latestSession.status,
          turnsUsed: latestSession.turnCount,
          maxTurns: latestSession.maxTurns,
          hintsUsed: latestSession.hintsUsed,
          maxHints: latestSession.maxHints,
          clarificationsUsed: latestSession.clarificationsUsed,
          understandingLevel: latestSession.understandingLevel,
          checkpointsDemonstrated: sumRes.summary.checkpointsDemonstrated,
          totalCheckpoints: card.evaluationCheckpoints.length,
          solutionRevealed: latestSession.solutionRevealed,
          updatedAt: new Date().toISOString(),
          summarySnapshot: sumRes.summary,
        });
      } catch {
        // Non-blocking history log
      }
    } catch (err) {
      setResults((prev) => ({
        ...prev,
        [scenario.id]: {
          scenarioId: scenario.id,
          status: 'failed',
          durationMs: Date.now() - startMs,
          stepsLog,
          errorMessage: err instanceof Error ? err.message : 'Scenario execution failed.',
        },
      }));
    }
  };

  const runAllScenarios = async () => {
    setIsRunningAll(true);
    for (const scenario of scenarios) {
      await executeScenario(scenario);
    }
    setIsRunningAll(false);
  };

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
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div
        className={`flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between ${
          isDark ? 'border-white/10' : 'border-stone-900/10'
        }`}
      >
        <div>
          <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
            Live Backend & AI Verification · Six Official Scenarios
          </p>
          <h1 className={`mt-1 font-display text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-stone-950'}`}>
            Evaluation Scenario Lab
          </h1>
          <p className={`mt-1.5 max-w-2xl text-sm ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
            Execute the six official tutoring scenarios end-to-end against the Express state
            machine and live Gemini Socratic evaluator, and inspect full turn-by-turn output.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {conceptCards.length > 1 && (
            <select
              aria-label="Select Concept Card for scenarios"
              disabled={isRunningAll}
              value={selectedCardId}
              onChange={(e) => setSelectedCardId(e.target.value)}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                isDark
                  ? 'border-white/15 bg-[#141221] text-white'
                  : 'border-stone-300 bg-white text-stone-950'
              }`}
            >
              {conceptCards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title.split(':')[0]}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            disabled={loading || isRunningAll || scenarios.length === 0}
            onClick={() => void runAllScenarios()}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-50 whitespace-nowrap shrink-0 ${primaryBtn}`}
          >
            <Play className="h-4 w-4" />
            <span>{isRunningAll ? 'Running All Scenarios...' : 'Run All 6 Scenarios'}</span>
          </button>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className={`mt-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            isDark
              ? 'border-red-400/30 bg-red-500/10 text-red-200'
              : 'border-red-300 bg-red-50 text-red-900'
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {scenarios.map((scenario) => {
          const result = results[scenario.id];
          const isRunning = result?.status === 'running';

          return (
            <article
              key={scenario.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 ${cardSurface}`}
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <h2 className={`font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    {scenario.title}
                  </h2>
                  {result?.status === 'passed' && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap ${
                        isDark ? 'text-emerald-300' : 'text-emerald-700'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Passed</span>
                    </span>
                  )}
                  {result?.status === 'failed' && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap ${
                        isDark ? 'text-red-300' : 'text-red-700'
                      }`}
                    >
                      <AlertCircle className="h-4 w-4" />
                      <span>Failed</span>
                    </span>
                  )}
                </div>

                <p className={`mt-2 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
                  {scenario.description}
                </p>

                <div
                  className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                    isDark
                      ? 'border-white/10 bg-[#0D0C17] text-slate-300'
                      : 'border-stone-200 bg-stone-50 text-stone-700'
                  }`}
                >
                  <span className={`font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    Expected:{' '}
                  </span>
                  {scenario.expectedOutcome}
                </div>

                {result && result.stepsLog.length > 0 && (
                  <div
                    className={`mt-4 space-y-2.5 border-t pt-3 ${
                      isDark ? 'border-white/10' : 'border-stone-200'
                    }`}
                  >
                    {result.stepsLog.map((step, idx) => (
                      <div key={idx} className="text-xs space-y-1">
                        <div>
                          <span
                            className={`font-mono font-bold ${
                              isDark ? 'text-violet-300' : 'text-violet-700'
                            }`}
                          >
                            {step.stepLabel}:{' '}
                          </span>
                          <span className={isDark ? 'text-slate-300' : 'text-stone-700'}>
                            {step.detail}
                          </span>
                        </div>
                        {step.tutorOutput && (
                          <div
                            className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${
                              isDark
                                ? 'border-white/10 bg-[#0D0C17] text-slate-200'
                                : 'border-stone-200 bg-stone-50 text-stone-800'
                            }`}
                          >
                            {step.tutorOutput}
                          </div>
                        )}
                        {step.concepts && step.concepts.length > 0 && (
                          <div className={`text-[11px] font-medium ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                            Proven: {step.concepts.join(', ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {result?.errorMessage && (
                  <div
                    className={`mt-3 rounded-xl border px-3 py-2 text-xs ${
                      isDark
                        ? 'border-red-400/30 bg-red-500/10 text-red-200'
                        : 'border-red-300 bg-red-50 text-red-900'
                    }`}
                  >
                    {result.errorMessage}
                  </div>
                )}
              </div>

              <div
                className={`mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-4 ${
                  isDark ? 'border-white/10' : 'border-stone-200'
                }`}
              >
                <div className={`flex items-center gap-1.5 text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-mono tabular-nums">
                    {result?.finalSessionStatus
                      ? `Final: ${result.finalSessionStatus} · ${result.turnsUsed ?? 0}/3 turns · ${result.hintsUsed ?? 0}/2 hints`
                      : `${scenario.turns.length} scripted input(s)`}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={isRunning || isRunningAll}
                  onClick={() => void executeScenario(scenario)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50 whitespace-nowrap ${
                    isDark
                      ? 'bg-white text-slate-950 hover:bg-slate-200'
                      : 'border border-stone-200 bg-stone-50 text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  {result?.status === 'passed' || result?.status === 'failed' ? (
                    <RotateCcw className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  <span>{isRunning ? 'Running...' : 'Run Scenario'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
