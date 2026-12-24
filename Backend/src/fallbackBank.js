// Rich curated fallback question bank matching the official Capgemini 6-round blueprint.
// Used gracefully ONLY when no Gemini API keys are configured yet or all configured keys fail.

export const FALLBACK_QUESTIONS = {
  english: [
    {
      id: 'eng-1',
      mode: 'grammar-writing',
      title: 'Professional Client Delay Email & Grammar Mastery',
      scenario: 'Your microservices migration sprint slipped by 3 business days due to a third-party OAuth gateway outage. Write a crisp, empathetic, action-oriented email (90–140 words) to the European banking client lead.',
      speakingPrompt: 'Speak for 45–60 seconds: Describe a time you solved a difficult technical bug under a tight deadline and what you learned from it.',
      grammarItems: [
        {
          id: 'g1',
          question: 'Choose the grammatically correct sentence:',
          options: [
            'Neither the developers nor the architect were aware of the rollback.',
            'Neither the developers nor the architect was aware of the rollback.',
            'Neither the developers or the architect was aware of the rollback.',
            'Neither the developers nor the architect have been aware of the rollback.',
          ],
          correctIndex: 1,
          explanation: 'With "neither...nor", the verb agrees with the nearest subject ("the architect" → singular "was").',
        },
        {
          id: 'g2',
          question: 'Select the best replacement for the bracketed phrase: "The QA team insisted that the patch [is deployed] before Monday."',
          options: ['be deployed', 'was deployed', 'will deploy', 'deploying'],
          correctIndex: 0,
          explanation: 'Subjunctive mood after "insisted that" takes the base verb form: "be deployed".',
        },
        {
          id: 'g3',
          question: 'Identify the closest synonym for "mitigate" in a software risk report:',
          options: ['Escalate', 'Alleviate', 'Obscure', 'Duplicate'],
          correctIndex: 1,
          explanation: '"Mitigate" means to lessen the severity or impact of a risk; "alleviate" is the closest synonym.',
        },
      ],
      rubricFocus: ['Clarity & Structure', 'Grammar & Tense Consistency', 'Professional Tone', 'Actionable Next Steps'],
      referenceAnswer: 'Subject: Update on Microservices Migration Timeline & Mitigation Plan. Dear [Name], I am writing to share a brief update regarding our current migration sprint. Due to an unexpected outage in the third-party OAuth gateway, integration testing has been delayed by three business days, shifting our target handover to [New Date]. We have already deployed a mock verification layer to unblock staging tests and added retry monitoring to prevent recurrence. Our revised milestone schedule is attached, and I will share a daily progress note until sign-off. Thank you for your patience and partnership. Please let me know if you would like a quick call to walk through the updated plan. Best regards, [Your Name].',
    },
    {
      id: 'eng-2',
      mode: 'reading-speaking',
      title: 'Reading Comprehension & Spoken Technical Summary',
      passage: 'Modern enterprise cloud teams increasingly adopt blue-green deployments to reduce downtime during releases. By maintaining two identical production environments, teams validate new software versions on the idle environment before switching router traffic. Although this doubles peak infrastructure cost momentarily, instant rollback capability cuts incident recovery times from hours to seconds.',
      scenario: 'Summarize the trade-off of blue-green deployments in 70–110 words for a non-technical project manager, clearly stating one benefit and one cost.',
      speakingPrompt: 'Speak clearly for 45 seconds: Should junior engineers rely on AI coding assistants during their first year? Take a stance and give two reasons.',
      grammarItems: [
        {
          id: 'g4',
          question: 'According to the passage, why do teams maintain two identical environments?',
          options: [
            'To permanently double server capacity for end users',
            'To test releases safely and enable instant rollback',
            'To eliminate the need for automated testing',
            'To reduce monthly cloud licensing fees',
          ],
          correctIndex: 1,
          explanation: 'The passage explicitly states teams validate on the idle environment before switching traffic for instant rollback.',
        },
        {
          id: 'g5',
          question: 'Choose the correct preposition: "The new API is compliant ___ GDPR data retention rules."',
          options: ['to', 'for', 'with', 'over'],
          correctIndex: 2,
          explanation: 'The standard English collocation is "compliant with".',
        },
        {
          id: 'g6',
          question: 'Pick the word that is spelled correctly:',
          options: ['Accomodation', 'Occurence', 'Maintenance', 'Recieve'],
          correctIndex: 2,
          explanation: '"Maintenance" is correctly spelled (Accommodation, Occurrence, Receive).',
        },
      ],
      rubricFocus: ['Comprehension Accuracy', 'Conciseness', 'Grammar', 'Executive Clarity'],
      referenceAnswer: 'Blue-green deployment runs two identical copies of a live application so engineers can test updates safely on the inactive copy before routing users to it. Its primary benefit is near-zero downtime and instant rollback if an issue appears, cutting recovery from hours to seconds. The main trade-off is temporarily higher infrastructure cost because both environments run simultaneously during the release window.',
    },
  ],

  technical: [
    {
      id: 'tech-set-1',
      title: 'Capgemini Core CS, Pseudocode & AI Literacy Set',
      durationSec: 600,
      questions: [
        {
          id: 't1',
          topic: 'Pseudocode',
          difficulty: 'Medium',
          question: 'What is the output of the following pseudocode?',
          code: `Integer a = 4, b = 7, c = 0\nfor (i = 1 to 3)\n    a = a XOR i\n    b = b + (a MOD 2)\n    c = c + a\nend for\nPrint(c + b)`,
          options: ['22', '24', '25', '27'],
          correctIndex: 2,
          explanation: 'i=1: a=4^1=5, b=7+1=8, c=5. i=2: a=5^2=7, b=8+1=9, c=12. i=3: a=7^3=4, b=9+0=9, c=16. c+b = 16+9 = 25.',
        },
        {
          id: 't2',
          topic: 'DSA',
          difficulty: 'Medium',
          question: 'What is the worst-case time complexity of inserting N elements into a min-heap one by one using sift-up?',
          options: ['O(N)', 'O(N log N)', 'O(log N)', 'O(N^2)'],
          correctIndex: 1,
          explanation: 'Each insertion may sift up O(log N), so N sequential insertions take O(N log N). (Floyd bottom-up buildHeap takes O(N).) ',
        },
        {
          id: 't3',
          topic: 'DBMS & SQL',
          difficulty: 'Medium',
          question: 'Which SQL clause filters grouped aggregate results AFTER GROUP BY is executed?',
          options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
          correctIndex: 1,
          explanation: 'WHERE filters individual rows before grouping; HAVING filters groups after aggregation.',
        },
        {
          id: 't4',
          topic: 'OOPs',
          difficulty: 'Easy',
          question: 'Which OOP principle allows a subclass reference stored in a superclass variable to invoke the overridden subclass method at runtime?',
          options: ['Encapsulation', 'Compile-time Polymorphism', 'Runtime Polymorphism (Dynamic Dispatch)', 'Multiple Inheritance'],
          correctIndex: 2,
          explanation: 'Dynamic method dispatch resolves overridden methods based on the actual object type at runtime.',
        },
        {
          id: 't5',
          topic: 'AI Literacy & Prompting',
          difficulty: 'Medium',
          question: 'In an AI-assisted coding round, which prompt pattern MOST reliably prevents off-by-one and empty-input bugs?',
          options: [
            'Write fast code for this problem.',
            'Specify language, input constraints, explicit edge cases (empty/single/duplicates), time complexity target, and request unit tests.',
            'Use maximum temperature for creative algorithms.',
            'Copy-paste only the problem title without examples.',
          ],
          correctIndex: 1,
          explanation: 'Structured constraints, explicit edge cases, complexity budgets, and verification tests dramatically reduce LLM logic defects.',
        },
        {
          id: 't6',
          topic: 'OS & Networking',
          difficulty: 'Medium',
          question: 'Which HTTP status code specifically indicates that a client has exceeded its API rate limit (triggering API key failover)?',
          options: ['401 Unauthorized', '403 Forbidden', '404 Not Found', '429 Too Many Requests'],
          correctIndex: 3,
          explanation: 'HTTP 429 indicates rate limiting/quota exhaustion, commonly triggering key rotation or exponential backoff.',
        },
      ],
    },
  ],

  debugging: [
    {
      id: 'dbg-1',
      title: 'Fix Longest Subarray With Sum ≤ K (Sliding Window)',
      difficulty: 'Medium',
      language: 'javascript',
      functionName: 'longestSubarrayAtMostK',
      description: 'Given an array of non-negative integers `nums` and an integer `k`, return the length of the longest contiguous subarray whose sum is less than or equal to `k`. The starter code contains TWO subtle bugs (loop boundary / shrink condition & max update). Find and fix them!',
      buggyCode: `function longestSubarrayAtMostK(nums, k) {
  let left = 0;
  let sum = 0;
  let best = 0;

  for (let right = 0; right < nums.length - 1; right++) {
    sum += nums[right];

    if (sum > k) {
      sum -= nums[left];
      left++;
    }

    best = Math.max(best, right - left);
  }

  return best;
}`,
      fixedCode: `function longestSubarrayAtMostK(nums, k) {
  let left = 0;
  let sum = 0;
  let best = 0;

  for (let right = 0; right < nums.length; right++) {
    sum += nums[right];

    while (sum > k && left <= right) {
      sum -= nums[left];
      left++;
    }

    best = Math.max(best, right - left + 1);
  }

  return best;
}`,
      hints: [
        'Check the `for` loop upper bound — is the last element visited?',
        'If a single large number exceeds `k`, does `if` shrink the window enough times?',
        'Window length for inclusive indices `[left, right]` is `right - left + 1`.',
      ],
      testCases: [
        { id: 1, label: 'Standard window', input: '([1, 2, 1, 0, 1, 1, 0], 4)', args: [[1, 2, 1, 0, 1, 1, 0], 4], expected: 5 },
        { id: 2, label: 'Full array fits', input: '([1, 1, 1], 5)', args: [[1, 1, 1], 5], expected: 3 },
        { id: 3, label: 'Single large element', input: '([10, 1, 2], 3)', args: [[10, 1, 2], 3], expected: 2 },
        { id: 4, label: 'All exceed k', input: '([5, 6, 7], 4)', args: [[5, 6, 7], 4], expected: 0, hidden: true },
        { id: 5, label: 'Empty array', input: '([], 5)', args: [[], 5], expected: 0, hidden: true },
      ],
      bugsExplanation: [
        'Loop stopped at `nums.length - 1`, skipping the final element.',
        'Used `if (sum > k)` instead of `while (sum > k && left <= right)`.',
        'Computed `right - left` instead of inclusive length `right - left + 1`.',
      ],
    },
    {
      id: 'dbg-2',
      title: 'Fix Balanced Brackets Validator',
      difficulty: 'Easy',
      language: 'javascript',
      functionName: 'isValidBrackets',
      description: 'Return `true` if string `s` containing `( ) { } [ ]` has properly matched and nested brackets. The buggy code mishandles closing order and leftover opening brackets.',
      buggyCode: `function isValidBrackets(s) {
  const stack = [];
  const pairs = { ')': '(', '}': '{', ']': '[' };

  for (let ch of s) {
    if (ch === '(' || ch === '{' || ch === '[') {
      stack.push(ch);
    } else if (pairs[ch]) {
      const top = stack.shift();
      if (top !== pairs[ch]) return false;
    }
  }

  return true;
}`,
      fixedCode: `function isValidBrackets(s) {
  const stack = [];
  const pairs = { ')': '(', '}': '{', ']': '[' };

  for (let ch of s) {
    if (ch === '(' || ch === '{' || ch === '[') {
      stack.push(ch);
    } else if (pairs[ch]) {
      const top = stack.pop();
      if (top !== pairs[ch]) return false;
    }
  }

  return stack.length === 0;
}`,
      hints: [
        'A stack is LIFO (Last-In First-Out). What does `shift()` do vs `pop()`?',
        'What should be returned if unclosed opening brackets remain at the end?',
      ],
      testCases: [
        { id: 1, label: 'Nested valid', input: '("{[()]}")', args: ['{[()]}'], expected: true },
        { id: 2, label: 'Sequential valid', input: '("()[]{}")', args: ['()[]{}'], expected: true },
        { id: 3, label: 'Mismatched order', input: '("([)]")', args: ['([)]'], expected: false },
        { id: 4, label: 'Unclosed leftover', input: '("(((")', args: ['((('], expected: false, hidden: true },
        { id: 5, label: 'Empty string', input: '("")', args: [''], expected: true, hidden: true },
      ],
      bugsExplanation: [
        'Used `stack.shift()` (queue FIFO behavior) instead of `stack.pop()` (stack LIFO behavior).',
        'Returned `true` unconditionally instead of `return stack.length === 0`.',
      ],
    },
  ],

  'ai-coding': [
    {
      id: 'aic-1',
      title: 'Merge Overlapping Cloud Maintenance Windows',
      difficulty: 'Medium',
      language: 'javascript',
      functionName: 'mergeIntervals',
      estimatedMinutes: 25,
      statement: `Given an array of cloud server maintenance intervals \`intervals\` where \`intervals[i] = [start_i, end_i]\`, merge all overlapping intervals and return an array of non-overlapping intervals sorted by start time.\n\nTwo intervals \`[a, b]\` and \`[c, d]\` overlap (and must be merged) if \`c <= b\`.`,
      inputFormat: 'intervals: number[][] — Array of [start, end] pairs with 0 <= start <= end.',
      outputFormat: 'number[][] — Merged non-overlapping intervals sorted ascending by start.',
      constraints: [
        '0 <= intervals.length <= 10^5',
        '0 <= start_i <= end_i <= 10^9',
        'Target time complexity: O(n log n)',
        'Space complexity: O(n)',
      ],
      examples: [
        { input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]', explanation: '[1,3] and [2,6] overlap into [1,6].' },
        { input: 'intervals = [[1,4],[4,5]]', output: '[[1,5]]', explanation: 'Touching endpoints (4 <= 4) are merged.' },
      ],
      starterCode: {
        javascript: `function mergeIntervals(intervals) {\n  // Use the AI Assistant on the right to plan, handle edge cases, and refine!\n  if (!intervals || intervals.length === 0) return [];\n  \n}`,
        python: `def merge_intervals(intervals: list[list[int]]) -> list[list[int]]:\n    # Use the AI Assistant on the right to plan, handle edge cases, and refine!\n    if not intervals:\n        return []\n    pass\n`,
        java: `import java.util.*;\n\nclass Solution {\n    public int[][] merge(int[][] intervals) {\n        // Use the AI Assistant on the right to scaffold and optimize\n        return new int[0][0];\n    }\n}\n`,
        cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nvector<vector<int>> mergeIntervals(vector<vector<int>>& intervals) {\n    // Use the AI Assistant on the right to scaffold and optimize\n    return {};\n}\n`,
      },
      testCases: [
        { id: 1, label: 'Standard overlap', input: '([[1,3],[2,6],[8,10],[15,18]])', args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]] },
        { id: 2, label: 'Touching endpoints', input: '([[1,4],[4,5]])', args: [[[1, 4], [4, 5]]], expected: [[1, 5]] },
        { id: 3, label: 'Unsorted input', input: '([[8,10],[1,4],[2,3]])', args: [[[8, 10], [1, 4], [2, 3]]], expected: [[1, 4], [8, 10]] },
        { id: 4, label: 'Empty input', input: '([])', args: [[]], expected: [], hidden: true },
        { id: 5, label: 'Single interval', input: '([[5,9]])', args: [[[5, 9]]], expected: [[5, 9]], hidden: true },
      ],
      referenceSolution: `function mergeIntervals(intervals) {
  if (!intervals || intervals.length === 0) return [];
  const sorted = intervals.map(([s, e]) => [s, e]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const [start, end] = sorted[i];
    const last = merged[merged.length - 1];
    if (start <= last[1]) {
      last[1] = Math.max(last[1], end);
    } else {
      merged.push([start, end]);
    }
  }
  return merged;
}`,
      idealPrompt: 'Implement mergeIntervals(intervals) in JavaScript without mutating the input array. Sort by start ascending then end ascending in O(n log n). Merge when nextStart <= currentEnd using Math.max for ends. Handle empty array, single interval, unsorted input, and touching/nested intervals. Explain complexity and include unit tests.',
    },
    {
      id: 'aic-2',
      title: 'Top K Frequent API Error Codes',
      difficulty: 'Medium',
      language: 'javascript',
      functionName: 'topKFrequent',
      estimatedMinutes: 25,
      statement: `Given an integer array \`codes\` representing HTTP error logs and an integer \`k\`, return the \`k\` most frequent error codes sorted by frequency descending. If two error codes have the same frequency, return the smaller code first.`,
      inputFormat: 'codes: number[], k: number',
      outputFormat: 'number[] — Top k error codes ordered by frequency desc, then value asc.',
      constraints: [
        '1 <= codes.length <= 10^5',
        'k is in the range [1, number of unique elements]',
        'Handle tie-breaking deterministically (smaller value first).',
      ],
      examples: [
        { input: 'codes = [500,502,500,404,500,502], k = 2', output: '[500,502]', explanation: '500 occurs 3x, 502 occurs 2x, 404 occurs 1x.' },
        { input: 'codes = [503,500,500,503], k = 2', output: '[500,503]', explanation: 'Tie at 2x broken by ascending code value.' },
      ],
      starterCode: {
        javascript: `function topKFrequent(codes, k) {\n  // Plan your prompt carefully: mention tie-breaking and complexity!\n  \n}`,
        python: `def top_k_frequent(codes: list[int], k: int) -> list[int]:\n    pass\n`,
        java: `import java.util.*;\nclass Solution {\n    public int[] topKFrequent(int[] codes, int k) {\n        return new int[0];\n    }\n}\n`,
        cpp: `#include <vector>\nusing namespace std;\nvector<int> topKFrequent(vector<int>& codes, int k) {\n    return {};\n}\n`,
      },
      testCases: [
        { id: 1, label: 'Basic frequencies', input: '([500,502,500,404,500,502], 2)', args: [[500, 502, 500, 404, 500, 502], 2], expected: [500, 502] },
        { id: 2, label: 'Tie breaking asc', input: '([503,500,500,503], 2)', args: [[503, 500, 500, 503], 2], expected: [500, 503] },
        { id: 3, label: 'Single element', input: '([429], 1)', args: [[429], 1], expected: [429] },
        { id: 4, label: 'k equals 1', input: '([401,403,403,429,403], 1)', args: [[401, 403, 403, 429, 403], 1], expected: [403], hidden: true },
      ],
      referenceSolution: `function topKFrequent(codes, k) {
  const freq = new Map();
  for (const c of codes) freq.set(c, (freq.get(c) || 0) + 1);
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, k)
    .map(([code]) => code);
}`,
      idealPrompt: 'Write topKFrequent(codes, k) in JavaScript using a Map for O(n) frequency counting. Sort unique entries by frequency descending and value ascending for tie-breaking. Slice top k and explain time/space complexity.',
    },
  ],

  adaptive: [
    {
      id: 'adp-1',
      title: 'Adaptive Technical Deep-Dive & Panel Interview',
      focusAreas: ['API Resilience & Failover', 'SQL Indexing & Query Plans', 'Algorithmic Trade-offs'],
      scenarioChallenge: {
        prompt: 'Design a simple Round-Robin API gateway for 3 LLM backend servers with automatic API key failover. Explain (1) how health checks exclude dead nodes, (2) how you handle HTTP 429 quota limits without dropping user requests, and (3) one edge case you must guard against.',
        referenceAnswer: 'Maintain a pool of backend nodes with periodic /health probes and latency tracking. Use an atomic round-robin index over healthy nodes only; if a request gets 5xx or timeout, retry the next healthy node. Inside each backend, keep an ordered list of >=3 Gemini API keys; on 429/401/5xx immediately try the next key and place rate-limited keys on short cooldown. Guard against thundering herd retries, non-idempotent POST duplication, and all-keys-in-cooldown deadlock by attempting cooldown keys as last resort.',
      },
      openingQuestion: 'Welcome to your Round 6 Adaptive Technical Panel! Based on your recent performance, let us start with fundamentals: explain the difference between horizontal scaling with a round-robin load balancer and vertical scaling, and give one situation where a single slow backend hurts naive round-robin.',
    },
  ],
};

