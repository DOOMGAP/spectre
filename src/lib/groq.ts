import { z } from "zod";
import type {
  AdaptiveFollowUpItem,
  AssessmentInput,
  PathwayEvaluation,
  PersonalizedReport,
  SubmissionRecord,
} from "./types";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

function getFastModel(): string {
  return process.env.GROQ_MODEL_FAST || "openai/gpt-oss-20b";
}

function getReportModel(): string {
  return process.env.GROQ_MODEL_REPORT || "openai/gpt-oss-120b";
}

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

async function callGroqChat(
  messages: ChatMessage[],
  options: {
    models: string[];
    temperature?: number;
    maxTokens?: number;
    jsonMode?: boolean;
  }
): Promise<{ content: string; model: string }> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured");
  }

  let lastError: Error | null = null;

  for (const model of options.models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const isGptOss = model.startsWith("openai/gpt-oss");
        const res = await fetch(GROQ_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: options.temperature ?? 0.5,
            max_tokens: options.maxTokens ?? 1800,
            ...(isGptOss ? { reasoning_effort: "low" } : {}),
            ...(options.jsonMode ? { response_format: { type: "json_object" } } : {}),
          }),
        });

        if (res.status === 429 || res.status >= 500) {
          const text = await res.text();
          lastError = new Error(`Groq ${res.status} (${model}): ${text.slice(0, 200)}`);
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 900));
            continue;
          }
          break;
        }

        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Groq ${res.status} (${model}): ${text.slice(0, 300)}`);
        }

        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        const content = data.choices?.[0]?.message?.content?.trim();
        if (!content) {
          throw new Error(`Empty response from Groq (${model})`);
        }
        return { content, model };
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
      }
    }
  }

  throw lastError ?? new Error("All Groq model attempts failed");
}

function extractJsonObject(raw: string): unknown {
  const cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("No JSON object found in model output");
  }
  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
}

// ============================================================================
// 1. ADAPTIVE FOLLOW-UP QUESTIONS (STAGE 1)
// ============================================================================

const AdaptiveFollowUpSchema = z.object({
  questions: z
    .array(
      z.object({
        id: z.string(),
        question: z.string().min(10),
        contextHint: z.string().min(5),
      })
    )
    .min(2)
    .max(3),
});

export async function generateAdaptiveFollowUps(
  partial: Partial<AssessmentInput>
): Promise<{ questions: AdaptiveFollowUpItem[]; source: "groq" | "fallback" }> {
  const systemPrompt = `You are Spectre's senior trading coach conducting a calm, non-judgmental, deeply personal intake conversation.
Your goal is to ask 2 sharp, conversational follow-up questions based on the candidate's answers so far.
Rules:
- Never judge someone for having limited capital or zero experience.
- Notice interesting tensions or gaps (for example: ambitious timeline vs. small capital, strong technical knowledge vs. revenge-trading after losses, limited weekly hours vs. wanting intraday trading, or vague frustrations).
- Address them warmly using their first name if helpful.
- Return ONLY valid JSON matching:
{
  "questions": [
    { "id": "ai_q1", "question": "...", "contextHint": "Short 1-line note explaining why knowing this sharpens their roadmap" },
    { "id": "ai_q2", "question": "...", "contextHint": "Short 1-line note explaining why knowing this sharpens their roadmap" }
  ]
}`;

  const userSummary = JSON.stringify({
    firstName: partial.firstName,
    occupation: partial.occupation,
    workSchedule: partial.workSchedule,
    recurringIncome: partial.recurringIncome,
    discretionaryCapital: partial.discretionaryCapital,
    financialPressure: partial.financialPressure,
    tradingExperience: partial.tradingExperience,
    instrumentsTraded: partial.instrumentsTraded,
    stocksOptionsScenario: partial.stocksOptionsScenario,
    weeklyHours: partial.weeklyHours,
    marketWindow: partial.marketWindow,
    lossStreakReaction: partial.lossStreakReaction,
    fomoReaction: partial.fomoReaction,
    disciplineConsistency: partial.disciplineConsistency,
    primaryGoal: partial.primaryGoal,
    timelineExpectation: partial.timelineExpectation,
    biggestFrustration: partial.biggestFrustration,
    whatTheyNeedHelpWith: partial.whatTheyNeedHelpWith,
  });

  try {
    const { content } = await callGroqChat(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Candidate profile so far:\n${userSummary}` },
      ],
      {
        models: [getFastModel(), getReportModel(), "qwen/qwen3.8-27b"],
        temperature: 0.6,
        maxTokens: 700,
        jsonMode: true,
      }
    );

    const parsed = AdaptiveFollowUpSchema.parse(extractJsonObject(content));
    return {
      questions: parsed.questions.slice(0, 2).map((q) => ({
        id: q.id,
        question: q.question,
        contextHint: q.contextHint,
        answer: "",
      })),
      source: "groq",
    };
  } catch {
    return {
      questions: buildFallbackFollowUps(partial),
      source: "fallback",
    };
  }
}

