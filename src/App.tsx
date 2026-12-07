import { AlertCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AnalyticsHistoryPage } from './components/AnalyticsHistoryPage';
import { CodeLabWorkspace } from './components/CodeLabWorkspace';
import { LandingPage } from './components/LandingPage';
import { LearningOsPage } from './components/LearningOsPage';
import { LearningWorkspace } from './components/LearningWorkspace';
import { TechLabPage } from './components/TechLabPage';
import { type AppPage, SidebarRail, TopBar } from './components/TopBar';
import { UiThemeProvider, UiThemeSwitcher, useUiTheme } from './context/UiThemeContext';
import {
  askOpenQuestion,
  createTutoringSession,
  fetchConceptCards,
  fetchSessionSummary,
  restartTutoringSession,
  revealSolution,
  submitClarificationQuestion,
  submitTutoringAttempt,
} from './services/apiClient';
import type {
  OpenAskAction,
  PublicConceptCard,
  PublicSessionView,
  SessionHistoryEntry,
  SessionSummary,
} from './types/client';

function AppShell() {
  const { themeId, isDark } = useUiTheme();
  const [currentPage, setCurrentPage] = useState<AppPage>('overview');
  const [workspaceTab, setWorkspaceTab] = useState<'notes' | 'problem' | 'coding'>('notes');
  const [conceptCards, setConceptCards] = useState<PublicConceptCard[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string>('binary-search-fundamentals');
  const [conceptCard, setConceptCard] = useState<PublicConceptCard | null>(null);
  const [session, setSession] = useState<PublicSessionView | null>(null);
  // Kept strictly in React memory (never persisted to localStorage/sessionStorage)
  const [sessionToken, setSessionToken] = useState<string>('');
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [history, setHistory] = useState<SessionHistoryEntry[]>([]);

  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const upsertHistoryEntry = useCallback(
    (
      nextSession: PublicSessionView,
      card: PublicConceptCard,
      source: SessionHistoryEntry['source'],
      summarySnapshot?: SessionSummary,
    ) => {
      const entry: SessionHistoryEntry = {
        sessionId: nextSession.id,
        conceptCardId: card.id,
        conceptTitle: card.title,
        topic: card.topic,
        source,
        status: nextSession.status,
        turnsUsed: nextSession.turnCount,
        maxTurns: nextSession.maxTurns,
        hintsUsed: nextSession.hintsUsed,
        maxHints: nextSession.maxHints,
        clarificationsUsed: nextSession.clarificationsUsed,
        understandingLevel: nextSession.understandingLevel,
        checkpointsDemonstrated: summarySnapshot
          ? summarySnapshot.checkpointsDemonstrated
          : nextSession.identifiedConcepts,
        totalCheckpoints: card.evaluationCheckpoints.length,
        solutionRevealed: nextSession.solutionRevealed,
        updatedAt: new Date().toISOString(),
        summarySnapshot,
      };

      setHistory((prev) => [entry, ...prev.filter((h) => h.sessionId !== nextSession.id)]);
    },
    [],
  );

  const refreshConceptCards = useCallback(async () => {
    try {
      const data = await fetchConceptCards();
      if (data.conceptCards.length > 0) {
        setConceptCards(data.conceptCards);
      }
    } catch {
      // Non-blocking initial card fetch
    }
  }, []);

  useEffect(() => {
    void refreshConceptCards();
  }, [refreshConceptCards]);

  const startFreshSession = async (
    initialTab: 'notes' | 'problem' | 'coding' = 'notes',
    overrideCardId?: string,
    source: SessionHistoryEntry['source'] = 'study-hub',
  ) => {
    const targetCardId = overrideCardId ?? selectedCardId;
    setSelectedCardId(targetCardId);
    setWorkspaceTab(initialTab);
    setIsCreatingSession(true);
    setErrorMessage(null);
    try {
      const created = await createTutoringSession(targetCardId);
      setSession(created.session);
      setSessionToken(created.sessionToken);
      setConceptCard(created.conceptCard);
      setSummary(null);
      upsertHistoryEntry(created.session, created.conceptCard, source);
      setCurrentPage('study-hub');
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to start a tutoring session right now.',
      );
    } finally {
      setIsCreatingSession(false);
    }
  };

  const handleNavigate = (page: AppPage) => {
    setErrorMessage(null);
    if (page === 'study-hub') {
      if (!session || session.conceptCardId !== selectedCardId) {
        void startFreshSession('notes', selectedCardId);
        return;
      }
    }
    if (page === 'analytics') {
      if (session && sessionToken) {
        void handleViewSummary();
        return;
      }
      setCurrentPage('analytics');
      return;
    }
    setCurrentPage(page);
  };

  const handleSubmitAttempt = async (text: string) => {
    if (!session || !sessionToken || !conceptCard) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await submitTutoringAttempt(session.id, sessionToken, text);
      setSession(res.session);

      let latestSummary: SessionSummary | undefined;
      if (
        res.session.status === 'COMPLETED' ||
        res.session.status === 'EXHAUSTED' ||
        res.session.status === 'SOLUTION_REVEALED'
      ) {
        const sumRes = await fetchSessionSummary(res.session.id, sessionToken);
        setSummary(sumRes.summary);
        latestSummary = sumRes.summary;
      }
      upsertHistoryEntry(res.session, conceptCard, 'study-hub', latestSummary);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to evaluate your response.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitClarification = async (question: string) => {
    if (!session || !sessionToken || !conceptCard) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await submitClarificationQuestion(session.id, sessionToken, question);
      setSession(res.session);
      upsertHistoryEntry(res.session, conceptCard, 'study-hub');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to process clarification.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAskOpenQuestion = async (question: string, action: OpenAskAction = 'auto') => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      let targetSession = session;
      let targetToken = sessionToken;
      let targetCard = conceptCard;

      if (!targetSession || !targetToken || !targetCard) {
        const created = await createTutoringSession(selectedCardId);
        targetSession = created.session;
        targetToken = created.sessionToken;
        targetCard = created.conceptCard;
        setSession(targetSession);
        setSessionToken(targetToken);
        setConceptCard(targetCard);
        setSummary(null);
      }

      const res = await askOpenQuestion(targetSession.id, targetToken, question, action);
      setSession(res.session);
      upsertHistoryEntry(res.session, targetCard, 'study-hub');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to answer your question.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetCodeLabSession = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const created = await createTutoringSession(selectedCardId);
      setSession(created.session);
      setSessionToken(created.sessionToken);
      setConceptCard(created.conceptCard);
      setSummary(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to start a fresh thread.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleShowSolution = async () => {
    if (!session || !sessionToken || !conceptCard) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await revealSolution(session.id, sessionToken);
      setSession(res.session);
      setSummary(res.summary);
      upsertHistoryEntry(res.session, conceptCard, 'study-hub', res.summary);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to reveal solution.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestart = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      if (session && sessionToken) {
        const restarted = await restartTutoringSession(session.id, sessionToken);
        setSession(restarted.session);
        setSessionToken(restarted.sessionToken);
        setConceptCard(restarted.conceptCard);
        upsertHistoryEntry(restarted.session, restarted.conceptCard, 'study-hub');
      } else {
        await startFreshSession('notes', selectedCardId);
      }
      setSummary(null);
      setCurrentPage('study-hub');
    } catch {
      await startFreshSession('notes', selectedCardId);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewSummary = async () => {
    if (!session || !sessionToken) {
      setSummary(null);
      setCurrentPage('analytics');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await fetchSessionSummary(session.id, sessionToken);
      setSummary(res.summary);
      if (conceptCard) {
        upsertHistoryEntry(session, conceptCard, 'study-hub', res.summary);
      }
      setCurrentPage('analytics');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load summary.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const rootBg =
    themeId === 'midnight'
      ? 'bg-midnight-canvas text-slate-100'
      : themeId === 'editorial'
        ? 'bg-editorial-grid text-stone-950'
        : 'bg-ivory-canvas text-stone-950';

  const footerClass = isDark
    ? 'border-white/10 bg-[#0D0C17] text-slate-400'
    : themeId === 'editorial'
      ? 'border-indigo-950/10 bg-[#FAF9FD] text-stone-600'
      : 'border-orange-950/10 bg-[#FFF6F1] text-stone-600';

  return (
    <div className={`min-h-screen flex flex-col ${rootBg}`}>
      <a
        href="#main-content"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-stone-950 focus:shadow-lg"
      >
        Skip to main content
      </a>
      <TopBar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onStartLearning={() => void startFreshSession('notes', selectedCardId)}
        isCreatingSession={isCreatingSession}
      />
      <UiThemeSwitcher />

      <div className="flex flex-1">
        {themeId === 'midnight' && (
          <SidebarRail
            currentPage={currentPage}
            onNavigate={handleNavigate}
            onRestartOrStart={() =>
              void (session ? handleRestart() : startFreshSession('notes', selectedCardId))
            }
          />
        )}

        <div id="main-content" tabIndex={-1} className="flex-1 min-w-0">
          {currentPage !== 'study-hub' && errorMessage && (
            <div className="mx-auto mt-5 max-w-[1440px] px-4 sm:px-6 lg:px-8">
              <div
                role="alert"
                className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-sm ${
                  isDark
                    ? 'border-red-400/30 bg-red-500/10 text-red-200'
                    : 'border-red-300 bg-red-50 text-red-900'
                }`}
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  className="text-xs font-semibold underline"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {currentPage === 'overview' && (
            <LandingPage
              conceptCards={conceptCards}
              selectedCardId={selectedCardId}
              history={history}
              onSelectCard={setSelectedCardId}
              onStartLearning={(tab, cardId) =>
                void startFreshSession(tab ?? 'notes', cardId ?? selectedCardId)
              }
              onOpenLearningOs={() => setCurrentPage('learning-os')}
              onOpenAnalytics={() => handleNavigate('analytics')}
              onOpenTech={() => setCurrentPage('tech')}
              isCreatingSession={isCreatingSession}
            />
          )}

          {currentPage === 'study-hub' && session && conceptCard && (
            <LearningWorkspace
              conceptCard={conceptCard}
              conceptCards={conceptCards}
              session={session}
              initialTab={workspaceTab}
              isSubmitting={isSubmitting}
              errorMessage={errorMessage}
              onDismissError={() => setErrorMessage(null)}
              onSelectTopic={(cardId) => void startFreshSession('notes', cardId, 'study-hub')}
              onOpenAnyCodingSolver={() => setCurrentPage('code-lab')}
              onSubmitAttempt={handleSubmitAttempt}
              onSubmitClarification={handleSubmitClarification}
              onAskOpenQuestion={handleAskOpenQuestion}
              onShowSolution={handleShowSolution}
              onRestart={handleRestart}
              onViewSummary={handleViewSummary}
            />
          )}

          {currentPage === 'code-lab' && (
            <CodeLabWorkspace
              session={session}
              isSubmitting={isSubmitting}
              onAskCodingQuestion={handleAskOpenQuestion}
              onResetSession={handleResetCodeLabSession}
            />
          )}

          {currentPage === 'learning-os' && (
            <LearningOsPage
              conceptCards={conceptCards}
              onStartTutoringForCard={(cardId, tab) =>
                void startFreshSession(tab ?? 'notes', cardId, 'learning-os')
              }
              onOpenAnalytics={() => handleNavigate('analytics')}
              onOpenTech={() => setCurrentPage('tech')}
              isCreatingSession={isCreatingSession}
            />
          )}

          {currentPage === 'analytics' && (
            <AnalyticsHistoryPage
              conceptCards={conceptCards}
              history={history}
              activeSummary={summary}
              hasActiveSession={Boolean(session)}
              onStartLearning={(cardId) =>
                void startFreshSession('notes', cardId ?? selectedCardId)
              }
              onBackToWorkspace={() => handleNavigate('study-hub')}
              onRestart={handleRestart}
              onClearHistory={() => setHistory([])}
              isRestarting={isSubmitting}
            />
          )}

          {currentPage === 'tech' && (
            <TechLabPage
              conceptCards={conceptCards}
              onCardsUpdated={refreshConceptCards}
              onStartWithCard={(cardId) => void startFreshSession('notes', cardId)}
              onRecordScenarioRun={(entry) =>
                setHistory((prev) => [entry, ...prev.filter((h) => h.sessionId !== entry.sessionId)])
              }
            />
          )}
        </div>
      </div>

      <footer className={`border-t py-5 ${footerClass}`}>
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-3 px-4 text-xs sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <span>LearnWise AI · Teach, Don't Tell Socratic Learning Companion</span>
          <span>No personal student data stored · Short-lived ephemeral sessions</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <UiThemeProvider>
      <AppShell />
    </UiThemeProvider>
  );
}
