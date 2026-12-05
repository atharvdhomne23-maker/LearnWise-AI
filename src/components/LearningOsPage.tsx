import {
  ArrowRight,
  Cpu,
  HardDrive,
  Pause,
  Play,
  Plus,
  RotateCcw,
  StepForward,
  Terminal,
  Trash2,
} from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { useUiTheme } from '../context/UiThemeContext';
import type { PublicConceptCard } from '../types/client';

interface LearningOsPageProps {
  conceptCards: PublicConceptCard[];
  onStartTutoringForCard: (cardId: string, initialTab?: 'notes' | 'problem' | 'coding') => void;
  onOpenAnalytics: () => void;
  onOpenTech: () => void;
  isCreatingSession: boolean;
}

type OsModule = 'scheduler' | 'paging' | 'lifecycle';
type SchedulerAlgo = 'FCFS' | 'SJF' | 'RR';
type PagingPolicy = 'LRU' | 'FIFO';
type ProcessLifecycleState = 'NEW' | 'READY' | 'RUNNING' | 'WAITING' | 'TERMINATED';

interface ProcessItem {
  id: string;
  burst: number;
}

interface GanttBlock {
  pid: string;
  start: number;
  end: number;
}

function buildCpuSchedule(
  processes: ProcessItem[],
  algo: SchedulerAlgo,
  quantum: number,
): {
  blocks: GanttBlock[];
  metrics: Array<{ pid: string; burst: number; finish: number; wait: number; turnaround: number }>;
  avgWait: number;
  avgTurnaround: number;
} {
  if (processes.length === 0) {
    return { blocks: [], metrics: [], avgWait: 0, avgTurnaround: 0 };
  }

  const remaining = new Map(processes.map((p) => [p.id, p.burst]));
  const finishMap = new Map<string, number>();
  const blocks: GanttBlock[] = [];
  let clock = 0;

  if (algo === 'FCFS' || algo === 'SJF') {
    const ordered =
      algo === 'SJF'
        ? [...processes].sort((a, b) => a.burst - b.burst)
        : [...processes];
    for (const p of ordered) {
      const start = clock;
      clock += p.burst;
      blocks.push({ pid: p.id, start, end: clock });
      finishMap.set(p.id, clock);
    }
  } else {
    const queue = processes.map((p) => p.id);
    const q = Math.max(1, quantum);
    while (queue.length > 0) {
      const pid = queue.shift()!;
      const rem = remaining.get(pid) ?? 0;
      if (rem <= 0) continue;
      const run = Math.min(rem, q);
      const start = clock;
      clock += run;
      blocks.push({ pid, start, end: clock });
      const nextRem = rem - run;
      remaining.set(pid, nextRem);
      if (nextRem > 0) {
        queue.push(pid);
      } else {
        finishMap.set(pid, clock);
      }
    }
  }

  const metrics = processes.map((p) => {
    const finish = finishMap.get(p.id) ?? 0;
    const turnaround = finish;
    const wait = Math.max(0, turnaround - p.burst);
    return { pid: p.id, burst: p.burst, finish, wait, turnaround };
  });

  const avgWait = metrics.reduce((acc, m) => acc + m.wait, 0) / metrics.length;
  const avgTurnaround = metrics.reduce((acc, m) => acc + m.turnaround, 0) / metrics.length;
  return { blocks, metrics, avgWait, avgTurnaround };
}

interface PagingStep {
  stepIndex: number;
  page: number;
  outcome: 'HIT' | 'FAULT';
  evicted: number | null;
  frames: number[];
}

function buildPagingSimulation(stream: number[], frameCount: number, policy: PagingPolicy): PagingStep[] {
  const frames: number[] = [];
  const steps: PagingStep[] = [];
  const cap = Math.max(1, frameCount);

  stream.forEach((page, idx) => {
    const existingIdx = frames.indexOf(page);
    if (existingIdx !== -1) {
      if (policy === 'LRU') {
        frames.splice(existingIdx, 1);
        frames.push(page);
      }
      steps.push({
        stepIndex: idx,
        page,
        outcome: 'HIT',
        evicted: null,
        frames: [...frames],
      });
    } else {
      let evicted: number | null = null;
      if (frames.length >= cap) {
        evicted = frames.shift() ?? null;
      }
      frames.push(page);
      steps.push({
        stepIndex: idx,
        page,
        outcome: 'FAULT',
        evicted,
        frames: [...frames],
      });
    }
  });

  return steps;
}