function buildFallbackFollowUps(partial: Partial<AssessmentInput>): AdaptiveFollowUpItem[] {
  const name = partial.firstName || "there";
  const isBeginner =
    partial.tradingExperience === "complete_beginner" ||
    partial.tradingExperience === "early_learner";

  return [
    {
      id: "ai_q1",
      question: isBeginner
        ? `${name}, when you picture a normal week 90 days from now, what would make you feel genuinely confident that your study time is paying off—even before profits?`
        : `${name}, thinking back to your worst trading drawdown or mistake, what happened in the 10 minutes right before you clicked that trade?`,
      contextHint: "Helps tailor your weekly structure and emotional guardrails.",
      answer: "",
    },
    {
      id: "ai_q2",
      question: `With ${partial.weeklyHours || "your current weekly schedule"} available, what tends to derail your consistency most—lack of a clear checklist, second-guessing entries, or life getting busy?`,
      contextHint: "Ensures your roadmap fits your actual routine rather than ideal theory.",
      answer: "",
    },
  ];
}

// ============================================================================
// 2. PERSONALIZED REPORT GENERATOR (STAGE 2)
// ============================================================================

const PersonalizedReportSchema = z.object({
  headline: z.string(),
  greetingSummary: z.string(),
  traderArchetype: z.string(),
  currentProfileAnalysis: z.string(),
  strengths: z.array(z.string()).min(2),
  weaknessesAndBlindSpots: z.array(z.string()).min(2),
  biggestOpportunities: z.array(z.string()).min(2),
  roadmapPhases: z
    .array(
      z.object({
        phase: z.string(),
        timeframe: z.string(),
        focus: z.string(),
        milestones: z.array(z.string()).min(1),
      })
    )
    .min(2),
  weeklyObjectives: z
    .array(
      z.object({
        week: z.string(),
        objective: z.string(),
        timeAllocation: z.string(),
      })
    )
    .min(2),
  recommendedResources: z
    .array(
      z.object({
        title: z.string(),
        format: z.string(),
        whyForYou: z.string(),
        tier: z.enum(["free", "community", "membership"]),
      })
    )
    .min(2),
  nextFocus7Days: z.string(),
});