export function pickFallbackQuestion(moduleId, seedIndex = 0) {
  const list = FALLBACK_QUESTIONS[moduleId] || FALLBACK_QUESTIONS.technical;
  return structuredClone(list[seedIndex % list.length]);
}

export function scoreHeuristicFallback(moduleId, payload = {}) {
  if (moduleId === 'english') {
    const text = String(payload.writtenAnswer || payload.spokenTranscript || '').trim();
    const words = text ? text.split(/\s+/).length : 0;
    const grammarCorrect = Number(payload.grammarCorrect || 0);
    const grammarTotal = Number(payload.grammarTotal || 0);
    const grammarScore = grammarTotal > 0 ? Math.round((grammarCorrect / grammarTotal) * 100) : 70;
    const lengthScore = words >= 65 && words <= 150 ? 90 : words >= 35 ? 74 : words > 10 ? 55 : 25;
    const clarityScore = /please|thank|plan|update|next|action|schedule|team|resolve/i.test(text) ? 86 : 64;
    const total = Math.round(grammarScore * 0.4 + lengthScore * 0.3 + clarityScore * 0.3);
    return {
      totalScore: total,
      verdict: total >= 80 ? 'Strong Pass' : total >= 65 ? 'Pass' : 'Needs Improvement',
      breakdown: {
        grammar: grammarScore,
        structure: lengthScore,
        vocabularyTone: clarityScore,
        conciseness: Math.min(95, Math.max(40, words > 0 ? 85 : 30)),
      },
      wordCount: words,
      strengths: [
        words >= 50 ? 'Good response length with sufficient detail.' : 'Concise attempt.',
        grammarScore >= 66 ? 'Solid command of business English grammar.' : 'Attempted all grammar checkpoints.',
      ],
      improvements: [
        words < 65 ? 'Aim for 80–120 words to cover context, impact, and next steps.' : 'Keep tightening filler words for executive clarity.',
        'Add concrete dates or measurable mitigation steps.',
        'Configure your 3 Gemini API keys in Backend/.env for live gemini-3.5-flash-lite + gemini-embedding-001 grading.',
      ],
      modelAnswer: payload.referenceAnswer || FALLBACK_QUESTIONS.english[0].referenceAnswer,
      semanticSimilarity: null,
    };
  }

  if (moduleId === 'ai-coding') {
    const testPassed = Number(payload.testSummary?.passed || 0);
    const testTotal = Math.max(1, Number(payload.testSummary?.total || 1));
    const correctness = Math.round((testPassed / testTotal) * 100);
    const prompts = (payload.chatHistory || []).filter((m) => m.role === 'user').map((m) => m.content).join(' ');
    const promptSignals = [
      /edge|empty|null|single|duplicate|boundary/i.test(prompts),
      /complexit|o\(|time|space/i.test(prompts),
      /javascript|python|java|c\+\+|typescript/i.test(prompts),
      /test|verify|explain|step|constraint/i.test(prompts),
    ].filter(Boolean).length;
    const promptScore = Math.min(96, 40 + promptSignals * 14 + (prompts.length > 60 ? 8 : 0));
    const codeQuality = String(payload.code || '').length > 80 ? 80 : 45;
    const total = Math.round(correctness * 0.55 + promptScore * 0.25 + codeQuality * 0.2);
    return {
      totalScore: total,
      verdict: total >= 80 ? 'Exceller Ready' : total >= 60 ? 'Solid Attempt' : 'Keep Iterating',
      breakdown: {
        correctness,
        promptEngineering: promptScore,
        codeQuality,
        complexityEfficiency: correctness >= 80 ? 88 : 62,
      },
      promptFeedback: promptSignals >= 3
        ? 'Great structured prompting! You specified constraints, edge cases, or complexity.'
        : 'Level up your prompts by explicitly listing edge cases, input constraints, target Big-O complexity, and asking for verification tests.',
      strengths: [
        `Passed ${testPassed}/${testTotal} automated test cases.`,
        promptSignals > 0 ? 'Engaged the AI coding assistant to reason through the solution.' : 'Submitted a working code draft.',
      ],
      improvements: [
        testPassed < testTotal ? 'Inspect failing edge-case tests and ask the assistant specifically about those cases.' : 'Double-check whether input arrays are mutated in place.',
        'Add your 3 Gemini keys in Backend/.env to unlock live gemini-embedding-001 prompt similarity scoring.',
      ],
      semanticSimilarity: null,
    };
  }

  // Generic heuristic for debugging / adaptive
  const text = String(payload.answer || payload.code || '').trim();
  const baseScore = payload.testSummary
    ? Math.round((payload.testSummary.passed / Math.max(1, payload.testSummary.total)) * 100)
    : text.length > 100 ? 78 : text.length > 40 ? 64 : 38;
  return {
    totalScore: baseScore,
    verdict: baseScore >= 80 ? 'Strong Pass' : baseScore >= 60 ? 'Pass' : 'Review Recommended',
    breakdown: {
      accuracy: baseScore,
      reasoning: Math.min(95, Math.max(35, baseScore - 4)),
      edgeCases: Math.min(95, Math.max(35, baseScore - 8)),
      clarity: Math.min(92, Math.max(40, text.length > 80 ? 82 : 58)),
    },
    strengths: ['Completed the assessment challenge under structured exam flow.'],
    improvements: [
      'Explain your time/space trade-offs explicitly for top marks.',
      'Add your 3 Gemini API keys in Backend/.env for live gemini-3.5-flash-lite evaluation.',
    ],
    semanticSimilarity: null,
  };
}
