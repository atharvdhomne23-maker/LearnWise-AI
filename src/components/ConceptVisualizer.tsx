import { RotateCcw, StepForward } from 'lucide-react';
import { useState } from 'react';
import { useUiTheme } from '../context/UiThemeContext';
import type { PublicConceptCard } from '../types/client';
import { BinarySearchVisualizer } from './BinarySearchVisualizer';

interface ConceptVisualizerProps {
  conceptCard: PublicConceptCard | null;
  compact?: boolean;
}

const TWO_POINTER_ARRAY = [2, 5, 8, 11, 15, 21, 24];

interface TwoPointerStep {
  left: number;
  right: number;
  done: boolean;
  found: boolean;
  message: string;
}

function buildTwoPointerSteps(target: number): TwoPointerStep[] {
  const steps: TwoPointerStep[] = [];
  let left = 0;
  let right = TWO_POINTER_ARRAY.length - 1;

  while (left < right) {
    const sum = TWO_POINTER_ARRAY[left] + TWO_POINTER_ARRAY[right];
    if (sum === target) {
      steps.push({
        left,
        right,
        done: true,
        found: true,
        message: `left = ${left} (${TWO_POINTER_ARRAY[left]}), right = ${right} (${TWO_POINTER_ARRAY[right]}): sum ${sum} matches target ${target}. Return [${left}, ${right}].`,
      });
      return steps;
    }
    if (sum < target) {
      steps.push({
        left,
        right,
        done: false,
        found: false,
        message: `sum = ${TWO_POINTER_ARRAY[left]} + ${TWO_POINTER_ARRAY[right]} = ${sum} < ${target}. Advance left to ${left + 1} because smaller right partners cannot reach ${target}.`,
      });
      left += 1;
    } else {
      steps.push({
        left,
        right,
        done: false,
        found: false,
        message: `sum = ${TWO_POINTER_ARRAY[left]} + ${TWO_POINTER_ARRAY[right]} = ${sum} > ${target}. Retreat right to ${right - 1} because larger left partners exceed ${target}.`,
      });
      right -= 1;
    }
  }

  steps.push({
    left,
    right,
    done: true,
    found: false,
    message: `Termination: left (${left}) >= right (${right}). Zero distinct pairs remain; return [-1, -1].`,
  });
  return steps;
}

const RECURSION_FRAMES = [
  { call: 'power(2, 4)', depth: 0, phase: 'push', note: 'Paused waiting for 2 * power(2, 3)' },
  { call: 'power(2, 3)', depth: 1, phase: 'push', note: 'Paused waiting for 2 * power(2, 2)' },
  { call: 'power(2, 2)', depth: 2, phase: 'push', note: 'Paused waiting for 2 * power(2, 1)' },
  { call: 'power(2, 1)', depth: 3, phase: 'push', note: 'Paused waiting for 2 * power(2, 0)' },
  { call: 'power(2, 0)', depth: 4, phase: 'base', note: 'Base case exp === 0 -> returns 1!' },
  { call: 'power(2, 1)', depth: 3, phase: 'unwind', note: 'Unwinds: 2 * 1 = 2' },
  { call: 'power(2, 2)', depth: 2, phase: 'unwind', note: 'Unwinds: 2 * 2 = 4' },
  { call: 'power(2, 3)', depth: 1, phase: 'unwind', note: 'Unwinds: 2 * 4 = 8' },
  { call: 'power(2, 4)', depth: 0, phase: 'unwind', note: 'Final return: 2 * 8 = 16' },
];

