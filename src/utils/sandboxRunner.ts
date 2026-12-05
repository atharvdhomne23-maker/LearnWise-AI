export interface SandboxTestCaseResult {
  name: string;
  inputLabel: string;
  expected: string;
  actual: string;
  passed: boolean;
}

export interface SandboxExecutionResult {
  status: 'passed' | 'failed' | 'timeout' | 'error';
  durationMs: number;
  results: SandboxTestCaseResult[];
  errorMessage?: string;
}

interface TestSuiteSpec {
  functionName: string;
  cases: Array<{
    name: string;
    args: unknown[];
    expected: unknown;
    inputLabel: string;
  }>;
}

export function getSandboxSuiteForCard(conceptCardId: string): TestSuiteSpec | null {
  switch (conceptCardId) {
    case 'binary-search-fundamentals':
      return {
        functionName: 'binarySearch',
        cases: [
          {
            name: 'Practice target present',
            args: [[4, 9, 15, 22, 29, 36, 41, 50], 29],
            expected: 4,
            inputLabel: 'nums=[4,9,15,22,29,36,41,50], target=29',
          },
          {
            name: 'Absent target termination',
            args: [[4, 9, 15, 22, 29, 36, 41, 50], 25],
            expected: -1,
            inputLabel: 'nums=[4,9,15,22,29,36,41,50], target=25',
          },
          {
            name: 'First index boundary',
            args: [[4, 9, 15, 22, 29, 36, 41, 50], 4],
            expected: 0,
            inputLabel: 'nums=[4,9,15,22,29,36,41,50], target=4',
          },
          {
            name: 'Last index boundary',
            args: [[4, 9, 15, 22, 29, 36, 41, 50], 50],
            expected: 7,
            inputLabel: 'nums=[4,9,15,22,29,36,41,50], target=50',
          },
          {
            name: 'Single-element match (low <= high check)',
            args: [[7], 7],
            expected: 0,
            inputLabel: 'nums=[7], target=7',
          },
          {
            name: 'Empty array guard',
            args: [[], 10],
            expected: -1,
            inputLabel: 'nums=[], target=10',
          },
        ],
      };

    case 'two-pointers-sorted-pair':
      return {
        functionName: 'twoSumSorted',
        cases: [
          {
            name: 'Practice pair found at extremes',
            args: [[2, 5, 8, 11, 15, 21, 24], 26],
            expected: [0, 6],
            inputLabel: 'nums=[2,5,8,11,15,21,24], target=26',
          },
          {
            name: 'Interior pair match',
            args: [[2, 5, 8, 11, 15, 21, 24], 19],
            expected: [2, 3],
            inputLabel: 'nums=[2,5,8,11,15,21,24], target=19',
          },
          {
            name: 'Absent pair termination',
            args: [[2, 5, 8, 11, 15, 21, 24], 30],
            expected: [-1, -1],
            inputLabel: 'nums=[2,5,8,11,15,21,24], target=30',
          },
          {
            name: 'Strict index uniqueness (no self-pairing)',
            args: [[5, 8], 10],
            expected: [-1, -1],
            inputLabel: 'nums=[5,8], target=10',
          },
        ],
      };

    case 'recursion-base-case':
      return {
        functionName: 'power',
        cases: [
          {
            name: 'Practice power(2, 4)',
            args: [2, 4],
            expected: 16,
            inputLabel: 'base=2, exp=4',
          },
          {
            name: 'Base case exp === 0',
            args: [5, 0],
            expected: 1,
            inputLabel: 'base=5, exp=0',
          },
          {
            name: 'Single recursive step power(3, 1)',
            args: [3, 1],
            expected: 3,
            inputLabel: 'base=3, exp=1',
          },
          {
            name: 'Larger exponent power(2, 6)',
            args: [2, 6],
            expected: 64,
            inputLabel: 'base=2, exp=6',
          },
        ],
      };

    case 'os-cpu-scheduling':
      return {
        functionName: 'averageWaitFCFS',
        cases: [
          {
            name: 'Convoy Effect [12, 2, 2]',
            args: [[12, 2, 2]],
            expected: 26 / 3,
            inputLabel: 'bursts=[12, 2, 2]',
          },
          {
            name: 'Uniform bursts [4, 4, 4]',
            args: [[4, 4, 4]],
            expected: 4,
            inputLabel: 'bursts=[4, 4, 4]',
          },
          {
            name: 'Single process [10]',
            args: [[10]],
            expected: 0,
            inputLabel: 'bursts=[10]',
          },
          {
            name: 'Empty queue',
            args: [[]],
            expected: 0,
            inputLabel: 'bursts=[]',
          },
        ],
      };

    case 'os-virtual-memory':
      return {
        functionName: 'countLruPageFaults',
        cases: [
          {
            name: 'Practice stream [1,2,3,1,4,1] (cap=3)',
            args: [[1, 2, 3, 1, 4, 1], 3],
            expected: 4,
            inputLabel: 'pages=[1,2,3,1,4,1], capacity=3',
          },
          {
            name: 'All distinct stream (cap=2)',
            args: [[1, 2, 3, 4], 2],
            expected: 4,
            inputLabel: 'pages=[1,2,3,4], capacity=2',
          },
          {
            name: 'Working set fits in RAM (cap=3)',
            args: [[1, 2, 1, 2, 3, 1, 2, 3], 3],
            expected: 3,
            inputLabel: 'pages=[1,2,1,2,3,1,2,3], capacity=3',
          },
        ],
      };

    default:
      return null;
  }
}

