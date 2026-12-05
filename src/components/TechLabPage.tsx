import { FlaskConical, Layers, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useUiTheme } from '../context/UiThemeContext';
import type { PublicConceptCard, SessionHistoryEntry } from '../types/client';
import { ConceptStudioAdmin } from './ConceptStudioAdmin';
import { EvaluationLab } from './EvaluationLab';

interface TechLabPageProps {
  conceptCards: PublicConceptCard[];
  onCardsUpdated: () => Promise<void>;
  onStartWithCard: (cardId: string) => void;
  onRecordScenarioRun?: (entry: SessionHistoryEntry) => void;
}

export function TechLabPage({
  conceptCards,
  onCardsUpdated,
  onStartWithCard,
  onRecordScenarioRun,
}: TechLabPageProps) {
  const { themeId, isDark } = useUiTheme();
  const [techTab, setTechTab] = useState<'scenarios' | 'studio'>('scenarios');

  const primaryBtn = isDark
    ? 'bg-violet-600 text-white hover:bg-violet-500'
    : themeId === 'editorial'
      ? 'bg-violet-600 text-white hover:bg-violet-700'
      : 'bg-[#F97316] text-white hover:bg-orange-600';

  return (
    <div>
      {/* Tech Sub-navigation Bar */}
      <div
        className={`border-b ${
          isDark
            ? 'border-white/10 bg-[#110F1D]'
            : themeId === 'editorial'
              ? 'border-indigo-950/10 bg-white/80'
              : 'border-orange-950/10 bg-[#FFF9F6]'
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className={`flex items-center gap-2 text-xs font-medium ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
            <ShieldCheck className="h-4 w-4 text-violet-500" />
            <span>Backend Engine, Official Scenarios & Custom Concept Studio</span>
          </div>

          <div
            role="tablist"
            aria-label="Tech sections"
            className={`flex items-center gap-1 rounded-xl border p-1 ${
              isDark ? 'border-white/10 bg-[#0D0C17]' : 'border-stone-200 bg-stone-50'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={techTab === 'scenarios'}
              onClick={() => setTechTab('scenarios')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                techTab === 'scenarios' ? primaryBtn : isDark ? 'text-slate-300' : 'text-stone-700'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>6 Evaluation Scenarios</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={techTab === 'studio'}
              onClick={() => setTechTab('studio')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                techTab === 'studio' ? primaryBtn : isDark ? 'text-slate-300' : 'text-stone-700'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Concept Studio & API</span>
            </button>
          </div>
        </div>
      </div>

      {techTab === 'scenarios' ? (
        <EvaluationLab
          conceptCards={conceptCards}
          onRecordScenarioRun={onRecordScenarioRun}
        />
      ) : (
        <ConceptStudioAdmin
          conceptCards={conceptCards}
          onCardsUpdated={onCardsUpdated}
          onStartWithCard={onStartWithCard}
        />
      )}
    </div>
  );
}
