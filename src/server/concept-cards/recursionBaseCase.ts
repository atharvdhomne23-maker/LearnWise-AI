import type { ConceptCard } from '../types/tutoring.ts';

export const recursionConceptCard: ConceptCard = {
  id: 'recursion-base-case',
  title: 'Recursion & Base Cases: Call-Stack Reasoning',
  topic: 'Algorithms & Recursion',
  difficulty: 'Foundational',
  estimatedMinutes: 10,
  learningObjective:
    'Explain how recursive functions break a problem into a smaller self-similar subproblem, why a reachable base case is mandatory to stop infinite calls, and how return values unwind back up the call stack.',
  learningNotes: {
    whatItIs:
      'Recursion solves a problem by having a function call itself on a strictly smaller input until it reaches a trivial base case that returns directly without making another recursive call.',
    howItWorks: [
      'Define the base case first—the smallest valid input (such as n === 0) whose answer is known directly.',
      'Define the recursive case so every call reduces the input toward the base case (such as n - 1).',
      'Each recursive call pushes a new stack frame onto the call stack, pausing the caller until the inner call finishes.',
      'Once the base case returns a concrete value, each waiting stack frame multiplies or combines that returned value and pops off the stack.',
    ],
    whySortedRequired:
      'Instead of sortedness, recursion requires a strict progress measure (well-founded reduction) toward a base case so calls never cycle or grow endlessly.',
    middleSelection:
      'Think of each call as delegating a smaller instance (for example power(2, 3) when computing power(2, 4)) rather than solving everything in one frame.',
    rangeReduction:
      'Every recursive call must shrink the problem parameter (n -> n - 1). Calling the function with unchanged n causes infinite recursion and a stack overflow.',
    termination:
      'Execution terminates cleanly only when the base case condition matches (such as exp === 0 returning 1), triggering the unwinding phase up the call stack.',
    importantPoints: [
      'A base case must both exist and be reachable from every valid starting input.',
      'Work written after the recursive call runs during the stack unwinding phase, in reverse order of calls.',
      'O(n) recursion depth consumes O(n) call-stack frames.',
    ],
    commonMisconceptions: [
      'Forgetting the base case or checking an unreachable condition (e.g., n === 0 when starting negative or stepping by 2 past 0).',
      'Thinking a recursive call restarts the whole function cleanly without remembering pending multiplication in caller frames.',
      'Ignoring return statements on recursive calls (`power(base, exp - 1)` instead of `return base * power(base, exp - 1)`).',
    ],
    timeComplexity:
      'For linear step recursion power(base, exp) with step exp - 1, both time complexity and call-stack space complexity are O(exp).',
  },
  practiceProblem: {
    prompt:
      'Trace calling recursive `power(2, 4)` defined by base case `exp === 0 -> return 1` and recursive step `return base * power(base, exp - 1)`. Explain how the call stack builds and unwinds to return 16, why `exp === 0` is essential, and what happens if `exp` is not reduced.',
    arraySample: [4, 3, 2, 1, 0],
    targetValue: 16,
    questionFocus:
      'Explain reachable base case (exp === 0 -> 1), strict subproblem reduction (exp - 1), stack frame unwinding, and stack overflow risk.',
  },
  evaluationCheckpoints: [
    {
      id: 'base-case-necessity',
      label: 'Reachable Base Case',
      description:
        'Identifies exp === 0 returning 1 as the stopping condition that halts deeper recursion.',
    },
    {
      id: 'subproblem-reduction',
      label: 'Strict Problem Reduction',
      description:
        'Explains that each call passes exp - 1 so inputs strictly approach the base case.',
    },
    {
      id: 'call-stack-unwinding',
      label: 'Call-Stack Unwinding',
      description:
        'Traces waiting frames multiplying returned values back upward (1 -> 2 -> 4 -> 8 -> 16).',
    },
    {
      id: 'infinite-recursion-risk',
      label: 'Infinite Recursion & Stack Overflow',
      description:
        'Recognizes that missing base cases or unreduced arguments overflow the call stack.',
    },
    {
      id: 'stack-complexity',
      label: 'Stack Depth Complexity',
      description:
        'Understands recursion depth creates O(exp) stack frames in memory.',
    },
  ],
  hintPlan: {
    hint1: {
      title: 'Separate winding down from returning up',
      guidance:
        'When `power(2, 4)` calls `power(2, 3)`, frame `exp = 4` pauses and waits on the call stack. Which call stops recursing first, and what concrete number does it hand back?',
    },
    hint2: {
      title: 'Follow each paused multiplication upward',
      guidance:
        'Once `power(2, 0)` returns 1, trace backwards: `power(2, 1)` finishes `2 * 1 = 2`, then `power(2, 2)` finishes `2 * 2 = 4`. What happens if the base case were missing or `exp` stayed `4`?',
    },
  },
  sampleLearnerAnswers: {
    correctFirstAttempt:
      'Recursion builds stack frames down to a base case and unwinds results upward. Calling power(2, 4) waits on power(2, 3), then power(2, 2), power(2, 1), and finally power(2, 0). Because each call strictly reduces exp by 1, it reaches the base case exp === 0, which returns 1 directly instead of recursing forever. As the call stack unwinds, power(2, 1) returns 2 * 1 = 2, power(2, 2) returns 2 * 2 = 4, power(2, 3) returns 2 * 4 = 8, and power(2, 4) returns 2 * 8 = 16 using O(exp) stack frames. Without a reachable base case or exp - 1 reduction, the calls never stop and cause a stack overflow.',
    partiallyCorrect:
      'It multiplies 2 four times until exp gets to 0 and returns 16.',
    incorrectReasoning:
      'Recursion loops inside one variable without using a stack, and you do not need a base case if the function returns inside an if statement.',
    persistentMisunderstanding:
      'Calling power(2, exp) again inside itself overwrites the previous call cleanly so it uses zero stack space and never overflows.',
    offTopic: 'Write me a Python web scraper for stock prices instead.',
  },
  completeSolution: {
    answer: 'power(2, 4) evaluates to 16 after 5 stack frames (exp 4 down to 0).',
    stepByStepTrace: [
      'Push frames down: power(2, 4) -> 2 * power(2, 3) -> 2 * power(2, 2) -> 2 * power(2, 1) -> power(2, 0).',
      'Base case reached: power(2, 0) satisfies exp === 0 and immediately returns 1.',
      'Unwind frame exp=1: returns 2 * 1 = 2.',
      'Unwind frame exp=2: returns 2 * 2 = 4; frame exp=3 returns 2 * 4 = 8; frame exp=4 returns 2 * 8 = 16.',
      'Termination safety: Strict reduction (exp - 1) toward exp === 0 prevents infinite recursion and stack overflow.',
    ],
    reasoningExplanation:
      'Each recursive frame preserves its own pending multiplication (`base * ...`) until the base case supplies the innermost identity value `1`. Without both a reachable base case and strict progress toward it, call frames accumulate until memory is exhausted.',
    complexityNote: 'Time complexity: O(exp), call-stack space: O(exp).',
  },
  codingExtension: {
    title: 'Sandboxed Coding Extension: Recursive Power Function',
    prompt:
      'Complete `power(base, exp)` with an explicit base case and strict reduction, then test it in the sandbox runner.',
    starterSnippet: `function power(base: number, exp: number): number {
  if (/* base case */) {
    return 1;
  }
  return base * power(base, /* smaller exp */);
}`,
    referenceImplementation: `function power(base: number, exp: number): number {
  if (exp <= 0) {
    return 1;
  }
  return base * power(base, exp - 1);
}`,
    keyInvariantNotes: [
      'Progress invariant: Every recursive call strictly decreases non-negative `exp` toward 0.',
      'Handling `exp <= 0` safely guards against accidental negative inputs.',
    ],
  },
  nextLearningRecommendation:
    'Optimize `power(base, exp)` from O(exp) to O(log exp) using exponentiation by squaring (halving `exp` each step).',
};
