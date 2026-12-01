import { isProPlan } from '@/lib/entitlements';
import type { PlanTier } from '@/types/curriculum';
import type {
  CambridgeLevel,
  CambridgeLevelMeta,
  CambridgeSpeakingTask,
  CambridgeWritingTask,
  DiagnosticQuestion,
  UseOfEnglishItem,
} from '@/types/cambridge';

export const CAMBRIDGE_LEVELS: Record<CambridgeLevel, CambridgeLevelMeta> = {
  A2: {
    level: 'A2',
    examName: 'A2 Key (KET)',
    shortName: 'A2 Key',
    scaleRange: '120–139',
    passScore: 120,
    minScale: 100,
    maxScale: 150,
    tagline: 'Build everyday confidence for travel, work basics, and clear written emails.',
    writingWordRange: '25–45 words',
  },
  B1: {
    level: 'B1',
    examName: 'B1 Preliminary (PET)',
    shortName: 'B1 Preliminary',
    scaleRange: '140–159',
    passScore: 140,
    minScale: 120,
    maxScale: 170,
    tagline: 'Handle everyday work, study, and travel discussions with independent fluency.',
    writingWordRange: '90–110 words',
  },
  B2: {
    level: 'B2',
    examName: 'B2 First (FCE)',
    shortName: 'B2 First',
    scaleRange: '160–179',
    passScore: 160,
    minScale: 140,
    maxScale: 190,
    tagline: 'The gold-standard international certification for Czech maturita, universities, and global roles.',
    writingWordRange: '140–190 words',
  },
  C1: {
    level: 'C1',
    examName: 'C1 Advanced (CAE)',
    shortName: 'C1 Advanced',
    scaleRange: '180–199',
    passScore: 180,
    minScale: 160,
    maxScale: 210,
    tagline: 'Prove near-native precision for top universities, international management, and academic writing.',
    writingWordRange: '220–260 words',
  },
};

