import type { ConceptCard } from '../types/tutoring.ts';

export const osCpuSchedulingConceptCard: ConceptCard = {
  id: 'os-cpu-scheduling',
  title: 'CPU Scheduling: Quantum, Preemption & Starvation',
  topic: 'Operating Systems',
  difficulty: 'Intermediate',
  estimatedMinutes: 12,
  learningObjective:
    'Explain how Ready Queue ordering and preemption affect waiting time, why First-Come-First-Served suffers from the Convoy Effect, and how choosing a Round Robin time quantum balances responsiveness against context-switch overhead.',
  learningNotes: {
    whatItIs:
      'CPU scheduling is the kernel dispatcher policy that decides which ready process runs next on a CPU core and whether the running process can be preempted before finishing its CPU burst.',
    howItWorks: [
      'Maintain a Ready Queue of runnable processes waiting for CPU execution.',
      'Under FCFS (non-preemptive), the oldest arriving job holds the CPU until completion or I/O block.',
      'Under Shortest Job First (SJF), choosing the smallest next burst minimizes average waiting time, though long jobs risk starvation if short jobs keep arriving.',
      'Under Round Robin (RR), each process executes for at most one fixed time quantum q before being preempted back to the tail of the Ready Queue.',
      'Context switches incur kernel overhead saving/restoring registers and PCB state.',
    ],
    whySortedRequired:
      'Every scheduler trades off throughput, average waiting time, and tail latency; ignoring burst-length skew or preemption behavior causes severe Convoy delays or starvation.',
    middleSelection:
      'In Round Robin, comparing remainingBurst against time quantum q determines whether the process finishes within this slice or re-enters the queue with remainingBurst - q.',
    rangeReduction:
      'At each tick or slice completion, advancing simulation clock by min(remainingBurst, q) shrinks remaining CPU work strictly until remainingBurst === 0.',
    termination:
      'A process leaves the Ready Queue once remainingBurst === 0; scheduling completes when both the ready queue and future arrivals are empty.',
    importantPoints: [
      'Convoy Effect occurs in FCFS when short I/O-bound jobs stall behind one long CPU-bound job.',
      'Small Round Robin quantum lowers response latency for interactive tasks but increases context-switch overhead.',
      'Very large Round Robin quantum degenerates into non-preemptive FCFS behavior.',
      'Turnaround Time = Completion Time - Arrival Time; Waiting Time = Turnaround Time - Burst Time.',
    ],
    commonMisconceptions: [
      'Thinking a smaller time quantum always improves total system throughput (excessive context switching wastes CPU cycles).',
      'Assuming SJF can never starve long processes when short jobs continuously arrive.',
      'Confusing Waiting Time (queue wait) with Turnaround Time (wait + execution).',
    ],
    timeComplexity:
      'O(1) queue enqueue/dequeue per time quantum in Round Robin using a circular FIFO queue; O(n log n) when ordering by shortest burst in SJF.',
  },
  practiceProblem: {
    prompt:
      'Suppose P1 (burst 12 ms), P2 (burst 2 ms), and P3 (burst 2 ms) all arrive at t = 0 in that order. Compare First-Come-First-Served (FCFS) against Round Robin with quantum q = 2 ms: why does P2 wait 12 ms in FCFS, and what trade-off governs picking a very tiny quantum like q = 0.05 ms?',
    arraySample: [12, 2, 2],
    targetValue: 2,
    questionFocus:
      'Explain the FCFS Convoy Effect, Round Robin preemption at quantum q, Waiting Time vs Turnaround Time, and context-switch overhead when q is too small.',
  },
  evaluationCheckpoints: [
    {
      id: 'convoy-effect',
      label: 'Convoy Effect in FCFS',
      description:
        'Explains that P2 and P3 must stall behind P1 for 12 ms because FCFS is non-preemptive.',
    },
    {
      id: 'round-robin-preemption',
      label: 'Round Robin Time Quantum',
      description:
        'Explains that preempting P1 after q = 2 ms allows P2 and P3 to run and finish quickly.',
    },
    {
      id: 'wait-vs-turnaround',
      label: 'Waiting vs Turnaround Time',
      description:
        'Distinguishes queue waiting time from total completion minus arrival time.',
    },
    {
      id: 'context-switch-tradeoff',
      label: 'Context-Switch Overhead',
      description:
        'Recognizes that an excessively tiny quantum wastes CPU cycles saving and restoring process state.',
    },
    {
      id: 'termination-starvation',
      label: 'Completion & Starvation Bound',
      description:
        'Explains why Round Robin guarantees progress for all runnable processes without starvation.',
    },
  ],
  hintPlan: {
    hint1: {
      title: 'Check what stalls P2 and P3 in FCFS',
      guidance:
        'Look at the arrival order [12, 2, 2]: under non-preemptive FCFS, when can P2 get onto the CPU if P1 runs first? How does giving each job at most q = 2 ms change P2’s wait?',
    },
    hint2: {
      title: 'Consider the cost of switching too often',
      guidance:
        'If Round Robin sets q = 2 ms, P1 pauses after 2 ms and saves its registers/PCB so P2 runs next. What happens to useful CPU work if q shrinks to 0.05 ms while each context switch takes time?',
    },
  },
  sampleLearnerAnswers: {
    correctFirstAttempt:
      'In FCFS, P1 is non-preemptive so P2 and P3 experience the Convoy Effect and must wait 12 ms and 14 ms respectively before executing. With Round Robin using time quantum q = 2 ms, P1 is preempted after 2 ms and returned to the ready queue, allowing P2 (at t=2) and P3 (at t=4) to finish rapidly—cutting average waiting time dramatically and guaranteeing no process starves. Waiting time tracks time spent in the ready queue while turnaround time equals completion minus arrival. However, choosing a tiny quantum like 0.05 ms causes excessive context-switch overhead (saving/restoring PCBs and flushing caches), reducing CPU throughput.',
    partiallyCorrect:
      'Round Robin switches between P1, P2, and P3 every 2 ms so P2 does not have to wait 12 ms behind P1.',
    incorrectReasoning:
      'FCFS is always fastest because there is zero queue wait, and making the Round Robin quantum as tiny as 0.01 ms always improves CPU throughput.',
    persistentMisunderstanding:
      'Context switching takes zero time so smaller quantum always wins with no downsides.',
    offTopic: 'Can you recommend the best gaming laptop graphics card?',
  },
  completeSolution: {
    answer: 'FCFS avg wait = 8.67 ms (Convoy Effect); RR (q=2) cuts avg wait to 3.33 ms while balancing switch cost.',
    stepByStepTrace: [
      'FCFS trace: P1 runs [0..12] (wait 0), P2 runs [12..14] (wait 12), P3 runs [14..16] (wait 14). Average waiting time = (0 + 12 + 14) / 3 = 8.67 ms.',
      'Round Robin (q = 2 ms) trace: P1 runs [0..2], P2 runs [2..4] & completes (wait 2), P3 runs [4..6] & completes (wait 4), P1 finishes [6..16] (wait 4). Average wait = (4 + 2 + 4) / 3 = 3.33 ms.',
      'Starvation check: Every runnable job receives up to q CPU time in FIFO order, guaranteeing finite completion progress.',
      'Quantum trade-off: Too small a quantum spends an outsized fraction of CPU time on kernel context switches; too large a quantum collapses back into FCFS.',
    ],
    reasoningExplanation:
      'Preemptive time-slicing breaks the FCFS convoy effect so short interactive tasks finish promptly without starving long CPU-bound jobs, provided q stays substantially larger than context-switch latency.',
    complexityNote: 'O(1) per quantum dispatch with FIFO ready queue; switch overhead scales inversely with quantum q.',
  },
  codingExtension: {
    title: 'Sandboxed Coding Check: Calculate FCFS Average Waiting Time',
    prompt:
      'Complete `averageWaitFCFS(bursts)` returning the exact average waiting time (in ms) when processes all arrive at t = 0 in array order.',
    starterSnippet: `function averageWaitFCFS(bursts: number[]): number {
  if (bursts.length === 0) return 0;
  let clock = 0;
  let totalWait = 0;

  for (const burst of bursts) {
    // Accumulate queue wait before this process executes, then advance clock
  }
  return totalWait / bursts.length;
}`,
    referenceImplementation: `function averageWaitFCFS(bursts: number[]): number {
  if (bursts.length === 0) return 0;
  let clock = 0;
  let totalWait = 0;

  for (const burst of bursts) {
    totalWait += clock;
    clock += burst;
  }
  return totalWait / bursts.length;
}`,
    keyInvariantNotes: [
      'Before process i starts, `clock` holds the exact cumulative queue waiting time since t = 0.',
      'Updating `totalWait += clock` BEFORE `clock += burst` separates Waiting Time from Turnaround Time.',
    ],
  },
  nextLearningRecommendation:
    'Open the CPU Scheduler tab in Learning OS to compare FCFS, SJF, and Round Robin with varying time quanta.',
};