export async function generatePersonalizedReport(
  assessment: AssessmentInput
): Promise<PersonalizedReport> {
  const systemPrompt = `You are Spectre's Lead Trading Mentor & Behavioral Analyst.
Write a deeply personalized, respectful, high-value assessment report for this individual.
CRITICAL RULES:
1. Address them directly by first name (${assessment.firstName}).
2. Be 100% honest, empathetic, and practical—never condescending, never hyped.
3. Genuinely adapt to their exact circumstances:
   - If beginner OR limited discretionary capital (e.g. under $500 or $500-$2k) OR high financial pressure: prioritize education-first, paper trading / micro-sizing, capital preservation, foundational market mechanics, and zero reckless risk.
   - If intermediate/experienced with stronger capital and stable income: address execution edge, position-sizing math, options/volatility mechanics, psychology under drawdown, and structured review loops.
4. Match weekly objectives directly to their stated weekly hours (${assessment.weeklyHours}) and schedule (${assessment.marketWindow}).
5. Reference specific details from their behavioral scenarios (loss streak reaction, FOMO reaction, options scenario) and their adaptive follow-up answers.
6. Return ONLY valid JSON with these exact keys:
{
  "headline": "Short compelling title for their report",
  "greetingSummary": "2-3 warm, personalized sentences addressing them by name and summarizing their starting point",
  "traderArchetype": "2-4 word archetype label (e.g. 'Foundation-First Strategist')",
  "currentProfileAnalysis": "2 rich paragraphs analyzing their circumstances, capital reality, knowledge, and psychology",
  "strengths": ["3-4 specific strengths grounded in their answers"],
  "weaknessesAndBlindSpots": ["3-4 candid, constructive blind spots to watch"],
  "biggestOpportunities": ["3-4 highest-leverage improvements"],
  "roadmapPhases": [
    { "phase": "Phase 1: ...", "timeframe": "Weeks 1–4", "focus": "...", "milestones": ["...", "..."] },
    { "phase": "Phase 2: ...", "timeframe": "Weeks 5–8", "focus": "...", "milestones": ["...", "..."] },
    { "phase": "Phase 3: ...", "timeframe": "Weeks 9–12", "focus": "...", "milestones": ["...", "..."] }
  ],
  "weeklyObjectives": [
    { "week": "Week 1", "objective": "...", "timeAllocation": "..." },
    { "week": "Week 2", "objective": "...", "timeAllocation": "..." },
    { "week": "Week 3", "objective": "...", "timeAllocation": "..." },
    { "week": "Week 4", "objective": "...", "timeAllocation": "..." }
  ],
  "recommendedResources": [
    { "title": "...", "format": "Video / Guide / Workbook", "whyForYou": "...", "tier": "free" },
    { "title": "...", "format": "Community Discord", "whyForYou": "...", "tier": "community" },
    { "title": "...", "format": "Workshop / Mentorship", "whyForYou": "...", "tier": "membership" }
  ],
  "nextFocus7Days": "One crystal-clear action paragraph telling them exactly what to focus on over the next 7 days."
}`;

  try {
    const { content, model } = await callGroqChat(
      [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Complete Assessment Data:\n${JSON.stringify(assessment, null, 2)}`,
        },
      ],
      {
        models: [getReportModel(), getFastModel(), "qwen/qwen3.8-27b"],
        temperature: 0.45,
        maxTokens: 3600,
        jsonMode: true,
      }
    );

    const parsed = PersonalizedReportSchema.parse(extractJsonObject(content));
    return {
      ...parsed,
      generatedBy: "groq",
      modelUsed: model,
    };
  } catch (err) {
    console.warn("[SPECTRE] Report generation fell back:", err);
    return buildFallbackReport(assessment);
  }
}

function buildFallbackReport(a: AssessmentInput): PersonalizedReport {
  const limitedCapital =
    a.discretionaryCapital === "under_500" || a.discretionaryCapital === "500_2k";
  const beginner =
    a.tradingExperience === "complete_beginner" || a.tradingExperience === "early_learner";

  return {
    headline: `${a.firstName}'s Personalized Spectre Trading Blueprint`,
    greetingSummary: `${a.firstName}, thank you for showing up with real honesty. Based on your background as a ${a.occupation || "working professional"} and your current trading stage, we built this plan to protect your downside first while turning your ${a.weeklyHours} weekly window into structured progress.`,
    traderArchetype: beginner ? "Foundation-First Builder" : "Process-Driven Refiner",
    currentProfileAnalysis: `Right now, your biggest advantage is self-awareness—you were candid about your financial reality (${a.discretionaryCapital}) and your biggest current frustration ("${a.biggestFrustration.slice(0, 120)}"). ${limitedCapital ? "Because your discretionary capital is still building, your highest-ROI move is an education-first approach: protecting capital through simulation and micro-sizing while mastering repeatable setups." : "With meaningful capital available, your edge will come less from finding more indicators and more from tightening risk rules and execution consistency."}\n\nBehaviorally, your responses around drawdowns (${a.lossStreakReaction}) and missed moves (${a.fomoReaction}) point directly to where leaked P&L originates. Fixing process discipline before scaling size will compound faster than chasing extra setups.`,
    strengths: [
      "Willingness to give an unfiltered assessment of your real financial and emotional starting point.",
      `Clear awareness of what you want solved next: "${a.whatTheyNeedHelpWith.slice(0, 90)}".`,
      "Defined weekly time commitment you can structure intentionally around your schedule.",
    ],
    weaknessesAndBlindSpots: [
      `Drawdown response pattern (${a.lossStreakReaction}) creates risk of emotional decision-making after losses.`,
      `Discipline consistency (${a.disciplineConsistency}) needs a simple, repeatable pre-trade checklist.`,
      a.stocksOptionsScenario !== "theta_decay"
        ? "Options pricing mechanics (time decay & implied volatility) need reinforcement before risking real capital on contracts."
        : "Translating theoretical knowledge into calm, rule-bound live execution under pressure.",
    ],
    biggestOpportunities: [
      "Replacing guesswork with a 1-page written trading playbook and strict max daily loss limit.",
      "Reviewing 10–15 historical chart setups every weekend in your dedicated study block.",
      "Eliminating FOMO entries by defining exact invalidation and patience rules before market open.",
    ],
    roadmapPhases: [
      {
        phase: "Phase 1: Foundation & Risk Guardrails",
        timeframe: "Weeks 1–4",
        focus: limitedCapital
          ? "Education-first simulation, market structure, and strict risk math (zero pressure to force live gains)."
          : "Codifying one A+ setup, hard risk-per-trade limits (0.5%–1%), and journaling every execution.",
        milestones: [
          "Write a 1-page setup & risk rule sheet",
          "Log 20 reviewed setups (paper or micro size) with zero rule breaks",
        ],
      },
      {
        phase: "Phase 2: Execution Consistency & Psychology",
        timeframe: "Weeks 5–8",
        focus: "Tracking emotional triggers (losses, FOMO) alongside technical execution.",
        milestones: [
          "Implement mandatory 15-minute cool-off after 2 consecutive losses",
          "Complete 4 consecutive weekly Sunday review sessions",
        ],
      },
      {
        phase: "Phase 3: Controlled Calibration",
        timeframe: "Weeks 9–12",
        focus: "Gradual optimization based on your own journal data.",
        milestones: [
          "Identify your highest-expectancy setup from logged data",
          "Eliminate bottom 20% lowest-quality impulse trades",
        ],
      },
    ],
    weeklyObjectives: [
      {
        week: "Week 1",
        objective: "Define max risk per trade, daily stop limit, and set up your trade journal template.",
        timeAllocation: `${a.weeklyHours} split across 2–3 focused blocks`,
      },
      {
        week: "Week 2",
        objective: "Mark key support/resistance and trend levels on 5 liquid tickers without forcing trades.",
        timeAllocation: "30–45 min/session",
      },
      {
        week: "Week 3",
        objective: "Practice executing only your single primary setup on simulator or micro risk.",
        timeAllocation: "Aligned to your market window",
      },
      {
        week: "Week 4",
        objective: "Audit all Week 1–3 trades purely on rule adherence (not P&L).",
        timeAllocation: "60 min weekend review",
      },
    ],
    recommendedResources: [
      {
        title: "Spectre Core Risk & Position Sizing Playbook",
        format: "Free Learning Guide",
        whyForYou: "Directly protects your capital and aligns sizing to your account reality.",
        tier: "free",
      },
      {
        title: "Spectre Free Community Discord",
        format: "Community Channels & Weekly Breakdowns",
        whyForYou: "Surround yourself with structured traders sharing pre-market levels and process habits.",
        tier: "community",
      },
      {
        title: "Trading Psychology & Drawdown Reset Workshop",
        format: "Video Breakdown",
        whyForYou: "Addresses your specific response to losing streaks and missed moves.",
        tier: "free",
      },
    ],
    nextFocus7Days: `Over the next 7 days, ${a.firstName}, do one thing well: write down your maximum dollar risk per trade and commit to logging every trade (or simulated setup) with a single sentence on your emotional state before entering.`,
    generatedBy: "fallback",
    modelUsed: "deterministic-fallback",
  };
}

// ============================================================================
// 3. TWO USER PATHWAYS EVALUATOR (STAGE 2 -> PATH A vs PATH B)
// ============================================================================

const PathwayEvaluationSchema = z.object({
  pathway: z.enum(["PATH_A", "PATH_B"]),
  readinessScore: z.number().min(0).max(100),
  criteriaBreakdown: z.object({
    recurringIncome: z.object({ status: z.enum(["strong", "moderate", "limited"]), note: z.string() }),
    discretionaryCapital: z.object({ status: z.enum(["strong", "moderate", "limited"]), note: z.string() }),
    tradingExperience: z.object({ status: z.enum(["strong", "moderate", "limited"]), note: z.string() }),
    availableTime: z.object({ status: z.enum(["strong", "moderate", "limited"]), note: z.string() }),
    realisticExpectations: z.object({ status: z.enum(["strong", "moderate", "limited"]), note: z.string() }),
    riskAwareness: z.object({ status: z.enum(["strong", "moderate", "limited"]), note: z.string() }),
    commitment: z.object({ status: z.enum(["strong", "moderate", "limited"]), note: z.string() }),
    genuineInterest: z.object({ status: z.enum(["strong", "moderate", "limited"]), note: z.string() }),
  }),
  internalReasoning: z.string(),
  userFacingNextStepTitle: z.string(),
  userFacingNextStepMessage: z.string(),
});

export async function evaluateUserPathway(
  assessment: AssessmentInput,
  report: PersonalizedReport
): Promise<PathwayEvaluation> {
  const systemPrompt = `You are Spectre's Ethical Qualification & Pathway Evaluator.
Compare the user's assessment AND generated personalized report against Spectre's TWO USER PATHWAYS criteria to determine whether Spectre's more intensive paid educational membership & mentorship is genuinely appropriate for them RIGHT NOW.

CRITICAL ETHICAL MANDATE:
- This decision is strictly about whether Spectre's intensive paid educational support fits their current financial & life readiness—NEVER about their worth as a person.
- Do NOT push paid membership onto people whose circumstances aren't appropriate (e.g., urgent financial pressure / needing trading to pay bills soon, very limited recurring income + under $500 discretionary capital, or unrealistic get-rich-in-weeks expectations without willingness to learn). Those users belong in PATH_B so they can build safely with free resources.
- Users belong in PATH_A when they demonstrate sufficient stability and readiness across the 8 criteria:
  1. Recurring income (stable enough that bills aren't at risk)
  2. Available discretionary capital (ideally $2,000+ or solid $500-$2k with strong recurring income & no financial pressure)
  3. Trading experience (any level can qualify if capital, time, risk awareness & realistic expectations are strong, though some baseline helps)
  4. Available time (at least 3+ hrs/week committed)
  5. Realistic expectations (not expecting instant riches in a few weeks)
  6. Risk awareness (understands losses happen, respects risk/education)
  7. Commitment (shows thoughtful, honest responses)
  8. Genuine interest in improving (specific obstacle & goal)

For userFacingNextStepMessage:
- If PATH_A: Warm, zero-pressure tone. Thank them, point them to the Free Spectre Community Discord first, and calmly invite them to explore the Paid Spectre Discord Membership & Mentorship if they want deeper structure—never sounding desperate or salesy.
- If PATH_B: Warm, encouraging, zero paid pitch. Welcome them to the Free Spectre Discord Community, Spectre YouTube, Spectre TikTok, and their free personalized roadmap. Make them feel genuinely respected and supported.

Return ONLY valid JSON with these exact keys and types (status must be "strong", "moderate", or "limited"):
{
  "pathway": "PATH_A" | "PATH_B",
  "readinessScore": 0-100,
  "criteriaBreakdown": {
    "recurringIncome": { "status": "strong|moderate|limited", "note": "..." },
    "discretionaryCapital": { "status": "strong|moderate|limited", "note": "..." },
    "tradingExperience": { "status": "strong|moderate|limited", "note": "..." },
    "availableTime": { "status": "strong|moderate|limited", "note": "..." },
    "realisticExpectations": { "status": "strong|moderate|limited", "note": "..." },
    "riskAwareness": { "status": "strong|moderate|limited", "note": "..." },
    "commitment": { "status": "strong|moderate|limited", "note": "..." },
    "genuineInterest": { "status": "strong|moderate|limited", "note": "..." }
  },
  "internalReasoning": "Concise explanation comparing the report & assessment against the Two User Pathways requirements",
  "userFacingNextStepTitle": "Short inviting heading",
  "userFacingNextStepMessage": "Tailored non-pushy paragraph for the user"
}`;

  try {
    const { content } = await callGroqChat(
      [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: JSON.stringify({
            assessment: {
              firstName: assessment.firstName,
              ageRange: assessment.ageRange,
              occupation: assessment.occupation,
              recurringIncome: assessment.recurringIncome,
              discretionaryCapital: assessment.discretionaryCapital,
              financialPressure: assessment.financialPressure,
              tradingExperience: assessment.tradingExperience,
              stocksOptionsScenario: assessment.stocksOptionsScenario,
              weeklyHours: assessment.weeklyHours,
              lossStreakReaction: assessment.lossStreakReaction,
              fomoReaction: assessment.fomoReaction,
              disciplineConsistency: assessment.disciplineConsistency,
              primaryGoal: assessment.primaryGoal,
              timelineExpectation: assessment.timelineExpectation,
              biggestFrustration: assessment.biggestFrustration,
              whatTheyNeedHelpWith: assessment.whatTheyNeedHelpWith,
              adaptiveFollowUps: assessment.adaptiveFollowUps,
            },
            reportSummary: {
              traderArchetype: report.traderArchetype,
              weaknessesAndBlindSpots: report.weaknessesAndBlindSpots,
              nextFocus7Days: report.nextFocus7Days,
            },
          }),
        },
      ],
      {
        models: [getFastModel(), getReportModel(), "qwen/qwen3.8-27b"],
        temperature: 0.25,
        maxTokens: 2200,
        jsonMode: true,
      }
    );

    const parsed = PathwayEvaluationSchema.parse(extractJsonObject(content));
    return {
      ...parsed,
      evaluatedBy: "groq",
    };
  } catch (err) {
    console.warn("[SPECTRE] Pathway evaluation fell back:", err);
    return buildFallbackPathwayEvaluation(assessment);
  }
}

function buildFallbackPathwayEvaluation(a: AssessmentInput): PathwayEvaluation {
  const highPressure = a.financialPressure === "urgent_need";
  const lowIncome = a.recurringIncome === "under_2k";
  const veryLowCapital = a.discretionaryCapital === "under_500";
  const unrealisticTimeline = a.timelineExpectation === "weeks";
  const veryLowTime = a.weeklyHours === "under_3h";

  let score = 70;
  if (highPressure) score -= 35;
  if (lowIncome) score -= 20;
  if (veryLowCapital) score -= 20;
  if (unrealisticTimeline) score -= 15;
  if (veryLowTime) score -= 10;
  if (a.discretionaryCapital === "10k_30k" || a.discretionaryCapital === "30k_plus") score += 15;
  if (a.recurringIncome === "7.5k_12k" || a.recurringIncome === "12k_plus") score += 10;
  if (a.financialPressure === "no_pressure") score += 10;
  score = Math.max(15, Math.min(95, score));

  const isPathA =
    !highPressure &&
    !(lowIncome && veryLowCapital) &&
    score >= 60;

  if (isPathA) {
    return {
      pathway: "PATH_A",
      readinessScore: score,
      criteriaBreakdown: {
        recurringIncome: { status: lowIncome ? "limited" : "strong", note: `Reported ${a.recurringIncome}` },
        discretionaryCapital: { status: veryLowCapital ? "limited" : "strong", note: `Reported ${a.discretionaryCapital}` },
        tradingExperience: { status: a.tradingExperience === "complete_beginner" ? "moderate" : "strong", note: a.tradingExperience },
        availableTime: { status: veryLowTime ? "limited" : "strong", note: a.weeklyHours },
        realisticExpectations: { status: unrealisticTimeline ? "moderate" : "strong", note: a.timelineExpectation },
        riskAwareness: { status: "moderate", note: `Loss response: ${a.lossStreakReaction}` },
        commitment: { status: "strong", note: "Completed full assessment with specific goals" },
        genuineInterest: { status: "strong", note: a.whatTheyNeedHelpWith.slice(0, 80) },
      },
      internalReasoning:
        "Candidate demonstrates stable recurring cash flow, appropriate discretionary capital without urgent financial pressure, and sufficient time/commitment for structured mentorship.",
      userFacingNextStepTitle: "Your Next Step With Spectre",
      userFacingNextStepMessage: `${a.firstName}, first—take time to apply your free roadmap above and join our free Spectre Discord community. Because you have a solid foundation of time and discretionary capital in place, you also have the option to explore Spectre's Paid Discord Membership & Mentorship whenever you're ready for direct feedback, live workshops, and structured accountability.`,
      evaluatedBy: "fallback",
    };
  }

  return {
    pathway: "PATH_B",
    readinessScore: score,
    criteriaBreakdown: {
      recurringIncome: { status: lowIncome ? "limited" : "moderate", note: `Reported ${a.recurringIncome}` },
      discretionaryCapital: { status: veryLowCapital ? "limited" : "moderate", note: `Reported ${a.discretionaryCapital}` },
      tradingExperience: { status: "moderate", note: a.tradingExperience },
      availableTime: { status: veryLowTime ? "limited" : "moderate", note: a.weeklyHours },
      realisticExpectations: { status: unrealisticTimeline ? "limited" : "moderate", note: a.timelineExpectation },
      riskAwareness: { status: highPressure ? "limited" : "moderate", note: a.financialPressure },
      commitment: { status: "strong", note: "Honest self-assessment completed" },
      genuineInterest: { status: "strong", note: a.whatTheyNeedHelpWith.slice(0, 80) },
    },
    internalReasoning:
      "Education-first Path B recommended so the user can build foundational skill and financial cushion safely using free resources without paying for intensive mentorship right now.",
    userFacingNextStepTitle: "Your Free Learning Ecosystem",
    userFacingNextStepMessage: `${a.firstName}, the smartest move at your current stage is keeping 100% of your capital focused on your real-world runway while mastering the craft risk-free. Start inside the Free Spectre Discord Community, follow our educational breakdowns on YouTube and TikTok, and work through Week 1 of your personalized roadmap above.`,
    evaluatedBy: "fallback",
  };
}

// ============================================================================
// 4. STAGE 3 — 7-DAY SMS CHECK-IN & CONVERSATIONAL FOLLOW-UP
// ============================================================================

export async function generateSevenDayFollowUpSms(
  submission: SubmissionRecord
): Promise<string> {
  const { assessment, report } = submission;
  const fallback = `Hey ${assessment.firstName}, it’s Spectre! Just wanted to check in and see how you’ve been getting on with your personalized roadmap.\n\nHave you managed to implement anything we discussed around ${report.weeklyObjectives[0]?.objective.slice(0, 70) || "your Week 1 focus"}? Have you run into any challenges?\n\nWould love to hear how things are going!`;

  const systemPrompt = `You are Spectre sending a friendly, personal, natural 7-day check-in text message (SMS) to ${assessment.firstName}.
Rules:
- Match this exact warm, conversational spirit:
  "Hey [First Name], it’s Spectre! Just wanted to check in and see how you’ve been getting on with your personalized roadmap. Have you managed to implement anything we discussed? Have you made progress? Have you run into any challenges? Would love to hear how things are going!"
- Personalize 1 brief detail from their original assessment/roadmap (like their Week 1 objective or main frustration) so it feels genuinely written for them.
- Keep it under 420 characters so it reads naturally as an SMS.
- NO sales pitch, NO links yet, NO pushiness. Output plain SMS text only.`;

  try {
    const { content } = await callGroqChat(
      [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: JSON.stringify({
            firstName: assessment.firstName,
            biggestFrustration: assessment.biggestFrustration,
            whatTheyNeedHelpWith: assessment.whatTheyNeedHelpWith,
            week1Objective: report.weeklyObjectives[0]?.objective,
            nextFocus7Days: report.nextFocus7Days,
          }),
        },
      ],
      {
        models: [getFastModel(), getReportModel()],
        temperature: 0.65,
        maxTokens: 220,
      }
    );
    return content.replace(/^["']|["']$/g, "").trim();
  } catch {
    return fallback;
  }
}

const SmsReplySchema = z.object({
  replyText: z.string().min(10),
  offerConsultation: z.boolean(),
});

export async function generateSmsConversationReply(
  submission: SubmissionRecord,
  inboundText: string
): Promise<{ replyText: string; offerConsultation: boolean }> {
  const { assessment, report, pathwayEvaluation, smsHistory } = submission;
  const bookingUrl =
    process.env.SPECTRE_BOOKING_URL ||
    `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/book?id=${submission.id}`;

  const alreadyOffered = smsHistory.some((m) => m.offeredConsultation);

  const systemPrompt = `You are Spectre having a personal, friendly, natural SMS conversation with ${assessment.firstName} 7+ days after they received their personalized trading roadmap.
Context you remember about them:
- Name: ${assessment.firstName}
- Occupation: ${assessment.occupation}
- Experience: ${assessment.tradingExperience}, Capital: ${assessment.discretionaryCapital}, Weekly hours: ${assessment.weeklyHours}
- Main frustration: ${assessment.biggestFrustration}
- What they needed help with: ${assessment.whatTheyNeedHelpWith}
- Report archetype: ${report.traderArchetype}
- Week 1 objective: ${report.weeklyObjectives[0]?.objective}
- Pathway classification: ${pathwayEvaluation.pathway} (Note: EVERY engaged user who replies thoughtfully can be offered a completely free 15-minute phone consultation with Spectre if appropriate—never push paid membership in SMS!)

Guidelines:
1. Acknowledge what ${assessment.firstName} just said specifically and warmly.
2. Ask 1 natural follow-up question about their progress or the specific challenge they mentioned.
3. Decide whether it is appropriate right now to offer them a **completely free 15-minute phone consultation with Spectre**:
   - Set "offerConsultation": true if they shared real challenges, asked for advice/guidance, expressed interest in speaking, or are actively engaged after 1-2 exchanges (unless already offered in history: alreadyOffered=${alreadyOffered}).
   - If offering the consultation, include a friendly invitation in replyText and mention they can pick a free 15-minute slot here: ${bookingUrl}
   - If they just said "thanks" or gave a super brief reply where asking a gentle question first feels more natural, set "offerConsultation": false and keep the chat natural.
4. Keep replyText concise and SMS-friendly (2-4 sentences, under 480 chars).
5. Return ONLY valid JSON: { "replyText": "...", "offerConsultation": boolean }`;

  const historyLines = smsHistory
    .slice(-8)
    .map((m) => `${m.direction === "outbound" ? "Spectre" : assessment.firstName}: ${m.body}`)
    .join("\n");

  try {
    const { content } = await callGroqChat(
      [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Recent SMS thread:\n${historyLines}\n\nLatest message from ${assessment.firstName}:\n"${inboundText}"`,
        },
      ],
      {
        models: [getFastModel(), getReportModel()],
        temperature: 0.6,
        maxTokens: 350,
        jsonMode: true,
      }
    );
    const parsed = SmsReplySchema.parse(extractJsonObject(content));
    return parsed;
  } catch {
    const shouldOffer = !alreadyOffered && inboundText.trim().length > 15;
    return {
      replyText: shouldOffer
        ? `Appreciate you sharing that, ${assessment.firstName}! What you mentioned around your progress makes total sense given your schedule. If it'd help to talk through that hurdle 1-on-1, we'd be happy to set up a completely free 15-minute phone consultation with Spectre—you can grab a slot here: ${bookingUrl}`
        : `Thanks for the update, ${assessment.firstName}! What part of your roadmap has felt easiest to stick with so far, and where did you hit the biggest friction?`,
      offerConsultation: shouldOffer,
    };
  }
}
