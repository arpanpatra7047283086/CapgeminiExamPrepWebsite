import vm from 'node:vm';

/**
 * Safely executes JavaScript user code against structured test cases inside a timeout-guarded VM context.
 * Expects the code to define a function matching `functionName` (or exports a common function).
 */
export function runJavaScriptTests({ code, functionName, testCases = [], timeoutMs = 1200 }) {
  const results = [];
  let compileError = null;
  let scriptFn = null;

  try {
    const sandbox = {
      console: { log: () => {}, warn: () => {}, error: () => {} },
      Math,
      Number,
      String,
      Array,
      Object,
      Boolean,
      Set,
      Map,
      JSON,
      parseInt,
      parseFloat,
      isNaN,
      isFinite,
      RegExp,
      Error,
    };

    const context = vm.createContext(sandbox);
    const wrapped = `
      "use strict";
      ${code}
      ;(() => {
        if (typeof ${functionName} === 'function') return ${functionName};
        if (typeof solve === 'function') return solve;
        return null;
      })();
    `;
    const script = new vm.Script(wrapped, { filename: 'submission.js' });
    scriptFn = script.runInContext(context, { timeout: timeoutMs });

    if (typeof scriptFn !== 'function') {
      compileError = `Could not find callable function "${functionName}" (or "solve") in your JavaScript code.`;
    }
  } catch (err) {
    compileError = err.message || 'Syntax or compilation error';
  }

  if (compileError) {
    return {
      runner: 'local-js-vm',
      compiled: false,
      error: compileError,
      passed: 0,
      total: testCases.length,
      results: testCases.map((tc, idx) => ({
        id: tc.id || idx + 1,
        label: tc.label || `Test Case ${idx + 1}`,
        input: tc.input,
        expected: tc.expected,
        actual: null,
        passed: false,
        hidden: Boolean(tc.hidden),
        error: compileError,
        timeMs: 0,
      })),
    };
  }

  let passed = 0;
  for (let idx = 0; idx < testCases.length; idx++) {
    const tc = testCases[idx];
    const start = Date.now();
    try {
      const args = Array.isArray(tc.args)
        ? structuredClone(tc.args)
        : tc.args !== undefined
          ? [structuredClone(tc.args)]
          : [];
      const actual = scriptFn(...args);
      const timeMs = Date.now() - start;
      const isEqual = deepEqualNormalized(actual, tc.expected);
      if (isEqual) passed += 1;
      results.push({
        id: tc.id || idx + 1,
        label: tc.label || `Test Case ${idx + 1}`,
        input: tc.hidden ? '[Hidden]' : tc.input,
        expected: tc.hidden ? '[Hidden]' : tc.expected,
        actual: tc.hidden ? (isEqual ? '[Hidden - Matched]' : '[Hidden - Mismatch]') : actual,
        passed: isEqual,
        hidden: Boolean(tc.hidden),
        error: null,
        timeMs,
      });
    } catch (err) {
      results.push({
        id: tc.id || idx + 1,
        label: tc.label || `Test Case ${idx + 1}`,
        input: tc.hidden ? '[Hidden]' : tc.input,
        expected: tc.hidden ? '[Hidden]' : tc.expected,
        actual: null,
        passed: false,
        hidden: Boolean(tc.hidden),
        error: err.message || 'Runtime error',
        timeMs: Date.now() - start,
      });
    }
  }

  return {
    runner: 'local-js-vm',
    compiled: true,
    error: null,
    passed,
    total: testCases.length,
    results,
  };
}

function deepEqualNormalized(a, b) {
  if (Object.is(a, b)) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return String(a) === String(b);
  }
}
