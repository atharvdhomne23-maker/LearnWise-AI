import { AlertCircle, CheckCircle2, Code2, Play, RotateCcw, Shield, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useUiTheme } from '../context/UiThemeContext';
import {
  getSandboxSuiteForCard,
  runCodeInWorkerSandbox,
  type SandboxExecutionResult,
} from '../utils/sandboxRunner';

interface ConceptSandboxRunnerProps {
  conceptCardId: string;
  title: string;
  prompt: string;
  starterSnippet: string;
  keyInvariantNotes: string[];
}

export function ConceptSandboxRunner({
  conceptCardId,
  title,
  prompt,
  starterSnippet,
  keyInvariantNotes,
}: ConceptSandboxRunnerProps) {
  const { themeId, isDark } = useUiTheme();
  const [code, setCode] = useState(starterSnippet);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<SandboxExecutionResult | null>(null);

  useEffect(() => {
    setCode(starterSnippet);
    setResult(null);
  }, [conceptCardId, starterSnippet]);

  const hasSuite = Boolean(getSandboxSuiteForCard(conceptCardId));

  const handleRun = async () => {
    setIsRunning(true);
    const execResult = await runCodeInWorkerSandbox(conceptCardId, code);
    setResult(execResult);
    setIsRunning(false);
  };

  const primaryBtn = isDark
    ? 'bg-violet-600 text-white hover:bg-violet-500'
    : themeId === 'editorial'
      ? 'bg-[#111113] text-white hover:bg-stone-800'
      : 'bg-[#F97316] text-white hover:bg-orange-600';

  return (
    <div className={`mt-4 space-y-3 text-xs ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className={`flex items-center gap-2 ${isDark ? 'text-white' : 'text-stone-950'}`}>
          <Code2 className={`h-4 w-4 shrink-0 ${isDark ? 'text-violet-300' : 'text-blue-700'}`} />
          <h2 className="font-display text-sm font-bold">{title}</h2>
        </div>
        <span className={`inline-flex items-center gap-1 text-[11px] whitespace-nowrap shrink-0 ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
          <Shield className="h-3 w-3" />
          <span>Browser Worker Sandbox</span>
        </span>
      </div>

      <p className={`leading-relaxed ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>{prompt}</p>

      {hasSuite ? (
        <>
          <div className="overflow-hidden rounded-xl border border-stone-800 bg-[#0D0C17]">
            <div className="flex items-center justify-between border-b border-white/10 px-3 py-2 text-[11px] text-slate-400">
              <span className="font-mono">sandbox-runner.ts · 1.5s timeout</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCode(starterSnippet);
                    setResult(null);
                  }}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white whitespace-nowrap"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => void handleRun()}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[11px] font-semibold whitespace-nowrap disabled:opacity-50 ${primaryBtn}`}
                >
                  <Play className="h-3 w-3" />
                  <span>{isRunning ? 'Running...' : 'Run Tests in Sandbox'}</span>
                </button>
              </div>
            </div>
            <label htmlFor="sandbox-code-editor" className="sr-only">
              Sandboxed code editor
            </label>
            <textarea
              id="sandbox-code-editor"
              rows={11}
              spellCheck={false}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full resize-y bg-[#0D0C17] p-3.5 font-mono text-[11px] leading-relaxed text-slate-100 focus:outline-none"
            />
          </div>

          {result && (
            <div
              className={`rounded-xl border p-3 ${
                result.status === 'passed'
                  ? isDark
                    ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  : isDark
                    ? 'border-amber-400/30 bg-amber-500/10 text-amber-100'
                    : 'border-amber-300 bg-amber-50 text-amber-950'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  {result.status === 'passed' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : result.status === 'timeout' || result.status === 'error' ? (
                    <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                  )}
                  <span>
                    {result.status === 'passed'
                      ? 'All sandbox tests passed'
                      : result.status === 'timeout'
                        ? 'Sandbox execution timed out'
                        : result.status === 'error'
                          ? 'Sandbox error'
                          : 'Some test cases failed'}
                  </span>
                </span>
                <span className="font-mono text-[11px] tabular-nums opacity-80">
                  {result.durationMs} ms
                </span>
              </div>

              {result.errorMessage && <p className="mt-2 leading-relaxed">{result.errorMessage}</p>}

              {result.results.length > 0 && (
                <ul className="mt-2.5 space-y-1.5">
                  {result.results.map((tc, i) => (
                    <li
                      key={i}
                      className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] ${
                        isDark
                          ? 'border-white/10 bg-[#0D0C17]/70 text-slate-200'
                          : 'border-stone-900/10 bg-white/90 text-stone-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-sans font-semibold">{tc.name}</span>
                        <span className={tc.passed ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                          {tc.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] opacity-80">
                        {tc.inputLabel} · expected {tc.expected} · got {tc.actual}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      ) : (
        <pre className="overflow-x-auto rounded-xl border border-stone-800 bg-[#0D0C17] p-3.5 font-mono text-[11px] leading-relaxed text-slate-200">
          <code>{starterSnippet}</code>
        </pre>
      )}

      <ul className={`list-disc space-y-1 pl-4 ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
        {keyInvariantNotes.map((note, i) => (
          <li key={i}>{note}</li>
        ))}
      </ul>
    </div>
  );
}