const RAW_USE_OF_ENGLISH: UseOfEnglishItem[] = [
  /* ===================== A2 KEY (KET) ===================== */
  {
    id: 'uoe_a2_1',
    level: 'A2',
    type: 'cloze',
    prompt: 'Choose the best word to complete the sentence:',
    sentence: 'I am looking ____ to seeing you in Prague next weekend.',
    options: ['forward', 'ahead', 'after', 'into'],
    acceptedAnswers: ['forward'],
    explanation: '"Look forward to + -ing" is a fixed expression tested frequently at A2 Key.',
    czechTrap: 'Czech learners often write "look forward to see"—always follow "to" with an -ing verb here.',
  },
  {
    id: 'uoe_a2_2',
    level: 'A2',
    type: 'cloze',
    prompt: 'Choose the correct verb collocation:',
    sentence: 'Could you ____ me a favour and check this train timetable?',
    options: ['do', 'make', 'give', 'take'],
    acceptedAnswers: ['do'],
    explanation: 'In English we always "do someone a favour", never "make a favour".',
    czechTrap: 'Literal Czech translation "udělat laskavost" triggers "make" instead of "do".',
  },
  {
    id: 'uoe_a2_3',
    level: 'A2',
    type: 'word-formation',
    prompt: 'Type the correct form of the word in brackets:',
    sentence: 'The hotel staff were very ____ (HELP) when we lost our luggage.',
    keyword: 'HELP',
    acceptedAnswers: ['helpful'],
    explanation: 'Adjective form of HELP describing supportive people is "helpful".',
    czechTrap: 'Don\'t confuse "helpful" (nápomocný) with "helpless" (bezmocný).',
  },
  {
    id: 'uoe_a2_4',
    level: 'A2',
    type: 'transformation',
    prompt: 'Complete the second sentence using 1–3 words including the keyword:',
    sentence: 'This café is cheaper than the one near the station. → The café near the station is ____ this one.',
    keyword: 'EXPENSIVE',
    acceptedAnswers: ['more expensive than'],
    explanation: 'Long adjectives (3+ syllables) form comparatives with "more ... than".',
    czechTrap: 'Never write "expensiver" or forget "than" (avoid using "then").',
  },
  {
    id: 'uoe_a2_5',
    level: 'A2',
    type: 'cloze',
    prompt: 'Choose the right preposition:',
    sentence: 'She has lived in Brno ____ 2021.',
    options: ['since', 'for', 'from', 'during'],
    acceptedAnswers: ['since'],
    explanation: 'Use "since" with a starting point in time (2021) and "for" with a duration (five years).',
    czechTrap: 'Czech "od roku 2021" leads learners to wrongly choose "from 2021" with Present Perfect.',
  },

  /* ===================== B1 PRELIMINARY (PET) ===================== */
  {
    id: 'uoe_b1_1',
    level: 'B1',
    type: 'cloze',
    prompt: 'Choose the correct word to complete the sentence:',
    sentence: 'They had to ____ the outdoor concert because of the heavy storm.',
    options: ['call off', 'turn down', 'put away', 'break up'],
    acceptedAnswers: ['call off'],
    explanation: '"Call off" means to cancel an event; "put off" means to postpone it.',
    czechTrap: 'Remember the difference: "put off" = odložit, "call off" = úplně zrušit.',
  },
  {
    id: 'uoe_b1_2',
    level: 'B1',
    type: 'transformation',
    prompt: 'Complete the second sentence using 2–4 words including the keyword:',
    sentence: 'It isn\'t necessary for you to bring a laptop to the workshop. → You ____ bring a laptop to the workshop.',
    keyword: 'HAVE',
    acceptedAnswers: ["don't have to", 'do not have to'],
    explanation: '"Don\'t have to" expresses lack of necessity; "mustn\'t" means prohibition!',
    czechTrap: 'Classic Czech trap: "nemusíš" = "you don\'t have to" (NOT "you mustn\'t" = nesmíš!).',
  },
  {
    id: 'uoe_b1_3',
    level: 'B1',
    type: 'word-formation',
    prompt: 'Type the correct form of the word in brackets:',
    sentence: 'Learning a second language gives you a huge ____ (ADVANTAGEOUS) when applying abroad.',
    keyword: 'ADVANTAGEOUS',
    acceptedAnswers: ['advantage'],
    explanation: 'After "a huge", we need the singular countable noun "advantage".',
    czechTrap: 'Watch spelling—avoid doubling the "g" or writing "advantidge".',
  },
  {
    id: 'uoe_b1_4',
    level: 'B1',
    type: 'cloze',
    prompt: 'Choose the correct grammar structure:',
    sentence: 'If I ____ more free time this semester, I would join the debate club.',
    options: ['had', 'have', 'would have', 'will have'],
    acceptedAnswers: ['had'],
    explanation: 'Second Conditional uses Past Simple in the "if" clause and "would + base verb" in the main clause.',
    czechTrap: 'Czech "kdybych měl" tempts learners to write "If I would have"—never put "would" inside the "if" clause!',
  },
  {
    id: 'uoe_b1_5',
    level: 'B1',
    type: 'transformation',
    prompt: 'Complete the second sentence using 2–4 words including the keyword:',
    sentence: 'The last time I visited Vienna was three years ago. → I ____ Vienna for three years.',
    keyword: 'BEEN',
    acceptedAnswers: ["haven't been to", 'have not been to'],
    explanation: 'Use Present Perfect negative + "for" to express how long since the last visit.',
    czechTrap: 'Avoid saying "I was not in Vienna for three years" (Past Simple instead of Present Perfect).',
  },

  /* ===================== B2 FIRST (FCE) ===================== */
  {
    id: 'uoe_b2_1',
    level: 'B2',
    type: 'transformation',
    prompt: 'Key Word Transformation (use 2–5 words, DO NOT change the keyword):',
    sentence: 'I regret not applying for the internship in London. → I wish ____ for the internship in London.',
    keyword: 'APPLIED',
    acceptedAnswers: ['i had applied', "i'd applied"],
    explanation: '"Wish + Past Perfect" expresses regret about a past decision (worth 2 full FCE marks!).',
    czechTrap: 'Czech learners often use Past Simple ("I wish I applied") instead of Past Perfect for past regrets.',
  },
  {
    id: 'uoe_b2_2',
    level: 'B2',
    type: 'word-formation',
    prompt: 'B2 First Part 3 — Word Formation:',
    sentence: 'Despite initial ____ (RELUCTANT), the committee approved the remote-work policy.',
    keyword: 'RELUCTANT',
    acceptedAnswers: ['reluctance'],
    explanation: 'After the adjective "initial", we require the abstract noun "reluctance".',
    czechTrap: 'Notice the -ance ending (reluctance, significance, tolerance) vs -ence (confidence, independence).',
  },
  {
    id: 'uoe_b2_3',
    level: 'B2',
    type: 'cloze',
    prompt: 'B2 First Part 1 — Multiple-Choice Cloze:',
    sentence: 'The start-up managed to ____ a breakthrough in battery recycling after two years of testing.',
    options: ['make', 'do', 'reach', 'build'],
    acceptedAnswers: ['make'],
    explanation: '"Make a breakthrough" is a high-frequency B2/C1 collocation.',
    czechTrap: 'Remember fixed verb pairs: "make a breakthrough / make progress" vs "do research".',
  },
  {
    id: 'uoe_b2_4',
    level: 'B2',
    type: 'transformation',
    prompt: 'Key Word Transformation (use 2–5 words, DO NOT change the keyword):',
    sentence: 'People say that the company is planning to open a Prague hub. → The company ____ to open a Prague hub.',
    keyword: 'SAID',
    acceptedAnswers: ['is said to be planning'],
    explanation: 'Passive reporting structure: Subject + is said + to be + -ing (classic B2 First Part 4 test item).',
    czechTrap: 'Do not write "It is said that the company..." when the sentence starts with "The company".',
  },
  {
    id: 'uoe_b2_5',
    level: 'B2',
    type: 'word-formation',
    prompt: 'B2 First Part 3 — Word Formation:',
    sentence: 'Heavy snow made the mountain road completely ____ (PASS) for two days.',
    keyword: 'PASS',
    acceptedAnswers: ['impassable'],
    explanation: 'Negative prefix im- + pass + -able = "impassable" (neprůjezdná).',
    czechTrap: 'Check context for negative prefixes (un-, in-, im-, dis-)—B2 First always includes at least 2 negatives!',
  },

  /* ===================== C1 ADVANCED (CAE) ===================== */
  {
    id: 'uoe_c1_1',
    level: 'C1',
    type: 'transformation',
    prompt: 'C1 Advanced Part 4 — Key Word Transformation (use 3–6 words):',
    sentence: 'We had no sooner launched the campaign than competitors slashed prices. → No sooner ____ than competitors slashed prices.',
    keyword: 'LAUNCHED',
    acceptedAnswers: ['had we launched the campaign'],
    explanation: 'Negative adverbial inversion: "No sooner + had + subject + past participle + than".',
    czechTrap: 'Inversion is a signature C1 Advanced marker—never keep normal word order ("No sooner we had launched").',
  },
  {
    id: 'uoe_c1_2',
    level: 'C1',
    type: 'word-formation',
    prompt: 'C1 Advanced Part 3 — Word Formation:',
    sentence: 'The report highlighted several ____ (CONSIST) in the supplier\'s emissions data.',
    keyword: 'CONSIST',
    acceptedAnswers: ['inconsistencies'],
    explanation: 'Plural negative noun required after "several": in- + consist + -encies = "inconsistencies".',
    czechTrap: 'Always check both negativity (in-) AND plural agreement ("several" → -ies) in C1 Part 3.',
  },
  {
    id: 'uoe_c1_3',
    level: 'C1',
    type: 'cloze',
    prompt: 'C1 Advanced Part 1 — Lexical Precision:',
    sentence: 'The new legislation will have far-reaching ____ for cross-border e-commerce platforms.',
    options: ['ramifications', 'outcomes', 'reactions', 'settlements'],
    acceptedAnswers: ['ramifications'],
    explanation: '"Far-reaching ramifications" is a classic C1 academic and business collocation.',
    czechTrap: 'Choose the word that collocates tightly with "far-reaching" ("ramifications" or "implications").',
  },
  {
    id: 'uoe_c1_4',
    level: 'C1',
    type: 'transformation',
    prompt: 'C1 Advanced Part 4 — Key Word Transformation (use 3–6 words):',
    sentence: 'Under no circumstances should confidential client data be shared externally. → On ____ confidential client data be shared externally.',
    keyword: 'ACCOUNT',
    acceptedAnswers: ['no account should', 'no account must'],
    explanation: '"On no account + modal + subject + verb" is a top-band C1 inversion phrase.',
    czechTrap: 'Remember the exact preposition is "ON no account" (not "in" or "under").',
  },
  {
    id: 'uoe_c1_5',
    level: 'C1',
    type: 'word-formation',
    prompt: 'C1 Advanced Part 3 — Word Formation:',
    sentence: 'Her speech was ____ (DOUBT) the most persuasive presentation of the summit.',
    keyword: 'DOUBT',
    acceptedAnswers: ['undoubtedly'],
    explanation: 'Adverb modifying the superlative phrase: un- + doubt + -ed + -ly = "undoubtedly".',
    czechTrap: 'Watch spelling: keep the silent "b" in "undoubtedly".',
  },
];

