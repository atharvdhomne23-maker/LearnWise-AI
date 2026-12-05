import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EvaluationLab } from './components/EvaluationLab';
import { LandingPage } from './components/LandingPage';
import { LearningWorkspace } from './components/LearningWorkspace';
import { type AppPage, SidebarRail, TopBar } from './components/TopBar';
import { UnderstandingSummary } from './components/UnderstandingSummary';
import { UiThemeProvider, UiThemeSwitcher, useUiTheme } from './context/UiThemeContext';
import {
  createTutoringSession,
  fetchConceptCards,
  fetchSessionSummary,
  restartTutoringSession,
  revealSolution,
  submitClarificationQuestion,
  submitTutoringAttempt,
} from './services/apiClient';
import type { PublicConceptCard, PublicSessionView, SessionSummary } from './types/client';

function AppShell() {
  const { themeId, isDark } = useUiTheme();
  const [currentPage, setCurrentPage] = useState<AppPage>('overview');
  const [workspaceTab, setWorkspaceTab] = useState<'notes' | 'problem' | 'coding'>('notes');
  const [defaultCard, setDefaultCard] = useState<PublicConceptCard | null>(null);
  const [conceptCard, setConceptCard] = useState<PublicConceptCard | null>(null);
  const [session, setSession] = useState<PublicSessionView | null>(null);
  // Kept strictly in React memory (never persisted to localStorage/sessionStorage)
  const [sessionToken, setSessionToken] = useState<string>('');
  const [summary, setSummary] = useState<SessionSummary | null>(null);

  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchConceptCards()
      .then((data) => {
        if (data.conceptCards.length > 0) {
          setDefaultCard(data.conceptCards[0]);
        }
      })
      .catch(() => {
        // Non-blocking initial card fetch; fallback copy exists in LandingPage
      });
  }, []);

  const startFreshSession = async (initialTab: 'notes' | 'problem' | 'coding' = 'notes') => {
    setWorkspaceTab(initialTab);
    setIsCreatingSession(true);
    setErrorMessage(null);
    try {
      const created = await createTutoringSession('binary-search-fundamentals');
      setSession(created.session);
      setSessionToken(created.sessionToken);
      setConceptCard(created.conceptCard);
      setSummary(null);
      setCurrentPage('workspace');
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
    if (page === 'workspace' && !session) {
      void startFreshSession('notes');
      return;
    }
    if (page === 'summary') {
      if (session && sessionToken) {
        void handleViewSummary();
      } else {
        setSummary(null);
        setCurrentPage('summary');
      }
      return;
    }
    setCurrentPage(page);
  };

  const handleSubmitAttempt = async (text: string) => {
    if (!session || !sessionToken) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await submitTutoringAttempt(session.id, sessionToken, text);
      setSession(res.session);
      if (
        res.session.status === 'COMPLETED' ||
        res.session.status === 'EXHAUSTED' ||
        res.session.status === 'SOLUTION_REVEALED'
      ) {
        const sumRes = await fetchSessionSummary(res.session.id, sessionToken);
        setSummary(sumRes.summary);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to evaluate your response.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitClarification = async (question: string) => {
    if (!session || !sessionToken) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await submitClarificationQuestion(session.id, sessionToken, question);
      setSession(res.session);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to process clarification.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleShowSolution = async () => {
    if (!session || !sessionToken) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await revealSolution(session.id, sessionToken);
      setSession(res.session);
      setSummary(res.summary);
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
      } else {
        await startFreshSession();
      }
      setSummary(null);
      setCurrentPage('workspace');
    } catch {
      await startFreshSession();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewSummary = async () => {
    if (!session || !sessionToken) {
      setSummary(null);
      setCurrentPage('summary');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await fetchSessionSummary(session.id, sessionToken);
      setSummary(res.summary);
      setCurrentPage('summary');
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
      ? 'border-stone-900/10 bg-[#F6F1E7] text-stone-600'
      : 'border-orange-950/10 bg-[#FFF6F1] text-stone-600';

  return (
    <div className={`min-h-screen flex flex-col ${rootBg}`}>
      <TopBar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onStartLearning={() => void startFreshSession('notes')}
      />
      <UiThemeSwitcher />

      <div className="flex flex-1">
        {themeId === 'midnight' && (
          <SidebarRail
            currentPage={currentPage}
            onNavigate={handleNavigate}
            onRestartOrStart={() => void (session ? handleRestart() : startFreshSession())}
          />
        )}

        <div className="flex-1 min-w-0">
          {currentPage === 'overview' && errorMessage && (
            <div className="mx-auto mt-6 max-w-[1440px] px-4 sm:px-6 lg:px-8">
              <div
                role="alert"
                className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
                  isDark
                    ? 'border-red-400/30 bg-red-500/10 text-red-200'
                    : 'border-red-300 bg-red-50 text-red-900'
                }`}
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            </div>
          )}

          {currentPage === 'overview' && (
            <LandingPage
              conceptCard={defaultCard}
              onStartLearning={(tab) => void startFreshSession(tab ?? 'notes')}
              onOpenEvaluationLab={() => setCurrentPage('evaluation')}
              isCreatingSession={isCreatingSession}
            />
          )}

          {currentPage === 'workspace' && session && conceptCard && (
            <LearningWorkspace
              conceptCard={conceptCard}
              session={session}
              initialTab={workspaceTab}
              isSubmitting={isSubmitting}
              errorMessage={errorMessage}
              onDismissError={() => setErrorMessage(null)}
              onSubmitAttempt={handleSubmitAttempt}
              onSubmitClarification={handleSubmitClarification}
              onShowSolution={handleShowSolution}
              onRestart={handleRestart}
              onViewSummary={handleViewSummary}
            />
          )}

          {currentPage === 'summary' && (
            <UnderstandingSummary
              summary={summary}
              hasActiveSession={Boolean(session)}
              onStartLearning={() => void startFreshSession('notes')}
              onBackToWorkspace={() => setCurrentPage('workspace')}
              onRestart={handleRestart}
              isRestarting={isSubmitting}
            />
          )}

          {currentPage === 'evaluation' && <EvaluationLab />}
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
