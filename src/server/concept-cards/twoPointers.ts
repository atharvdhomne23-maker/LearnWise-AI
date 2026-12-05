import type { ConceptCard } from '../types/tutoring.ts';

export const twoPointersConceptCard: ConceptCard = {
  id: 'two-pointers-sorted-pair',
  title: 'Two Pointers: Opposite-Ends Pair Sum',
  topic: 'Algorithms & Arrays',
  difficulty: 'Foundational',
  estimatedMinutes: 10,
  learningObjective:
    'Explain why sorted order allows two opposite-end pointers (left and right) to locate a target pair sum in O(n) time without checking all O(n^2) pairs, and prove when each pointer must move.',
  learningNotes: {
    whatItIs:
      'The opposite-ends Two Pointers technique places one index at the smallest element (left = 0) and another at the largest element (right = array.length - 1) of a sorted array, stepping inward based on whether the current sum is smaller or larger than the target.',
    howItWorks: [
      'Start with left = 0 and right = array.length - 1.',
      'Compute currentSum = array[left] + array[right].',
      'If currentSum === target, return the pair of indices [left, right].',
      'If currentSum < target, increment left (left += 1) because only a larger left element can increase the sum.',
      'If currentSum > target, decrement right (right -= 1) because only a smaller right element can decrease the sum.',
      'Repeat while left < right. If left meets or crosses right (left >= right), no valid pair exists.',
    ],
    whySortedRequired:
      'Sorted ascending order guarantees that moving left rightwards increases the sum and moving right leftwards decreases the sum. Without sorted order, shrinking one pointer could miss valid larger or smaller complements.',
    middleSelection:
      'Instead of testing a single middle value, Two Pointers tests the extreme pair (array[left] + array[right]) so every step eliminates an entire row or column of candidate pairs.',
    rangeReduction:
      'When array[left] + array[right] < target, array[left] paired with anything smaller than array[right] is also too small, so left can never be part of the solution and advances to left + 1.',
    termination:
      'Because distinct elements are required for a pair, the loop continues strictly while left < right. When left === right, only one index remains and no pair can be formed, returning [-1, -1].',
    importantPoints: [
      'Use strict inequality `left < right` so the same element is never paired with itself.',
      'Moving left += 1 or right -= 1 happens monotonically, so each element is visited at most once.',
      'Avoid nested loops that scan all pairs in O(n^2) time.',
    ],
    commonMisconceptions: [
      'Moving both pointers at once when the sum does not match, which can skip the valid pair.',
      'Using `left <= right` and accidentally pairing an index with itself.',
      'Applying opposite-end sum elimination on an unsorted array.',
    ],
    timeComplexity:
      'O(n) worst-case time because left and right together take at most n steps inward, and O(1) auxiliary space.',
  },
  practiceProblem: {
    prompt:
      'You are searching for two distinct elements that sum to 26 in the sorted array [2, 5, 8, 11, 15, 21, 24] using opposite-end pointers (left = 0, right = 6). Trace how the pointers find the pair summing to 26, explain why sorted order justifies advancing only one pointer per step, and state when the loop must stop if no pair exists.',
    arraySample: [2, 5, 8, 11, 15, 21, 24],
    targetValue: 26,
    questionFocus:
      'Explain sortedness justification, why currentSum < target advances left, why currentSum > target decrements right, and strict left < right termination.',
  },
  evaluationCheckpoints: [
    {
      id: 'sorted-order-monotonicity',
      label: 'Sorted Order Monotonicity',
      description:
        'Explains that sorted order makes sums grow left-to-right so advancing left increases sum and retreating right decreases sum.',
    },
    {
      id: 'initial-extremes',
      label: 'Opposite-End Initialization',
      description:
        'Starts at left = 0 (2) and right = 6 (24) and evaluates sum 26 immediately or traces adjustments accurately.',
    },
    {
      id: 'single-pointer-elimination',
      label: 'Single-Pointer Elimination Rule',
      description:
        'Moves only left += 1 when sum < target or right -= 1 when sum > target because the discarded index cannot form the target with any remaining partner.',
    },
    {
      id: 'strict-termination',
      label: 'Strict Pair Termination (left < right)',
      description:
        'Stops when pair matches or when left >= right so an element is never paired with itself.',
    },
    {
      id: 'linear-efficiency',
      label: 'O(n) Single-Pass Rationale',
      description:
        'Explains why advancing inward yields O(n) time instead of O(n^2) nested pair checks.',
    },
  ],
  hintPlan: {
    hint1: {
      title: 'Check how sorted order controls the sum',
      guidance:
        'Start with left = 0 (value 2) and right = 6 (value 24). Because the array is sorted ascending, if array[left] + array[right] were smaller than 26, which pointer guarantees a larger sum without skipping valid pairs?',
    },
    hint2: {
      title: 'Avoid pairing an index with itself',
      guidance:
        'After moving one pointer inward by 1 step, consider what happens if no pair exists: why must the loop stop when left === right (`while (left < right)`) rather than `left <= right`?',
    },
  },
  sampleLearnerAnswers: {
    correctFirstAttempt:
      'Because the array is sorted ascending, opposite-end pointers guarantee monotonic sum changes. Starting at left = 0 (2) and right = 6 (24), their sum is 2 + 24 = 26, matching the target immediately at indices [0, 6]. In general, when array[left] + array[right] < target, pairing array[left] with any smaller index to the left of right would be even smaller, so we safely advance left += 1 to increase the sum; when the sum > target, we decrement right -= 1 to decrease it. The loop runs strictly while left < right so we never pair an element with itself, stopping if left >= right in O(n) time.',
    partiallyCorrect:
      'You add the first number 2 and last number 24 to get 26, and if it is too small you move forward.',
    incorrectReasoning:
      'You put two pointers at index 0 and index 1 and move both pointers right together until the sum equals 26 on any array.',
    persistentMisunderstanding:
      'Moving both left and right together works on unsorted arrays as long as you loop while left <= right.',
    offTopic: 'Can you explain how CSS Grid differs from Flexbox instead?',
  },
  completeSolution: {
    answer: 'Pair found at indices [0, 6] (values 2 + 24 = 26).',
    stepByStepTrace: [
      'Precondition check: [2, 5, 8, 11, 15, 21, 24] is sorted ascending, ensuring left += 1 increases sum and right -= 1 decreases sum.',
      'Step 1: left = 0 (2), right = 6 (24). sum = 2 + 24 = 26 === target. Return [0, 6].',
      'General elimination case: If sum < target (for example 5 + 21 = 26 vs target 29), left moves to left + 1 because no smaller right partner with left can reach target.',
      'Absence termination: The loop checks `while (left < right)` so an element cannot pair with itself; once left === right, return [-1, -1].',
    ],
    reasoningExplanation:
      'Each comparison rules out an entire row or column of candidate pairs in constant time. Because left only increments and right only decrements toward each other, the total work is O(n) with O(1) extra memory.',
    complexityNote: 'Worst-case time: O(n), auxiliary space: O(1).',
  },
  codingExtension: {
    title: 'Sandboxed Coding Extension: Two-Pointer Sorted Pair Sum',
    prompt:
      'Complete `twoSumSorted(nums, target)` using opposite-end pointers and verify all cases in the sandbox runner.',
    starterSnippet: `function twoSumSorted(nums: number[], target: number): [number, number] {
  let left = 0;
  let right = nums.length - 1;

  while (/* condition */) {
    const sum = nums[left] + nums[right];
    if (sum === target) return [left, right];
    if (sum < target) {
      // update left
    } else {
      // update right
    }
  }
  return [-1, -1];
}`,
    referenceImplementation: `function twoSumSorted(nums: number[], target: number): [number, number] {
  let left = 0;
  let right = nums.length - 1;

  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) return [left, right];
    if (sum < target) {
      left += 1;
    } else {
      right -= 1;
    }
  }
  return [-1, -1];
}`,
    keyInvariantNotes: [
      'Invariant: Every discarded index before left or after right cannot form target with any remaining index in [left, right].',
      'Strict `left < right` prevents returning [i, i] using the same element twice.',
    ],
  },
  nextLearningRecommendation:
    'Try extending Two Pointers to 3Sum by fixing one index and running opposite-end pointers on the remaining sorted suffix.',
};