const RAW_WRITING_TASKS: CambridgeWritingTask[] = [
  {
    id: 'wr_a2_1',
    level: 'A2',
    taskType: 'Email (Part 6)',
    title: 'Invite a friend to a weekend trip',
    prompt: 'You want to visit a new museum in your city on Saturday with your English-speaking friend Alex. Write an email to Alex.',
    bulletPoints: [
      'Invite Alex to come with you on Saturday',
      'Say what you can see at the museum',
      'Suggest where and when to meet',
    ],
    minWords: 25,
    maxWords: 55,
  },
  {
    id: 'wr_a2_2',
    level: 'A2',
    taskType: 'Short Story (Part 7)',
    title: 'A surprise train journey',
    prompt: 'Write a short story about a train journey where something unexpected happened and ended happily.',
    bulletPoints: [
      'Describe where you were travelling',
      'Explain the unexpected problem',
      'Say how the trip ended well',
    ],
    minWords: 35,
    maxWords: 70,
  },
  {
    id: 'wr_b1_1',
    level: 'B1',
    taskType: 'Email (Part 1)',
    title: 'Reply to your friend about a language course',
    prompt: 'Your friend Sam wants to take an intensive English course during the summer and asked for your advice. Write an email replying to Sam.',
    bulletPoints: [
      'Say why you think an intensive course is a good idea',
      'Recommend how Sam can practice speaking outside class',
      'Ask Sam about their dates and offer to meet afterwards',
    ],
    minWords: 90,
    maxWords: 120,
  },
  {
    id: 'wr_b1_2',
    level: 'B1',
    taskType: 'Article (Part 2)',
    title: 'Working from home vs. working in an office',
    prompt: 'You see an announcement on an international student website asking for articles titled "Where do people work best?" Write your article.',
    bulletPoints: [
      'Compare working at home and in an office',
      'Explain which environment helps you concentrate best and why',
      'Give one practical tip for staying productive',
    ],
    minWords: 90,
    maxWords: 120,
  },
  {
    id: 'wr_b2_1',
    level: 'B2',
    taskType: 'Essay (Part 1 — Compulsory)',
    title: 'Should companies switch to a four-day working week?',
    prompt: 'In your English class you have been talking about modern work-life balance. Now your teacher has asked you to write an essay answering: "Should companies adopt a four-day working week?"',
    bulletPoints: [
      'Discuss employee productivity and wellbeing',
      'Discuss impact on customer service and costs',
      'Include your own third idea and reach a clear conclusion',
    ],
    minWords: 140,
    maxWords: 190,
  },
  {
    id: 'wr_b2_2',
    level: 'B2',
    taskType: 'Report (Part 2)',
    title: 'Improving sustainability at your workplace or university',
    prompt: 'Your director has asked you to write a report suggesting practical ways your organisation can reduce energy waste and single-use plastics over the next year.',
    bulletPoints: [
      'Use clear headings (Introduction, Current Issues, Recommendations)',
      'Propose two realistic initiatives with benefits',
      'End with a concise recommendation for management',
    ],
    minWords: 140,
    maxWords: 190,
  },
  {
    id: 'wr_c1_1',
    level: 'C1',
    taskType: 'Essay (Part 1 — Compulsory)',
    title: 'Which factor matters most in preparing young adults for the AI economy?',
    prompt: 'You attended a panel discussion on preparing graduates for an AI-driven job market. Write an essay discussing TWO of the following areas and evaluating which is most critical: (1) University curriculum reform, (2) Employer-funded reskilling, (3) Critical thinking & communication skills.',
    bulletPoints: [
      'Evaluate two areas in depth with formal C1 academic register',
      'Use complex cohesion, hedging, and inversion where natural',
      'Clearly justify which factor is ultimately more decisive',
    ],
    minWords: 220,
    maxWords: 260,
  },
  {
    id: 'wr_c1_2',
    level: 'C1',
    taskType: 'Proposal (Part 2)',
    title: 'Proposal for a cross-border mentorship programme',
    prompt: 'Your international company wants to strengthen collaboration between its Czech, German, and UK offices. Write a formal proposal to the Executive Board outlining a 6-month cross-border mentorship programme.',
    bulletPoints: [
      'Structure with persuasive headings and formal executive tone',
      'Outline programme structure, KPIs, and resource requirements',
      'Highlight measurable ROI for retention and leadership readiness',
    ],
    minWords: 220,
    maxWords: 260,
  },
];