export function ConceptVisualizer({ conceptCard, compact = false }: ConceptVisualizerProps) {
  const { themeId, isDark } = useUiTheme();
  const [tpTarget, setTpTarget] = useState(26);
  const [tpStep, setTpStep] = useState(0);
  const [recStep, setRecStep] = useState(0);

  if (!conceptCard || conceptCard.id === 'binary-search-fundamentals') {
    return <BinarySearchVisualizer compact={compact} />;
  }

  const cardSurface = isDark
    ? 'border-white/10 bg-[#141221]'
    : themeId === 'editorial'
      ? 'border-stone-900/15 bg-white shadow-xs'
      : 'border-orange-950/10 bg-white shadow-xs';

  if (conceptCard.id === 'two-pointers-sorted-pair') {
    const steps = buildTwoPointerSteps(tpTarget);
    const frame = steps[Math.min(tpStep, steps.length - 1)];

    return (
      <section aria-label="Interactive Two Pointers Trace" className={`rounded-2xl border p-5 ${cardSurface}`}>
        <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
          <div>
            <h3 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Interactive Two Pointers Trace
            </h3>
            <p className={`mt-0.5 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Step opposite-end pointers <code className="font-mono">left</code> and <code className="font-mono">right</code>.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {[26, 19, 30].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setTpTarget(val);
                  setTpStep(0);
                }}
                className={`rounded-md px-2 py-1 font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                  tpTarget === val
                    ? isDark
                      ? 'bg-violet-600 text-white'
                      : 'bg-[#111113] text-white'
                    : isDark
                      ? 'bg-white/[0.06] text-slate-300'
                      : 'bg-stone-100 text-stone-700'
                }`}
              >
                {val === 30 ? '30 (absent)' : `Sum ${val}`}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-7 sm:gap-2">
          {TWO_POINTER_ARRAY.map((val, idx) => {
            const isLeft = idx === frame.left;
            const isRight = idx === frame.right;
            const active = isLeft || isRight;
            return (
              <div key={idx} className="flex flex-col items-center">
                <div
                  className={`flex w-full flex-col items-center rounded-xl border py-2 ${
                    frame.found && active
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                      : active
                        ? isDark
                          ? 'border-violet-400 bg-violet-600/20 text-white'
                          : 'border-blue-500 bg-blue-50 text-stone-950'
                        : isDark
                          ? 'border-white/10 bg-white/[0.03] text-slate-400'
                          : 'border-stone-200 bg-stone-50 text-stone-500'
                  }`}
                >
                  <span className="font-mono text-sm font-bold tabular-nums">{val}</span>
                  <span className="font-mono text-[10px] opacity-75">[{idx}]</span>
                </div>
                <span className="mt-1 min-h-4 font-mono text-[10px] font-bold">
                  {[isLeft ? 'L' : '', isRight ? 'R' : ''].filter(Boolean).join('/')}
                </span>
              </div>
            );
          })}
        </div>

        <div className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${isDark ? 'border-white/10 bg-[#0D0C17] text-slate-300' : 'border-stone-200 bg-stone-50 text-stone-700'}`}>
          <p className="flex-1 min-w-[200px]">{frame.message}</p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={tpStep >= steps.length - 1}
              onClick={() => setTpStep((s) => Math.min(s + 1, steps.length - 1))}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-40 whitespace-nowrap ${isDark ? 'border-white/10 bg-white/[0.05] text-white' : 'border-stone-200 bg-white text-stone-900'}`}
            >
              <StepForward className="h-3.5 w-3.5" />
              <span>Step</span>
            </button>
            <button
              type="button"
              onClick={() => setTpStep(0)}
              aria-label="Reset trace"
              className={`inline-flex items-center rounded-lg border p-1.5 ${isDark ? 'border-white/10 bg-white/[0.05] text-white' : 'border-stone-200 bg-white text-stone-900'}`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (conceptCard.id === 'recursion-base-case') {
    const activeFrame = RECURSION_FRAMES[recStep];
    return (
      <section aria-label="Interactive Call-Stack Recursion Trace" className={`rounded-2xl border p-5 ${cardSurface}`}>
        <div className={`flex items-center justify-between gap-2 border-b pb-3 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
          <div>
            <h3 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Interactive Call-Stack Trace: power(2, 4)
            </h3>
            <p className={`mt-0.5 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Step through recursive frame pushes and base-case unwinding.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={recStep >= RECURSION_FRAMES.length - 1}
              onClick={() => setRecStep((s) => Math.min(s + 1, RECURSION_FRAMES.length - 1))}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-40 whitespace-nowrap ${isDark ? 'border-white/10 bg-white/[0.05] text-white' : 'border-stone-200 bg-stone-50 text-stone-900'}`}
            >
              <StepForward className="h-3.5 w-3.5" />
              <span>Step Stack</span>
            </button>
            <button
              type="button"
              onClick={() => setRecStep(0)}
              aria-label="Reset call stack"
              className={`inline-flex items-center rounded-lg border p-1.5 ${isDark ? 'border-white/10 bg-white/[0.05] text-white' : 'border-stone-200 bg-stone-50 text-stone-900'}`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {RECURSION_FRAMES.slice(0, 5).map((frame, idx) => {
            const active = activeFrame.depth === frame.depth;
            return (
              <div
                key={frame.call}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 font-mono text-xs ${
                  active
                    ? isDark
                      ? 'border-violet-400 bg-violet-600/20 text-white'
                      : 'border-amber-500 bg-[#FEF08A] text-stone-950'
                    : isDark
                      ? 'border-white/10 bg-white/[0.03] text-slate-400'
                      : 'border-stone-200 bg-stone-50 text-stone-600'
                }`}
              >
                <span>
                  Frame {idx + 1}: {frame.call}
                </span>
                <span className="text-[11px]">
                  {active ? activeFrame.phase.toUpperCase() : frame.depth === 4 ? 'BASE' : 'FRAME'}
                </span>
              </div>
            );
          })}
        </div>

        <div className={`mt-3 flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${isDark ? 'border-white/10 bg-[#0D0C17] text-slate-300' : 'border-stone-200 bg-stone-50 text-stone-700'}`}>
          <span>{activeFrame.note}</span>
          <span className="font-mono text-[11px] tabular-nums shrink-0">
            Step {recStep + 1} / {RECURSION_FRAMES.length}
          </span>
        </div>
      </section>
    );
  }

  if (conceptCard.id === 'os-cpu-scheduling') {
    const rrSlice = [
      { proc: 'P1', range: '0-2 ms', note: 'P1 preempted at quantum q=2 (10 ms left); moved to tail.' },
      { proc: 'P2', range: '2-4 ms', note: 'P2 completes in 1 quantum (wait = 2 ms instead of 12 ms).' },
      { proc: 'P3', range: '4-6 ms', note: 'P3 completes quickly (wait = 4 ms); convoy broken!' },
      { proc: 'P1', range: '6-16 ms', note: 'P1 finishes remaining 10 ms without further contention.' },
    ];
    const current = rrSlice[Math.min(recStep, rrSlice.length - 1)];

    return (
      <section aria-label="Interactive Round Robin Preemption Trace" className={`rounded-2xl border p-5 ${cardSurface}`}>
        <div className={`flex items-center justify-between gap-2 border-b pb-3 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
          <div>
            <h3 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Round Robin Quantum Trace (q = 2 ms)
            </h3>
            <p className={`mt-0.5 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Compare preemptive time-slicing vs FCFS convoy [12, 2, 2].
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={recStep >= rrSlice.length - 1}
              onClick={() => setRecStep((s) => Math.min(s + 1, rrSlice.length - 1))}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-40 whitespace-nowrap ${isDark ? 'border-white/10 bg-white/[0.05] text-white' : 'border-stone-200 bg-stone-50 text-stone-900'}`}
            >
              <StepForward className="h-3.5 w-3.5" />
              <span>Step Slice</span>
            </button>
            <button
              type="button"
              onClick={() => setRecStep(0)}
              aria-label="Reset CPU slice trace"
              className={`inline-flex items-center rounded-lg border p-1.5 ${isDark ? 'border-white/10 bg-white/[0.05] text-white' : 'border-stone-200 bg-stone-50 text-stone-900'}`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2">
          {rrSlice.map((s, idx) => {
            const active = idx === Math.min(recStep, rrSlice.length - 1);
            return (
              <div
                key={`${s.proc}-${s.range}`}
                className={`rounded-xl border px-2.5 py-2 text-center font-mono text-xs ${
                  active
                    ? isDark
                      ? 'border-violet-400 bg-violet-600/25 text-white'
                      : 'border-stone-900 bg-[#FACC15] text-stone-950'
                    : isDark
                      ? 'border-white/10 bg-white/[0.03] text-slate-400'
                      : 'border-stone-200 bg-stone-50 text-stone-600'
                }`}
              >
                <div className="font-bold">{s.proc}</div>
                <div className="mt-0.5 text-[10px] tabular-nums">{s.range}</div>
              </div>
            );
          })}
        </div>

        <div className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs ${isDark ? 'border-white/10 bg-[#0D0C17] text-slate-300' : 'border-stone-200 bg-stone-50 text-stone-700'}`}>
          {current.note}
        </div>
      </section>
    );
  }

  if (conceptCard.id === 'os-virtual-memory') {
    const steps = [
      { page: 1, frames: [1], status: 'FAULT', note: 'Cold load: page 1 faults into Frame 0.' },
      { page: 2, frames: [1, 2], status: 'FAULT', note: 'Cold load: page 2 faults into Frame 1.' },
      { page: 3, frames: [1, 2, 3], status: 'FAULT', note: 'Cold load: page 3 faults into Frame 2.' },
      { page: 1, frames: [2, 3, 1], status: 'HIT', note: 'HIT! Page 1 moves to Most Recently Used end.' },
      { page: 4, frames: [3, 1, 4], status: 'FAULT', note: 'FAULT: LRU evicts cold page 2 (not 1!).' },
      { page: 1, frames: [3, 4, 1], status: 'HIT', note: 'HIT! Page 1 stayed resident (4 total faults).' },
    ];
    const current = steps[Math.min(recStep, steps.length - 1)];

    return (
      <section aria-label="Interactive LRU Paging Trace" className={`rounded-2xl border p-5 ${cardSurface}`}>
        <div className={`flex items-center justify-between gap-2 border-b pb-3 ${isDark ? 'border-white/10' : 'border-stone-200'}`}>
          <div>
            <h3 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
              LRU Paging Trace (3 Frames)
            </h3>
            <p className={`mt-0.5 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
              Stream [1, 2, 3, 1, 4, 1] · {current.status} on page {current.page}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={recStep >= steps.length - 1}
              onClick={() => setRecStep((s) => Math.min(s + 1, steps.length - 1))}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-40 whitespace-nowrap ${isDark ? 'border-white/10 bg-white/[0.05] text-white' : 'border-stone-200 bg-stone-50 text-stone-900'}`}
            >
              <StepForward className="h-3.5 w-3.5" />
              <span>Step Access</span>
            </button>
            <button
              type="button"
              onClick={() => setRecStep(0)}
              aria-label="Reset paging trace"
              className={`inline-flex items-center rounded-lg border p-1.5 ${isDark ? 'border-white/10 bg-white/[0.05] text-white' : 'border-stone-200 bg-stone-50 text-stone-900'}`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {[0, 1, 2].map((slot) => (
            <div
              key={slot}
              className={`rounded-xl border px-3 py-2 text-center font-mono text-xs ${
                current.frames[slot] !== undefined
                  ? isDark
                    ? 'border-violet-400/40 bg-violet-600/20 text-white'
                    : 'border-stone-900/20 bg-stone-100 text-stone-950'
                  : isDark
                    ? 'border-white/10 bg-white/[0.03] text-slate-500'
                    : 'border-stone-200 bg-stone-50 text-stone-400'
              }`}
            >
              <div className="text-[10px] opacity-70">Frame {slot}</div>
              <div className="mt-0.5 text-sm font-bold tabular-nums">
                {current.frames[slot] !== undefined ? `P${current.frames[slot]}` : '—'}
              </div>
            </div>
          ))}
        </div>

        <div className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs ${isDark ? 'border-white/10 bg-[#0D0C17] text-slate-300' : 'border-stone-200 bg-stone-50 text-stone-700'}`}>
          {current.note}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Concept Learning Focus" className={`rounded-2xl border p-5 ${cardSurface}`}>
      <h3 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
        Concept Card Focus: {conceptCard.title}
      </h3>
      <p className={`mt-2 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
        {conceptCard.learningObjective}
      </p>
    </section>
  );
}
