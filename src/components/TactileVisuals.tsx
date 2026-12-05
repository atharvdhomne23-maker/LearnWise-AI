import { BookOpen, Check, Code2, FlaskConical, HelpCircle, Target } from 'lucide-react';
import { useUiTheme } from '../context/UiThemeContext';
import type { EvaluationCheckpoint } from '../types/client';

export type FolderTargetAction = 'notes' | 'problem' | 'coding' | 'evaluation';

interface ConceptFoldersGridProps {
  onSelectFolder: (action: FolderTargetAction) => void;
}

export function ConceptFoldersGrid({ onSelectFolder }: ConceptFoldersGridProps) {
  const { themeId, isDark } = useUiTheme();

  const folders: Array<{
    id: FolderTargetAction;
    title: string;
    subtitle: string;
    detail: string;
    Icon: typeof BookOpen;
    tabColor: string;
    bodyColor: string;
    textColor: string;
    subTextColor: string;
  }> = [
    {
      id: 'notes',
      title: 'Concept Notes',
      subtitle: 'Sortedness & Midpoint',
      detail: 'Why sorted order & O(log n) work',
      Icon: BookOpen,
      tabColor: isDark ? 'bg-amber-400/90' : 'bg-[#FACC15]',
      bodyColor: isDark ? 'bg-amber-400/90' : 'bg-[#FACC15]',
      textColor: 'text-stone-950',
      subTextColor: 'text-stone-800',
    },
    {
      id: 'problem',
      title: 'Practice Task',
      subtitle: 'Target 29 Trace',
      detail: '5 checkpoints · 3 guided turns',
      Icon: Target,
      tabColor: isDark ? 'bg-blue-500' : 'bg-[#3B82F6]',
      bodyColor: isDark ? 'bg-blue-500' : 'bg-[#3B82F6]',
      textColor: 'text-white',
      subTextColor: 'text-blue-100',
    },
    {
      id: 'coding',
      title: 'Code Invariants',
      subtitle: 'Loop Study View',
      detail: 'Non-executing TypeScript invariant',
      Icon: Code2,
      tabColor: isDark ? 'bg-violet-400' : 'bg-[#C4B5FD]',
      bodyColor: isDark ? 'bg-violet-400' : 'bg-[#C4B5FD]',
      textColor: 'text-stone-950',
      subTextColor: 'text-stone-800',
    },
    {
      id: 'evaluation',
      title: 'Evaluation Lab',
      subtitle: '6 Official Scenarios',
      detail: 'Live API & state machine tests',
      Icon: FlaskConical,
      tabColor: isDark ? 'bg-emerald-400' : 'bg-[#34D399]',
      bodyColor: isDark ? 'bg-emerald-400' : 'bg-[#34D399]',
      textColor: 'text-stone-950',
      subTextColor: 'text-stone-800',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {folders.map((folder) => {
        const Icon = folder.Icon;
        return (
          <button
            key={folder.id}
            type="button"
            onClick={() => onSelectFolder(folder.id)}
            className="group text-left transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
          >
            {/* Tactile Folder Tab + Peeking Paper Sheets */}
            <div className="relative flex items-end">
              <div className={`h-3.5 w-24 rounded-t-xl ${folder.tabColor}`} />
              <div
                aria-hidden="true"
                className={`ml-2 mb-0.5 flex gap-1 transition-transform duration-150 group-hover:-translate-y-0.5 ${
                  themeId === 'ivory' ? 'opacity-95' : ''
                }`}
              >
                <span className="h-2.5 w-10 rounded-t-md border border-stone-900/10 bg-white/95" />
                <span className="h-3 w-8 rounded-t-md border border-stone-900/10 bg-white/80" />
              </div>
            </div>

            {/* Folder Body */}
            <div
              className={`rounded-2xl rounded-tl-none p-4 shadow-xs ${folder.bodyColor} ${folder.textColor}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display text-base font-bold leading-tight">
                    {folder.title}
                  </div>
                  <div className={`mt-0.5 text-xs font-medium ${folder.subTextColor}`}>
                    {folder.subtitle}
                  </div>
                </div>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/10 shrink-0">
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className={`mt-3 text-[11px] font-medium ${folder.subTextColor}`}>
                {folder.detail}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

interface TurnCapsuleStripProps {
  turnCount: number;
  maxTurns: number;
  hintsUsed: number;
  maxHints: number;
  clarificationsUsed: number;
  maxClarifications: number;
}

export function TurnCapsuleStrip({
  turnCount,
  maxTurns,
  hintsUsed,
  maxHints,
  clarificationsUsed,
  maxClarifications,
}: TurnCapsuleStripProps) {
  const { themeId, isDark } = useUiTheme();

  const capsules = [
    ...Array.from({ length: maxTurns }, (_, i) => ({
      key: `turn-${i + 1}`,
      topLabel: 'Turn',
      bottomLabel: `0${i + 1}`,
      done: i < turnCount,
      active: i === turnCount,
      kind: 'turn' as const,
    })),
    ...Array.from({ length: maxHints }, (_, i) => ({
      key: `hint-${i + 1}`,
      topLabel: 'Hint',
      bottomLabel: `0${i + 1}`,
      done: i < hintsUsed,
      active: false,
      kind: 'hint' as const,
    })),
    {
      key: 'clarify',
      topLabel: 'Ask',
      bottomLabel: `${clarificationsUsed}/${maxClarifications}`,
      done: clarificationsUsed > 0,
      active: false,
      kind: 'clarify' as const,
    },
  ];

  return (
    <div className="grid grid-cols-6 gap-2">
      {capsules.map((cap) => {
        let boxClass = '';
        if (cap.done) {
          boxClass = isDark
            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
            : themeId === 'editorial'
              ? 'bg-[#111113] border-[#111113] text-white'
              : 'bg-[#F97316] border-[#F97316] text-white';
        } else if (cap.active) {
          boxClass = isDark
            ? 'bg-violet-600 border-violet-400 text-white'
            : themeId === 'editorial'
              ? 'bg-[#F97316] border-[#F97316] text-white'
              : 'bg-[#111113] border-[#111113] text-white';
        } else {
          boxClass = isDark
            ? 'bg-white/[0.04] border-white/10 text-slate-400'
            : 'bg-white border-stone-200 text-stone-600';
        }

        return (
          <div
            key={cap.key}
            className={`flex flex-col items-center justify-between rounded-2xl border py-2.5 px-1 text-center transition-colors ${boxClass}`}
          >
            <span className="text-[10px] font-medium opacity-85">{cap.topLabel}</span>
            <div className="my-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/10">
              {cap.done ? (
                <Check className="h-3 w-3" />
              ) : cap.kind === 'clarify' ? (
                <HelpCircle className="h-3 w-3" />
              ) : (
                <span className="font-mono text-[10px] font-bold tabular-nums">
                  {cap.bottomLabel.replace('0', '')}
                </span>
              )}
            </div>
            <span className="font-mono text-[10px] font-semibold tabular-nums">
              {cap.bottomLabel}
            </span>
          </div>
        );
      })}
    </div>
  );
}

interface CheckpointVerticalBarsProps {
  checkpoints: EvaluationCheckpoint[];
  identifiedConcepts: string[];
}

export function CheckpointVerticalBars({
  checkpoints,
  identifiedConcepts,
}: CheckpointVerticalBarsProps) {
  const { isDark } = useUiTheme();

  const formatShortLabel = (label: string) => {
    const clean = label.split(/[:(]/)[0]?.trim() ?? label;
    const words = clean.split(/\s+/);
    return words[0]?.slice(0, 10) || clean.slice(0, 10);
  };

  return (
    <div
      className="grid gap-2.5 pt-2"
      style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(checkpoints.length, 1), 5)}, minmax(0, 1fr))` }}
    >
      {checkpoints.slice(0, 5).map((cp, index) => {
        const mastered = identifiedConcepts.some(
          (c) => c.toLowerCase() === cp.label.toLowerCase(),
        );
        return (
          <div key={cp.id} className="flex flex-col items-center">
            <div
              title={cp.label}
              className={`relative flex h-24 w-full items-end overflow-hidden rounded-2xl border p-1 ${
                isDark
                  ? 'border-white/10 bg-white/[0.04]'
                  : 'border-stone-200/80 bg-orange-50/60'
              }`}
            >
              <div
                className={`flex w-full items-center justify-center rounded-xl transition-all duration-300 ${
                  mastered
                    ? isDark
                      ? 'h-full bg-violet-500 text-white'
                      : 'h-full bg-[#F97316] text-white'
                    : isDark
                      ? 'h-7 bg-white/10 text-slate-400'
                      : 'h-7 bg-stone-200/80 text-stone-600'
                }`}
              >
                <span className="font-mono text-[10px] font-bold tabular-nums">
                  {mastered ? 'OK' : `C${index + 1}`}
                </span>
              </div>
            </div>
            <span
              className={`mt-1.5 text-center text-[11px] font-medium truncate max-w-full ${
                isDark ? 'text-slate-300' : 'text-stone-700'
              }`}
            >
              {formatShortLabel(cp.label)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