const RAW_SPEAKING_TASKS: CambridgeSpeakingTask[] = [
  /* A2 */
  {
    id: 'sp_a2_1',
    level: 'A2',
    part: 1,
    partLabel: 'Part 1 — Interview',
    examinerPrompt: 'Tell me about your hometown or city. What do you like doing there at the weekend?',
    speakSeconds: 45,
    targetPhrases: ['I live in...', 'At the weekend I usually...', 'What I like most is...'],
  },
  {
    id: 'sp_a2_2',
    level: 'A2',
    part: 2,
    partLabel: 'Part 2 — Discussion',
    examinerPrompt: 'Do you prefer travelling by train or by car for a short holiday? Why?',
    cueCardPoints: ['Compare comfort and price', 'Give one example from your own experience'],
    speakSeconds: 60,
    targetPhrases: ['I prefer ... because...', 'On the other hand...', 'Last summer I...'],
  },
  /* B1 */
  {
    id: 'sp_b1_1',
    level: 'B1',
    part: 1,
    partLabel: 'Part 1 — Personal Interview',
    examinerPrompt: 'How do you use English in your work or studies right now, and how do you hope to use it in the future?',
    speakSeconds: 60,
    targetPhrases: ['At the moment I...', 'In the future I hope to...', 'It is especially useful when...'],
  },
  {
    id: 'sp_b1_2',
    level: 'B1',
    part: 2,
    partLabel: 'Part 2 — Extended Turn',
    examinerPrompt: 'Describe a challenging skill you learned recently. Say how you practiced it and why it was worth the effort.',
    cueCardPoints: ['What the skill was', 'What made it difficult at first', 'How it helps you now'],
    speakSeconds: 60,
    targetPhrases: ['At first I struggled with...', 'Gradually I managed to...', 'Overall it has been really worthwhile...'],
  },
  /* B2 */
  {
    id: 'sp_b2_1',
    level: 'B2',
    part: 2,
    partLabel: 'Part 2 — Long Turn (1 Min)',
    examinerPrompt: 'Compare two ways people learn a foreign language: living abroad versus taking structured online coaching. Say which method produces faster progress and why.',
    cueCardPoints: ['Compare both approaches (do not just describe one)', 'Speculate on motivation and consistency', 'Give a clear personal verdict'],
    speakSeconds: 60,
    targetPhrases: ['Whereas living abroad offers...', 'By contrast, structured coaching...', 'On balance, I would argue that...'],
  },
  {
    id: 'sp_b2_2',
    level: 'B2',
    part: 3,
    partLabel: 'Part 3 — Collaborative Task',
    examinerPrompt: 'A city council wants to attract more young professionals. Let\'s discuss how important these factors are: affordable housing, public transport, green parks, and international employers. Which ONE should they prioritize first?',
    cueCardPoints: ['Evaluate at least two factors', 'Invite your partner/examiner\'s opinion', 'Reach a negotiated decision'],
    speakSeconds: 90,
    targetPhrases: ['What strikes me first is...', 'Wouldn\'t you agree that...?', 'If we had to narrow it down to one...'],
  },
  /* C1 */
  {
    id: 'sp_c1_1',
    level: 'C1',
    part: 2,
    partLabel: 'Part 2 — Long Turn (1 Min)',
    examinerPrompt: 'Compare how public trust is built in two high-stakes environments: an emergency hospital room and a corporate boardroom during a crisis. How might leaders fail to maintain confidence in each?',
    cueCardPoints: ['Contrast transparency, speed, and accountability', 'Use nuanced C1 speculation (might well, is liable to, could undermine)', 'Synthesize a crisp conclusion'],
    speakSeconds: 60,
    targetPhrases: ['While both settings demand composure...', 'What is liable to erode trust is...', 'Ultimately, credibility hinges on...'],
  },
  {
    id: 'sp_c1_2',
    level: 'C1',
    part: 4,
    partLabel: 'Part 4 — Abstract Discussion',
    examinerPrompt: 'Some argue that AI translation tools will soon make learning foreign languages unnecessary for business professionals. To what extent do you agree?',
    cueCardPoints: ['Weigh technological convenience against relational trust & nuance', 'Use diplomatic hedging and C1 discourse markers'],
    speakSeconds: 90,
    targetPhrases: ['There is a grain of truth in the claim that...', 'That said, nuance and rapport...', 'Far from rendering fluency obsolete...'],
  },
];

