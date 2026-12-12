export type QuestionKind =
  | "intro"
  | "text"
  | "single"
  | "multi"
  | "textarea"
  | "adaptive_ai"
  | "contact";

export interface QuestionOption {
  value: string;
  label: string;
  sublabel?: string;
}

export interface AssessmentStepDef {
  id: string;
  section: string;
  kind: QuestionKind;
  field?: string;
  title: string | ((answers: Record<string, unknown>) => string);
  subtitle?: string | ((answers: Record<string, unknown>) => string);
  placeholder?: string;
  options?: QuestionOption[] | ((answers: Record<string, unknown>) => QuestionOption[]);
  required?: boolean;
}

export const ASSESSMENT_STEPS: AssessmentStepDef[] = [
  {
    id: "welcome",
    section: "Discover & Assess",
    kind: "intro",
    title: "Your Trading Blueprint Starts With Complete Honesty.",
    subtitle:
      "This is not a sales form or a quiz with 'right' answers. Spectre uses your real circumstances, psychology, and goals to build a genuinely personalized educational roadmap—sent straight to your screen and inbox.",
  },
  {
    id: "name",
    section: "01 · About You",
    kind: "text",
    field: "firstName",
    title: "First, what should we call you?",
    subtitle: "We'll personalize your entire assessment and report around you.",
    placeholder: "Your first name (e.g., Jordan)",
    required: true,
  },
  {
    id: "ageRange",
    section: "01 · About You",
    kind: "single",
    field: "ageRange",
    title: (a) => `Nice to meet you, ${String(a.firstName || "there")}. Which age bracket are you in?`,
    subtitle: "Context around life stage helps us calibrate risk horizon and time commitments.",
    options: [
      { value: "18-24", label: "18 – 24", sublabel: "Early career / university" },
      { value: "25-34", label: "25 – 34", sublabel: "Building career & capital" },
      { value: "35-44", label: "35 – 44", sublabel: "Peak career / family responsibilities" },
      { value: "45-54", label: "45 – 54", sublabel: "Established career / wealth compounding" },
      { value: "55+", label: "55+", sublabel: "Capital preservation & structured growth" },
    ],
    required: true,
  },
  {
    id: "occupation",
    section: "01 · About You",
    kind: "text",
    field: "occupation",
    title: "What do you do for a living right now?",
    subtitle: "Your day-to-day occupation tells us a lot about your focus windows and analytical habits.",
    placeholder: "e.g., Software engineer, nurse, business owner, student...",
    required: true,
  },
  {
    id: "workSchedule",
    section: "01 · About You",
    kind: "single",
    field: "workSchedule",
    title: "How structured is your weekly schedule?",
    subtitle: "Be realistic—your strategy should fit your life, not fight it.",
    options: [
      { value: "9-5_fixed", label: "Standard 9–5 / fixed shifts", sublabel: "Limited screen access during market hours" },
      { value: "flexible_remote", label: "Flexible or remote schedule", sublabel: "Can check markets selectively during the day" },
      { value: "business_owner", label: "Self-employed / unpredictable hours", sublabel: "Schedule varies week to week" },
      { value: "part_time_student", label: "Part-time, student, or between roles", sublabel: "More open blocks for structured study" },
    ],
    required: true,
  },
  {
    id: "recurringIncome",
    section: "02 · Financial Reality",
    kind: "single",
    field: "recurringIncome",
    title: "What is your approximate recurring monthly income (after tax)?",
    subtitle:
      "Honesty matters here. There is zero judgment for starting small—a plan built for your real numbers beats a generic fantasy.",
    options: [
      { value: "under_2k", label: "Under $2,000 / month", sublabel: "Focus should stay on skill-building & protection" },
      { value: "2k_4k", label: "$2,000 – $4,000 / month", sublabel: "Steady base, tight margin for risk" },
      { value: "4k_7k", label: "$4,000 – $7,500 / month", sublabel: "Consistent cash flow with room to allocate" },
      { value: "7.5k_12k", label: "$7,500 – $12,000 / month", sublabel: "Strong recurring buffer" },
      { value: "12k_plus", label: "$12,000+ / month", sublabel: "High disposable income capacity" },
    ],
    required: true,
  },
  {
    id: "discretionaryCapital",
    section: "02 · Financial Reality",
    kind: "single",
    field: "discretionaryCapital",
    title: "How much discretionary capital do you genuinely have available to learn & trade with?",
    subtitle:
      "Only count money you would be 100% okay leaving untouched for 12+ months—never rent, bills, or emergency savings.",
    options: [
      { value: "under_500", label: "Under $500 (or paper trading only)", sublabel: "Education-first & simulator focus" },
      { value: "500_2k", label: "$500 – $2,000", sublabel: "Small live sizing / micro risk management" },
      { value: "2k_10k", label: "$2,000 – $10,000", sublabel: "Solid foundation for structured position sizing" },
      { value: "10k_30k", label: "$10,000 – $30,000", sublabel: "Meaningful capital with PDT/margin flexibility" },
      { value: "30k_plus", label: "$30,000+", sublabel: "Full multi-strategy capital flexibility" },
    ],
    required: true,
  },
  {
    id: "financialPressure",
    section: "02 · Financial Reality",
    kind: "single",
    field: "financialPressure",
    title: "Which statement best describes your financial pressure around trading?",
    subtitle: "Pressure silently drives bad trading decisions. Knowing this helps us protect you.",
    options: [
      {
        value: "no_pressure",
        label: "My bills are comfortably covered—I don't need trading money this year",
        sublabel: "Healthy emotional runway",
      },
      {
        value: "moderate_hope",
        label: "Bills are covered, though extra income in 6–12 months would help",
        sublabel: "Manageable if expectations stay grounded",
      },
      {
        value: "urgent_need",
        label: "I'm hoping trading can relieve financial pressure fairly quickly",
        sublabel: "High emotional pressure—requires strict guardrails",
      },
    ],
    required: true,
  },
  {
    id: "tradingExperience",
    section: "03 · Experience & Knowledge",
    kind: "single",
    field: "tradingExperience",
    title: "How long have you been actively studying or trading the markets?",
    subtitle: "Chart time, journaling, and live execution—be candid about where you actually are.",
    options: [
      { value: "complete_beginner", label: "Complete beginner (0 – 3 months)", sublabel: "Just getting started" },
      { value: "early_learner", label: "3 – 12 months", sublabel: "Know the basics, still finding consistency" },
      { value: "developing", label: "1 – 3 years", sublabel: "Placed many trades, mixed or inconsistent results" },
      { value: "experienced", label: "3+ years", sublabel: "Deep market screen time, refining edge & psychology" },
    ],
    required: true,
  },
  {
    id: "instrumentsTraded",
    section: "03 · Experience & Knowledge",
    kind: "multi",
    field: "instrumentsTraded",
    title: "Which markets or instruments have you traded (live or paper)?",
    subtitle: "Select all that apply.",
    options: [
      { value: "stocks", label: "Stocks / ETFs" },
      { value: "options", label: "Equity & Index Options" },
      { value: "futures", label: "Futures (ES, NQ, Commodities)" },
      { value: "crypto", label: "Crypto" },
      { value: "forex", label: "Forex" },
      { value: "none_yet", label: "None yet — starting fresh" },
    ],
    required: true,
  },
  {
    id: "stocksOptionsScenario",
    section: "03 · Experience & Knowledge",
    kind: "single",
    field: "stocksOptionsScenario",
    title: "Quick scenario check (no penalty for guessing 'unsure'):",
    subtitle:
      "You buy a short-dated out-of-the-money Call option because you're bullish on a stock. Over the next 5 days, the stock stays completely flat. What happens to your option's value—and why?",
    options: [
      {
        value: "theta_decay",
        label: "It loses value due to time decay (Theta) and potential IV crush",
        sublabel: "Directional + time + volatility awareness",
      },
      {
        value: "stays_flat",
        label: "It stays roughly the same price until expiration day",
        sublabel: "Common misconception about options pricing",
      },
      {
        value: "increases_slowly",
        label: "It slowly gains value just for holding it",
        sublabel: "Needs foundational options mechanics",
      },
      {
        value: "unsure",
        label: "Honestly not sure yet — I haven't learned options mechanics deeply",
        sublabel: "Totally fine—we'll tailor your roadmap accordingly",
      },
    ],
    required: true,
  },
  {
    id: "weeklyHours",
    section: "04 · Time & Routine",
    kind: "single",
    field: "weeklyHours",
    title: "Realistically, how many hours per week can you dedicate to learning, reviewing, and trading?",
    subtitle: "We build your weekly objectives directly around this number.",
    options: [
      { value: "under_3h", label: "1 – 3 hours / week", sublabel: "Micro-sessions & weekend review" },
      { value: "3_6h", label: "3 – 6 hours / week", sublabel: "Consistent evening / swing routine" },
      { value: "6_12h", label: "6 – 12 hours / week", sublabel: "Serious structured development" },
      { value: "12h_plus", label: "12+ hours / week", sublabel: "Intensive study & active session prep" },
    ],
    required: true,
  },
  {
    id: "marketWindow",
    section: "04 · Time & Routine",
    kind: "single",
    field: "marketWindow",
    title: "When are you typically able to focus on the markets or study?",
    options: [
      { value: "market_open", label: "US Market Open (9:30 AM – 12:00 PM ET)" },
      { value: "midday_close", label: "Midday to Close (12:00 PM – 4:00 PM ET)" },
      { value: "evenings_weekends", label: "Evenings & Weekends only (after-hours prep & swing)" },
      { value: "flexible", label: "Flexible across the week" },
    ],
    required: true,
  },
  {
    id: "lossStreakReaction",
    section: "05 · Trading Psychology",
    kind: "single",
    field: "lossStreakReaction",
    title: "Scenario: You take 3 clean setups in a row and all 3 hit your stop-loss.",
    subtitle: "Be brutally honest—what is your instinct in that moment?",
    options: [
      {
        value: "revenge_size_up",
        label: "I feel frustrated and look for a bigger trade right away to win it back",
        sublabel: "Revenge-trading / tilt vulnerability",
      },
      {
        value: "hesitate_freeze",
        label: "I lose confidence and hesitate on the very next valid setup",
        sublabel: "Confidence / execution hesitation",
      },
      {
        value: "tweak_rules",
        label: "I start changing indicators or moving stops wider so I don't get stopped out",
        sublabel: "Rule-drift under stress",
      },
      {
        value: "step_away_review",
        label: "I close the platform, log the trades, and review whether I followed my rules",
        sublabel: "Structured emotional control",
      },
    ],
    required: true,
  },
  {
    id: "fomoReaction",
    section: "05 · Trading Psychology",
    kind: "single",
    field: "fomoReaction",
    title: "Scenario: A stock you were watching breaks out +15% while you were away from your screen.",
    subtitle: "What usually happens next?",
    options: [
      {
        value: "chase_entry",
        label: "I jump in late anyway because I hate missing big moves",
        sublabel: "FOMO entry pattern",
      },
      {
        value: "bitter_distracted",
        label: "I stay annoyed about missing it and force mediocre trades afterward",
        sublabel: "Outcome fixation",
      },
      {
        value: "log_wait",
        label: "I accept I missed it, note the pattern, and wait for the next structured setup",
        sublabel: "Abundance mindset",
      },
    ],
    required: true,
  },
  {
    id: "disciplineConsistency",
    section: "05 · Trading Psychology",
    kind: "single",
    field: "disciplineConsistency",
    title: "How consistent are you with risk limits and trade journaling right now?",
    options: [
      { value: "no_system_yet", label: "I don't really have a written trading plan or journal yet" },
      { value: "start_and_stop", label: "I start journaling/rules, then abandon them after a bad week" },
      { value: "mostly_consistent", label: "I follow risk rules ~75% of the time, but slip emotionally" },
      { value: "strict_process", label: "I journal every trade and honor hard stop-losses consistently" },
    ],
    required: true,
  },
  {
    id: "primaryGoal",
    section: "06 · Goals & Obstacles",
    kind: "single",
    field: "primaryGoal",
    title: "What is your #1 realistic goal over the next 6 to 12 months?",
    options: [
      { value: "build_foundation", label: "Master fundamentals & stop making avoidable beginner mistakes" },
      { value: "consistent_execution", label: "Achieve consistent, rule-based execution & risk control" },
      { value: "supplemental_income", label: "Build a reliable supplemental income skill alongside my job" },
      { value: "scale_capital", label: "Scale an existing process across larger capital / options strategies" },
    ],
    required: true,
  },
  {
    id: "timelineExpectation",
    section: "06 · Goals & Obstacles",
    kind: "single",
    field: "timelineExpectation",
    title: "How fast do you expect trading to produce meaningful, consistent results?",
    subtitle: "Expectation alignment is one of the strongest predictors of long-term survival.",
    options: [
      { value: "weeks", label: "Within a few weeks to 2 months" },
      { value: "3_6_months", label: "3 – 6 months of dedicated practice" },
      { value: "6_18_months", label: "6 – 18+ months of deliberate skill compounding" },
      { value: "long_term_craft", label: "As long as it takes—I treat it like a real multi-year craft" },
    ],
    required: true,
  },
  {
    id: "biggestFrustration",
    section: "06 · Goals & Obstacles",
    kind: "textarea",
    field: "biggestFrustration",
    title: "What is your single biggest frustration or obstacle in trading right now?",
    subtitle: "Tell it like it is—strategy hopping, blowing up gains, information overload, fear of pulling the trigger, etc.",
    placeholder: "Write 1–3 honest sentences about what keeps holding you back...",
    required: true,
  },
  {
    id: "whatTheyNeedHelpWith",
    section: "06 · Goals & Obstacles",
    kind: "textarea",
    field: "whatTheyNeedHelpWith",
    title: "If Spectre could solve ONE thing for you over the next 30 days, what would make the biggest difference?",
    subtitle: "Be as specific as possible—this directly shapes your personalized weekly roadmap.",
    placeholder: "e.g., Building a repeatable pre-market routine and fixing my position sizing...",
    required: true,
  },
  {
    id: "adaptive_ai",
    section: "07 · AI Deep-Dive",
    kind: "adaptive_ai",
    title: (a) => `Quick personalized follow-ups, ${String(a.firstName || "")}`,
    subtitle:
      "Based on everything you just shared, Spectre's AI has 2 tailored questions to sharpen your report and roadmap.",
  },
  {
    id: "contact",
    section: "08 · Report Delivery",
    kind: "contact",
    title: "Where should we send your personalized Spectre report?",
    subtitle:
      "You'll see your full report immediately on the next screen, and we'll also send a copy to your inbox.",
  },
];