/**
 * Strips light TypeScript annotations from starter function signatures so learner snippets
 * execute cleanly inside the isolated browser Web Worker sandbox.
 */
export function stripBasicTypeAnnotations(source: string): string {
  return source
    .replace(
      /function\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)\s*(?::\s*[^\{]+)?\{/g,
      (_match, fnName: string, params: string) => {
        const cleanParams = params
          .split(',')
          .map((p) => p.replace(/:\s*[^=]+(?==|$)/g, '').trim())
          .filter(Boolean)
          .join(', ');
        return `function ${fnName}(${cleanParams}) {`;
      },
    )
    .replace(/\b(const|let|var)\s+([a-zA-Z0-9_]+)\s*:\s*[^=;]+=/g, '$1 $2 =')
    .replace(/\s+as\s+[A-Za-z0-9_<>\[\]| ]+/g, '');
}

export async function runCodeInWorkerSandbox(
  conceptCardId: string,
  userSource: string,
  timeoutMs = 1500,
): Promise<SandboxExecutionResult> {
  const suite = getSandboxSuiteForCard(conceptCardId);
  if (!suite) {
    return {
      status: 'error',
      durationMs: 0,
      results: [],
      errorMessage: 'Automated sandbox test cases are available for built-in Concept Cards.',
    };
  }

  if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return {
      status: 'error',
      durationMs: 0,
      results: [],
      errorMessage: 'Web Worker sandbox is unavailable in this environment.',
    };
  }

  const jsSource = stripBasicTypeAnnotations(userSource);
  const start = performance.now();

  const workerBootstrap = `
    "use strict";
    const post = self.postMessage.bind(self);
    try {
      self.fetch = undefined;
      self.XMLHttpRequest = undefined;
      self.WebSocket = undefined;
      self.EventSource = undefined;
      self.importScripts = undefined;
      self.indexedDB = undefined;
      self.caches = undefined;
    } catch (_) {}

    function deepEqual(a, b) {
      if (Object.is(a, b)) return true;
      if (Array.isArray(a) && Array.isArray(b)) {
        if (a.length !== b.length) return false;
        return a.every((v, i) => deepEqual(v, b[i]));
      }
      return false;
    }

    self.onmessage = function(ev) {
      const { code, functionName, cases } = ev.data;
      try {
        const factory = new Function(code + "\\nreturn typeof " + functionName + " === 'function' ? " + functionName + " : null;");
        const targetFn = factory();
        if (typeof targetFn !== 'function') {
          post({ status: 'error', errorMessage: 'Could not find function "' + functionName + '" in your snippet.', results: [] });
          return;
        }
        const results = cases.map((tc) => {
          try {
            const actual = targetFn.apply(null, tc.args.map((a) => Array.isArray(a) ? a.slice() : a));
            return {
              name: tc.name,
              inputLabel: tc.inputLabel,
              expected: JSON.stringify(tc.expected),
              actual: JSON.stringify(actual),
              passed: deepEqual(actual, tc.expected),
            };
          } catch (innerErr) {
            return {
              name: tc.name,
              inputLabel: tc.inputLabel,
              expected: JSON.stringify(tc.expected),
              actual: 'Error: ' + (innerErr && innerErr.message ? innerErr.message : String(innerErr)),
              passed: false,
            };
          }
        });
        const allPassed = results.every((r) => r.passed);
        post({ status: allPassed ? 'passed' : 'failed', results });
      } catch (err) {
        post({
          status: 'error',
          errorMessage: err && err.message ? err.message : String(err),
          results: [],
        });
      }
    };
  `;

  const blob = new Blob([workerBootstrap], { type: 'application/javascript' });
  const blobUrl = URL.createObjectURL(blob);

  return new Promise<SandboxExecutionResult>((resolve) => {
    const worker = new Worker(blobUrl);
    let settled = false;

    const cleanup = () => {
      worker.terminate();
      URL.revokeObjectURL(blobUrl);
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        status: 'timeout',
        durationMs: Math.round(performance.now() - start),
        results: [],
        errorMessage:
          'Execution stopped after 1.5s timeout. Check for an infinite loop or missing base case (for example using low = mid instead of low = mid + 1).',
      });
    }, timeoutMs);

    worker.onmessage = (event: MessageEvent<{
      status: 'passed' | 'failed' | 'error';
      results: SandboxTestCaseResult[];
      errorMessage?: string;
    }>) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve({
        status: event.data.status,
        durationMs: Math.round(performance.now() - start),
        results: event.data.results ?? [],
        errorMessage: event.data.errorMessage,
      });
    };

    worker.onerror = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve({
        status: 'error',
        durationMs: Math.round(performance.now() - start),
        results: [],
        errorMessage: err.message || 'Syntax or runtime error inside sandboxed worker.',
      });
    };

    worker.postMessage({
      code: jsSource,
      functionName: suite.functionName,
      cases: suite.cases,
    });
  });
}
