import {
  Check,
  Code2,
  Copy,
  Lightbulb,
  Lock,
  Send,
  Sparkles,
  Terminal,
  Trash2,
  Unlock,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { z } from 'zod';
import { useUiTheme } from '../context/UiThemeContext';
import type { OpenAskAction, PublicSessionView } from '../types/client';

const codeQuestionSchema = z
  .string()
  .trim()
  .min(1, 'Please enter a coding problem, logic attempt, or question.')
  .max(4000, 'Please keep your prompt under 4,000 characters.');

const LANGUAGES = [
  'Auto-detect',
  'Python',
  'C++',
  'Java',
  'TypeScript',
  'JavaScript',
  'Go',
  'Rust',
  'SQL',
] as const;

const PROBLEM_CATEGORIES: Array<{
  title: string;
  items: Array<{ label: string; prompt: string }>;
}> = [
  {
    title: 'Binary Search & Arrays',
    items: [
      {
        label: 'Search in Rotated Sorted Array',
        prompt:
          'Solve Search in Rotated Sorted Array (LeetCode 33) with full working code, edge cases, and O(log n) explanation.',
      },
      {
        label: 'First & Last Position in Sorted Array',
        prompt:
          'Write lower_bound and upper_bound binary search functions to find the first and last occurrence of target in a sorted array.',
      },
      {
        label: 'Koko Eating Bananas (Binary Search on Answer)',
        prompt:
          'Solve Koko Eating Bananas using binary search on the answer space and explain the feasibility check.',
      },
    ],
  },
  {
    title: 'Dynamic Programming & Graphs',
    items: [
      {
        label: '0/1 Knapsack DP',
        prompt:
          'Write both 2D and space-optimized 1D 0/1 Knapsack DP solutions and explain the transition formula.',
      },
      {
        label: "Dijkstra's Shortest Path",
        prompt:
          "Implement Dijkstra's shortest path algorithm using a min-heap / priority queue with time complexity breakdown.",
      },
      {
        label: 'Longest Increasing Subsequence (O(n log n))',
        prompt:
          'Implement Longest Increasing Subsequence in O(n log n) using patience sorting + binary search.',
      },
    ],
  },
  {
    title: 'Trees, SQL & Debugging',
    items: [
      {
        label: 'LRU Cache Implementation',
        prompt:
          'Implement an O(1) LRU Cache using a hash map and doubly linked list (or OrderedDict) with get/put methods.',
      },
      {
        label: 'SQL Top-N Per Group Window Query',
        prompt:
          'Write a SQL query using DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) to find top 3 salaries per department.',
      },
      {
        label: 'Debug & Fix My Code',
        prompt:
          'Fix why my binary search enters an infinite loop when high - low == 1 using low = mid instead of low = mid + 1.',
      },
    ],
  },
];

interface CodeLabWorkspaceProps {
  session: PublicSessionView | null;
  isSubmitting: boolean;
  onAskCodingQuestion: (question: string, action?: OpenAskAction) => Promise<void>;
  onResetSession: () => Promise<void>;
}

export function CodeLabWorkspace({
  session,
  isSubmitting,
  onAskCodingQuestion,
  onResetSession,
}: CodeLabWorkspaceProps) {
  const { themeId, isDark } = useUiTheme();
  const [selectedLang, setSelectedLang] = useState<(typeof LANGUAGES)[number]>('Auto-detect');
  const [input, setInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const openState = session?.openQuestionState ?? null;
  const hintsDelivered = openState?.hintsDelivered ?? 0;
  const answerUnlocked = Boolean(openState?.answerUnlocked);

  const qaMessages = (session?.messages ?? []).filter(
    (m) =>
      m.kind === 'open_question' || m.kind === 'open_hint' || m.kind === 'direct_answer',
  );

  const formatPromptWithLang = (text: string, isNewProblem: boolean) => {
    if (!isNewProblem || selectedLang === 'Auto-detect') {
      return text;
    }
    return `[Preferred language: ${selectedLang}] ${text}`;
  };

  const handleSubmit = async (e: FormEvent, overrideAction?: OpenAskAction) => {
    e.preventDefault();
    setValidationError(null);
    const parsed = codeQuestionSchema.safeParse(input);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Invalid coding question.');
      return;
    }

    const action: OpenAskAction =
      overrideAction ??
      (!openState || answerUnlocked
        ? 'new_question'
        : hintsDelivered === 1
          ? 'next_hint'
          : 'unlock_answer');

    const finalPrompt = formatPromptWithLang(parsed.data, action === 'new_question');
    await onAskCodingQuestion(finalPrompt, action);
    setInput('');
  };

  const handleQuickNextHint = async () => {
    setValidationError(null);
    await onAskCodingQuestion('Please give me Hint 2 to help me build the step logic.', 'next_hint');
  };

  const handleQuickUnlockAnswer = async () => {
    setValidationError(null);
    await onAskCodingQuestion(
      'I have reviewed both hints. Unlock the full code solution and explanation.',
      'unlock_answer',
    );
  };

  const handleCopy = async (id: string, code: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(code);
        setCopiedId(id);
        setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
      }
    } catch {
      // Non-blocking clipboard helper
    }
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

  const secondaryBtn = isDark
    ? 'border-white/10 bg-white/[0.05] text-slate-200 hover:bg-white/10'
    : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100';

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8">
      {/* Header */}
      <div
        className={`mb-6 flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-end sm:justify-between ${
          isDark ? 'border-white/10' : 'border-stone-900/10'
        }`}
      >
        <div>
          <p className={`text-xs font-medium ${isDark ? 'text-violet-300' : 'text-violet-700'}`}>
            Dedicated Workspace · 2 Logic-Building Hints Before Answer
          </p>
          <h1
            className={`mt-1 font-display text-2xl font-bold tracking-tight ${
              isDark ? 'text-white' : 'text-stone-950'
            }`}
          >
            Code Lab — Any Coding Problem Solver
          </h1>
          <p className={`mt-1 max-w-2xl text-sm ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
            Ask any coding problem in Python, C++, Java, TypeScript, Go, Rust, or SQL. You receive
            two progressive logic-building hints first before unlocking the complete code and answer.
          </p>
        </div>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => void onResetSession()}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap disabled:opacity-50 ${
            isDark
              ? 'border-white/10 bg-white/[0.05] text-slate-200 hover:bg-white/10'
              : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-100'
          }`}
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>New Thread</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Sidebar: Language Target & Problem Presets */}
        <aside className="space-y-5 lg:col-span-4">
          <section className={`rounded-2xl border p-5 ${cardSurface}`}>
            <div className="flex items-center gap-2">
              <Terminal
                className={`h-4 w-4 ${isDark ? 'text-violet-300' : 'text-violet-700'}`}
              />
              <h2 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                Target Programming Language
              </h2>
            </div>
            <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Pick a preferred language or leave Auto-detect to follow whatever you specify in your prompt.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {LANGUAGES.map((lang) => {
                const active = selectedLang === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setSelectedLang(lang)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? `${primaryBtn} border-transparent`
                        : isDark
                          ? 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </section>

          <section className={`rounded-2xl border p-5 ${cardSurface}`}>
            <div className="flex items-center gap-2">
              <Sparkles
                className={`h-4 w-4 ${isDark ? 'text-violet-300' : 'text-violet-700'}`}
              />
              <h2 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                Coding Problem Starters
              </h2>
            </div>

            <div className="mt-4 space-y-4">
              {PROBLEM_CATEGORIES.map((group) => (
                <div key={group.title}>
                  <div
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      isDark ? 'text-slate-400' : 'text-stone-500'
                    }`}
                  >
                    {group.title}
                  </div>
                  <div className="mt-1.5 flex flex-col gap-1.5">
                    {group.items.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setInput(item.prompt)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                          isDark
                            ? 'border-white/10 bg-[#0D0C17] text-slate-200 hover:border-violet-400/50 hover:bg-violet-600/10'
                            : 'border-stone-200 bg-stone-50 text-stone-800 hover:border-violet-300 hover:bg-violet-50'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </aside>

        {/* Right Main Column: Open Coding Q&A Thread */}
        <section
          aria-label="Any Coding Problem Workspace"
          className={`flex flex-col rounded-2xl border lg:col-span-8 ${cardSurface}`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b px-5 py-4 ${
              isDark
                ? 'border-white/10 bg-[#19162B]/70'
                : themeId === 'editorial'
                  ? 'border-stone-900 bg-[#111113] text-white'
                  : 'border-orange-950/10 bg-[#FFF0E8]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-violet-400" />
              <h2
                className={`font-display text-sm font-bold ${
                  isDark || themeId === 'editorial' ? 'text-white' : 'text-stone-950'
                }`}
              >
                Logic-First Code Solver (2 Hints → Answer)
              </h2>
            </div>
            <span className="font-mono text-[11px] font-semibold opacity-85">
              {!openState
                ? 'Hints: 0 / 2 · Answer Locked'
                : answerUnlocked
                  ? 'Hints: 2 / 2 · Answer Unlocked'
                  : `Hints: ${hintsDelivered} / 2 · Answer Locked`}
            </span>
          </div>

          {/* 3-Step Logic Builder Bar */}
          <div
            className={`grid grid-cols-3 gap-2 border-b px-5 py-3 text-[11px] font-semibold ${
              isDark ? 'border-white/10 bg-[#110F1D]' : 'border-stone-200 bg-stone-50/70'
            }`}
          >
            <div
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 ${
                hintsDelivered >= 1
                  ? isDark
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'bg-amber-100 text-amber-900'
                  : isDark
                    ? 'bg-white/[0.04] text-slate-400'
                    : 'bg-white text-stone-500 border border-stone-200'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5 shrink-0" />
              <span>1. Hint 1 (Intuition)</span>
            </div>
            <div
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 ${
                hintsDelivered >= 2
                  ? isDark
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'bg-amber-100 text-amber-900'
                  : isDark
                    ? 'bg-white/[0.04] text-slate-400'
                    : 'bg-white text-stone-500 border border-stone-200'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5 shrink-0" />
              <span>2. Hint 2 (Logic)</span>
            </div>
            <div
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 ${
                answerUnlocked
                  ? isDark
                    ? 'bg-emerald-500/20 text-emerald-200'
                    : 'bg-emerald-100 text-emerald-900'
                  : isDark
                    ? 'bg-white/[0.04] text-slate-400'
                    : 'bg-white text-stone-500 border border-stone-200'
              }`}
            >
              {answerUnlocked ? (
                <Unlock className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Lock className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>3. Full Answer & Code</span>
            </div>
          </div>

          <div className="custom-scroll max-h-[540px] min-h-[320px] space-y-4 overflow-y-auto px-5 py-5">
            {qaMessages.length === 0 ? (
              <div
                className={`rounded-2xl border border-dashed p-6 text-center text-sm ${
                  isDark
                    ? 'border-white/15 bg-[#0D0C17]/60 text-slate-300'
                    : 'border-stone-300 bg-stone-50 text-stone-600'
                }`}
              >
                <p className={`font-display text-base font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                  Ask any coding problem — build your logic with 2 hints first
                </p>
                <p className="mx-auto mt-1.5 max-w-xl text-xs leading-relaxed">
                  First you get Hint 1 (pattern &amp; intuition), then Hint 2 (step transitions &amp;
                  edge cases) with zero code leaked so you build strong problem-solving logic. After
                  both hints, unlock the complete working code and complexity breakdown!
                </p>
              </div>
            ) : (
              qaMessages.map((msg) => {
                const isUser = msg.role === 'learner';
                const isHint = msg.kind === 'open_hint';

                const bubbleStyle = isDark
                  ? isUser
                    ? 'bg-violet-600 text-white'
                    : isHint
                      ? 'border border-amber-400/35 bg-amber-500/10 text-amber-50'
                      : 'border border-white/10 bg-[#1B182C] text-slate-200'
                  : isUser
                    ? 'bg-[#111113] text-white'
                    : isHint
                      ? 'border border-amber-300 bg-amber-50 text-stone-950'
                      : 'border border-stone-200 bg-[#F8F7FC] text-stone-950';

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <span
                      className={`mb-1 text-[11px] font-semibold ${
                        isDark ? 'text-slate-400' : 'text-stone-500'
                      }`}
                    >
                      {isUser
                        ? 'You'
                        : isHint
                          ? `LearnWise Logic Coach · Hint ${msg.openHintMeta?.hintNumber ?? ''} of 2`
                          : 'LearnWise Code Lab · Full Solution'}
                    </span>

                    <div
                      className={`max-w-[94%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser ? 'rounded-br-sm' : 'rounded-bl-sm'
                      } ${bubbleStyle}`}
                    >
                      {isHint && msg.openHintMeta && (
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              isDark
                                ? 'bg-amber-400/20 text-amber-200'
                                : 'bg-amber-200/80 text-amber-950'
                            }`}
                          >
                            <Lightbulb className="h-3 w-3" />
                            <span>
                              Hint {msg.openHintMeta.hintNumber} of {msg.openHintMeta.totalHints} ·{' '}
                              {msg.openHintMeta.focusConcept}
                            </span>
                          </span>
                          <span
                            className={`text-[11px] font-medium ${
                              isDark ? 'text-amber-300/80' : 'text-amber-800'
                            }`}
                          >
                            Code locked until 2 hints completed
                          </span>
                        </div>
                      )}

                      <p className="whitespace-pre-line">{msg.content}</p>

                      {isHint && msg.openHintMeta?.guidingQuestion && (
                        <div
                          className={`mt-3 rounded-xl border px-3 py-2 text-xs ${
                            isDark
                              ? 'border-amber-400/25 bg-[#0D0C17]/60 text-amber-100'
                              : 'border-amber-200 bg-white text-stone-900'
                          }`}
                        >
                          <span className="font-bold">Logic Check: </span>
                          <span>{msg.openHintMeta.guidingQuestion}</span>
                        </div>
                      )}

                      {msg.codeAnswer && msg.codeAnswer.code && (
                        <div className="mt-3 overflow-hidden rounded-xl border border-stone-800 bg-[#0D0C17] text-slate-100">
                          <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] text-slate-400">
                            <span className="font-mono uppercase">
                              {msg.codeAnswer.language || 'code'}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopy(msg.id, msg.codeAnswer!.code)}
                              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-slate-300 hover:bg-white/10 hover:text-white"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-400" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  <span>Copy Code</span>
                                </>
                              )}
                            </button>
                          </div>
                          <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-slate-100">
                            <code>{msg.codeAnswer.code}</code>
                          </pre>
                        </div>
                      )}

                      {msg.codeAnswer?.complexity && (
                        <p className="mt-2 font-mono text-[11px] opacity-80">
                          {msg.codeAnswer.complexity}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className={`space-y-3 border-t p-5 ${isDark ? 'border-white/10' : 'border-stone-200'}`}
          >
            {validationError && (
              <p role="alert" className="text-xs font-medium text-rose-500">
                {validationError}
              </p>
            )}

            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="code-lab-input"
                className={`text-xs font-semibold ${isDark ? 'text-slate-200' : 'text-stone-800'}`}
              >
                {!openState || answerUnlocked
                  ? `Your coding problem or question (${selectedLang})`
                  : hintsDelivered === 1
                    ? 'Step 2 of 3: Share your logic thought or request Hint 2'
                    : 'Step 3 of 3: Test your final logic or unlock full code & answer'}
              </label>
              <span className={`font-mono text-[11px] tabular-nums ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                {input.length} / 4000
              </span>
            </div>

            <textarea
              id="code-lab-input"
              rows={5}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                !openState || answerUnlocked
                  ? 'Paste any LeetCode problem, ask for code in Python/C++/Java/TS, or ask any technical question...'
                  : hintsDelivered === 1
                    ? 'Write what pattern, data structure, or first step you think fits (or click "Get Hint 2 of 2")...'
                    : 'Write your pseudocode/approach or click "Unlock Full Answer & Code" below...'
              }
              className={`min-h-[140px] w-full resize-y rounded-xl border px-4 py-3 text-sm leading-relaxed focus:outline-none ${
                isDark
                  ? 'border-white/15 bg-[#0D0C17] text-white placeholder:text-slate-500 focus:border-violet-500'
                  : 'border-stone-300 bg-white text-stone-950 placeholder:text-stone-400 focus:border-stone-900'
              }`}
            />

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {openState && !answerUnlocked && hintsDelivered === 1 && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void handleQuickNextHint()}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap disabled:opacity-50 ${secondaryBtn}`}
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                    <span>Get Hint 2 of 2</span>
                  </button>
                )}

                {openState && !answerUnlocked && hintsDelivered === 2 && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void handleQuickUnlockAnswer()}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap disabled:opacity-50 ${secondaryBtn}`}
                  >
                    <Unlock className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Unlock Full Answer &amp; Code</span>
                  </button>
                )}

                {openState && answerUnlocked && input.trim().length > 0 && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={(e) => void handleSubmit(e, 'unlock_answer')}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap disabled:opacity-50 ${secondaryBtn}`}
                  >
                    <span>Follow-up on Current Answer</span>
                  </button>
                )}

                <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                  2 logic hints required before answer
                </span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap ${primaryBtn}`}
              >
                <Send className="h-3.5 w-3.5" />
                <span>
                  {isSubmitting
                    ? hintsDelivered === 2 && !answerUnlocked
                      ? 'Generating Full Code...'
                      : 'Thinking...'
                    : !openState || answerUnlocked
                      ? 'Ask Question (Get Hint 1)'
                      : hintsDelivered === 1
                        ? 'Check Logic & Get Hint 2'
                        : 'Submit Logic & Unlock Answer'}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
