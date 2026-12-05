import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useUiTheme } from '../context/UiThemeContext';

interface TraceFrame {
  low: number;
  high: number;
  mid: number | null;
  outcome: 'searching' | 'found' | 'not_found';
  explanation: string;
}

const SORTED_ARRAY = [4, 9, 15, 22, 29, 36, 41, 50];
const UNSORTED_ARRAY = [29, 9, 41, 22, 4, 50, 15, 36];

function buildBinarySearchTrace(arr: number[], target: number, isSorted: boolean): TraceFrame[] {
  const frames: TraceFrame[] = [];
  let low = 0;
  let high = arr.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const val = arr[mid];
    if (val === target) {
      frames.push({
        low,
        high,
        mid,
        outcome: 'found',
        explanation: `Step ${frames.length + 1}: mid = floor((${low} + ${high}) / 2) = ${mid}. array[${mid}] is ${val}, matching target ${target}. Search succeeds at index ${mid}.`,
      });
      return frames;
    }

    if (val < target) {
      frames.push({
        low,
        high,
        mid,
        outcome: 'searching',
        explanation: isSorted
          ? `Step ${frames.length + 1}: mid = ${mid} (value ${val}). Since ${val} < ${target}, discard indices ${low}..${mid} and set low = ${mid + 1}.`
          : `Step ${frames.length + 1}: mid = ${mid} (value ${val}). Since ${val} < ${target}, binary search discards ${low}..${mid}—missing ${target} at index 0 because data is unsorted.`,
      });
      low = mid + 1;
    } else {
      frames.push({
        low,
        high,
        mid,
        outcome: 'searching',
        explanation: isSorted
          ? `Step ${frames.length + 1}: mid = ${mid} (value ${val}). Since ${val} > ${target}, discard indices ${mid}..${high} and set high = ${mid - 1}.`
          : `Step ${frames.length + 1}: mid = ${mid} (value ${val}). Since ${val} > ${target}, binary search discards ${mid}..${high}—breaking on unsorted data.`,
      });
      high = mid - 1;
    }
  }

  frames.push({
    low,
    high,
    mid: null,
    outcome: 'not_found',
    explanation: isSorted
      ? `Termination: low (${low}) > high (${high}). Interval is empty, so target ${target} is absent (return -1).`
      : `Failure: low (${low}) > high (${high}) returned not found, even though ${target} is present at index ${arr.indexOf(target)}.`,
  });

  return frames;
}

interface BinarySearchVisualizerProps {
  compact?: boolean;
}