export const DIAGNOSTIC_QUESTIONS: DiagnosticQuestion[] = [
  /* Executive Business Diagnostic (5 Qs) */
  {
    id: 'diag_ex_1',
    pathway: 'executive',
    levelTag: 'B2–C1',
    skillArea: 'Diplomatic Softening',
    question: 'How should you challenge an aggressive forecast in a board meeting?',
    options: [
      "I don't agree with these numbers at all because they are unrealistic.",
      'I see the merit in your projections; however, we must ring-fence downside exposure.',
      'According to me, your forecast has big mistakes and we cannot accept it.',
    ],
    correctIdx: 1,
    explanation: '"I see the merit; however..." softens disagreement while holding a firm commercial line.',
  },
  {
    id: 'diag_ex_2',
    pathway: 'executive',
    levelTag: 'B2–C1',
    skillArea: 'Czenglish Traps',
    question: 'Choose the natural executive phrasing for "udělat kampaň na udržení zákazníků":',
    options: [
      'We will make a big campaign to keep loyal clients.',
      'We are rolling out a targeted retention initiative to lift repeat purchase frequency.',
      'We prepare an advertising action for getting more regular customers.',
    ],
    correctIdx: 1,
    explanation: '"Roll out a targeted retention initiative" replaces literal "make a campaign".',
  },
  {
    id: 'diag_ex_3',
    pathway: 'executive',
    levelTag: 'C1',
    skillArea: 'Financial Precision',
    question: 'How do you explain that one-time merger costs lowered reported EBITDA?',
    options: [
      'Non-recurring integration costs weighed on reported EBITDA, masking underlying performance.',
      'Single joining payments pushed our official profit lower than normal.',
      'Extra merger money made our quarterly EBITDA look bad.',
    ],
    correctIdx: 0,
    explanation: '"Non-recurring costs weighed on reported EBITDA" is standard CFO reporting language.',
  },
  {
    id: 'diag_ex_4',
    pathway: 'executive',
    levelTag: 'B2',
    skillArea: 'Negotiation Conditionals',
    question: 'Select the grammatically accurate negotiation offer:',
    options: [
      'If we would commit to 100k units, will you lower the surcharge?',
      'Provided we commit to 100k units, we expect a 4% back-end rebate tier.',
      'In case we will order more volume, you must give us better prices.',
    ],
    correctIdx: 1,
    explanation: 'Never put "will/would" in the condition clause—use "Provided + Present Simple".',
  },
  {
    id: 'diag_ex_5',
    pathway: 'executive',
    levelTag: 'C1',
    skillArea: 'Operations Pushback',
    question: 'How do you refuse an unrealistic 6-week tooling deadline professionally?',
    options: [
      'It is impossible to make this mold so fast without bad pieces.',
      'Compressing lead time below ten weeks would jeopardize dimensional validation and PPAP sign-off.',
      'Your schedule is too short for our factory workers to finish safely.',
    ],
    correctIdx: 1,
    explanation: 'Anchoring pushback in objective quality gates sounds collaborative and authoritative.',
  },

  /* Cambridge A2-C1 Diagnostic (5 Qs) */
  {
    id: 'diag_cam_1',
    pathway: 'cambridge',
    levelTag: 'A2–B1',
    skillArea: 'Prepositions & Tenses',
    question: 'Complete: "She has worked for this international company ____ 2020."',
    options: ['from', 'since', 'for'],
    correctIdx: 1,
    explanation: 'Use "since" with a point in time (2020) and Present Perfect—avoid Czech "od" → "from".',
  },
  {
    id: 'diag_cam_2',
    pathway: 'cambridge',
    levelTag: 'B1',
    skillArea: 'Modal Verbs',
    question: 'Which sentence means "Nemusíš zítra nosit oblek"?',
    options: [
      "You mustn't wear a suit tomorrow.",
      "You don't have to wear a suit tomorrow.",
      'You cannot wear a suit tomorrow.',
    ],
    correctIdx: 1,
    explanation: '"Don\'t have to" = lack of obligation; "mustn\'t" means it is strictly forbidden.',
  },
  {
    id: 'diag_cam_3',
    pathway: 'cambridge',
    levelTag: 'B2',
    skillArea: 'Key Word Transformation',
    question: 'I regret not studying harder. → "I wish ____ harder." (Use STUDIED)',
    options: ['I studied', 'I had studied', 'I would have studied'],
    correctIdx: 1,
    explanation: 'Past regrets require "wish + Past Perfect" (tested regularly in B2 First Part 4).',
  },
  {
    id: 'diag_cam_4',
    pathway: 'cambridge',
    levelTag: 'B2–C1',
    skillArea: 'Word Formation',
    question: 'Choose the correct form of CONSIST: "The auditor found several ____ in the report."',
    options: ['inconsistencies', 'unconsistents', 'consistings'],
    correctIdx: 0,
    explanation: 'Negative prefix "in-" + plural noun "-encies" = "inconsistencies".',
  },
  {
    id: 'diag_cam_5',
    pathway: 'cambridge',
    levelTag: 'C1',
    skillArea: 'C1 Inversion',
    question: 'Complete the C1 inversion: "No sooner ____ the office than the client called."',
    options: ['he had left', 'had he left', 'did he left'],
    correctIdx: 1,
    explanation: 'After negative adverbials like "No sooner", invert auxiliary and subject: "had he left".',
  },
];