const PROCESS_COLORS: Record<string, string> = {
  P1: 'bg-violet-600 text-white border-violet-500',
  P2: 'bg-blue-600 text-white border-blue-500',
  P3: 'bg-emerald-600 text-white border-emerald-500',
  P4: 'bg-amber-400 text-stone-950 border-amber-500',
  P5: 'bg-rose-600 text-white border-rose-500',
};

export function LearningOsPage({
  conceptCards,
  onStartTutoringForCard,
  onOpenAnalytics,
  onOpenTech,
  isCreatingSession,
}: LearningOsPageProps) {
  const { themeId, isDark } = useUiTheme();
  const [activeModule, setActiveModule] = useState<OsModule>('scheduler');

  // CPU Scheduler State
  const [algo, setAlgo] = useState<SchedulerAlgo>('RR');
  const [quantum, setQuantum] = useState<number>(2);
  const [processes, setProcesses] = useState<ProcessItem[]>([
    { id: 'P1', burst: 12 },
    { id: 'P2', burst: 2 },
    { id: 'P3', burst: 2 },
  ]);
  const [newBurst, setNewBurst] = useState<string>('4');
  const [visibleBlocks, setVisibleBlocks] = useState<number>(1);
  const [isPlayingCpu, setIsPlayingCpu] = useState<boolean>(false);

  // Virtual Memory State
  const [policy, setPolicy] = useState<PagingPolicy>('LRU');
  const [frameCount, setFrameCount] = useState<number>(3);
  const [streamInput, setStreamInput] = useState<string>('1, 2, 3, 1, 4, 1, 5, 2');
  const [pagingStep, setPagingStep] = useState<number>(1);
  const [isPlayingPaging, setIsPlayingPaging] = useState<boolean>(false);

  // Lifecycle State Machine
  const [procState, setProcState] = useState<ProcessLifecycleState>('NEW');
  const [stateNote, setStateNote] = useState<string>(
    'Process Control Block allocated. Waiting for long-term scheduler admission to Ready Queue.',
  );

  // Quick OS Command Bar & Scratchpad
  const [commandInput, setCommandInput] = useState<string>('');
  const [commandLog, setCommandLog] = useState<string[]>([
    'LearnWise OS kernel ready. Click simulators or run a study command.',
  ]);
  const [scratchpad, setScratchpad] = useState<string>(
    'Observations:\n- FCFS suffers Convoy Effect when P1 (12ms) blocks P2 & P3.\n- LRU refreshes page recency on hits, unlike FIFO.',
  );

  const schedule = buildCpuSchedule(processes, algo, quantum);
  const clampedBlocks = Math.min(visibleBlocks, schedule.blocks.length);

  const parsedStream = streamInput
    .split(/[^0-9]+/)
    .map((s) => Number.parseInt(s, 10))
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= 99)
    .slice(0, 16);
  const safeStream = parsedStream.length > 0 ? parsedStream : [1, 2, 3, 1, 4, 1];
  const pagingSteps = buildPagingSimulation(safeStream, frameCount, policy);
  const clampedPagingStep = Math.min(pagingStep, pagingSteps.length);

  useEffect(() => {
    if (!isPlayingCpu) return;
    if (visibleBlocks >= schedule.blocks.length) {
      setIsPlayingCpu(false);
      return;
    }
    const id = setTimeout(() => {
      setVisibleBlocks((v) => Math.min(v + 1, schedule.blocks.length));
    }, 650);
    return () => clearTimeout(id);
  }, [isPlayingCpu, visibleBlocks, schedule.blocks.length]);

  useEffect(() => {
    if (!isPlayingPaging) return;
    if (pagingStep >= pagingSteps.length) {
      setIsPlayingPaging(false);
      return;
    }
    const id = setTimeout(() => {
      setPagingStep((s) => Math.min(s + 1, pagingSteps.length));
    }, 650);
    return () => clearTimeout(id);
  }, [isPlayingPaging, pagingStep, pagingSteps.length]);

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

  const addProcess = () => {
    if (processes.length >= 5) return;
    const burst = Math.max(1, Math.min(20, Number.parseInt(newBurst, 10) || 4));
    const nextId = `P${processes.length + 1}`;
    setProcesses([...processes, { id: nextId, burst }]);
    setVisibleBlocks(1);
    setIsPlayingCpu(false);
  };

  const removeLastProcess = () => {
    if (processes.length <= 1) return;
    setProcesses(processes.slice(0, -1));
    setVisibleBlocks(1);
    setIsPlayingCpu(false);
  };

  const triggerLifecycle = (event: 'ADMIT' | 'DISPATCH' | 'QUANTUM' | 'IO_WAIT' | 'IO_DONE' | 'EXIT' | 'RESET') => {
    if (event === 'RESET') {
      setProcState('NEW');
      setStateNote('Process Control Block created in NEW state.');
      return;
    }
    if (event === 'ADMIT' && procState === 'NEW') {
      setProcState('READY');
      setStateNote('Admitted to Ready Queue: waiting for dispatcher to assign CPU core.');
      return;
    }
    if (event === 'DISPATCH' && procState === 'READY') {
      setProcState('RUNNING');
      setStateNote('Context switch loaded PCB registers; instructions executing on CPU.');
      return;
    }
    if (event === 'QUANTUM' && procState === 'RUNNING') {
      setProcState('READY');
      setStateNote('Timer interrupt preempted CPU burst -> returned to tail of Ready Queue.');
      return;
    }
    if (event === 'IO_WAIT' && procState === 'RUNNING') {
      setProcState('WAITING');
      setStateNote('Blocking disk/page-fault request issued -> process moved to Waiting Queue.');
      return;
    }
    if (event === 'IO_DONE' && procState === 'WAITING') {
      setProcState('READY');
      setStateNote('I/O interrupt completed -> process unblocked back into Ready Queue.');
      return;
    }
    if (event === 'EXIT' && procState === 'RUNNING') {
      setProcState('TERMINATED');
      setStateNote('Process exited cleanly; kernel deallocates page table & PCB.');
    }
  };

  const handleCommandSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cmd = commandInput.trim().toLowerCase();
    if (!cmd) return;
    setCommandInput('');

    if (cmd === 'help' || cmd === 'ls') {
      setCommandLog((prev) => [
        ...prev.slice(-4),
        `> ${cmd}: Try "cpu", "paging", "lifecycle", "tutor cpu", "tutor paging", "analytics", or "scenarios".`,
      ]);
      return;
    }
    if (cmd.includes('cpu') && !cmd.startsWith('tutor')) {
      setActiveModule('scheduler');
      setCommandLog((prev) => [...prev.slice(-4), `> Switched active OS module to CPU Scheduler.`]);
      return;
    }
    if ((cmd.includes('pag') || cmd.includes('mem')) && !cmd.startsWith('tutor')) {
      setActiveModule('paging');
      setCommandLog((prev) => [...prev.slice(-4), `> Switched active OS module to Virtual Memory Paging.`]);
      return;
    }
    if (cmd.includes('life') || cmd.includes('state')) {
      setActiveModule('lifecycle');
      setCommandLog((prev) => [...prev.slice(-4), `> Switched active OS module to Process Lifecycle.`]);
      return;
    }
    if (cmd.startsWith('tutor')) {
      const target = cmd.includes('pag') || cmd.includes('mem') ? 'os-virtual-memory' : 'os-cpu-scheduling';
      onStartTutoringForCard(target, 'notes');
      return;
    }
    if (cmd.includes('analytic') || cmd.includes('hist')) {
      onOpenAnalytics();
      return;
    }
    if (cmd.includes('scen') || cmd.includes('tech')) {
      onOpenTech();
      return;
    }
    setCommandLog((prev) => [
      ...prev.slice(-4),
      `> Unknown command "${cmd}". Type "help" for Learning OS shortcuts.`,
    ]);
  };

  const totalFaults = pagingSteps.slice(0, clampedPagingStep).filter((s) => s.outcome === 'FAULT').length;
  const totalHits = pagingSteps.slice(0, clampedPagingStep).filter((s) => s.outcome === 'HIT').length;

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8">
      {/* Header */}
      <div className={`flex flex-col gap-4 border-b pb-5 lg:flex-row lg:items-end lg:justify-between ${isDark ? 'border-white/10' : 'border-stone-900/10'}`}>
        <div>
          <p className={`text-xs font-medium ${isDark ? 'text-violet-300' : 'text-violet-700'}`}>
            Interactive Operating Systems Workbench · Live Simulations & Socratic Tutoring
          </p>
          <h1 className={`mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl ${isDark ? 'text-white' : 'text-stone-950'}`}>
            LearnWise Learning OS
          </h1>
          <p className={`mt-1 max-w-2xl text-sm ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
            Step through live CPU scheduling queues, virtual memory page faults, and kernel process
            transitions—then challenge the Socratic AI tutor on why each OS trade-off works.
          </p>
        </div>

        {/* OS Module Switcher */}
        <div
          role="tablist"
          aria-label="Learning OS Interactive Modules"
          className={`flex flex-wrap items-center gap-1 rounded-xl border p-1 ${
            isDark ? 'border-white/10 bg-white/[0.04]' : 'border-stone-200 bg-white'
          }`}
        >
          {(
            [
              { id: 'scheduler', label: 'CPU Scheduler' },
              { id: 'paging', label: 'Virtual Memory' },
              { id: 'lifecycle', label: 'Process States' },
            ] as const
          ).map((tab) => {
            const active = activeModule === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveModule(tab.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? primaryBtn
                    : isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        {/* Left/Center Main Interactive OS Window */}
        <div className="space-y-6 xl:col-span-8">
          {activeModule === 'scheduler' && (
            <section aria-label="Interactive CPU Process Scheduler" className={`rounded-3xl border p-6 ${cardSurface}`}>
              <div className={`flex flex-wrap items-start justify-between gap-4 border-b pb-4 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
                <div>
                  <div className="flex items-center gap-2">
                    <Cpu className={`h-4 w-4 ${isDark ? 'text-violet-300' : 'text-violet-600'}`} />
                    <h2 className={`font-display text-lg font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                      Interactive CPU Scheduler Simulator
                    </h2>
                  </div>
                  <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                    Compare Convoy Effect (FCFS), Shortest Job First (SJF), and Time-Sliced Round Robin.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isCreatingSession}
                  onClick={() => onStartTutoringForCard('os-cpu-scheduling', 'notes')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60 whitespace-nowrap ${primaryBtn}`}
                >
                  <span>{isCreatingSession ? 'Starting...' : 'Practice CPU Scheduling with AI'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Controls Row */}
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <div className={`mb-1.5 text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                    Scheduling Policy
                  </div>
                  <div className={`flex items-center gap-1 rounded-xl border p-1 ${isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'}`}>
                    {(['FCFS', 'SJF', 'RR'] as const).map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => {
                          setAlgo(a);
                          setVisibleBlocks(1);
                          setIsPlayingCpu(false);
                        }}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                          algo === a
                            ? primaryBtn
                            : isDark
                              ? 'text-slate-300 hover:text-white'
                              : 'text-stone-700 hover:text-stone-950'
                        }`}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <label htmlFor="rr-quantum-slider" className={isDark ? 'text-slate-300' : 'text-stone-700'}>
                      Round Robin Quantum
                    </label>
                    <span className="font-mono tabular-nums text-violet-600 dark:text-violet-300">
                      q = {quantum} ms
                    </span>
                  </div>
                  <input
                    id="rr-quantum-slider"
                    type="range"
                    min={1}
                    max={6}
                    disabled={algo !== 'RR'}
                    value={quantum}
                    onChange={(e) => {
                      setQuantum(Number(e.target.value));
                      setVisibleBlocks(1);
                      setIsPlayingCpu(false);
                    }}
                    className="mt-2.5 w-full accent-violet-600 disabled:opacity-40"
                  />
                </div>

                <div>
                  <div className={`mb-1.5 text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                    Add Process (max 5)
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      aria-label="New process burst time in ms"
                      type="number"
                      min={1}
                      max={20}
                      value={newBurst}
                      onChange={(e) => setNewBurst(e.target.value)}
                      className={`w-20 rounded-xl border px-2.5 py-1.5 font-mono text-xs tabular-nums ${
                        isDark
                          ? 'border-white/15 bg-[#0D0C17] text-white'
                          : 'border-stone-300 bg-white text-stone-950'
                      }`}
                    />
                    <button
                      type="button"
                      disabled={processes.length >= 5}
                      onClick={addProcess}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold disabled:opacity-40 whitespace-nowrap ${secondaryBtn}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                    <button
                      type="button"
                      disabled={processes.length <= 1}
                      aria-label="Remove last process"
                      onClick={removeLastProcess}
                      className={`inline-flex items-center rounded-xl border p-1.5 disabled:opacity-40 ${secondaryBtn}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Process Queue Strip + Presets */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {processes.map((p) => (
                    <span
                      key={p.id}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 font-mono text-xs font-bold tabular-nums ${
                        PROCESS_COLORS[p.id] ?? 'bg-stone-800 text-white border-stone-700'
                      }`}
                    >
                      <span>{p.id}:</span>
                      <span>{p.burst} ms</span>
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setProcesses([
                        { id: 'P1', burst: 12 },
                        { id: 'P2', burst: 2 },
                        { id: 'P3', burst: 2 },
                      ]);
                      setVisibleBlocks(1);
                      setIsPlayingCpu(false);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${secondaryBtn}`}
                  >
                    Convoy Preset
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProcesses([
                        { id: 'P1', burst: 6 },
                        { id: 'P2', burst: 4 },
                        { id: 'P3', burst: 8 },
                        { id: 'P4', burst: 3 },
                      ]);
                      setVisibleBlocks(1);
                      setIsPlayingCpu(false);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${secondaryBtn}`}
                  >
                    Mixed Workload
                  </button>
                </div>
              </div>

              {/* Playback Bar */}
              <div className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'}`}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (visibleBlocks >= schedule.blocks.length) setVisibleBlocks(1);
                      setIsPlayingCpu((p) => !p);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${primaryBtn}`}
                  >
                    {isPlayingCpu ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isPlayingCpu ? 'Pause' : 'Animate Gantt'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={clampedBlocks >= schedule.blocks.length}
                    onClick={() => {
                      setIsPlayingCpu(false);
                      setVisibleBlocks((v) => Math.min(v + 1, schedule.blocks.length));
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-40 ${secondaryBtn}`}
                  >
                    <StepForward className="h-3.5 w-3.5" />
                    <span>Step Slice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlayingCpu(false);
                      setVisibleBlocks(schedule.blocks.length);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${secondaryBtn}`}
                  >
                    Show All
                  </button>
                  <button
                    type="button"
                    aria-label="Reset Gantt"
                    onClick={() => {
                      setIsPlayingCpu(false);
                      setVisibleBlocks(1);
                    }}
                    className={`rounded-lg border p-1.5 ${secondaryBtn}`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className={`font-mono text-xs tabular-nums ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                  Slices: {clampedBlocks} / {schedule.blocks.length}
                </span>
              </div>

              {/* Interactive Gantt Timeline */}
              <div className="mt-5">
                <div className={`mb-2 text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                  Live CPU Dispatch Gantt Timeline
                </div>
                <div className={`flex min-h-16 flex-wrap gap-1.5 rounded-2xl border p-3 ${isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'}`}>
                  {schedule.blocks.slice(0, clampedBlocks).map((blk, i) => (
                    <div
                      key={`${blk.pid}-${blk.start}-${i}`}
                      className={`flex min-w-[68px] flex-col items-center justify-center rounded-xl border px-3 py-2 font-mono text-xs font-bold tabular-nums ${
                        PROCESS_COLORS[blk.pid] ?? 'bg-stone-800 text-white border-stone-700'
                      }`}
                      style={{ flexGrow: Math.max(1, blk.end - blk.start) }}
                    >
                      <span>{blk.pid}</span>
                      <span className="mt-0.5 text-[10px] opacity-90">
                        {blk.start}→{blk.end} ms
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Metrics Table */}
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className={`rounded-2xl border p-4 ${isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'}`}>
                  <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                    Average Waiting Time ({algo})
                  </div>
                  <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    {schedule.avgWait.toFixed(2)} ms
                  </div>
                </div>
                <div className={`rounded-2xl border p-4 ${isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'}`}>
                  <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                    Average Turnaround Time ({algo})
                  </div>
                  <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    {schedule.avgTurnaround.toFixed(2)} ms
                  </div>
                </div>
              </div>
            </section>
          )}

          {activeModule === 'paging' && (
            <section aria-label="Interactive Virtual Memory Paging Simulator" className={`rounded-3xl border p-6 ${cardSurface}`}>
              <div className={`flex flex-wrap items-start justify-between gap-4 border-b pb-4 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
                <div>
                  <div className="flex items-center gap-2">
                    <HardDrive className={`h-4 w-4 ${isDark ? 'text-violet-300' : 'text-violet-600'}`} />
                    <h2 className={`font-display text-lg font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                      Virtual Memory & Page Replacement Lab
                    </h2>
                  </div>
                  <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                    Contrast LRU recency refresh vs FIFO eviction and test working-set thrashing.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isCreatingSession}
                  onClick={() => onStartTutoringForCard('os-virtual-memory', 'notes')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60 whitespace-nowrap ${primaryBtn}`}
                >
                  <span>{isCreatingSession ? 'Starting...' : 'Practice Paging with AI'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <div className={`mb-1.5 text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                    Replacement Policy
                  </div>
                  <div className={`flex items-center gap-1 rounded-xl border p-1 ${isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'}`}>
                    {(['LRU', 'FIFO'] as const).map((pol) => (
                      <button
                        key={pol}
                        type="button"
                        onClick={() => {
                          setPolicy(pol);
                          setPagingStep(1);
                          setIsPlayingPaging(false);
                        }}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                          policy === pol
                            ? primaryBtn
                            : isDark
                              ? 'text-slate-300'
                              : 'text-stone-700'
                        }`}
                      >
                        {pol}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <label htmlFor="frames-slider" className={isDark ? 'text-slate-300' : 'text-stone-700'}>
                      Physical RAM Frames
                    </label>
                    <span className="font-mono tabular-nums text-violet-600 dark:text-violet-300">
                      {frameCount} frames
                    </span>
                  </div>
                  <input
                    id="frames-slider"
                    type="range"
                    min={2}
                    max={5}
                    value={frameCount}
                    onChange={(e) => {
                      setFrameCount(Number(e.target.value));
                      setPagingStep(1);
                      setIsPlayingPaging(false);
                    }}
                    className="mt-2.5 w-full accent-violet-600"
                  />
                </div>

                <div>
                  <label htmlFor="page-stream-input" className={`mb-1.5 block text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                    Page Reference Stream
                  </label>
                  <input
                    id="page-stream-input"
                    type="text"
                    value={streamInput}
                    onChange={(e) => {
                      setStreamInput(e.target.value);
                      setPagingStep(1);
                    }}
                    className={`w-full rounded-xl border px-3 py-1.5 font-mono text-xs ${
                      isDark
                        ? 'border-white/15 bg-[#0D0C17] text-white'
                        : 'border-stone-300 bg-white text-stone-950'
                    }`}
                  />
                </div>
              </div>

              <div className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'}`}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (pagingStep >= pagingSteps.length) setPagingStep(1);
                      setIsPlayingPaging((p) => !p);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${primaryBtn}`}
                  >
                    {isPlayingPaging ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isPlayingPaging ? 'Pause' : 'Run Stream'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={clampedPagingStep >= pagingSteps.length}
                    onClick={() => {
                      setIsPlayingPaging(false);
                      setPagingStep((s) => Math.min(s + 1, pagingSteps.length));
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-40 ${secondaryBtn}`}
                  >
                    <StepForward className="h-3.5 w-3.5" />
                    <span>Step Access</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlayingPaging(false);
                      setPagingStep(pagingSteps.length);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${secondaryBtn}`}
                  >
                    Complete Trace
                  </button>
                </div>
                <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                  <span className="font-bold text-rose-600 dark:text-rose-300">Faults: {totalFaults}</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-300">Hits: {totalHits}</span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {pagingSteps.slice(0, clampedPagingStep).map((st) => (
                  <div
                    key={st.stepIndex}
                    className={`rounded-2xl border p-3 ${
                      st.outcome === 'HIT'
                        ? isDark
                          ? 'border-emerald-400/30 bg-emerald-500/10'
                          : 'border-emerald-300 bg-emerald-50'
                        : isDark
                          ? 'border-rose-400/30 bg-rose-500/10'
                          : 'border-rose-300 bg-rose-50'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-xs font-bold tabular-nums">
                      <span>Req P{st.page}</span>
                      <span className={st.outcome === 'HIT' ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}>
                        {st.outcome}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1 font-mono text-[11px] tabular-nums">
                      {st.frames.map((f) => (
                        <span
                          key={f}
                          className={`rounded-md px-1.5 py-0.5 ${
                            isDark ? 'bg-white/10 text-white' : 'bg-white text-stone-950 border border-stone-200'
                          }`}
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                    {st.evicted !== null && (
                      <div className={`mt-1.5 text-[10px] ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                        Evicted: P{st.evicted}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeModule === 'lifecycle' && (
            <section aria-label="Interactive Process Lifecycle Simulator" className={`rounded-3xl border p-6 ${cardSurface}`}>
              <div className={`border-b pb-4 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
                <h2 className={`font-display text-lg font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                  OS Process Lifecycle State Machine
                </h2>
                <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                  Trigger real kernel transitions and observe how the Process Control Block (PCB) moves across queues.
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {(['NEW', 'READY', 'RUNNING', 'WAITING', 'TERMINATED'] as const).map((state) => {
                  const active = procState === state;
                  return (
                    <div
                      key={state}
                      className={`rounded-2xl border p-4 text-center transition-colors ${
                        active
                          ? primaryBtn
                          : isDark
                            ? 'border-white/10 bg-[#0D0C17] text-slate-400'
                            : 'border-stone-200 bg-stone-50 text-stone-600'
                      }`}
                    >
                      <div className="font-mono text-xs font-bold">{state}</div>
                      <div className="mt-1 text-[10px] opacity-85">
                        {active ? 'Current State' : 'Idle'}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${isDark ? 'border-white/10 bg-[#0D0C17] text-slate-200' : 'border-stone-200 bg-stone-50 text-stone-800'}`}>
                <span className="font-bold">Kernel Event: </span>
                {stateNote}
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={procState !== 'NEW'}
                  onClick={() => triggerLifecycle('ADMIT')}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold disabled:opacity-35 ${secondaryBtn}`}
                >
                  Admit (New → Ready)
                </button>
                <button
                  type="button"
                  disabled={procState !== 'READY'}
                  onClick={() => triggerLifecycle('DISPATCH')}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold disabled:opacity-35 ${secondaryBtn}`}
                >
                  Dispatch (Ready → Running)
                </button>
                <button
                  type="button"
                  disabled={procState !== 'RUNNING'}
                  onClick={() => triggerLifecycle('QUANTUM')}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold disabled:opacity-35 ${secondaryBtn}`}
                >
                  Timer Interrupt (Running → Ready)
                </button>
                <button
                  type="button"
                  disabled={procState !== 'RUNNING'}
                  onClick={() => triggerLifecycle('IO_WAIT')}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold disabled:opacity-35 ${secondaryBtn}`}
                >
                  I/O / Page Fault (Running → Waiting)
                </button>
                <button
                  type="button"
                  disabled={procState !== 'WAITING'}
                  onClick={() => triggerLifecycle('IO_DONE')}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold disabled:opacity-35 ${secondaryBtn}`}
                >
                  I/O Complete (Waiting → Ready)
                </button>
                <button
                  type="button"
                  disabled={procState !== 'RUNNING'}
                  onClick={() => triggerLifecycle('EXIT')}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold disabled:opacity-35 ${secondaryBtn}`}
                >
                  Exit (Running → Terminated)
                </button>
                <button
                  type="button"
                  onClick={() => triggerLifecycle('RESET')}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${primaryBtn}`}
                >
                  Reset PCB
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Interactive OS Command Console + Topic Launcher + Study Notes */}
        <div className="space-y-5 xl:col-span-4">
          {/* Interactive Command Launcher */}
          <section aria-label="OS Study Command Deck" className={`rounded-3xl border p-5 ${cardSurface}`}>
            <div className="flex items-center gap-2">
              <Terminal className={`h-4 w-4 ${isDark ? 'text-violet-300' : 'text-violet-600'}`} />
              <h2 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
                Study Command Deck
              </h2>
            </div>
            <div className="mt-3 rounded-2xl bg-[#0D0C17] p-3.5 font-mono text-[11px] text-slate-300">
              <div className="space-y-1.5 max-h-28 overflow-y-auto custom-scroll">
                {commandLog.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
              <form onSubmit={handleCommandSubmit} className="mt-3 flex items-center gap-2 border-t border-white/10 pt-2.5">
                <span className="text-violet-400">$</span>
                <input
                  aria-label="Run Learning OS command"
                  value={commandInput}
                  onChange={(e) => setCommandInput(e.target.value)}
                  placeholder='Type "help", "cpu", "paging", or "tutor cpu"...'
                  className="flex-1 bg-transparent text-white placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-md bg-violet-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-violet-500"
                >
                  Run
                </button>
              </form>
            </div>
          </section>

          {/* Direct Concept Card Socratic Launchpad */}
          <section aria-label="Launch Socratic Sessions" className={`rounded-3xl border p-5 ${cardSurface}`}>
            <h2 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              All Learning Tracks ({conceptCards.length})
            </h2>
            <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Launch any Algorithms or Operating Systems topic directly into Study Hub.
            </p>
            <div className="mt-3.5 space-y-2.5">
              {conceptCards.map((card) => (
                <div
                  key={card.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 ${
                    isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className={`text-xs font-bold truncate ${isDark ? 'text-white' : 'text-stone-950'}`}>
                      {card.title.split(':')[0]}
                    </div>
                    <div className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                      {card.topic} · {card.evaluationCheckpoints.length} checkpoints
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isCreatingSession}
                    onClick={() => onStartTutoringForCard(card.id, 'notes')}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-60 ${primaryBtn}`}
                  >
                    <span>Start</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Interactive OS Scratchpad */}
          <section aria-label="Study Scratchpad" className={`rounded-3xl border p-5 ${cardSurface}`}>
            <label
              htmlFor="os-scratchpad"
              className={`block font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}
            >
              Session Study Notes
            </label>
            <textarea
              id="os-scratchpad"
              rows={4}
              value={scratchpad}
              onChange={(e) => setScratchpad(e.target.value)}
              className={`mt-2.5 w-full rounded-2xl border p-3 text-xs leading-relaxed focus:outline-none ${
                isDark
                  ? 'border-white/15 bg-[#0D0C17] text-slate-200 focus:border-violet-500'
                  : 'border-stone-200 bg-stone-50 text-stone-800 focus:border-violet-500'
              }`}
            />
          </section>
        </div>
      </div>
    </main>
  );
}
