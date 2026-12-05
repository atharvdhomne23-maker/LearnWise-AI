import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  KeyRound,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useUiTheme } from '../context/UiThemeContext';
import {
  type AdminStatusResponse,
  bootstrapAdminPasscode,
  deleteAdminConceptCard,
  fetchAdminConceptCards,
  fetchAdminStatus,
  loginAdminPasscode,
  upsertAdminConceptCard,
} from '../services/apiClient';
import type { PublicConceptCard } from '../types/client';

interface ConceptStudioAdminProps {
  conceptCards: PublicConceptCard[];
  onCardsUpdated: () => Promise<void>;
  onStartWithCard: (cardId: string) => void;
}

export function ConceptStudioAdmin({
  conceptCards,
  onCardsUpdated,
  onStartWithCard,
}: ConceptStudioAdminProps) {
  const { themeId, isDark } = useUiTheme();
  const [adminToken, setAdminToken] = useState<string>('');
  const [adminStatus, setAdminStatus] = useState<AdminStatusResponse | null>(null);
  const [adminCards, setAdminCards] = useState<PublicConceptCard[]>(conceptCards);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // New custom card form state
  const [cardId, setCardId] = useState('sliding-window-basics');
  const [title, setTitle] = useState('Sliding Window: Fixed Subarray Sum');
  const [topic, setTopic] = useState('Algorithms & Arrays');
  const [learningObjective, setLearningObjective] = useState(
    'Explain why reusing the previous window sum by subtracting the outgoing element and adding the incoming element avoids O(n*k) recomputation.',
  );
  const [practicePrompt, setPracticePrompt] = useState(
    'Given [3, 1, 5, 2, 8] and k = 3, explain how sliding a window updates the sum from [3, 1, 5] to [1, 5, 2] in O(1) work instead of re-adding all 3 elements.',
  );
  const [whyRequired, setWhyRequired] = useState(
    'Contiguous subarrays overlap by k - 1 elements between adjacent positions, so only the leaving and entering elements change.',
  );
  const [rangeReduction, setRangeReduction] = useState(
    'Update windowSum = windowSum - nums[i - k] + nums[i] as the right boundary advances.',
  );
  const [termination, setTermination] = useState(
    'Stop when the right index reaches nums.length - 1 after inspecting all valid k-length windows.',
  );
  const [hint1Guidance, setHint1Guidance] = useState(
    'Which two indices change when the window shifts one slot right from [3, 1, 5] to [1, 5, 2]?',
  );
  const [hint2Guidance, setHint2Guidance] = useState(
    'If each shift only subtracts one element and adds one element, how much work is done per step across n elements?',
  );
  const [solutionAnswer, setSolutionAnswer] = useState(
    'Window sum updates by -3 + 2 = -1, giving sum 8 in O(n) total time.',
  );
  const [solutionExplanation, setSolutionExplanation] = useState(
    'Each step reuses the overlapping k - 1 elements, yielding O(n) time and O(1) space.',
  );

  const loadStatus = useCallback(async (token?: string) => {
    try {
      const status = await fetchAdminStatus(token);
      setAdminStatus(status);
      if (token && status.authenticated) {
        const res = await fetchAdminConceptCards(token);
        setAdminCards(res.conceptCards);
      }
    } catch {
      // ignore initial status fetch failure
    }
  }, []);

  useEffect(() => {
    setAdminCards(conceptCards);
  }, [conceptCards]);

  useEffect(() => {
    void loadStatus(adminToken || undefined);
  }, [loadStatus, adminToken]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setActionMsg(null);
    setIsBusy(true);
    try {
      const res = adminStatus?.bootstrapRequired
        ? await bootstrapAdminPasscode(passcode)
        : await loginAdminPasscode(passcode);
      setAdminToken(res.adminToken);
      setPasscode('');
      await loadStatus(res.adminToken);
      setActionMsg('Instructor session unlocked (stored in memory only).');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateCard = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setAuthError(null);
    setActionMsg(null);
    setIsBusy(true);
    try {
      await upsertAdminConceptCard(adminToken, {
        id: cardId.trim(),
        title: title.trim(),
        topic: topic.trim(),
        difficulty: 'Foundational',
        estimatedMinutes: 10,
        learningObjective: learningObjective.trim(),
        whatItIs: learningObjective.trim(),
        whyRequired: whyRequired.trim(),
        rangeReduction: rangeReduction.trim(),
        termination: termination.trim(),
        timeComplexity: 'O(n) time, O(1) space.',
        practicePrompt: practicePrompt.trim(),
        questionFocus: 'Identify overlapping window reuse, boundary update, and termination.',
        checkpoints: [
          { id: 'overlap', label: 'Window Overlap Reuse', description: whyRequired.trim() },
          { id: 'update', label: 'Constant-Time Slide Update', description: rangeReduction.trim() },
          { id: 'termination', label: 'Boundary Termination', description: termination.trim() },
        ],
        hint1Guidance: hint1Guidance.trim(),
        hint2Guidance: hint2Guidance.trim(),
        solutionAnswer: solutionAnswer.trim(),
        solutionExplanation: solutionExplanation.trim(),
      });
      await onCardsUpdated();
      await loadStatus(adminToken);
      setActionMsg(`Concept Card "${title.trim()}" added to active registry.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to save Concept Card.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!adminToken) return;
    setAuthError(null);
    setActionMsg(null);
    try {
      await deleteAdminConceptCard(adminToken, id);
      await onCardsUpdated();
      await loadStatus(adminToken);
      setActionMsg(`Removed custom Concept Card "${id}".`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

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

  const inputClass = `w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${
    isDark
      ? 'border-white/15 bg-[#0D0C17] text-white placeholder:text-slate-500 focus:border-violet-500'
      : 'border-stone-300 bg-white text-stone-950 placeholder:text-stone-400 focus:border-stone-900'
  }`;

  const isAuthed = Boolean(adminToken && adminStatus?.authenticated);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className={`border-b pb-5 ${isDark ? 'border-white/10' : 'border-stone-900/10'}`}>
        <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
          Server-Controlled Curriculum · No Learner Registration Required
        </p>
        <h1 className={`mt-1 font-display text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-stone-950'}`}>
          Concept Card Studio & Rubric Inspector
        </h1>
        <p className={`mt-1.5 max-w-2xl text-sm ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
          Inspect every active Concept Card's evaluation checkpoints, or sign in with an instructor
          passcode to publish custom Concept Cards onto the server.
        </p>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Registered Concept Cards */}
        <section className="space-y-4 lg:col-span-7">
          <h2 className={`font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
            Active Concept Cards ({adminCards.length})
          </h2>

          {adminCards.map((card) => (
            <article key={card.id} className={`rounded-2xl border p-5 ${cardSurface}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                    {card.topic} · {card.difficulty} · {card.isBuiltIn ? 'Built-in Challenge Card' : 'Custom Card'}
                  </div>
                  <h3 className={`mt-1 font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    {card.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartWithCard(card.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${primaryBtn}`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Launch Session</span>
                  </button>
                  {isAuthed && !card.isBuiltIn && (
                    <button
                      type="button"
                      aria-label={`Delete ${card.title}`}
                      onClick={() => void handleDelete(card.id)}
                      className="rounded-lg border border-red-400/40 p-1.5 text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <p className={`mt-2.5 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                {card.learningObjective}
              </p>

              <div className={`mt-3 border-t pt-3 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
                <div className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                  Evaluation Checkpoints ({card.evaluationCheckpoints.length})
                </div>
                <ul className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {card.evaluationCheckpoints.map((cp) => (
                    <li
                      key={cp.id}
                      className={`flex items-center gap-1.5 text-xs ${isDark ? 'text-slate-300' : 'text-stone-700'}`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      <span className="truncate">{cp.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </section>

        {/* Right: Instructor Authentication & Custom Card Creator */}
        <section className="lg:col-span-5">
          <div className={`rounded-2xl border p-6 ${cardSurface}`}>
            <div className="flex items-center gap-2">
              {isAuthed ? (
                <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
              ) : (
                <Lock className={`h-5 w-5 shrink-0 ${isDark ? 'text-violet-300' : 'text-stone-700'}`} />
              )}
              <h2 className={`font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                {isAuthed
                  ? 'Add Custom Concept Card'
                  : adminStatus?.bootstrapRequired
                    ? 'Initialize Instructor Passcode'
                    : 'Instructor Sign-In'}
              </h2>
            </div>

            {authError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {actionMsg && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{actionMsg}</span>
              </div>
            )}

            {!isAuthed ? (
              <form onSubmit={(e) => void handleAuthSubmit(e)} className="mt-4 space-y-3">
                <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
                  {adminStatus?.bootstrapRequired
                    ? 'No ADMIN_ACCESS_CODE environment secret is set yet. Set a one-time instructor passcode on the server to manage custom Concept Cards.'
                    : 'Enter the server instructor passcode to create or remove custom Concept Cards.'}
                </p>
                <div>
                  <label
                    htmlFor="admin-passcode-input"
                    className={`mb-1 block text-xs font-semibold ${isDark ? 'text-slate-200' : 'text-stone-800'}`}
                  >
                    {adminStatus?.bootstrapRequired ? 'Create Passcode (min 6 chars)' : 'Instructor Passcode'}
                  </label>
                  <input
                    id="admin-passcode-input"
                    type="password"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter instructor passcode..."
                    className={inputClass}
                  />
                </div>
                <button
                  type="submit"
                  disabled={isBusy || passcode.trim().length < 6}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold disabled:opacity-50 ${primaryBtn}`}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>
                    {adminStatus?.bootstrapRequired ? 'Claim Instructor Access' : 'Unlock Concept Studio'}
                  </span>
                </button>
              </form>
            ) : (
              <form onSubmit={(e) => void handleCreateCard(e)} className="mt-4 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cc-id" className="mb-1 block text-[11px] font-semibold">
                      Card Slug ID
                    </label>
                    <input
                      id="cc-id"
                      value={cardId}
                      onChange={(e) => setCardId(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="cc-topic" className="mb-1 block text-[11px] font-semibold">
                      Topic
                    </label>
                    <input
                      id="cc-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cc-title" className="mb-1 block text-[11px] font-semibold">
                    Title
                  </label>
                  <input
                    id="cc-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="cc-obj" className="mb-1 block text-[11px] font-semibold">
                    Learning Objective
                  </label>
                  <textarea
                    id="cc-obj"
                    rows={2}
                    value={learningObjective}
                    onChange={(e) => setLearningObjective(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="cc-prob" className="mb-1 block text-[11px] font-semibold">
                    Practice Problem Prompt
                  </label>
                  <textarea
                    id="cc-prob"
                    rows={2}
                    value={practicePrompt}
                    onChange={(e) => setPracticePrompt(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cc-h1" className="mb-1 block text-[11px] font-semibold">
                      Hint 1 Guidance
                    </label>
                    <input
                      id="cc-h1"
                      value={hint1Guidance}
                      onChange={(e) => setHint1Guidance(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="cc-h2" className="mb-1 block text-[11px] font-semibold">
                      Hint 2 Guidance
                    </label>
                    <input
                      id="cc-h2"
                      value={hint2Guidance}
                      onChange={(e) => setHint2Guidance(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cc-sol" className="mb-1 block text-[11px] font-semibold">
                    Worked Solution Summary
                  </label>
                  <input
                    id="cc-sol"
                    value={solutionAnswer}
                    onChange={(e) => setSolutionAnswer(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAdminToken('')}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                      isDark ? 'border-white/10 text-slate-300' : 'border-stone-200 text-stone-700'
                    }`}
                  >
                    Lock Studio
                  </button>
                  <button
                    type="submit"
                    disabled={isBusy}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50 whitespace-nowrap ${primaryBtn}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Publish Concept Card</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