export interface GatedCambridgePayload {
  levels: Record<CambridgeLevel, CambridgeLevelMeta>;
  useOfEnglish: UseOfEnglishItem[];
  writingTasks: CambridgeWritingTask[];
  speakingTasks: CambridgeSpeakingTask[];
}

export function getCambridgeCurriculumForPlan(plan: PlanTier): GatedCambridgePayload {
  const pro = isProPlan(plan);
  const levels: CambridgeLevel[] = ['A2', 'B1', 'B2', 'C1'];

  const useOfEnglish: UseOfEnglishItem[] = [];
  const writingTasks: CambridgeWritingTask[] = [];
  const speakingTasks: CambridgeSpeakingTask[] = [];

  for (const lvl of levels) {
    RAW_USE_OF_ENGLISH.filter((item) => item.level === lvl).forEach((item, idx) => {
      const unlocked = pro || idx < 2; // First 2 Use of English drills per level free
      useOfEnglish.push(
        unlocked
          ? { ...item, locked: false }
          : {
              ...item,
              sentence: 'Upgrade to Executive Pro or the €49 3-Month Exam Pass to unlock this exam drill.',
              options: item.options ? ['Locked on Free tier'] : undefined,
              acceptedAnswers: [],
              explanation: 'Unlocked on Pro / Exam Pass.',
              locked: true,
            }
      );
    });

    RAW_WRITING_TASKS.filter((t) => t.level === lvl).forEach((t, idx) => {
      const unlocked = pro || idx === 0; // First writing task per level free
      writingTasks.push({ ...t, locked: !unlocked });
    });

    RAW_SPEAKING_TASKS.filter((t) => t.level === lvl).forEach((t, idx) => {
      const unlocked = pro || idx === 0; // First speaking task per level free
      speakingTasks.push({ ...t, locked: !unlocked });
    });
  }

  return {
    levels: CAMBRIDGE_LEVELS,
    useOfEnglish,
    writingTasks,
    speakingTasks,
  };
}

export function getRawWritingTaskById(id: string): CambridgeWritingTask | null {
  return RAW_WRITING_TASKS.find((t) => t.id === id) || null;
}

export function getRawSpeakingTaskById(id: string): CambridgeSpeakingTask | null {
  return RAW_SPEAKING_TASKS.find((t) => t.id === id) || null;
}
