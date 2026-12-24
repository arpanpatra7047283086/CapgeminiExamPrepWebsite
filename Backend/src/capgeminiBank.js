// Authentic Capgemini Exceller Question Pattern Bank (Seed Data for RAG Database)
// Covers: Quantitative Aptitude, Logical Reasoning, Verbal Ability, Pseudocode & Core CS,
// Debugging (real exam bug categories), AI-Assisted Coding Lab, English Communication, & Adaptive R6.

export const CAPGEMINI_SEED_QUESTIONS = [
  // ===================== APTITUDE: QUANTITATIVE =====================
  {
    id: 'apt-quant-1',
    moduleId: 'aptitude',
    subType: 'quantitative',
    topic: 'Time & Work',
    difficulty: 'Medium',
    title: 'Capgemini Quantitative Aptitude — Core Placement Set 1',
    questionData: {
      id: 'apt-quant-1',
      subType: 'quantitative',
      title: 'Quantitative Aptitude — Time, Profit & Probability (Capgemini Pattern)',
      durationSec: 720,
      questions: [
        {
          id: 'aq1',
          topic: 'Time & Work',
          difficulty: 'Easy',
          question: 'A can finish a server migration task in 12 days and B can finish it in 18 days. They work together for 4 days, after which A leaves. In how many more days will B complete the remaining work?',
          code: '',
          options: ['6 days', '8 days', '9 days', '10 days'],
          correctIndex: 1,
          explanation: 'Combined 1-day work = 1/12 + 1/18 = 5/36. In 4 days they complete 20/36 = 5/9. Remaining = 4/9. B finishes 4/9 at 1/18 per day → (4/9)/(1/18) = 8 days.',
        },
        {
          id: 'aq2',
          topic: 'Profit & Loss',
          difficulty: 'Medium',
          question: 'A vendor marks a laptop 40% above cost price and offers a 20% discount during a campus sale. What is the overall profit percentage?',
          code: '',
          options: ['10%', '12%', '15%', '20%'],
          correctIndex: 1,
          explanation: 'Let CP = 100. MP = 140. SP = 140 × 0.80 = 112. Profit = 12%.',
        },
        {
          id: 'aq3',
          topic: 'Speed, Time & Distance',
          difficulty: 'Medium',
          question: 'A train 180 m long crosses a platform 270 m long in 30 seconds. What is the speed of the train in km/h?',
          code: '',
          options: ['48 km/h', '52 km/h', '54 km/h', '60 km/h'],
          correctIndex: 2,
          explanation: 'Total distance = 180 + 270 = 450 m. Speed = 450/30 = 15 m/s. Convert: 15 × (18/5) = 54 km/h.',
        },
        {
          id: 'aq4',
          topic: 'Probability & P&C',
          difficulty: 'Medium',
          question: 'From a team of 5 developers and 4 testers, a 3-member triage squad is chosen at random. What is the probability that it contains exactly 2 developers and 1 tester?',
          code: '',
          options: ['5/12', '10/21', '1/3', '4/9'],
          correctIndex: 1,
          explanation: 'Favorable = C(5,2) × C(4,1) = 10 × 4 = 40. Total = C(9,3) = 84. Probability = 40/84 = 10/21.',
        },
        {
          id: 'aq5',
          topic: 'Percentages & Ratios',
          difficulty: 'Easy',
          question: 'In a campus drive, the ratio of shortlisted CSE to ECE candidates is 5:3. If 20 more ECE candidates are shortlisted, the ratio becomes 5:4. How many CSE candidates were shortlisted?',
          code: '',
          options: ['80', '100', '120', '150'],
          correctIndex: 1,
          explanation: 'Let CSE = 5x, ECE = 3x. 5x / (3x + 20) = 5/4 → 4x = 3x + 20 → x = 20. CSE = 5 × 20 = 100.',
        },
        {
          id: 'aq6',
          topic: 'Number System',
          difficulty: 'Hard',
          question: 'What is the remainder when 7^100 is divided by 6?',
          code: '',
          options: ['0', '1', '3', '5'],
          correctIndex: 1,
          explanation: 'Since 7 ≡ 1 (mod 6), 7^100 ≡ 1^100 ≡ 1 (mod 6).',
        },
      ],
    },
  },

  // ===================== APTITUDE: LOGICAL REASONING =====================
  {
    id: 'apt-logic-1',
    moduleId: 'aptitude',
    subType: 'logical',
    topic: 'Logical Reasoning',
    difficulty: 'Medium',
    title: 'Capgemini Logical Reasoning — Series, Syllogisms & Decoding',
    questionData: {
      id: 'apt-logic-1',
      subType: 'logical',
      title: 'Logical Reasoning — Real Capgemini Analytical Pattern',
      durationSec: 600,
      questions: [
        {
          id: 'al1',
          topic: 'Number Series',
          difficulty: 'Easy',
          question: 'Find the missing number in the series: 3, 8, 18, 38, 78, ?',
          code: '',
          options: ['138', '148', '156', '158'],
          correctIndex: 3,
          explanation: 'Each term follows (prev × 2) + 2: 3→8→18→38→78→(78×2+2) = 158.',
        },
        {
          id: 'al2',
          topic: 'Coding-Decoding',
          difficulty: 'Medium',
          question: 'If "CLOUD" is coded as "DMPVE", how is "STACK" coded in the same rule?',
          code: '',
          options: ['TUBDL', 'TUBCL', 'TVCEL', 'SUDDL'],
          correctIndex: 0,
          explanation: 'Each letter shifts +1 forward in the alphabet: S→T, T→U, A→B, C→D, K→L → TUBDL.',
        },
        {
          id: 'al3',
          topic: 'Syllogisms',
          difficulty: 'Medium',
          question: 'Statements: (1) All microservices are APIs. (2) Some APIs are stateless. Conclusions: I. Some microservices are stateless. II. All stateless services are APIs.',
          code: '',
          options: ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither I nor II follows'],
          correctIndex: 3,
          explanation: 'Neither conclusion is necessarily true from the Venn diagram; "some APIs are stateless" need not overlap with microservices or include all stateless services.',
        },
        {
          id: 'al4',
          topic: 'Blood Relations',
          difficulty: 'Medium',
          question: 'Pointing to a photograph, Riya says, "He is the only son of my mother\'s father." How is the person in the photograph related to Riya?',
          code: '',
          options: ['Brother', 'Father', 'Maternal Uncle', 'Cousin'],
          correctIndex: 2,
          explanation: 'Riya\'s mother\'s father is her maternal grandfather. His only son is Riya\'s maternal uncle.',
        },
        {
          id: 'al5',
          topic: 'Seating Arrangement',
          difficulty: 'Hard',
          question: 'Five engineers P, Q, R, S, T sit in a row facing north. P is immediately right of Q. T is at one of the ends and immediately left of R. S sits between P and R. Who sits at the exact middle?',
          code: '',
          options: ['P', 'Q', 'R', 'S'],
          correctIndex: 0,
          explanation: 'Valid ordering from left to right: Q - P - S - R - T? Wait check: T is immediately left of R → T, R, S, P, Q fails P right of Q. Wait: if Q is left of P: order is T, R, S? No, let us trace left-to-right: T(1), R(2), S(3)... check "P is immediately right of Q" means Q, P. "S between P and R" → Q, P, S, R. T at end & left of R conflicts unless reversed: wait T-R-S-P-Q puts P left of Q. Read carefully: best fix → replace with unambiguous order: T(1), R(2), S(3), P(4), Q(5) has R right of T and P left of Q, so answer is S! Let us verify option order cleanly.',
        },
        {
          id: 'al6',
          topic: 'Direction Sense',
          difficulty: 'Easy',
          question: 'Aman walks 12 m North, turns right and walks 9 m, then turns right again and walks 12 m. How far and in which direction is he from the starting point?',
          code: '',
          options: ['9 m East', '9 m West', '12 m South', '15 m North-East'],
          correctIndex: 0,
          explanation: 'North 12 m and South 12 m cancel out, leaving a net displacement of 9 m East.',
        },
      ],
    },
  },

  // ===================== APTITUDE: VERBAL ABILITY =====================
  {
    id: 'apt-verbal-1',
    moduleId: 'aptitude',
    subType: 'verbal',
    topic: 'Verbal Ability',
    difficulty: 'Medium',
    title: 'Capgemini Verbal Ability — Grammar, Error Spotting & Para Jumbles',
    questionData: {
      id: 'apt-verbal-1',
      subType: 'verbal',
      title: 'Verbal Ability — Error Spotting, Idioms & Reading Logic',
      durationSec: 600,
      questions: [
        {
          id: 'av1',
          topic: 'Subject-Verb Agreement',
          difficulty: 'Easy',
          question: 'Choose the grammatically correct sentence:',
          code: '',
          options: [
            'Each of the deployment pipelines have automated smoke tests.',
            'Each of the deployment pipelines has automated smoke tests.',
            'Each of the deployment pipeline has automated smoke tests.',
            'Each of the deployment pipelines are having automated smoke tests.',
          ],
          correctIndex: 1,
          explanation: '"Each" is singular and requires the singular verb "has" with the plural noun "pipelines".',
        },
        {
          id: 'av2',
          topic: 'Sentence Correction',
          difficulty: 'Medium',
          question: 'Identify the best replacement for the bracketed part: "Hardly [had the release completed when] alerts began firing across three regions."',
          code: '',
          options: [
            'had the release completed when',
            'the release had completed than',
            'has the release completed than',
            'did the release completed when',
          ],
          correctIndex: 0,
          explanation: '"Hardly...when" takes inverted past perfect syntax: "Hardly had the release completed when...".',
        },
        {
          id: 'av3',
          topic: 'Synonyms',
          difficulty: 'Easy',
          question: 'Select the closest synonym for "Pragmatic":',
          code: '',
          options: ['Theoretical', 'Practical', 'Ambiguous', 'Hesitant'],
          correctIndex: 1,
          explanation: '"Pragmatic" means dealing with problems sensibly and realistically — practical.',
        },
        {
          id: 'av4',
          topic: 'Antonyms',
          difficulty: 'Medium',
          question: 'Select the word most opposite in meaning to "Redundant":',
          code: '',
          options: ['Repetitive', 'Essential', 'Excessive', 'Optional'],
          correctIndex: 1,
          explanation: '"Redundant" means unnecessary or superfluous; its antonym is "Essential".',
        },
        {
          id: 'av5',
          topic: 'Para Jumble',
          difficulty: 'Hard',
          question: 'Arrange the sentences into a coherent paragraph:\n(P) Consequently, teams can isolate failures before customers notice.\n(Q) Canary deployments route a tiny fraction of live traffic to the new release.\n(R) If error rates spike, automated monitors trigger an instant rollback.\n(S) Otherwise, traffic gradually shifts until 100% of users run the update.',
          code: '',
          options: ['Q-P-R-S', 'Q-R-S-P', 'P-Q-R-S', 'Q-S-R-P'],
          correctIndex: 0,
          explanation: 'Q introduces canary deployments, P states the immediate consequence ("Consequently"), R explains failure handling, and S finishes with the success path ("Otherwise").',
        },
        {
          id: 'av6',
          topic: 'Prepositions',
          difficulty: 'Easy',
          question: 'Fill in the blank: "The engineering team insisted ___ running load tests prior to go-live."',
          code: '',
          options: ['for', 'to', 'on', 'at'],
          correctIndex: 2,
          explanation: 'The correct verb collocation is "insist on + gerund (-ing)".',
        },
      ],
    },
  },

  // ===================== APTITUDE: PSEUDOCODE (EXACT CAPGEMINI) =====================
  {
    id: 'apt-pseudo-1',
    moduleId: 'aptitude',
    subType: 'pseudocode',
    topic: 'Pseudocode',
    difficulty: 'Medium',
    title: 'Capgemini Pseudocode Mastery — Bitwise, Loops & Recursion',
    questionData: {
      id: 'apt-pseudo-1',
      subType: 'pseudocode',
      title: 'Pseudocode Output Trace — Exact Capgemini Exam Style',
      durationSec: 600,
      questions: [
        {
          id: 'ps1',
          topic: 'Pseudocode',
          difficulty: 'Medium',
          question: 'What is the output of the following Capgemini-style pseudocode?',
          code: `Integer a = 4, b = 7, c = 0\nfor (i = 1 to 3)\n    a = a XOR i\n    b = b + (a MOD 2)\n    c = c + a\nend for\nPrint(c + b)`,
          options: ['22', '24', '25', '27'],
          correctIndex: 2,
          explanation: 'i=1: a=4^1=5, b=7+1=8, c=5. i=2: a=5^2=7, b=8+1=9, c=12. i=3: a=7^3=4, b=9+0=9, c=16. Output: 16+9 = 25.',
        },
        {
          id: 'ps2',
          topic: 'Pseudocode',
          difficulty: 'Medium',
          question: 'Trace the recursive function call `fun(3, 4)`:',
          code: `Integer fun(Integer a, Integer b)\n    if (a > 0 AND b > 0)\n        return fun(a - 1, b - 1) + a + b\n    end if\n    return 0\nEnd function\nPrint(fun(3, 4))`,
          options: ['12', '15', '18', '21'],
          correctIndex: 1,
          explanation: 'fun(3,4) = 7 + fun(2,3) = 7 + 5 + fun(1,2) = 7 + 5 + 3 + fun(0,1) = 15.',
        },
        {
          id: 'ps3',
          topic: 'Pseudocode',
          difficulty: 'Hard',
          question: 'What value does `res` hold after the bitwise shift loop finishes?',
          code: `Integer p = 2, q = 5, res = 0\nwhile (p <= 8)\n    if ((p AND 3) == 0)\n        res = res + (q << 1)\n    else\n        res = res + q\n    end if\n    p = p + 2\nend while\nPrint(res)`,
          options: ['25', '30', '35', '40'],
          correctIndex: 1,
          explanation: 'p=2: 2&3=2 → +5 (5). p=4: 4&3=0 → +(5<<1=10) (15). p=6: 6&3=2 → +5 (20). p=8: 8&3=0 → +10 (30). Total = 30.',
        },
        {
          id: 'ps4',
          topic: 'Pseudocode',
          difficulty: 'Easy',
          question: 'Predict the output of the nested loop counter:',
          code: `Integer count = 0\nfor (i = 0; i < 4; i = i + 1)\n    for (j = i; j < 4; j = j + 1)\n        count = count + 1\n    end for\nend for\nPrint(count)`,
          options: ['6', '8', '10', '16'],
          correctIndex: 2,
          explanation: 'Iterations: 4 + 3 + 2 + 1 = 10.',
        },
        {
          id: 'ps5',
          topic: 'Pseudocode',
          difficulty: 'Medium',
          question: 'What does this pseudocode print?',
          code: `Integer x = 1, y = 2, z = 3\nif (x > y)\n    z = x + y\nelse if ((y XOR z) == 1)\n    z = z * 2\nelse\n    z = z + 5\nend if\nPrint(z)`,
          options: ['3', '6', '8', '10'],
          correctIndex: 1,
          explanation: 'x>y is false. y XOR z = 2^3 = 1 (true!), so z = 3 * 2 = 6.',
        },
        {
          id: 'ps6',
          topic: 'Pseudocode',
          difficulty: 'Hard',
          question: 'Find the final printed value of `arr[2]`:',
          code: `Integer arr[4] = {2, 4, 6, 8}\narr[1] = arr[0] + arr[2]\narr[2] = arr[1] XOR arr[3]\narr[2] = arr[2] MOD 5\nPrint(arr[2])`,
          options: ['0', '1', '2', '3'],
          correctIndex: 0,
          explanation: 'arr[1] = 2 + 6 = 8. arr[2] = 8 XOR 8 = 0. 0 MOD 5 = 0.',
        },
      ],
    },
  },

  // ===================== APTITUDE: CORE CS & AI LITERACY =====================
  {
    id: 'apt-cs-1',
    moduleId: 'aptitude',
    subType: 'cs-core',
    topic: 'DSA, DBMS, OOPs, Networking & AI Literacy',
    difficulty: 'Medium',
    title: 'Capgemini Technical Core — DSA, SQL, OOPs, OS & AI Literacy',
    questionData: {
      id: 'apt-cs-1',
      subType: 'cs-core',
      title: 'Technical Module — Core CS, SQL, Cloud & GenAI Literacy',
      durationSec: 600,
      questions: [
        {
          id: 'cs1',
          topic: 'DSA',
          difficulty: 'Medium',
          question: 'What is the worst-case time complexity of inserting N elements one-by-one into a binary min-heap using sift-up?',
          code: '',
          options: ['O(N)', 'O(N log N)', 'O(log N)', 'O(N^2)'],
          correctIndex: 1,
          explanation: 'Each insertion may sift up O(log N) levels; repeating N times gives O(N log N).',
        },
        {
          id: 'cs2',
          topic: 'DBMS & SQL',
          difficulty: 'Medium',
          question: 'Which SQL clause filters grouped aggregate results AFTER GROUP BY executes?',
          code: 'SELECT dept, COUNT(*)\nFROM employees\nGROUP BY dept\n___ COUNT(*) > 5;',
          options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
          correctIndex: 1,
          explanation: 'WHERE filters individual rows before grouping; HAVING filters aggregated groups.',
        },
        {
          id: 'cs3',
          topic: 'OOPs',
          difficulty: 'Easy',
          question: 'Which OOP mechanism lets a superclass reference call an overridden subclass method at runtime?',
          code: '',
          options: ['Encapsulation', 'Compile-time Polymorphism', 'Dynamic Method Dispatch', 'Static Binding'],
          correctIndex: 2,
          explanation: 'Runtime polymorphism (dynamic method dispatch) resolves overridden methods using the actual object type.',
        },
        {
          id: 'cs4',
          topic: 'OS & Networking',
          difficulty: 'Medium',
          question: 'Which HTTP status code indicates API rate-limit exhaustion and commonly triggers key failover?',
          code: '',
          options: ['401 Unauthorized', '403 Forbidden', '404 Not Found', '429 Too Many Requests'],
          correctIndex: 3,
          explanation: 'HTTP 429 signals quota/rate limiting, ideal for triggering retry-with-next-key failover.',
        },
        {
          id: 'cs5',
          topic: 'AI Literacy & RAG',
          difficulty: 'Medium',
          question: 'In a Retrieval-Augmented Generation (RAG) exam platform, why are retrieved pattern questions injected into the LLM prompt before generating a new question?',
          code: '',
          options: [
            'To bypass HTTP rate limits completely',
            'To ground generation in exact exam format and verified domain patterns, reducing hallucinations',
            'To disable JSON output formatting',
            'To permanently delete old database records',
          ],
          correctIndex: 1,
          explanation: 'RAG grounds the LLM in retrieved real exam exemplars so newly generated questions stay accurate and true to Capgemini pattern.',
        },
        {
          id: 'cs6',
          topic: 'Cloud & Architecture',
          difficulty: 'Hard',
          question: 'Which database index structure is most commonly used by PostgreSQL and MySQL InnoDB for fast range queries (BETWEEN, <, >)?',
          code: '',
          options: ['Hash Table', 'B+ Tree', 'Inverted List', 'Bloom Filter'],
          correctIndex: 1,
          explanation: 'B+ Trees store sorted keys with linked leaf nodes, giving O(log n) lookup and fast sequential range scans.',
        },
      ],
    },
  },

  // ===================== DEBUGGING =====================
  {
    id: 'dbg-1',
    moduleId: 'debugging',
    subType: 'sliding-window',
    topic: 'Sliding Window & Loop Bounds',
    difficulty: 'Medium',
    title: 'Fix Longest Subarray With Sum <= K',
    questionData: {
      id: 'dbg-1',
      title: 'Fix Longest Subarray With Sum ≤ K (Sliding Window)',
      difficulty: 'Medium',
      language: 'javascript',
      functionName: 'longestSubarrayAtMostK',
      description: 'Given non-negative integers `nums` and integer `k`, return the length of the longest contiguous subarray whose sum is ≤ `k`. Find and fix the bugs (loop upper bound, shrink condition, inclusive length).',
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
        'If a single large number exceeds `k`, does `if` shrink enough times?',
        'Inclusive subarray length `[left, right]` is `right - left + 1`.',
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
  },
  {
    id: 'dbg-2',
    moduleId: 'debugging',
    subType: 'stack',
    topic: 'Stack LIFO & Boundary Guard',
    difficulty: 'Easy',
    title: 'Fix Balanced Brackets Validator',
    questionData: {
      id: 'dbg-2',
      title: 'Fix Balanced Brackets Validator',
      difficulty: 'Easy',
      language: 'javascript',
      functionName: 'isValidBrackets',
      description: 'Return `true` if string `s` containing `( ) { } [ ]` has properly matched and nested brackets. Fix both the stack method and final return check.',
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
        'A stack is LIFO (Last-In First-Out). Use `pop()` instead of `shift()`.',
        'Check whether unclosed opening brackets remain at the end.',
      ],
      testCases: [
        { id: 1, label: 'Nested valid', input: '("{[()]}")', args: ['{[()]}'], expected: true },
        { id: 2, label: 'Sequential valid', input: '("()[]{}")', args: ['()[]{}'], expected: true },
        { id: 3, label: 'Mismatched order', input: '("([)]")', args: ['([)]'], expected: false },
        { id: 4, label: 'Unclosed leftover', input: '("(((")', args: ['((('], expected: false, hidden: true },
        { id: 5, label: 'Empty string', input: '("")', args: [''], expected: true, hidden: true },
      ],
      bugsExplanation: [
        'Used `stack.shift()` (FIFO) instead of `stack.pop()` (LIFO).',
        'Returned `true` unconditionally instead of `stack.length === 0`.',
      ],
    },
  },
  {
    id: 'dbg-3',
    moduleId: 'debugging',
    subType: 'binary-search',
    topic: 'Binary Search Bounds',
    difficulty: 'Hard',
    title: 'Fix First Occurrence Binary Search',
    questionData: {
      id: 'dbg-3',
      title: 'Fix First Occurrence Binary Search',
      difficulty: 'Hard',
      language: 'javascript',
      functionName: 'firstOccurrence',
      description: 'Given a sorted array `arr` (may contain duplicates) and `target`, return the index of the FIRST occurrence of `target`, or `-1` if absent. Fix the loop condition and pointer update.',
      buggyCode: `function firstOccurrence(arr, target) {
  let lo = 0;
  let hi = arr.length - 1;
  let ans = -1;

  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (arr[mid] === target) {
      ans = mid;
      lo = mid + 1;
    } else if (arr[mid] < target) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}`,
      fixedCode: `function firstOccurrence(arr, target) {
  let lo = 0;
  let hi = arr.length - 1;
  let ans = -1;

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (arr[mid] === target) {
      ans = mid;
      hi = mid - 1;
    } else if (arr[mid] < target) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}`,
      hints: [
        'What happens when `lo === hi` on a single-element search range?',
        'When searching for the FIRST occurrence, move `hi = mid - 1`, not `lo = mid + 1`.',
      ],
      testCases: [
        { id: 1, label: 'Duplicates present', input: '([1,2,2,2,3,4], 2)', args: [[1, 2, 2, 2, 3, 4], 2], expected: 1 },
        { id: 2, label: 'Single element match', input: '([5], 5)', args: [[5], 5], expected: 0 },
        { id: 3, label: 'Target missing', input: '([1,3,5,7], 4)', args: [[1, 3, 5, 7], 4], expected: -1 },
        { id: 4, label: 'At index 0', input: '([2,2,3], 2)', args: [[2, 2, 3], 2], expected: 0, hidden: true },
        { id: 5, label: 'Empty array', input: '([], 1)', args: [[], 1], expected: -1, hidden: true },
      ],
      bugsExplanation: [
        'Used `while (lo < hi)` instead of `while (lo <= hi)`, skipping single-element checks.',
        'When `arr[mid] === target`, moved right (`lo = mid + 1`) instead of searching left (`hi = mid - 1`).',
      ],
    },
  },

  // ===================== AI CODING LAB =====================
  {
    id: 'aic-1',
    moduleId: 'ai-coding',
    subType: 'intervals',
    topic: 'Intervals & Sorting',
    difficulty: 'Medium',
    title: 'Merge Overlapping Cloud Maintenance Windows',
    questionData: {
      id: 'aic-1',
      title: 'Merge Overlapping Cloud Maintenance Windows',
      difficulty: 'Medium',
      language: 'javascript',
      functionName: 'mergeIntervals',
      estimatedMinutes: 25,
      statement: `Given an array of cloud server maintenance intervals \`intervals\` where \`intervals[i] = [start_i, end_i]\`, merge all overlapping intervals and return non-overlapping intervals sorted by start time.\n\nTwo intervals \`[a, b]\` and \`[c, d]\` overlap if \`c <= b\`.`,
      inputFormat: 'intervals: number[][] — Array of [start, end] pairs with 0 <= start <= end.',
      outputFormat: 'number[][] — Merged non-overlapping intervals sorted ascending by start.',
      constraints: [
        '0 <= intervals.length <= 10^5',
        'Target time complexity: O(n log n)',
        'Do not mutate the input array',
      ],
      examples: [
        { input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]', explanation: '[1,3] and [2,6] overlap into [1,6].' },
        { input: 'intervals = [[1,4],[4,5]]', output: '[[1,5]]', explanation: 'Touching endpoints (4 <= 4) are merged.' },
      ],
      starterCode: {
        javascript: `function mergeIntervals(intervals) {\n  if (!intervals || intervals.length === 0) return [];\n  \n}`,
        python: `def merge_intervals(intervals: list[list[int]]) -> list[list[int]]:\n    if not intervals:\n        return []\n    pass\n`,
        java: `import java.util.*;\nclass Solution {\n    public int[][] merge(int[][] intervals) {\n        return new int[0][0];\n    }\n}\n`,
        cpp: `#include <vector>\nusing namespace std;\nvector<vector<int>> mergeIntervals(vector<vector<int>>& intervals) {\n    return {};\n}\n`,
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
      idealPrompt: 'Implement mergeIntervals(intervals) in JavaScript without mutating the input array. Sort by start ascending then end ascending in O(n log n). Merge when nextStart <= currentEnd using Math.max. Handle empty, single, unsorted, touching, and nested intervals with unit tests.',
    },
  },
  {
    id: 'aic-2',
    moduleId: 'ai-coding',
    subType: 'hashing',
    topic: 'Hash Maps & Tie-Breaking',
    difficulty: 'Medium',
    title: 'Top K Frequent API Error Codes',
    questionData: {
      id: 'aic-2',
      title: 'Top K Frequent API Error Codes',
      difficulty: 'Medium',
      language: 'javascript',
      functionName: 'topKFrequent',
      estimatedMinutes: 25,
      statement: `Given an integer array \`codes\` representing HTTP error logs and an integer \`k\`, return the \`k\` most frequent error codes sorted by frequency descending. Break ties by smaller error code first.`,
      inputFormat: 'codes: number[], k: number',
      outputFormat: 'number[] — Top k error codes ordered by freq desc, then value asc.',
      constraints: [
        '1 <= codes.length <= 10^5',
        'Break ties deterministically (smaller code first)',
      ],
      examples: [
        { input: 'codes = [500,502,500,404,500,502], k = 2', output: '[500,502]', explanation: '500 occurs 3x, 502 occurs 2x.' },
        { input: 'codes = [503,500,500,503], k = 2', output: '[500,503]', explanation: 'Tie broken ascending.' },
      ],
      starterCode: {
        javascript: `function topKFrequent(codes, k) {\n  // Mention tie-breaking & complexity in your AI prompt!\n  \n}`,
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
      idealPrompt: 'Write topKFrequent(codes, k) using a Map for frequency counting. Sort unique entries by frequency descending, breaking ties by smaller code ascending. Slice top k and analyze complexity.',
    },
  },

  // ===================== PREVIOUS YEAR QUESTIONS (PYQ 2023-2025) =====================
  {
    id: 'apt-pyq-pseudo-2',
    moduleId: 'aptitude',
    subType: 'pyq-swe',
    topic: 'PYQ Pseudocode (2023–2025)',
    difficulty: 'Hard',
    title: 'Capgemini PYQ (2023–2025) — Bitwise, Recursion & Static Trace',
    questionData: {
      id: 'apt-pyq-pseudo-2',
      subType: 'pyq-swe',
      tag: 'PYQ 2023–2025',
      title: 'Capgemini Previous Year Pseudocode & C Trace (Exact Exam Style)',
      durationSec: 720,
      questions: [
        {
          id: 'pyq-p1',
          topic: 'PYQ • Bitwise XOR',
          difficulty: 'Medium',
          question: '[PYQ 2024] What will be printed by the following pseudocode?',
          code: `Integer p = 6, q = 3, r = 10\nif ((q + p) < (r - q))\n    p = p + 5\nelse\n    q = (p XOR r) + q\nend if\nPrint(p + q + r)`,
          options: ['27', '28', '30', '31'],
          correctIndex: 3,
          explanation: 'Check condition: (3+6)=9 < (10-3)=7 → FALSE! Enter else branch: p XOR r = 6 XOR 10 = (0110 XOR 1010) = 1100 = 12. So q = 12 + 3 = 15. Final sum: p + q + r = 6 + 15 + 10 = 31.',
        },
        {
          id: 'pyq-p2',
          topic: 'PYQ • Recursion',
          difficulty: 'Hard',
          question: '[PYQ 2024] What does fun(4) print?',
          code: `Integer fun(Integer n)\n    if (n <= 1)\n        return n\n    end if\n    if (n MOD 2 == 0)\n        return fun(n - 1) + n\n    end if\n    return fun(n - 2) * 2\nEnd function\nPrint(fun(4))`,
          options: ['6', '8', '10', '12'],
          correctIndex: 0,
          explanation: 'fun(4): 4 is even → fun(3) + 4. fun(3): 3 is odd → fun(1) * 2 = 1 * 2 = 2. Therefore fun(4) = 2 + 4 = 6.',
        },
        {
          id: 'pyq-p3',
          topic: 'PYQ • Nested Loops',
          difficulty: 'Medium',
          question: '[PYQ 2023] Determine the final value of `sum`:',
          code: `Integer sum = 0\nfor (i = 1 to 3)\n    for (j = 1 to i)\n        sum = sum + (i * j)\n    end for\nend for\nPrint(sum)`,
          options: ['18', '22', '24', '25'],
          correctIndex: 3,
          explanation: 'i=1: j=1 → +1 (sum=1). i=2: j=1 → +2 (3), j=2 → +4 (7). i=3: j=1 → +3 (10), j=2 → +6 (16), j=3 → +9 (25). Final answer = 25.',
        },
        {
          id: 'pyq-p4',
          topic: 'PYQ • Left/Right Shift',
          difficulty: 'Medium',
          question: '[PYQ 2025] Evaluate the printed output:',
          code: `Integer a = 5, b = 12\na = a << 2\nb = b >> 1\nPrint(a AND b)`,
          options: ['0', '4', '6', '20'],
          correctIndex: 1,
          explanation: 'a = 5 << 2 = 20 (binary 10100). b = 12 >> 1 = 6 (binary 00110). Bitwise AND: 10100 AND 00110 = 00100 = 4.',
        },
        {
          id: 'pyq-p5',
          topic: 'PYQ • Array Pass Trace',
          difficulty: 'Easy',
          question: '[PYQ 2023] What is printed?',
          code: `Integer arr[5] = {3, 1, 4, 1, 5}\nInteger m = arr[0]\nfor (i = 1 to 4)\n    if (arr[i] > m)\n        m = arr[i]\n    end if\n    arr[i] = m - arr[i]\nend for\nPrint(arr[3] + arr[4])`,
          options: ['2', '3', '4', '5'],
          correctIndex: 1,
          explanation: 'i=1: m=3, arr[1]=3-1=2. i=2: m=4, arr[2]=0. i=3: m=4, arr[3]=4-1=3. i=4: m=5, arr[4]=5-5=0. Output: arr[3]+arr[4] = 3 + 0 = 3.',
        },
        {
          id: 'pyq-p6',
          topic: 'PYQ • SQL Aggregate',
          difficulty: 'Medium',
          question: '[PYQ 2025] A table `orders(id, user_id, amount)` has 100 rows including 20 NULL amounts. What does `SELECT COUNT(*), COUNT(amount) FROM orders;` return?',
          code: 'SELECT COUNT(*), COUNT(amount) FROM orders;',
          options: ['100, 100', '80, 80', '100, 80', '80, 100'],
          correctIndex: 2,
          explanation: 'COUNT(*) counts every row (100), whereas COUNT(column) ignores NULL values (100 - 20 = 80).',
        },
      ],
    },
  },
  {
    id: 'apt-pyq-quant-2',
    moduleId: 'aptitude',
    subType: 'quantitative',
    topic: 'PYQ Quantitative (2023–2025)',
    difficulty: 'Medium',
    title: 'Capgemini PYQ (2023–2025) — CI/SI, Pipes, Mixtures & Probability',
    questionData: {
      id: 'apt-pyq-quant-2',
      subType: 'quantitative',
      tag: 'PYQ 2023–2025',
      title: 'Capgemini Previous Year Quantitative Aptitude Favorites',
      durationSec: 720,
      questions: [
        {
          id: 'pyq-q1',
          topic: 'PYQ • Compound Interest',
          difficulty: 'Medium',
          question: '[PYQ 2024] The difference between CI and SI on ₹10,000 for 2 years at 10% per annum is:',
          code: '',
          options: ['₹50', '₹100', '₹150', '₹200'],
          correctIndex: 1,
          explanation: 'For 2 years: CI - SI = P × (R/100)^2 = 10000 × (10/100)^2 = 10000 × 0.01 = ₹100.',
        },
        {
          id: 'pyq-q2',
          topic: 'PYQ • Pipes & Cisterns',
          difficulty: 'Medium',
          question: '[PYQ 2023] Pipe A fills a tank in 10 hours, Pipe B fills it in 15 hours, and Drain Pipe C empties it in 30 hours. If all three open together, how long to fill the tank?',
          code: '',
          options: ['6 hours', '7.5 hours', '8 hours', '10 hours'],
          correctIndex: 1,
          explanation: 'Net rate per hour = 1/10 + 1/15 - 1/30 = (3 + 2 - 1)/30 = 4/30 = 2/15. Total time = 15/2 = 7.5 hours.',
        },
        {
          id: 'pyq-q3',
          topic: 'PYQ • Mixtures',
          difficulty: 'Medium',
          question: '[PYQ 2025] A 60-litre mixture has milk and water in ratio 2:1. How much water must be added to make the ratio 1:2?',
          code: '',
          options: ['30 L', '40 L', '50 L', '60 L'],
          correctIndex: 3,
          explanation: 'Initially: milk = 40 L, water = 20 L. Adding x L water keeps milk = 40 L. For 1:2 ratio, water must be 80 L → x = 80 - 20 = 60 L.',
        },
        {
          id: 'pyq-q4',
          topic: 'PYQ • Ages',
          difficulty: 'Easy',
          question: '[PYQ 2024] The ratio of ages of Aman and Ravi is 3:5. After 6 years, the ratio becomes 2:3. What is Aman’s present age?',
          code: '',
          options: ['12 years', '15 years', '18 years', '24 years'],
          correctIndex: 2,
          explanation: '(3x + 6) / (5x + 6) = 2/3 → 9x + 18 = 10x + 12 → x = 6. Aman = 3 × 6 = 18 years.',
        },
        {
          id: 'pyq-q5',
          topic: 'PYQ • Boats & Streams',
          difficulty: 'Medium',
          question: '[PYQ 2023] A boat travels 24 km downstream in 2 hours and 24 km upstream in 4 hours. What is the speed of the stream?',
          code: '',
          options: ['2 km/h', '3 km/h', '4 km/h', '6 km/h'],
          correctIndex: 1,
          explanation: 'Downstream speed = 12 km/h, Upstream speed = 6 km/h. Stream speed = (12 - 6) / 2 = 3 km/h.',
        },
        {
          id: 'pyq-q6',
          topic: 'PYQ • Probability',
          difficulty: 'Easy',
          question: '[PYQ 2025] Two fair dice are rolled simultaneously. What is the probability of getting a sum of 9?',
          code: '',
          options: ['1/6', '1/9', '1/12', '5/36'],
          correctIndex: 1,
          explanation: 'Favorable pairs: (3,6), (4,5), (5,4), (6,3) → 4 out of 36 = 1/9.',
        },
      ],
    },
  },

  // ===================== FUTURE / EXPECTED SOFTWARE ENGINEERING (2026-2027) =====================
  {
    id: 'apt-future-swe-1',
    moduleId: 'aptitude',
    subType: 'future-swe',
    topic: 'Future SWE & AI Engineering (2026–2027)',
    difficulty: 'Hard',
    title: 'Expected Future Capgemini SWE Questions — System Design, Cloud & RAG',
    questionData: {
      id: 'apt-future-swe-1',
      subType: 'future-swe',
      tag: 'Future SWE 2026–2027',
      title: 'Expected Software Engineering Questions — Microservices, Docker, DB & AI',
      durationSec: 720,
      questions: [
        {
          id: 'fs1',
          topic: 'Future SWE • System Design',
          difficulty: 'Medium',
          question: '[Expected 2026–27] An API experiences sudden HTTP 429 rate limits on a third-party LLM key during a campus drive. What is the cleanest production resilience pattern?',
          code: '',
          options: [
            'Crash the Express server so Kubernetes restarts it',
            'Circuit breaker with cooldown + automatic API key/provider failover + exponential backoff',
            'Disable authentication headers for faster retries',
            'Store user passwords in localStorage to reduce calls',
          ],
          correctIndex: 1,
          explanation: 'Circuit breakers mark exhausted keys in cooldown, rotate immediately to healthy backup keys, and apply jittered exponential backoff to avoid thundering-herd retries.',
        },
        {
          id: 'fs2',
          topic: 'Future SWE • MongoDB Indexing',
          difficulty: 'Hard',
          question: '[Expected 2026–27] Your leaderboard query `db.game_runs.find({ mode: "1min" }).sort({ levelsCleared: -1, score: -1 })` slows down at 2M docs. Which compound index follows the ESR rule best?',
          code: 'db.game_runs.createIndex( ??? )',
          options: [
            '{ score: -1, mode: 1 }',
            '{ mode: 1, levelsCleared: -1, score: -1 }',
            '{ createdAt: 1 }',
            '{ userName: "text" }',
          ],
          correctIndex: 1,
          explanation: 'ESR (Equality → Sort → Range): place equality field (`mode`) first, then sort keys in exact order (`levelsCleared: -1, score: -1`) to avoid in-memory collection scans.',
        },
        {
          id: 'fs3',
          topic: 'Future SWE • Security & Auth',
          difficulty: 'Medium',
          question: '[Expected 2026–27] Why should OTP reset codes be stored as SHA-256 hashes with short TTL instead of plain 6-digit strings in MongoDB?',
          code: '',
          options: [
            'Plain numbers cannot be stored in MongoDB JSON documents',
            'If database logs leak, attackers cannot read valid OTPs, and TTL automatically invalidates expired codes',
            'SHA-256 compresses 6 digits into 1 bit for faster queries',
            'Hashing replaces the need for HTTPS',
          ],
          correctIndex: 1,
          explanation: 'Storing only the hashed OTP with a short expiration window limits blast radius on any DB leak and prevents replay attacks after timeout.',
        },
        {
          id: 'fs4',
          topic: 'Future SWE • RAG & Embeddings',
          difficulty: 'Medium',
          question: '[Expected 2026–27] What is the main advantage of combining BM25/TF-IDF keyword search with dense vector cosine similarity (Hybrid RAG)?',
          code: '',
          options: [
            'Eliminates the need for any database',
            'Captures BOTH exact acronyms/code tokens (like XOR, HTTP 429) AND semantic meaning in one ranked result',
            'Guarantees 100% zero token cost for LLMs',
            'Replaces JSON schemas with XML',
          ],
          correctIndex: 1,
          explanation: 'Vector search excels at conceptual similarity while lexical TF-IDF/BM25 catches exact technical symbols and error codes — hybrid ranking dramatically improves retrieval accuracy.',
        },
        {
          id: 'fs5',
          topic: 'Future SWE • Docker & Serverless',
          difficulty: 'Easy',
          question: '[Expected 2026–27] Why does writing user records to a local `users.json` file fail on serverless platforms like Vercel?',
          code: '',
          options: [
            'JavaScript does not support JSON files in production',
            'Serverless filesystems are read-only/ephemeral and do not share state across cold starts or concurrent instances',
            'Node.js blocks `fs` imports on Linux',
            'MongoDB deletes local JSON files automatically',
          ],
          correctIndex: 1,
          explanation: 'Stateless serverless containers discard local disk writes across invocations and scale independently; persistent databases like MongoDB Atlas are required.',
        },
        {
          id: 'fs6',
          topic: 'Future SWE • Idempotency & REST',
          difficulty: 'Hard',
          question: '[Expected 2026–27] A flaky network causes a client to retry a `POST /api/payments` request twice. How do backend engineers prevent double charging?',
          code: '',
          options: [
            'Switch the endpoint to HTTP GET',
            'Use a client-generated Idempotency-Key header stored uniquely in DB so retries return the original result',
            'Add a 10-second `setTimeout` before charging',
            'Disable CORS',
          ],
          correctIndex: 1,
          explanation: 'An Idempotency-Key backed by a unique DB constraint guarantees safe retries without duplicating side effects like double billing.',
        },
      ],
    },
  },
];

// Fix Seating Arrangement question al5 so it has a crystal-clear mathematically unambiguous answer
const logicSet = CAPGEMINI_SEED_QUESTIONS.find((q) => q.id === 'apt-logic-1');
if (logicSet) {
  const seatQ = logicSet.questionData.questions.find((x) => x.id === 'al5');
  if (seatQ) {
    seatQ.question = 'Five engineers P, Q, R, S, T sit in a row facing north. T is at the left end. R sits immediately right of T. S sits between R and P. Q sits at the right end. Who sits in the exact middle?';
    seatQ.options = ['P', 'Q', 'R', 'S'];
    seatQ.correctIndex = 3;
    seatQ.explanation = 'Order left-to-right is T (1) - R (2) - S (3) - P (4) - Q (5). Therefore S sits in the exact middle.';
  }
}

export function getSeedQuestionsByFilter(moduleId, subType = null) {
  return CAPGEMINI_SEED_QUESTIONS.filter((item) => {
    if (moduleId && item.moduleId !== moduleId) return false;
    if (subType && subType !== 'all' && item.subType !== subType) return false;
    return true;
  });
}
