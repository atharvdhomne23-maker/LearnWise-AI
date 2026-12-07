// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { binarySearchConceptCard } from '../src/server/concept-cards/binarySearch';
import { osCpuSchedulingConceptCard } from '../src/server/concept-cards/osCpuScheduling';
import { toPublicConceptCard } from '../src/server/concept-cards/registry';
import { twoPointersConceptCard } from '../src/server/concept-cards/twoPointers';
import { getSandboxSuiteForCard, stripBasicTypeAnnotations } from '../src/utils/sandboxRunner';

const publicCards = [
  toPublicConceptCard(binarySearchConceptCard),
  toPublicConceptCard(twoPointersConceptCard),
  toPublicConceptCard(osCpuSchedulingConceptCard),
];

function createMockFetch() {
  let openState: {
    problemPrompt: string;
    hintsDelivered: 0 | 1 | 2;
    maxHints: 2;
    answerUnlocked: boolean;
  } | null = null;
  let openMessages: Array<Record<string, unknown>> = [
    {
      id: 'm1',
      role: 'tutor',
      kind: 'feedback',
      content: 'Study Binary Search and share your reasoning.',
      turnNumber: 0,
      timestamp: new Date().toISOString(),
    },
  ];

  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    const method = init?.method ?? 'GET';

    if (url.endsWith('/api/v1/concept-cards') && method === 'GET') {
      return new Response(JSON.stringify({ conceptCards: publicCards }), { status: 200 });
    }

    if (url.includes('/api/v1/evaluations/scenarios')) {
      return new Response(
        JSON.stringify({
          conceptCardId: 'binary-search-fundamentals',
          scenarios: [
            {
              id: 'scenario-1',
              title: 'Scenario 1: Correct First Attempt',
              description: 'Accurate Turn 1 answer',
              expectedOutcome: 'Completes in 1 turn',
              actionType: 'attempts',
              turns: ['Sorted binary search answer'],
            },
          ],
        }),
        { status: 200 },
      );
    }

    if (url.endsWith('/api/v1/admin/status')) {
      return new Response(
        JSON.stringify({
          envConfigured: false,
          bootstrapRequired: true,
          authenticated: false,
        }),
        { status: 200 },
      );
    }

    if (url.endsWith('/api/v1/sessions') && method === 'POST') {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      const card =
        publicCards.find((c) => c.id === body.conceptCardId) ?? publicCards[0];
      return new Response(
        JSON.stringify({
          sessionToken: 'a'.repeat(64),
          conceptCard: card,
          session: {
            id: '11111111-1111-4111-8111-111111111111',
            conceptCardId: card.id,
            status: 'READY',
            turnCount: 0,
            maxTurns: 3,
            turnsRemaining: 3,
            hintsUsed: 0,
            maxHints: 2,
            hintsRemaining: 2,
            clarificationsUsed: 0,
            maxClarifications: 2,
            understandingLevel: 'beginner',
            identifiedConcepts: [],
            misconceptions: [],
            lastProgressNote: 'Ready for your initial attempt.',
            solutionRevealed: false,
            completeSolution: null,
            messages: [
              {
                id: 'm1',
                role: 'tutor',
                kind: 'feedback',
                content: `Study ${card.title} and share your reasoning.`,
                turnNumber: 0,
                timestamp: new Date().toISOString(),
              },
            ],
            expiresAt: new Date(Date.now() + 60_000).toISOString(),
          },
        }),
        { status: 201 },
      );
    }

    if (url.includes('/show-solution') && method === 'POST') {
      return new Response(
        JSON.stringify({
          session: {
            id: '11111111-1111-4111-8111-111111111111',
            conceptCardId: 'binary-search-fundamentals',
            status: 'SOLUTION_REVEALED',
            turnCount: 0,
            maxTurns: 3,
            turnsRemaining: 3,
            hintsUsed: 0,
            maxHints: 2,
            hintsRemaining: 2,
            clarificationsUsed: 0,
            maxClarifications: 2,
            understandingLevel: 'beginner',
            identifiedConcepts: [],
            misconceptions: [],
            lastProgressNote: 'Solution revealed.',
            solutionRevealed: true,
            completeSolution: binarySearchConceptCard.completeSolution,
            messages: [
              {
                id: 'm-sol',
                role: 'tutor',
                kind: 'solution',
                content: binarySearchConceptCard.completeSolution.answer,
                turnNumber: 0,
                timestamp: new Date().toISOString(),
              },
            ],
            expiresAt: new Date(Date.now() + 60_000).toISOString(),
          },
          summary: {
            sessionId: '11111111-1111-4111-8111-111111111111',
            conceptCardId: 'binary-search-fundamentals',
            conceptTitle: binarySearchConceptCard.title,
            learningObjective: binarySearchConceptCard.learningObjective,
            status: 'SOLUTION_REVEALED',
            objectiveAchieved: false,
            achievementStatus: 'not_yet_achieved',
            solutionRevealed: true,
            turnsUsed: 0,
            maxTurns: 3,
            hintsUsed: 0,
            maxHints: 2,
            understandingLevel: 'beginner',
            conceptsUnderstood: [],
            checkpointsDemonstrated: [],
            checkpointsRemaining: ['Sorted Data Precondition'],
            misconceptionsIdentified: [],
            reasoningFeedback: 'Solution revealed directly.',
            completeSolution: binarySearchConceptCard.completeSolution,
            codingExtensionReference: binarySearchConceptCard.codingExtension.referenceImplementation,
            nextLearningRecommendation: binarySearchConceptCard.nextLearningRecommendation,
          },
        }),
        { status: 200 },
      );
    }

    if (url.includes('/ask') && method === 'POST') {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      const questionText = String(body.question ?? '');
      const action = String(body.action ?? 'auto');

      openMessages = [
        ...openMessages,
        {
          id: `q-${openMessages.length}`,
          role: 'learner',
          kind: 'open_question',
          content: questionText,
          turnNumber: 0,
          timestamp: new Date().toISOString(),
        },
      ];

      if (!openState || action === 'new_question' || (action === 'auto' && openState.answerUnlocked)) {
        openState = {
          problemPrompt: questionText,
          hintsDelivered: 1,
          maxHints: 2,
          answerUnlocked: false,
        };
        openMessages.push({
          id: `h1-${openMessages.length}`,
          role: 'tutor',
          kind: 'open_hint',
          content: 'Hint 1 Logic Intuition: Think about which half remains sorted at mid.',
          turnNumber: 0,
          timestamp: new Date().toISOString(),
          openHintMeta: {
            hintNumber: 1,
            totalHints: 2,
            guidingQuestion: 'How do you test whether the left half is sorted?',
            focusConcept: 'Sorted Half Invariant',
          },
          codeAnswer: null,
        });
      } else if (openState.hintsDelivered < 2) {
        openState = {
          ...openState,
          hintsDelivered: 2,
          answerUnlocked: false,
        };
        openMessages.push({
          id: `h2-${openMessages.length}`,
          role: 'tutor',
          kind: 'open_hint',
          content: 'Hint 2 Boundary Step: Check if target falls inside the sorted half bounds.',
          turnNumber: 0,
          timestamp: new Date().toISOString(),
          openHintMeta: {
            hintNumber: 2,
            totalHints: 2,
            guidingQuestion: 'When do you move low = mid + 1 vs high = mid - 1?',
            focusConcept: 'Interval Narrowing',
          },
          codeAnswer: null,
        });
      } else {
        openState = {
          ...openState,
          hintsDelivered: 2,
          answerUnlocked: true,
        };
        openMessages.push({
          id: `ans-${openMessages.length}`,
          role: 'tutor',
          kind: 'direct_answer',
          content: 'Check which half is sorted on every step and narrow bounds accordingly.',
          turnNumber: 0,
          timestamp: new Date().toISOString(),
          codeAnswer: {
            language: 'python',
            code: 'def search_rotated(nums, target):\n    return 0',
            complexity: 'Time: O(log n), Space: O(1)',
          },
        });
      }

      return new Response(
        JSON.stringify({
          replayed: false,
          session: {
            id: '11111111-1111-4111-8111-111111111111',
            conceptCardId: 'binary-search-fundamentals',
            status: 'READY',
            turnCount: 0,
            maxTurns: 3,
            turnsRemaining: 3,
            hintsUsed: 0,
            maxHints: 2,
            hintsRemaining: 2,
            clarificationsUsed: 0,
            maxClarifications: 2,
            understandingLevel: 'beginner',
            identifiedConcepts: [],
            misconceptions: [],
            lastProgressNote: 'Ready for your initial attempt.',
            solutionRevealed: false,
            openQuestionState: openState,
            completeSolution: null,
            messages: openMessages,
            expiresAt: new Date(Date.now() + 60_000).toISOString(),
          },
        }),
        { status: 200 },
      );
    }

    if (url.includes('/attempts') && method === 'POST') {
      return new Response(
        JSON.stringify({
          replayed: false,
          session: {
            id: '11111111-1111-4111-8111-111111111111',
            conceptCardId: 'binary-search-fundamentals',
            status: 'COMPLETED',
            turnCount: 1,
            maxTurns: 3,
            turnsRemaining: 2,
            hintsUsed: 0,
            maxHints: 2,
            hintsRemaining: 2,
            clarificationsUsed: 0,
            maxClarifications: 2,
            understandingLevel: 'strong',
            identifiedConcepts: ['Sorted Data Precondition'],
            misconceptions: [],
            lastProgressNote: 'Completed on Turn 1.',
            solutionRevealed: false,
            completeSolution: binarySearchConceptCard.completeSolution,
            messages: [
              {
                id: 'm-t1',
                role: 'tutor',
                kind: 'feedback',
                content: 'Well reasoned across every checkpoint.',
                turnNumber: 1,
                timestamp: new Date().toISOString(),
                evaluation: {
                  classification: 'correct',
                  understandingLevel: 'strong',
                  identifiedConcepts: ['Sorted Data Precondition'],
                  misconceptions: [],
                  socraticQuestion: '',
                  hintDelivered: null,
                  hintNumber: null,
                  learningProgress: 'Completed',
                },
              },
            ],
            expiresAt: new Date(Date.now() + 60_000).toISOString(),
          },
        }),
        { status: 200 },
      );
    }

    if (url.includes('/summary') && method === 'GET') {
      return new Response(
        JSON.stringify({
          summary: {
            sessionId: '11111111-1111-4111-8111-111111111111',
            conceptCardId: 'binary-search-fundamentals',
            conceptTitle: binarySearchConceptCard.title,
            learningObjective: binarySearchConceptCard.learningObjective,
            status: 'COMPLETED',
            objectiveAchieved: true,
            achievementStatus: 'achieved',
            solutionRevealed: false,
            turnsUsed: 1,
            maxTurns: 3,
            hintsUsed: 0,
            maxHints: 2,
            understandingLevel: 'strong',
            conceptsUnderstood: ['Sorted Data Precondition'],
            checkpointsDemonstrated: ['Sorted Data Precondition'],
            checkpointsRemaining: [],
            misconceptionsIdentified: [],
            reasoningFeedback: 'Great reasoning.',
            completeSolution: binarySearchConceptCard.completeSolution,
            codingExtensionReference: binarySearchConceptCard.codingExtension.referenceImplementation,
            nextLearningRecommendation: binarySearchConceptCard.nextLearningRecommendation,
          },
        }),
        { status: 200 },
      );
    }

    return new Response(JSON.stringify({ error: { message: 'Not mocked' } }), { status: 404 });
  });
}

