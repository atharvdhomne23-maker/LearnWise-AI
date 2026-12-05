import type { ConceptCard } from '../types/tutoring.ts';

export const osVirtualMemoryConceptCard: ConceptCard = {
  id: 'os-virtual-memory',
  title: 'Virtual Memory: Paging, Page Faults & LRU',
  topic: 'Operating Systems',
  difficulty: 'Intermediate',
  estimatedMinutes: 12,
  learningObjective:
    'Explain why Operating Systems map fixed-size virtual pages onto physical frames, what happens during a page fault, why LRU exploits temporal locality, and how insufficient frames cause thrashing.',
  learningNotes: {
    whatItIs:
      'Virtual memory abstracts physical RAM into fixed-size pages mapped through a page table and TLB cache so processes can run with isolation and larger logical address spaces than physical frames.',
    howItWorks: [
      'Split virtual addresses into a page number and an offset within the page.',
      'Translate virtual page numbers into physical frame indices using hardware page tables and the TLB.',
      'If the valid bit is set, memory access succeeds as a fast Hit without disk/swap I/O.',
      'If the page is not resident, the MMU triggers a Page Fault trap into the kernel.',
      'When frames are full, a replacement policy (FIFO or LRU) evicts one frame before loading the missing page.',
    ],
    whySortedRequired:
      'Effective paging relies on temporal and spatial locality of reference—reusing recently touched pages keeps working-set pages resident in RAM.',
    middleSelection:
      'When choosing a victim frame on a fault, LRU inspects recency of actual page accesses (hits + loads), whereas FIFO only tracks initial load timestamp.',
    rangeReduction:
      'Each hit refreshes recency under LRU, keeping active working-set pages pinned while cold pages age toward eviction.',
    termination:
      'Memory translation completes cleanly on hit; if the working set exceeds allocated physical frames, continuous page faults trigger thrashing.',
    importantPoints: [
      'Page faults trigger OS trap handling and slow secondary storage I/O.',
      'FIFO can exhibit Belady’s Anomaly (more frames causing more faults on certain streams); LRU avoids Belady’s Anomaly.',
      'Thrashing happens when processes spend more time paging than executing instructions.',
    ],
    commonMisconceptions: [
      'Thinking FIFO and LRU evict the same page when an already-resident page is hit again (only LRU refreshes recency).',
      'Assuming adding physical frames always decreases faults under FIFO (Belady’s Anomaly disproves that).',
      'Confusing a hardware TLB hit/miss with a kernel disk Page Fault.',
    ],
    timeComplexity:
      'O(1) page lookup and recency move using a hash map + doubly linked list for exact LRU replacement.',
  },
  practiceProblem: {
    prompt:
      'Trace the page reference stream [1, 2, 3, 1, 4, 1] with 3 physical frames initially empty under LRU replacement. Which accesses cause page faults, which page gets evicted when 4 arrives, and why does LRU behave differently from FIFO when page 1 is referenced on step 4?',
    arraySample: [1, 2, 3, 1, 4, 1],
    targetValue: 3,
    questionFocus:
      'Explain page fault vs hit, how the hit on page 1 updates LRU recency (unlike FIFO), which victim frame gets evicted on page 4, and what causes thrashing.',
  },
  evaluationCheckpoints: [
    {
      id: 'page-fault-mechanism',
      label: 'Page Fault vs Hit Mechanism',
      description:
        'Explains that missing pages trap as page faults while resident pages serve as hits without eviction.',
    },
    {
      id: 'lru-recency-update',
      label: 'LRU Recency Refresh on Hit',
      description:
        'Explains that hitting page 1 on step 4 marks 1 as most recently used, unlike FIFO.',
    },
    {
      id: 'victim-eviction',
      label: 'Victim Frame Eviction (Page 2)',
      description:
        'Correctly deduces that page 2 (least recently used) is evicted when page 4 arrives, totaling 4 faults.',
    },
    {
      id: 'locality-working-set',
      label: 'Temporal Locality & Thrashing',
      description:
        'Connects LRU effectiveness to temporal locality and explains thrashing when frames cannot hold the working set.',
    },
  ],
  hintPlan: {
    hint1: {
      title: 'Compare frame state right after step 4',
      guidance:
        'After loading [1, 2, 3] (3 faults), step 4 accesses page 1—which is already in RAM (a HIT!). Under LRU, what does that hit do to page 1’s recency position compared to page 2?',
    },
    hint2: {
      title: 'Pick the victim when page 4 arrives',
      guidance:
        'Right before page 4 arrives, the pages ordered from least recently used to most recently used are [2, 3, 1]. Which page is evicted for 4, and what happens under FIFO instead?',
    },
  },
  sampleLearnerAnswers: {
    correctFirstAttempt:
      'Accesses 1, 2, and 3 cause initial page faults filling the 3 frames. Step 4 accesses page 1, which is a hit; under LRU this refreshes page 1 to most-recently-used, whereas FIFO leaves 1 as the oldest loaded page. Therefore when page 4 faults on step 5, LRU evicts page 2 (the least recently used), keeping 1 resident so step 6 is also a hit—4 page faults total. Because programs exhibit temporal locality, keeping recently accessed working-set pages avoids repeated faults and prevents thrashing when enough physical frames cover the working set.',
    partiallyCorrect:
      'Pages 1, 2, 3 fault, then page 1 is a hit, and then page 4 replaces one of the old pages.',
    incorrectReasoning:
      'Page 1 is evicted when 4 arrives under LRU because 1 was loaded earliest, giving the same faults as FIFO.',
    persistentMisunderstanding:
      'Hits do not change replacement order in LRU so FIFO and LRU always make identical choices.',
    offTopic: 'How do I center a div vertically in Flexbox?',
  },
  completeSolution: {
    answer: '4 page faults under LRU ([1, 2, 3, 4]); page 2 is evicted when 4 arrives.',
    stepByStepTrace: [
      'Step 1 (page 1): FAULT -> frames [1].',
      'Step 2 (page 2): FAULT -> frames [1, 2].',
      'Step 3 (page 3): FAULT -> frames [1, 2, 3].',
      'Step 4 (page 1): HIT -> LRU moves 1 to most-recent; recency order becomes [2, 3, 1].',
      'Step 5 (page 4): FAULT -> LRU evicts least-recent page 2 -> frames [3, 1, 4]. (Under FIFO, 1 would have been evicted!)',
      'Step 6 (page 1): HIT -> page 1 stays resident! Total: 4 faults, 2 hits.',
    ],
    reasoningExplanation:
      'Updating recency on hits aligns replacement with temporal locality. When physical frames fall below a process’s active working set, constant eviction and reloading causes thrashing.',
    complexityNote: '4 faults vs 5 faults under FIFO on [1, 2, 3, 1, 4, 1]. Exact LRU runs in O(1) per access with map + list.',
  },
  codingExtension: {
    title: 'Sandboxed Coding Check: LRU Page Fault Counter',
    prompt:
      'Implement `countLruPageFaults(pages, capacity)` returning the total number of page faults on a reference stream.',
    starterSnippet: `function countLruPageFaults(pages: number[], capacity: number): number {
  if (capacity <= 0) return pages.length;
  const recent: number[] = [];
  let faults = 0;

  for (const page of pages) {
    const idx = recent.indexOf(page);
    if (idx !== -1) {
      // Hit: refresh page to most recently used end
    } else {
      // Fault: evict LRU front if at capacity, then push page
    }
  }
  return faults;
}`,
    referenceImplementation: `function countLruPageFaults(pages: number[], capacity: number): number {
  if (capacity <= 0) return pages.length;
  const recent: number[] = [];
  let faults = 0;

  for (const page of pages) {
    const idx = recent.indexOf(page);
    if (idx !== -1) {
      recent.splice(idx, 1);
      recent.push(page);
    } else {
      faults += 1;
      if (recent.length >= capacity) {
        recent.shift();
      }
      recent.push(page);
    }
  }
  return faults;
}`,
    keyInvariantNotes: [
      '`recent[0]` always holds the least recently used page; `recent[recent.length - 1]` holds the most recently touched page.',
      'Refreshing on hit (`splice` + `push`) is the key step distinguishing LRU from FIFO.',
    ],
  },
  nextLearningRecommendation:
    'Experiment with frame count and FIFO vs LRU side by side inside the Learning OS Virtual Memory simulator.',
};