export function BinarySearchVisualizer({ compact = false }: BinarySearchVisualizerProps) {
  const { themeId, isDark } = useUiTheme();
  const [isSorted, setIsSorted] = useState(true);
  const [customArray, setCustomArray] = useState<number[] | null>(null);
  const [arrayInput, setArrayInput] = useState('4, 9, 15, 22, 29, 36, 41, 50');
  const [customTargetInput, setCustomTargetInput] = useState('29');
  const [target, setTarget] = useState<number>(29);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const activeArray = customArray ?? (isSorted ? SORTED_ARRAY : UNSORTED_ARRAY);
  const frames = useMemo(
    () => buildBinarySearchTrace(activeArray, target, isSorted),
    [activeArray, target, isSorted],
  );

  const currentFrame = frames[Math.min(stepIndex, frames.length - 1)];
  const isAtEnd = stepIndex >= frames.length - 1;

  useEffect(() => {
    if (!isPlaying) return;
    if (isAtEnd) {
      setIsPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setStepIndex((prev) => Math.min(prev + 1, frames.length - 1));
    }, 1100);
    return () => clearTimeout(timer);
  }, [isPlaying, isAtEnd, frames.length]);

  const handleReset = () => {
    setIsPlaying(false);
    setStepIndex(0);
  };

  const handleOrderToggle = (sortedValue: boolean) => {
    setIsPlaying(false);
    setCustomArray(null);
    setIsSorted(sortedValue);
    setArrayInput((sortedValue ? SORTED_ARRAY : UNSORTED_ARRAY).join(', '));
    setStepIndex(0);
    if (!sortedValue) {
      setTarget(29);
      setCustomTargetInput('29');
    }
  };

  const handleTargetChange = (nextTarget: number) => {
    setIsPlaying(false);
    setTarget(nextTarget);
    setCustomTargetInput(String(nextTarget));
    setStepIndex(0);
  };

  const handleApplyCustom = () => {
    const parsedNums = arrayInput
      .split(/[\s,]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n))
      .slice(0, 12);
    if (parsedNums.length === 0) return;
    const isActuallySorted = parsedNums.every((v, idx) => idx === 0 || parsedNums[idx - 1] <= v);
    const parsedTarget = Number(customTargetInput.trim());
    setIsPlaying(false);
    setCustomArray(parsedNums);
    setIsSorted(isActuallySorted);
    if (Number.isFinite(parsedTarget)) {
      setTarget(parsedTarget);
    }
    setStepIndex(0);
  };

  const cardSurface = isDark
    ? 'border-white/10 bg-[#141221]'
    : themeId === 'editorial'
      ? 'border-stone-900/15 bg-white shadow-xs'
      : 'border-orange-950/10 bg-white shadow-xs';

  const activeSegmentBg = isDark
    ? 'bg-violet-600 text-white'
    : themeId === 'editorial'
      ? 'bg-[#111113] text-white'
      : 'bg-[#F97316] text-white';

  return (
    <section
      aria-label="Interactive Binary Search Explorer"
      className={`rounded-2xl border p-5 ${cardSurface}`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3.5 ${
          isDark ? 'border-white/10' : 'border-stone-200'
        }`}
      >
        <div>
          <h3 className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-stone-950'}`}>
            Interactive Binary Search Trace
          </h3>
          <p className={`mt-0.5 text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
            Step through <code className="font-mono">low</code>, <code className="font-mono">mid</code>, and{' '}
            <code className="font-mono">high</code> on the practice array.
          </p>
        </div>

        <div
          role="group"
          aria-label="Array ordering mode"
          className={`flex items-center gap-1 rounded-lg p-1 ${
            isDark ? 'bg-white/[0.05]' : 'bg-stone-100'
          }`}
        >
          <button
            type="button"
            onClick={() => handleOrderToggle(true)}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
              isSorted
                ? activeSegmentBg
                : isDark
                  ? 'text-slate-400 hover:text-white'
                  : 'text-stone-600 hover:text-stone-950'
            }`}
          >
            Sorted
          </button>
          <button
            type="button"
            onClick={() => handleOrderToggle(false)}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
              !isSorted
                ? activeSegmentBg
                : isDark
                  ? 'text-slate-400 hover:text-white'
                  : 'text-stone-600 hover:text-stone-950'
            }`}
          >
            Unsorted
          </button>
        </div>
      </div>

      {/* Target selector & playback */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5">
          <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>Target:</span>
          <div
            className={`flex items-center gap-1 rounded-lg p-1 ${
              isDark ? 'bg-white/[0.05]' : 'bg-stone-100'
            }`}
          >
            {[29, 15, 25].map((candidate) => (
              <button
                key={candidate}
                type="button"
                onClick={() => handleTargetChange(candidate)}
                className={`rounded-md px-2 py-1 font-mono text-xs font-semibold tabular-nums whitespace-nowrap transition-colors ${
                  target === candidate
                    ? isDark
                      ? 'bg-white text-slate-950'
                      : 'bg-white text-stone-950 shadow-xs'
                    : isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-stone-600 hover:text-stone-950'
                }`}
              >
                {candidate === 25 ? '25 (absent)' : candidate}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (isAtEnd) {
                setStepIndex(0);
                setIsPlaying(true);
              } else {
                setIsPlaying((prev) => !prev);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
              isDark
                ? 'border-white/10 bg-white/[0.05] text-slate-200 hover:bg-white/10'
                : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100'
            }`}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlaying ? 'Pause' : isAtEnd ? 'Replay' : 'Play'}</span>
          </button>
          <button
            type="button"
            disabled={isAtEnd}
            onClick={() => {
              setIsPlaying(false);
              setStepIndex((prev) => Math.min(prev + 1, frames.length - 1));
            }}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:opacity-40 whitespace-nowrap ${
              isDark
                ? 'border-white/10 bg-white/[0.05] text-slate-200 hover:bg-white/10'
                : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100'
            }`}
          >
            <StepForward className="h-3.5 w-3.5" />
            <span>Step</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset trace"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
              isDark
                ? 'border-white/10 bg-white/[0.05] text-slate-200 hover:bg-white/10'
                : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Custom array & target runner */}
      {!compact && (
        <div
          className={`mt-3 flex flex-wrap items-center gap-2 rounded-xl border p-2.5 text-xs ${
            isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'
          }`}
        >
          <input
            aria-label="Custom binary search array"
            type="text"
            value={arrayInput}
            onChange={(e) => setArrayInput(e.target.value)}
            placeholder="e.g. 2, 7, 11, 18, 25"
            className={`min-w-[140px] flex-1 rounded-lg border px-2.5 py-1 font-mono text-xs ${
              isDark
                ? 'border-white/15 bg-[#141221] text-white'
                : 'border-stone-300 bg-white text-stone-900'
            }`}
          />
          <input
            aria-label="Custom binary search target"
            type="number"
            value={customTargetInput}
            onChange={(e) => setCustomTargetInput(e.target.value)}
            className={`w-20 rounded-lg border px-2 py-1 font-mono text-xs tabular-nums ${
              isDark
                ? 'border-white/15 bg-[#141221] text-white'
                : 'border-stone-300 bg-white text-stone-900'
            }`}
          />
          <button
            type="button"
            onClick={handleApplyCustom}
            className={`rounded-lg px-3 py-1 text-xs font-semibold whitespace-nowrap ${activeSegmentBg}`}
          >
            Trace Input
          </button>
        </div>
      )}

      {/* Array cells */}
      <div className={`mt-4 grid grid-cols-4 sm:grid-cols-8 gap-2 ${compact ? '' : 'py-1'}`}>
        {activeArray.map((value, idx) => {
          const inRange =
            currentFrame.outcome !== 'not_found' &&
            idx >= currentFrame.low &&
            idx <= currentFrame.high;
          const isMid = currentFrame.mid === idx;
          const isFound = isMid && currentFrame.outcome === 'found';

          const pointerLabels: string[] = [];
          if (idx === currentFrame.low && currentFrame.outcome !== 'not_found') {
            pointerLabels.push('low');
          }
          if (isMid) {
            pointerLabels.push('mid');
          }
          if (idx === currentFrame.high && currentFrame.outcome !== 'not_found') {
            pointerLabels.push('high');
          }

          let cellStyle = '';
          if (isDark) {
            cellStyle = isFound
              ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
              : isMid
                ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                : inRange
                  ? 'border-violet-400/40 bg-violet-600/15 text-slate-100'
                  : 'border-white/10 bg-white/[0.02] text-slate-500';
          } else {
            cellStyle = isFound
              ? 'border-emerald-600 bg-emerald-100 text-emerald-950'
              : isMid
                ? themeId === 'editorial'
                  ? 'border-amber-500 bg-[#FEF08A] text-stone-950'
                  : 'border-orange-500 bg-orange-100 text-orange-950'
                : inRange
                  ? themeId === 'editorial'
                    ? 'border-blue-500/60 bg-blue-50 text-stone-950'
                    : 'border-orange-300 bg-orange-50/70 text-stone-950'
                  : 'border-stone-200 bg-stone-50 text-stone-400';
          }

          return (
            <div key={`${idx}-${value}`} className="flex flex-col items-center">
              <div
                className={`flex w-full flex-col items-center justify-center rounded-xl border py-2 transition-colors ${cellStyle}`}
              >
                <span className="font-mono text-sm font-bold tabular-nums">{value}</span>
                <span className="mt-0.5 font-mono text-[10px] tabular-nums opacity-75">
                  [{idx}]
                </span>
              </div>
              <div
                className={`mt-1 min-h-4 text-center font-mono text-[10px] font-semibold ${
                  isDark
                    ? 'text-violet-300'
                    : themeId === 'editorial'
                      ? 'text-blue-700'
                      : 'text-orange-700'
                }`}
              >
                {pointerLabels.join(' · ')}
              </div>
            </div>
          );
        })}
      </div>

      {/* Commentary */}
      <div
        className={`mt-3 flex flex-col gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between ${
          isDark
            ? 'border-white/10 bg-[#0D0C17] text-slate-300'
            : 'border-stone-200 bg-stone-50 text-stone-700'
        }`}
      >
        <p className="leading-relaxed">{currentFrame.explanation}</p>
        <span
          className={`font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${
            isDark ? 'text-slate-400' : 'text-stone-500'
          }`}
        >
          Step {stepIndex + 1} / {frames.length}
        </span>
      </div>
    </section>
  );
}