describe('LearnWise AI Frontend UI & Sandbox Tests', () => {
  beforeEach(() => {
    vi.stubGlobal('scrollTo', vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.documentElement.classList.remove('dark');
  });

  it('provides a skip link and marks the active primary navigation destination', async () => {
    vi.stubGlobal('fetch', createMockFetch());
    render(<App />);

    const navigation = screen.getByRole('navigation', { name: 'Primary navigation' });
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main-content',
    );
    expect(document.getElementById('main-content')).toHaveAttribute('tabindex', '-1');
    expect(navigation.querySelector('button[aria-current="page"]')).toHaveTextContent(
      'Overview',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Learning OS' }));

    await waitFor(() => {
      expect(navigation.querySelector('button[aria-current="page"]')).toHaveTextContent(
        'Learning OS',
      );
    });
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('supports switching between Editorial Mix, Midnight Bento, and Warm Ivory UIs', async () => {
    vi.stubGlobal('fetch', createMockFetch());
    render(<App />);

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(screen.queryByText(/Download App/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Midnight Bento' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Warm Ivory' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Editorial Mix' }));
    expect(screen.getByText(/Understand Why, Reason Deeply with AI/i)).toBeInTheDocument();
  });

  it('launches Study Hub from Start Learning, supports Sandbox, Show Solution, and Analytics History', async () => {
    vi.stubGlobal('fetch', createMockFetch());
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Two Pointers' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getAllByRole('button', { name: 'Start Learning' })[0]);

    await waitFor(() => {
      expect(screen.getByLabelText('Socratic Tutoring Panel')).toBeInTheDocument();
    });

    // Switch to Code Study tab -> renders Sandbox Code Runner
    fireEvent.click(screen.getByRole('tab', { name: 'Code Study' }));
    expect(screen.getByRole('button', { name: /Run Tests in Sandbox/i })).toBeInTheDocument();

    // Ask coding problem -> receives Hint 1, then Hint 2, then unlocks Full Code Answer
    const openAskTextarea = screen.getByLabelText(
      /Ask any coding problem, code solution, or question/i,
    );
    expect(openAskTextarea).toHaveAttribute('rows', '6');
    fireEvent.change(openAskTextarea, {
      target: { value: 'Solve rotated sorted array in Python' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Ask Question \(Get Hint 1\)/i }));
    await waitFor(() => {
      expect(screen.getByText(/Hint 1 Logic Intuition/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/def search_rotated/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Get Hint 2 of 2' }));
    await waitFor(() => {
      expect(screen.getByText(/Hint 2 Boundary Step/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/def search_rotated/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Unlock Full Answer & Code/i }));
    await waitFor(() => {
      expect(screen.getByText(/Check which half is sorted/i)).toBeInTheDocument();
      expect(screen.getByText(/def search_rotated/i)).toBeInTheDocument();
    });

    // Verify Study Hub topic track includes direct Any Coding Question Solver shortcut
    const anyCodingBtn = screen.getByRole('button', { name: /Any Coding Question Solver/i });
    expect(anyCodingBtn).toBeInTheDocument();

    // Open Clarify Concept mode without losing turn
    fireEvent.click(screen.getByRole('button', { name: 'Clarify Concept' }));
    expect(screen.getByLabelText(/Ask a concept clarification/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to attempt' }));

    // Trigger Show Solution and verify Analytics Summary + History Track
    fireEvent.click(screen.getByRole('button', { name: /Show Solution/i }));
    await waitFor(() => {
      expect(screen.getByText(/further attempts in this run are disabled/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'View Summary' }));
    await waitFor(() => {
      expect(screen.getByText(/Complete Worked Solution/i)).toBeInTheDocument();
    });

    // Toggle to History & Mastery tab in Analytics
    fireEvent.click(screen.getByRole('tab', { name: 'History & Mastery' }));
    expect(screen.getByText('Session History Track')).toBeInTheDocument();
  });

  it('opens interactive Learning OS and Tech (Scenarios + Concept Studio) pages cleanly', async () => {
    vi.stubGlobal('fetch', createMockFetch());
    render(<App />);

    // Open Code Lab workspace and complete 2 hints before unlocking full answer
    fireEvent.click(screen.getByRole('button', { name: 'Code Lab' }));
    expect(screen.getByText(/Code Lab — Any Coding Problem Solver/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Your coding problem or question/i), {
      target: { value: 'Solve Dijkstra shortest path in Python' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Ask Question \(Get Hint 1\)/i }));
    await waitFor(() => {
      expect(screen.getByText(/Hint 1 Logic Intuition/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Get Hint 2 of 2' }));
    await waitFor(() => {
      expect(screen.getByText(/Hint 2 Boundary Step/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Unlock Full Answer & Code/i }));
    await waitFor(() => {
      expect(screen.getByText(/Check which half is sorted/i)).toBeInTheDocument();
    });

    // Open Learning OS
    fireEvent.click(screen.getAllByRole('button', { name: 'Learning OS' })[0]);
    expect(screen.getByText('LearnWise Learning OS')).toBeInTheDocument();
    expect(screen.getByText('Interactive CPU Scheduler Simulator')).toBeInTheDocument();

    // Switch OS modules interactively
    fireEvent.click(screen.getByRole('tab', { name: 'Virtual Memory' }));
    expect(screen.getByText('Virtual Memory & Page Replacement Lab')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Process States' }));
    expect(screen.getByText('OS Process Lifecycle State Machine')).toBeInTheDocument();

    // Open Tech -> Scenarios & Concept Studio
    fireEvent.click(screen.getByRole('button', { name: 'Tech' }));
    await waitFor(() => {
      expect(screen.getByText('Evaluation Scenario Lab')).toBeInTheDocument();
      expect(screen.getByText('Scenario 1: Correct First Attempt')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Run All 6 Scenarios' }));
    await waitFor(() => {
      expect(screen.getByText('Passed')).toBeInTheDocument();
      expect(screen.getByText(/Well reasoned across every checkpoint/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: /Concept Studio & API/i }));
    await waitFor(() => {
      expect(screen.getByText(/Concept Card Studio & Rubric Inspector/i)).toBeInTheDocument();
    });
  });

  it('sandbox transpiler strips TypeScript types cleanly for Worker execution including OS modules', () => {
    const suite = getSandboxSuiteForCard('os-virtual-memory');
    expect(suite?.cases.length).toBeGreaterThanOrEqual(3);

    const js = stripBasicTypeAnnotations(
      binarySearchConceptCard.codingExtension.referenceImplementation,
    );
    expect(js).toContain('function binarySearch(nums, target) {');
    expect(js).not.toContain(': number[]');

    const fnFactory = new Function(`${js}\nreturn binarySearch;`);
    const binarySearchFn = fnFactory() as (nums: number[], target: number) => number;
    expect(binarySearchFn([4, 9, 15, 22, 29, 36, 41, 50], 29)).toBe(4);
  });
});
