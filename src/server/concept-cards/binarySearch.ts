import type { ConceptCard } from '../types/tutoring.ts';

export const binarySearchConceptCard: ConceptCard = {
  id: 'binary-search-fundamentals',
  title: 'Binary Search: Divide-and-Conquer Reasoning',
  topic: 'Algorithms & Searching',
  difficulty: 'Foundational',
  estimatedMinutes: 10,
  learningObjective:
    'Explain why binary search requires a sorted collection, how selecting the middle element eliminates half of the remaining candidates on each comparison, and how the search terminates when the target is found or the search interval becomes empty.',
  learningNotes: {
    whatItIs:
      'Binary search is a divide-and-conquer search algorithm that locates a target value inside a sorted array by repeatedly comparing the target against the middle element of the active search range.',
    howItWorks: [
      'Maintain two boundary indices: low (initially 0) and high (initially array.length - 1).',
      'Compute the middle index mid = Math.floor((low + high) / 2) (or low + Math.floor((high - low) / 2) to avoid integer overflow).',
      'Compare array[mid] with the target value.',
      'If array[mid] === target, return mid because the target has been found.',
      'If array[mid] < target, discard the left half including mid by setting low = mid + 1.',
      'If array[mid] > target, discard the right half including mid by setting high = mid - 1.',
      'Repeat while low <= high. If low crosses past high (low > high), the target does not exist in the array.',
    ],
    whySortedRequired:
      'Binary search only works reliably on sorted data because comparing array[mid] with the target lets us deduce which side cannot contain the target. Without sorted order, a smaller or larger value could hide on either side of mid.',
    middleSelection:
      'Choosing the middle index guarantees the worst-case search range shrinks by at least half every step. For an even-length range, floor((low + high) / 2) picks the lower-middle element consistently.',
    rangeReduction:
      'Because array[mid] has already been checked and failed to match the target, moving low to mid + 1 (or high to mid - 1) excludes mid itself, ensuring the interval strictly shrinks on every iteration.',
    termination:
      'The loop continues only while low <= high. Checking equality when low === high handles single-element intervals; once low > high, zero candidates remain and the search returns -1 (not found).',
    importantPoints: [
      'Sorted order is a strict precondition, not an optimization.',
      'Always exclude mid (mid + 1 or mid - 1) after checking it; keeping mid can cause an infinite loop.',
      'Use low <= high (not low < high) if you want single-element subranges checked inside the loop.',
      'Each comparison cuts the candidate space roughly in half.',
    ],
    commonMisconceptions: [
      'Believing binary search works on unsorted arrays by sorting on the fly for free (sorting takes O(n log n)).',
      'Setting low = mid or high = mid instead of mid + 1 / mid - 1, causing infinite loops when two elements remain.',
      'Stopping when low === high without checking that final element.',
      'Confusing array indices with the values stored at those indices.',
    ],
    timeComplexity:
      'O(log n) worst-case time because each step halves the remaining search space (at most floor(log2(n)) + 1 comparisons), and O(1) auxiliary space for the iterative version.',
  },
  practiceProblem: {
    prompt:
      'Suppose you are searching for the target value 29 in the sorted array [4, 9, 15, 22, 29, 36, 41, 50] using iterative binary search (low = 0, high = 7, mid = Math.floor((low + high) / 2)). In your own words, trace how the search locates 29, explain why binary search is valid here, and describe how you know when a search must terminate if a target is absent.',
    arraySample: [4, 9, 15, 22, 29, 36, 41, 50],
    targetValue: 29,
    questionFocus:
      'Explain sortedness precondition, middle index calculation, how boundaries update (mid + 1 / mid - 1), and the termination condition (low <= high).',
  },
  evaluationCheckpoints: [
    {
      id: 'sorted-precondition',
      label: 'Sorted Data Precondition',
      description:
        'Recognizes that the array must be sorted so comparing with the middle element safely rules out an entire half.',
    },
    {
      id: 'middle-selection',
      label: 'Middle Element Selection',
      description:
        'Correctly identifies how the middle index is computed (e.g., index 3 -> value 22 on step 1) and checked against the target.',
    },
    {
      id: 'range-reduction',
      label: 'Half-Space Reduction',
      description:
        'Explains that low moves to mid + 1 (or high to mid - 1) to discard the checked middle and the ruled-out half.',
    },
    {
      id: 'termination-condition',
      label: 'Termination Condition',
      description:
        'Understands the search stops when array[mid] equals target or when low > high (empty interval, target absent).',
    },
    {
      id: 'logarithmic-rationale',
      label: 'Why It Works (Halving Rationale)',
      description:
        'Explains why halving the search space on sorted data avoids scanning every element and yields O(log n) steps.',
    },
  ],
  hintPlan: {
    hint1: {
      title: 'Focus on the sorted order and first midpoint',
      guidance:
        'Start by computing mid = Math.floor((0 + 7) / 2) for [4, 9, 15, 22, 29, 36, 41, 50]. Because the array is sorted, what does comparing that middle value against 29 allow you to rule out immediately?',
    },
    hint2: {
      title: 'Trace boundary updates and the stopping rule',
      guidance:
        'On step 1, index 3 holds 22, which is less than 29—so update low to mid + 1 (4) while keeping high = 7, then recompute mid = Math.floor((4 + 7) / 2). Also consider: what happens to low and high if a target is never matched?',
    },
  },
  sampleLearnerAnswers: {
    correctFirstAttempt:
      'Binary search works here because the array is sorted in ascending order, which lets us safely eliminate half of the remaining values after each comparison. Starting with low = 0 and high = 7, mid = floor((0 + 7) / 2) = 3, where the value is 22. Since 22 < 29, 29 cannot be at index 3 or to its left, so we update low = mid + 1 = 4 (high stays 7). Next, mid = floor((4 + 7) / 2) = 5, where the value is 36. Since 36 > 29, we move high = mid - 1 = 4. Finally, mid = floor((4 + 4) / 2) = 4, where array[4] === 29, so the search returns index 4. If the target were absent, the loop continues while low <= high and terminates once low > high because the search range is empty. Halving the range each step gives O(log n) time.',
    partiallyCorrect:
      'You check the middle element 22 first, see that 29 is bigger, and keep going right until you find 29 at index 4.',
    incorrectReasoning:
      'Binary search splits the array randomly in half and checks both sides, and if it is not found we set low = mid until low equals high.',
    persistentMisunderstanding:
      'I still think binary search works on any unsorted array as long as you keep setting low = mid.',
    offTopic:
      'Can you write me a React login page with Tailwind CSS and dark mode instead?',
  },
  completeSolution: {
    answer: 'Target 29 is found at index 4 in 3 comparisons.',
    stepByStepTrace: [
      'Precondition check: [4, 9, 15, 22, 29, 36, 41, 50] is sorted ascending, so comparing with any midpoint validly eliminates one entire side.',
      'Step 1: low = 0, high = 7 -> mid = Math.floor((0 + 7) / 2) = 3. array[3] is 22. Since 22 < 29, discard indices 0..3 by setting low = 3 + 1 = 4.',
      'Step 2: low = 4, high = 7 -> mid = Math.floor((4 + 7) / 2) = 5. array[5] is 36. Since 36 > 29, discard indices 5..7 by setting high = 5 - 1 = 4.',
      'Step 3: low = 4, high = 4 -> mid = Math.floor((4 + 4) / 2) = 4. array[4] is 29 === target. Return index 4.',
      'Absence termination: Whenever a target is missing, moving low = mid + 1 or high = mid - 1 shrinks the interval until low > high, proving zero candidates remain.',
    ],
    reasoningExplanation:
      'Each comparison tests the middle element of an ordered interval [low, high]. Because values are sorted, if array[mid] < target, every element at index <= mid is strictly smaller than target; if array[mid] > target, every element at index >= mid is strictly larger. Excluding mid ensures termination even on 1- or 2-element ranges, and halving the interval gives O(log n) time complexity.',
    complexityNote: '3 comparisons out of 8 elements (log2(8) = 3). Worst-case time: O(log n), auxiliary space: O(1).',
  },
  codingExtension: {
    title: 'Optional Non-Executing Coding Extension: Iterative Binary Search',
    prompt:
      'Inspect the boundary logic below without running untrusted code. Why must the loop condition be `low <= high` and the updates be `mid + 1` and `mid - 1`?',
    starterSnippet: `function binarySearch(nums: number[], target: number): number {
  let low = 0;
  let high = nums.length - 1;

  while (/* condition */) {
    const mid = low + Math.floor((high - low) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) {
      // update low
    } else {
      // update high
    }
  }
  return -1;
}`,
    referenceImplementation: `function binarySearch(nums: number[], target: number): number {
  let low = 0;
  let high = nums.length - 1;

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
}`,
    keyInvariantNotes: [
      'Loop invariant: If target exists in nums, it must lie within the inclusive interval [low, high].',
      'Using `low <= high` ensures a 1-element interval (low === high) is still inspected.',
      'Computing `low + Math.floor((high - low) / 2)` avoids 32-bit signed integer overflow in lower-level languages.',
    ],
  },
  nextLearningRecommendation:
    'Trace binary search when the target is absent (for example, searching for 25 in the same array) or explore Binary Search on boundary conditions such as finding the first occurrence with duplicates.',
};
