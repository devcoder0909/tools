import type { RouteKey } from '../types';
import type { WordlePageDefinition } from './types';

const EN_DISCLAIMER =
  'Independent ZixTool word puzzle project built with original code, dictionaries, and algorithmic difficulty scoring. Not affiliated with or endorsed by The New York Times Company.';

export const EN_WORDLE_PAGES: Partial<Record<RouteKey, WordlePageDefinition>> = {
  home: {
    lang: 'en',
    routeKey: 'home',
    type: 'website',
    widgetMode: 'game-home',
    focusKeyword: 'wordle',
    title: 'Wordle Online Free — Daily 5-Letter Word Game',
    description:
      'Play Wordle free online on ZixTool. Enjoy daily UTC 5-letter puzzles, unlimited practice rounds, progressive hints, and local streak tracking without signup.',
    h1: 'Wordle Online — Play Daily & Unlimited 5-Letter Puzzles',
    intro:
      'Solve a fresh five-letter daily Wordle puzzle every UTC midnight or switch to Unlimited Practice mode anytime. Track streaks locally in your browser with optional Hard Mode and colorblind high-contrast tiles.',
    breadcrumbCurrent: 'Wordle',
    disclaimer: EN_DISCLAIMER,
    languageLabel: 'Language',
    showDiagram: true,
    diagramCaption:
      'Wordle tile evaluation flow: green locks exact matches, yellow signals misplaced letters, and gray eliminates absent letters.',
    sections: [
      {
        heading: 'How Our Independent Wordle Hub Works',
        html: `
          <p>This Wordle platform brings interactive gameplay, daily puzzle guidance, and an analytical solver together inside one lightweight workspace. Every calendar day at 00:00 UTC selects a deterministic five-letter secret word on our server so players worldwide face the exact same daily challenge #{{PUZZLE_NUM}} ({{TODAY_DATE}}) while keeping future answers off client bundles.</p>
          <p>Prefer uninterrupted practice sessions? Toggle <strong>Unlimited Practice</strong> directly above the game board to generate endless rounds pulled from our curated English lexicon, complete with clean dark mode, keyboard shortcuts, and spoiler-free emoji sharing.</p>
        `,
      },
      {
        heading: 'Five-Tile Feedback Rules & Scoring Rhythm',
        html: `
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-sm border border-slate-200 rounded-lg">
              <thead>
                <tr class="bg-slate-50 border-b border-slate-200">
                  <th class="p-3 font-semibold text-slate-900">Tile Color</th>
                  <th class="p-3 font-semibold text-slate-900">Evaluation Rule</th>
                  <th class="p-3 font-semibold text-slate-900">Tactical Next Move</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                <tr>
                  <td class="p-3 font-semibold text-emerald-700">Green (Exact)</td>
                  <td class="p-3 text-slate-700">The letter exists in the target word at that exact column index.</td>
                  <td class="p-3 text-slate-700">Keep this letter anchored or spend one probe turn to clear remaining blanks.</td>
                </tr>
                <tr>
                  <td class="p-3 font-semibold text-amber-700">Yellow (Present)</td>
                  <td class="p-3 text-slate-700">The letter belongs in the solution, but never in the current slot.</td>
                  <td class="p-3 text-slate-700">Relocate the tile while pairing it with untested high-frequency consonants.</td>
                </tr>
                <tr>
                  <td class="p-3 font-semibold text-slate-600">Gray (Absent)</td>
                  <td class="p-3 text-slate-700">The letter does not appear, or every allowed duplicate copy is already green or yellow.</td>
                  <td class="p-3 text-slate-700">Drop unused gray letters unless Hard Mode locks earlier confirmed clues.</td>
                </tr>
              </tbody>
            </table>
          </div>
        `,
      },
      {
        heading: 'Explore Companion Wordle Tools Across ZixTool',
        html: `
          <p>Stuck on row four with competing consonant endings such as <code>_ATCH</code> or <code>_IGHT</code>? Switch between our spoiler-free <a href="/wordle/hint/" class="text-emerald-700 font-semibold underline">progressive hint steps</a>, verify the completed solution on the <a href="/wordle/answer/" class="text-emerald-700 font-semibold underline">daily answer page</a>, or narrow remaining dictionary candidates mathematically with the <a href="/wordle/solver/" class="text-emerald-700 font-semibold underline">interactive Wordle solver</a>.</p>
          <p>Teachers, editors, and word-game enthusiasts can also review word frequencies using our browser-based <a href="/word-counter/" class="text-emerald-700 font-semibold underline">Word Counter</a> or <a href="/character-counter/" class="text-emerald-700 font-semibold underline">Character Counter</a> utilities.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'When does ZixTool Daily Wordle reset?',
        answer:
          'A new daily ZixTool Wordle puzzle unlocks every day at 00:00 UTC so players across North America, Europe, and Asia receive synchronized challenge numbers without midnight timezone drift.',
      },
      {
        question: 'Can I play unlimited Wordle rounds after finishing today’s puzzle?',
        answer:
          'Yes. Switch from Daily UTC to Unlimited inside the game header to deal fresh five-letter puzzles back to back while keeping separate practice stats in localStorage.',
      },
      {
        question: 'Does ZixTool store my personal guesses on a server?',
        answer:
          'No account is required. Daily guesses are checked statelessly per turn, and your win rate, streak distribution, and recent game log stay privately on your own device.',
      },
      {
        question: 'Is this game connected to NYT Games?',
        answer:
          'No. ZixTool Wordle is an independent five-letter word platform using original puzzles, custom hints, open dictionaries, and its own algorithmic difficulty scale.',
      },
    ],
    relatedLinks: [
      { label: "Today's Wordle Puzzle", href: '/wordle/today/', note: 'Synced daily edition #{{PUZZLE_NUM}}' },
      { label: 'Progressive Wordle Hints', href: '/wordle/hint/', note: 'Unlock 5 spoiler-free clues step by step' },
      { label: 'Wordle Solver Tool', href: '/wordle/solver/', note: 'Filter 5-letter candidates with green, yellow & gray rules' },
      { label: 'Yesterday’s Wordle Answer', href: '/wordle/yesterday/', note: 'Review prior puzzle solution & recap' },
      { label: 'ZixTool Word Counter', href: '/word-counter/', note: 'Inspect letter counts and text statistics' },
    ],
  },

  today: {
    lang: 'en',
    routeKey: 'today',
    type: 'article',
    widgetMode: 'game-today',
    focusKeyword: 'wordle today',
    title: 'Wordle Today — Play Daily Puzzle #{{PUZZLE_NUM}}',
    description:
      'Play Wordle today (#{{PUZZLE_NUM}} for {{TODAY_DATE}}) free online. Solve the 6-guess daily grid, inspect difficulty stats, and check verified clues.',
    h1: "Wordle Today — Daily Puzzle #{{PUZZLE_NUM}} ({{TODAY_DATE}})",
    intro:
      'Jump straight into today’s synchronized ZixTool five-letter daily edition (#{{PUZZLE_NUM}}, category: {{TODAY_CATEGORY}}). Play six rows interactively before scrolling down for controlled clues.',
    breadcrumbCurrent: "Today's Wordle",
    disclaimer: EN_DISCLAIMER,
    languageLabel: 'Language',
    sections: [
      {
        heading: 'Today’s Edition Snapshot & Fair Play Mechanics',
        html: `
          <p>Edition <strong>#{{PUZZLE_NUM}}</strong> for <strong>{{TODAY_DATE}}</strong> carries a <strong>{{TODAY_DIFFICULTY}}</strong> rating calculated directly from its distinct letter count, vowel ratio, and uncommon consonant frequency. Every guess you type triggers a two-pass check: exact position greens are reserved first so duplicate letters never mislead your row evaluation.</p>
          <p>If you want gentle orientation before burning row five, reveal Clue 1 and Clue 2 below the board or open our dedicated <a href="/wordle/hint/" class="text-emerald-700 font-semibold underline">Wordle Hint Today</a> guide, where all five clue tiers stay collapsed behind explicit clicks.</p>
        `,
      },
      {
        heading: 'Daily Puzzle Checklist for Fast Solves',
        html: `
          <ul class="list-disc pl-5 space-y-2 text-slate-700">
            <li><strong>Open with breadth:</strong> Pick a five-unique-letter starter such as <code>CRANE</code>, <code>SLATE</code>, or <code>ADIEU</code> to test core vowels and common consonants on row one.</li>
            <li><strong>Avoid early position ruts:</strong> If two words share four yellow letters, spend row three purely on elimination instead of guessing unverified consonant swaps.</li>
            <li><strong>Watch repeated letters:</strong> A green letter paired with a gray duplicate confirms the character appears only once—never double-guess it accidentally.</li>
            <li><strong>Review past rhythm:</strong> Compare today’s cadence against <a href="/wordle/yesterday/" class="text-emerald-700 font-semibold underline">yesterday’s edition (#{{YESTERDAY_NUM}})</a> and browse past patterns inside the <a href="/wordle/archive/" class="text-emerald-700 font-semibold underline">searchable archive</a>.</li>
          </ul>
        `,
      },
    ],
    faqs: [
      {
        question: "Why don't I see tomorrow's Wordle today?",
        answer:
          'Future puzzle solutions and clues are intentionally withheld by UTC date validation so players cannot inspect unreleased days before midnight UTC arrives.',
      },
      {
        question: 'Can I keep my streak if I play on desktop and mobile?',
        answer:
          'Stats are stored locally inside each browser’s storage without cloud logins, meaning desktop Chrome and mobile Safari track independent streaks.',
      },
      {
        question: "Where can I double-check today's Wordle answer?",
        answer:
          'When you finish or give up, click into our spoiler-guarded Wordle Answer page or reveal the explicit button at the bottom of the Hints panel.',
      },
    ],
    relatedLinks: [
      { label: 'Wordle Hint Today', href: '/wordle/hint/', note: 'Five gradual clue steps before revealing' },
      { label: 'Wordle Answer Today', href: '/wordle/answer/', note: 'Definition, usage sentence & difficulty score' },
      { label: 'Interactive Solver', href: '/wordle/solver/', note: 'Filter remaining possibilities mathematically' },
      { label: 'Wordle Strategies', href: '/wordle/strategies/', note: 'Best openers and trap-avoidance habits' },
      { label: 'All ZixTool Utilities', href: '/tools/', note: 'Browse dozens of fast browser tools' },
    ],
  },

  hint: {
    lang: 'en',
    routeKey: 'hint',
    type: 'article',
    widgetMode: 'hints',
    focusKeyword: 'wordle hint',
    title: 'Wordle Hint Today — 5 Progressive Clues (#{{PUZZLE_NUM}})',
    description:
      "Need a Wordle hint today without ruining your streak? Uncover 5 progressive clues for puzzle #{{PUZZLE_NUM}} ({{TODAY_DATE}}), from theme to vowels.",
    h1: 'Wordle Hint Today — Progressive Clues for Puzzle #{{PUZZLE_NUM}}',
    intro:
      'Reveal one controlled clue at a time for {{TODAY_DATE}}. Start with a broad semantic nudge and stop whenever you spot the right letter pattern—no accidental spoilers on load.',
    breadcrumbCurrent: 'Hints',
    disclaimer: EN_DISCLAIMER,
    languageLabel: 'Language',
    sections: [
      {
        heading: 'How Progressive Hint Tiers Protect Your Win Streak',
        html: `
          <p>Jumping straight to a spoiler steals the best part of solving row five yourself. Our five-stage clue ladder lets you calibrate exactly how much assistance you want for puzzle <strong>#{{PUZZLE_NUM}}</strong>:</p>
          <ol class="list-decimal pl-5 space-y-2 text-slate-700">
            <li><strong>Step 1 — Context Nudge:</strong> Frames everyday meaning without naming letters or rhymes.</li>
            <li><strong>Step 2 — Semantic Category:</strong> Confirms the general topic domain ({{TODAY_CATEGORY}}) and grammatical feel.</li>
            <li><strong>Step 3 — Opening Letter:</strong> Locks slot one cleanly so you can test endings confidently.</li>
            <li><strong>Step 4 — Vowel Profile:</strong> Shows vowel count and repeats to defeat five-option trap words.</li>
            <li><strong>Step 5 — Final Strong Hint:</strong> Pairs meaning and structure right before the optional answer toggle.</li>
          </ol>
        `,
      },
      {
        heading: 'Combine Hints With Pattern Elimination',
        html: `
          <p>Once Step 3 gives you the starting consonant and Step 4 confirms how many vowels appear, open the <a href="/wordle/solver/" class="text-emerald-700 font-semibold underline">Wordle Solver</a> and input your locked gray exclusions. Even two leftover candidates can usually be separated in one smart probe turn rather than burning your final guess on luck.</p>
          <p>Want to test your deductive insight before peeking further? Return to the main <a href="/wordle/today/" class="text-emerald-700 font-semibold underline">Daily Board</a> and enter a probe guess targeting your remaining unknown letters.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Will opening the Wordle hint page spoil the full answer immediately?',
        answer:
          'No. Only Clue 1 starts visible unless you explicitly click Reveal Next Hint or unlock the final spoiler button at the bottom of the card.',
      },
      {
        question: 'How does the vowel hint treat the letter Y?',
        answer:
          'Our hint engine counts standard primary vowels (A, E, I, O, U) separately and clarifies if Y serves as a semi-vowel ending or middle sound.',
      },
      {
        question: 'Are hints also available in French and Spanish?',
        answer:
          'Yes! Switch via the top language bar to view native-language clues for our French (Indices) and Spanish (Pistas) daily editions.',
      },
    ],
    relatedLinks: [
      { label: "Today's Answer Reveal", href: '/wordle/answer/', note: 'Full word, definition & example sentence' },
      { label: 'Play Daily Board', href: '/wordle/today/', note: 'Test your guess on the 6-row grid' },
      { label: 'Wordle Solver', href: '/wordle/solver/', note: 'Narrow guesses from known greens & yellows' },
      { label: 'How to Play Wordle', href: '/wordle/how-to-play/', note: 'Beginner rules & duplicate tile examples' },
      { label: 'Yesterday’s Hints & Recap', href: '/wordle/yesterday/', note: 'Compare prior difficulty score' },
    ],
  },

  answer: {
    lang: 'en',
    routeKey: 'answer',
    type: 'article',
    widgetMode: 'answer',
    focusKeyword: 'wordle answer today',
    title: 'Wordle Answer Today — Puzzle #{{PUZZLE_NUM}} Explained',
    description:
      'See the Wordle answer today for puzzle #{{PUZZLE_NUM}} ({{TODAY_DATE}}) behind a safe spoiler click, plus definition, example usage, and difficulty breakdown.',
    h1: 'Wordle Answer Today — Solution & Breakdown (#{{PUZZLE_NUM}})',
    intro:
      'Check the Wordle answer today (#{{PUZZLE_NUM}} for {{TODAY_DATE}}) safely. The solution stays hidden behind a deliberate reveal toggle alongside its category, definition, usage example, and transparent difficulty rating.',
    breadcrumbCurrent: 'Answer',
    disclaimer: EN_DISCLAIMER,
    languageLabel: 'Language',
    sections: [
      {
        heading: 'How Our Transparent Difficulty Score Works',
        html: `
          <p>When reviewing the Wordle answer today, note that every daily solution receives an algorithmic 1.0 to 5.0 difficulty score computed directly from verifiable word mechanics rather than arbitrary opinion:</p>
          <ul class="list-disc pl-5 space-y-2 text-slate-700">
            <li><strong>Repeated Letters (+1.0):</strong> Words using double letters trick solvers expecting five distinct characters.</li>
            <li><strong>Low Vowel Density (+0.8):</strong> Single-vowel words stretch standard five-vowel openers thin.</li>
            <li><strong>Uncommon Consonants (+0.5 per rare letter):</strong> Presence of <code>J</code>, <code>Q</code>, <code>X</code>, <code>Z</code>, <code>K</code>, <code>V</code>, or <code>W</code> raises search uncertainty.</li>
            <li><strong>Current Rating ({{TODAY_DATE}}):</strong> Rated <strong>{{TODAY_DIFFICULTY}}</strong> inside the <strong>{{TODAY_CATEGORY}}</strong> group.</li>
          </ul>
        `,
      },
      {
        heading: 'Reviewing Missed Rounds to Sharpen Future Solves',
        html: `
          <p>Whenever a puzzle catches you out in row six, pause before moving on: check whether a shared four-letter stem (like <code>_OUND</code> or <code>_AKER</code>) cost multiple wasted guesses. Practicing trap separation strategies in our <a href="/wordle/strategies/" class="text-emerald-700 font-semibold underline">Wordle Strategy Guide</a> helps convert risky 50/50 turns into deterministic four-turn wins.</p>
          <p>Looking for an earlier date? Check <a href="/wordle/yesterday/" class="text-emerald-700 font-semibold underline">yesterday’s solution</a> or search dozens of completed puzzles in the <a href="/wordle/archive/" class="text-emerald-700 font-semibold underline">Wordle Archive</a>.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Is the solution hidden to avoid accidental reading?',
        answer:
          'Yes. While search metadata describes today’s category and difficulty context, the five-letter word card stays masked until you click Reveal Answer.',
      },
      {
        question: 'Why does ZixTool publish an algorithmic difficulty rating?',
        answer:
          'Counting unique letters, vowel scarcity, and rare consonants gives players an objective benchmark explaining why certain everyday words take more guesses.',
      },
      {
        question: 'Can I still play today’s board if I checked hints first?',
        answer:
          'Yes, head back to the Wordle Daily Board and play any remaining turns locally—your device remembers your current grid state automatically.',
      },
    ],
    relatedLinks: [
      { label: '5 Progressive Hints', href: '/wordle/hint/', note: 'Check step-by-step clues instead of full spoilers' },
      { label: 'Yesterday’s Answer', href: '/wordle/yesterday/', note: 'Recap puzzle #{{YESTERDAY_NUM}} ({{YESTERDAY_DATE}})' },
      { label: 'Wordle Archive', href: '/wordle/archive/', note: 'Search past solutions by date & difficulty' },
      { label: 'Play Unlimited Mode', href: '/wordle/', note: 'Practice fresh 5-letter rounds back to back' },
      { label: 'Character Counter', href: '/character-counter/', note: 'Inspect text lengths and frequencies' },
    ],
  },

  yesterday: {
    lang: 'en',
    routeKey: 'yesterday',
    type: 'article',
    widgetMode: 'yesterday',
    focusKeyword: "yesterday's wordle",
    title: "Yesterday's Wordle Answer — Puzzle #{{YESTERDAY_NUM}}",
    description:
      "Missed yesterday's Wordle (#{{YESTERDAY_NUM}} on {{YESTERDAY_DATE}})? See the confirmed word ({{YESTERDAY_WORD}}), dictionary meaning, sample sentence, and difficulty.",
    h1: "Yesterday's Wordle Answer — #{{YESTERDAY_NUM}} ({{YESTERDAY_DATE}})",
    intro:
      "Catch up on yesterday's Wordle (#{{YESTERDAY_NUM}} for {{YESTERDAY_DATE}}). Below is the verified solution, dictionary meaning, context sentence, and why solvers found it easy or tricky.",
    breadcrumbCurrent: 'Yesterday',
    disclaimer: EN_DISCLAIMER,
    languageLabel: 'Language',
    sections: [
      {
        heading: 'Yesterday’s Solution Recap: {{YESTERDAY_WORD}}',
        html: `
          <div class="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 sm:p-5 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase tracking-wider text-emerald-800">Completed UTC Puzzle #{{YESTERDAY_NUM}}</span>
              <span class="text-xs font-mono text-emerald-700">{{YESTERDAY_DATE}}</span>
            </div>
            <p class="text-2xl sm:text-3xl font-black tracking-[0.2em] text-slate-900 font-mono">{{YESTERDAY_WORD}}</p>
            <p class="text-sm text-slate-800"><strong>Meaning:</strong> {{YESTERDAY_DEF}}</p>
            <p class="text-sm text-slate-700 italic">“{{YESTERDAY_EXAMPLE}}”</p>
          </div>
          <p>Because {{YESTERDAY_DATE}} has already rolled past 00:00 UTC, yesterday’s word is shown openly for quick post-game review. Notice how letter variety and vowel spacing affected mid-game eliminations—patterns like these repeat often across five-letter vocabularies.</p>
        `,
      },
      {
        heading: 'Compare Yesterday With Today’s Challenge',
        html: `
          <p>Ready for a clean slate? Launch <a href="/wordle/today/" class="text-emerald-700 font-semibold underline">today’s puzzle #{{PUZZLE_NUM}}</a> directly, grab gentle <a href="/wordle/hint/" class="text-emerald-700 font-semibold underline">step-by-step clues</a>, or filter tricky remaining words inside our <a href="/wordle/solver/" class="text-emerald-700 font-semibold underline">five-letter solver</a>.</p>
          <p>Want to go further back than {{YESTERDAY_DATE}}? Browse the complete timeline inside the <a href="/wordle/archive/" class="text-emerald-700 font-semibold underline">Wordle Archive</a>.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Why is yesterday’s Wordle visible right away while today’s is hidden?',
        answer:
          'Players checking yesterday’s puzzle usually missed a day or want instant recap clarity, whereas today’s edition protects active streaks behind spoiler toggles.',
      },
      {
        question: 'Can I still raise my streak after missing a day?',
        answer:
          'Daily streaks count consecutive UTC days completed, though you can jump right back into today’s puzzle or hone accuracy inside Unlimited Practice anytime.',
      },
      {
        question: 'Does the Wordle archive keep every completed day?',
        answer:
          'Yes. Every completed UTC calendar date remains searchable by puzzle number, keyword, category, and difficulty level.',
      },
    ],
    relatedLinks: [
      { label: "Play Today's Wordle", href: '/wordle/today/', note: 'Start fresh on puzzle #{{PUZZLE_NUM}}' },
      { label: 'Wordle Archive', href: '/wordle/archive/', note: 'Browse earlier completed UTC answers' },
      { label: 'Today’s Hints', href: '/wordle/hint/', note: 'Controlled 5-step clues for today' },
      { label: 'Wordle Strategies', href: '/wordle/strategies/', note: 'Master vowel placement & double letters' },
      { label: 'Word Counter Tool', href: '/word-counter/', note: 'Analyze text frequency and word length' },
    ],
  },

  solver: {
    lang: 'en',
    routeKey: 'solver',
    type: 'website',
    widgetMode: 'solver',
    focusKeyword: 'wordle solver',
    title: 'Wordle Solver — Filter 5-Letter Words Fast',
    description:
      'Use ZixTool’s interactive Wordle solver online. Enter green positions, yellow exclusions, and gray letters to rank possible 5-letter words across 7 languages.',
    h1: 'Wordle Solver — Smart 5-Letter Word Finder & Next-Guess Ranker',
    intro:
      'Enter confirmed green slots, yellow letters with column exclusions, and eliminated gray letters to shortlist valid five-letter candidates plus top information-gaining probe words.',
    breadcrumbCurrent: 'Solver',
    disclaimer: EN_DISCLAIMER,
    languageLabel: 'Language',
    sections: [
      {
        heading: 'How Our Positional Ranking Algorithm Works',
        html: `
          <p>Instead of dumping an unranked alphabetical list, our browser-side Wordle solver scores every remaining five-letter match using two complementary signals:</p>
          <ul class="list-disc pl-5 space-y-2 text-slate-700">
            <li><strong>Character Frequency Weighting:</strong> Prefers words containing common positional letters such as <code>E</code>, <code>A</code>, <code>R</code>, <code>T</code>, <code>O</code>, <code>S</code>, <code>I</code>, and <code>N</code>.</li>
            <li><strong>Unique-Letter Coverage Bonus:</strong> Rewards five distinct letters over duplicates early on so every candidate turn rules out as many competing possibilities as possible.</li>
            <li><strong>Recommended Probes:</strong> When five or more valid options remain, the solver surfaces non-duplicate eliminator words from the dictionary designed to split remaining candidates cleanly.</li>
          </ul>
        `,
      },
      {
        heading: 'Using Column-Specific Yellow Exclusions',
        html: `
          <p>Simple five-letter finders often ignore where yellow tiles appeared. On our solver grid, clicking the position toggles (<code>1–5</code>) under any yellow letter prevents words that repeat that letter in a previously disproven column—cutting dead candidates in half immediately.</p>
          <p>You can also swap dictionary languages inside the solver header to analyze French, Spanish, German, Portuguese, Italian, or Dutch five-letter puzzles seamlessly.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Why does the solver suggest a word that excludes my known green letters?',
        answer:
          'When several rhymes remain (for example LIGHT, NIGHT, MIGHT, SIGHT, TIGHT), guessing an eliminator probe packed with L, N, M, S, and T solves row four in one move instead of gambling.',
      },
      {
        question: 'Does the Wordle solver run completely in my browser?',
        answer:
          'Yes. Once the selected language dictionary loads, all filtering and positional ranking run instantaneously on your device with zero server latency.',
      },
      {
        question: 'Can I filter by wildcards or minimum vowel counts?',
        answer:
          'Yes. Combine standard green boxes with the pattern field (like ?A?ER) or minimum vowel filter to explore specialized endings quickly.',
      },
    ],
    relatedLinks: [
      { label: 'Play Wordle Online', href: '/wordle/', note: 'Test solver recommendations in Unlimited mode' },
      { label: 'Wordle Strategies', href: '/wordle/strategies/', note: 'Learn why eliminator probes beat lucky guesses' },
      { label: 'French Solver (FR)', href: '/wordle/fr/solveur/', note: 'Solveur français dédié aux mots de 5 lettres' },
      { label: 'Spanish Solver (ES)', href: '/wordle/es/solucionador/', note: 'Buscador en español de palabras de 5 letras' },
      { label: 'How to Play Guide', href: '/wordle/how-to-play/', note: 'Review green/yellow/gray tile logic' },
    ],
  },

  archive: {
    lang: 'en',
    routeKey: 'archive',
    type: 'website',
    widgetMode: 'archive',
    focusKeyword: 'wordle archive',
    title: 'Wordle Archive — Searchable Past Daily Answers',
    description:
      'Browse the complete ZixTool Wordle archive by date, puzzle number, category, or difficulty rating. Spoilers stay masked until you click each row.',
    h1: 'Wordle Archive — Completed Daily Puzzles & Difficulty Index',
    intro:
      'Search every completed puzzle inside our Wordle archive by date, edition number, category, or algorithmic difficulty tier. Answers remain hidden row by row until clicked.',
    breadcrumbCurrent: 'Archive',
    disclaimer: EN_DISCLAIMER,
    languageLabel: 'Language',
    sections: [
      {
        heading: 'Studying Historical Word Patterns Without Spoilers',
        html: `
          <p>Scanning past puzzle distributions reveals valuable habits: noticing how frequently words carry two vowels, end in common clusters like <code>-ER</code> or <code>-LE</code>, or use repeated letters sharpens your intuition for active rounds.</p>
          <p>Every entry in this Wordle archive excludes future dates strictly at build and request time—only completed puzzles on or before {{YESTERDAY_DATE}} (plus today’s gated spoiler elsewhere) appear here.</p>
        `,
      },
      {
        heading: 'How to Use Archive Filters Effectively',
        html: `
          <p>Filter by difficulty tier (<code>Easy</code>, <code>Moderate</code>, <code>Challenging</code>, or <code>Expert</code>) to examine what turns an ordinary five-letter word into a streak breaker, then jump into <a href="/wordle/" class="text-emerald-700 font-semibold underline">Unlimited Mode</a> to drill similar letter shapes.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Are future Wordle puzzles ever listed in the archive?',
        answer:
          'No. The archive enforces a strict UTC date ceiling and never pre-publishes upcoming answers in static HTML or API responses.',
      },
      {
        question: 'How far back does the ZixTool archive go?',
        answer:
          'The archive starts from our platform epoch (2026-10-01) and appends one newly completed daily puzzle every UTC day.',
      },
      {
        question: 'Can I search the archive by theme or puzzle number?',
        answer:
          'Yes. Type any YYYY-MM-DD date, puzzle number, topic keyword, or letter clue into the search bar to filter matching rows instantaneously.',
      },
    ],
    relatedLinks: [
      { label: "Yesterday's Answer", href: '/wordle/yesterday/', note: 'Detailed breakdown for #{{YESTERDAY_NUM}}' },
      { label: "Today's Answer", href: '/wordle/answer/', note: 'Reveal today’s solution & meaning' },
      { label: 'Wordle Solver', href: '/wordle/solver/', note: 'Check remaining words for any pattern' },
      { label: 'Wordle Strategies', href: '/wordle/strategies/', note: 'Analyze starter words & traps' },
      { label: 'ZixTool Text Tools', href: '/tools/#text', note: 'Explore more browser text utilities' },
    ],
  },

  howToPlay: {
    lang: 'en',
    routeKey: 'howToPlay',
    type: 'article',
    widgetMode: 'guide-play',
    focusKeyword: 'how to play wordle',
    title: 'How to Play Wordle — Rules, Tiles & Duplicate Letters',
    description:
      'Learn how to play Wordle in 2 minutes. Clear visual examples of green, yellow, and gray tiles, duplicate-letter rules, and Hard Mode mechanics.',
    h1: 'How to Play Wordle — Complete Beginner Rules & Tile Guide',
    intro:
      'Learning how to play Wordle takes under two minutes. Understand exact green, yellow, and gray evaluation—especially tricky repeated-letter cases—before launching your first daily grid.',
    breadcrumbCurrent: 'How to Play',
    disclaimer: EN_DISCLAIMER,
    languageLabel: 'Language',
    showDiagram: true,
    diagramCaption:
      'Step-by-step Wordle feedback logic from valid dictionary guess submission to row color evaluation.',
    sections: [
      {
        heading: 'Core Rules of the Six-Row Grid',
        html: `
          <ol class="list-decimal pl-5 space-y-2 text-slate-700">
            <li><strong>Guess a real 5-letter word:</strong> Each row requires a valid English five-letter dictionary entry; random letter strings are rejected cleanly without costing a turn.</li>
            <li><strong>Inspect tile colors immediately:</strong> Press <strong>Enter</strong> to lock your guess. Tiles flip green (right spot), yellow (wrong spot), or gray (not present).</li>
            <li><strong>Narrow the answer inside 6 turns:</strong> Combine clues row over row until all five tiles turn emerald green.</li>
          </ol>
        `,
      },
      {
        heading: 'The Repeated-Letter Rule That Confuses Beginners',
        html: `
          <p>Suppose the hidden answer is <code>CRANE</code> and you guess <code>APPLE</code>. Notice the two <code>P</code> tiles—since the target has zero <code>P</code>s, both stay gray. Now suppose the answer is <code>LEVEL</code> and you guess <code>LLAMA</code>: the first <code>L</code> turns <strong>green</strong>, while the second <code>L</code> turns <strong>yellow</strong> because a second <code>L</code> also sits later inside <code>LEVEL</code>.</p>
          <p>Conversely, if the hidden word only holds one <code>E</code> (say <code>TRACE</code>) and you guess <code>SLEEP</code>, the first <code>E</code> shows <strong>yellow</strong> and the second turns <strong>gray</strong>—telling you immediately that no second <code>E</code> exists anywhere in the answer.</p>
        `,
      },
      {
        heading: 'Standard Mode vs. Hard Mode Explained',
        html: `
          <p>In <strong>Standard Mode</strong>, you can enter any five-letter dictionary word on later rows—useful when testing multiple consonants at once. In <strong>Hard Mode</strong> (available in ZixTool settings), any revealed green letter must remain locked in that exact slot and every revealed yellow letter must appear somewhere in subsequent guesses.</p>
          <p>Ready to apply what you learned? Open the <a href="/wordle/" class="text-emerald-700 font-semibold underline">live Wordle board</a> or study opening efficiency in our <a href="/wordle/strategies/" class="text-emerald-700 font-semibold underline">Strategy Handbook</a>.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Can Wordle answers include plural words ending in S?',
        answer:
          'Standard daily Wordle solutions exclude simple four-letter plurals ending in -S (such as BOOKS or TREES), though words naturally ending in S like CLASS, FOCUS, or ABYSS can appear.',
      },
      {
        question: 'What happens if I enter a word not in the dictionary?',
        answer:
          'The row shakes gently with a notice and lets you backspace cleanly—invalid words never consume one of your six attempts.',
      },
      {
        question: 'Should beginners enable Hard Mode right away?',
        answer:
          'Start in Standard Mode for your first dozen games so you can practice elimination probe turns freely, then toggle Hard Mode once four-guess solves feel comfortable.',
      },
    ],
    relatedLinks: [
      { label: 'Play Wordle Now', href: '/wordle/', note: 'Practice in Daily UTC or Unlimited mode' },
      { label: 'Wordle Strategies', href: '/wordle/strategies/', note: 'Best starters and rhyming trap tactics' },
      { label: 'Today’s Hints', href: '/wordle/hint/', note: 'Progressive nudges if you get stuck' },
      { label: 'Interactive Solver', href: '/wordle/solver/', note: 'Verify valid remaining dictionary words' },
      { label: 'French Rules (FR)', href: '/wordle/fr/comment-jouer/', note: 'Guide des règles en français' },
    ],
  },

  strategies: {
    lang: 'en',
    routeKey: 'strategies',
    type: 'article',
    widgetMode: 'guide-strategy',
    focusKeyword: 'wordle strategies',
    title: 'Wordle Strategies & Best Starting Words Guide',
    description:
      'Proven Wordle strategies: compare high-coverage starting words, learn 2-turn vowel sweeps, and break rhyming trap families without sacrificing streaks.',
    h1: 'Wordle Strategies — Best Openers, Two-Word Sweeps & Trap Avoidance',
    intro:
      'Proven Wordle strategies rely less on lucky vocabulary and more on information coverage, complementary second guesses, and recognizing rhyme traps early.',
    breadcrumbCurrent: 'Strategies',
    disclaimer: EN_DISCLAIMER,
    languageLabel: 'Language',
    showDiagram: true,
    diagramCaption:
      'Optimal deduction workflow: maximize distinct letter coverage across rows 1–2 before committing to narrow pattern guesses.',
    sections: [
      {
        heading: 'Comparing Top Starting Words by Role',
        html: `
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-sm border border-slate-200 rounded-lg">
              <thead>
                <tr class="bg-slate-50 border-b border-slate-200">
                  <th class="p-3 font-semibold text-slate-900">Starter</th>
                  <th class="p-3 font-semibold text-slate-900">Vowels Tested</th>
                  <th class="p-3 font-semibold text-slate-900">Consonants Tested</th>
                  <th class="p-3 font-semibold text-slate-900">Best Strategic Use</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                <tr>
                  <td class="p-3 font-mono font-bold text-slate-900">SLATE</td>
                  <td class="p-3 text-slate-700">A, E</td>
                  <td class="p-3 text-slate-700">S, L, T</td>
                  <td class="p-3 text-slate-700">Balanced overall opener positioning common endings</td>
                </tr>
                <tr>
                  <td class="p-3 font-mono font-bold text-slate-900">CRANE</td>
                  <td class="p-3 text-slate-700">A, E</td>
                  <td class="p-3 text-slate-700">C, R, N</td>
                  <td class="p-3 text-slate-700">Ideal pairing with consonant-rich second guesses</td>
                </tr>
                <tr>
                  <td class="p-3 font-mono font-bold text-slate-900">AUDIO</td>
                  <td class="p-3 text-slate-700">A, U, I, O</td>
                  <td class="p-3 text-slate-700">D</td>
                  <td class="p-3 text-slate-700">Rapid vowel mapping for quick visual thinkers</td>
                </tr>
                <tr>
                  <td class="p-3 font-mono font-bold text-slate-900">STERN</td>
                  <td class="p-3 text-slate-700">E</td>
                  <td class="p-3 text-slate-700">S, T, R, N</td>
                  <td class="p-3 text-slate-700">Strong consonant cluster probe before vowel sweeps</td>
                </tr>
              </tbody>
            </table>
          </div>
        `,
      },
      {
        heading: 'The 10-Letter Two-Turn Opening System',
        html: `
          <p>After entering an opener like <code>CRANE</code>, avoid reusing any letter on turn two if zero or one match hit. Pairing <code>CRANE</code> with <code>SLOTH</code> or <code>DUMPY</code> tests <strong>ten distinct letters</strong> by row two, uncovering nearly half the alphabet before making your first directional solve on row three.</p>
          <p>Test pairings live in <a href="/wordle/solver/" class="text-emerald-700 font-semibold underline">our Wordle solver</a> to watch how quickly ten unique tested letters collapse 150+ dictionary words down to under five candidates.</p>
        `,
      },
      {
        heading: 'Breaking Dangerous Rhyming Trap Families',
        html: `
          <p>Patterns such as <code>_IGHT</code> (FIGHT, LIGHT, MIGHT, NIGHT, RIGHT, SIGHT, TIGHT) or <code>_OUND</code> (BOUND, FOUND, HOUND, MOUND, POUND, ROUND, SOUND, WOUND) ruin more streaks than rare words. Never spend guesses one consonant at a time! If you land four green letters on row three with four rhymes still alive, sacrifice row four with a burner word packing three or four suspect leading letters (like <code>FLIMS</code> or <code>PLUMB</code>) to guarantee a win on row five.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Is ADIEU actually better than CRANE or SLATE?',
        answer:
          'ADIEU maps four vowels fast, which helps beginners spot word shapes, while CRANE and SLATE provide stronger average turns because English consonants narrow down fewer unique candidates per clue.',
      },
      {
        question: 'When should I suspect a double letter in the solution?',
        answer:
          'Once common consonants go gray and fewer than three distinct remaining letters satisfy the vowels found, check classic double consonants (LL, SS, TT, PP) and double vowels (EE, OO).',
      },
      {
        question: 'Where can I drill opening pairs safely?',
        answer:
          'Use ZixTool Unlimited Mode to run back-to-back two-word openings without touching your daily streak.',
      },
    ],
    relatedLinks: [
      { label: 'Test in Unlimited Wordle', href: '/wordle/', note: 'Practice 2-word openers risk-free' },
      { label: 'Smart Solver Tool', href: '/wordle/solver/', note: 'Compare probe word rankings dynamically' },
      { label: "Today's Wordle Puzzle", href: '/wordle/today/', note: 'Apply your strategy on puzzle #{{PUZZLE_NUM}}' },
      { label: 'How to Play Wordle', href: '/wordle/how-to-play/', note: 'Review tile evaluation fundamentals' },
      { label: 'Past Word Archive', href: '/wordle/archive/', note: 'Study real double-letter puzzle history' },
    ],
  },
};
