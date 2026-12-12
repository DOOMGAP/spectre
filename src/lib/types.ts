export interface AdaptiveFollowUpItem {
  id: string;
  question: string;
  contextHint: string;
  answer: string;
}

export interface AssessmentInput {
  // Identity & Personal Circumstances
  firstName: string;
  lastName: string;
  ageRange: string;
  occupation: string;
  workSchedule: string;

  // Financial Situation
  recurringIncome: string;
  discretionaryCapital: string;
  financialPressure: string;

  // Trading Experience & Knowledge
  tradingExperience: string;
  instrumentsTraded: string[];
  stocksOptionsScenario: string;

  // Time & Resources
  weeklyHours: string;
  marketWindow: string;

  // Psychology, Discipline & Behavioral Patterns
  lossStreakReaction: string;
  fomoReaction: string;
  disciplineConsistency: string;

  // Goals, Obstacles & Needs
  primaryGoal: string;
  timelineExpectation: string;
  biggestFrustration: string;
  whatTheyNeedHelpWith: string;

  // AI Adaptive Follow-Ups
  adaptiveFollowUps: AdaptiveFollowUpItem[];

  // Contact & Consent
  email: string;
  phone: string;
  emailConsent: boolean;
  smsConsent: boolean;
}

export interface PersonalizedReport {
  headline: string;
  greetingSummary: string;
  traderArchetype: string;
  currentProfileAnalysis: string;
  strengths: string[];
  weaknessesAndBlindSpots: string[];
  biggestOpportunities: string[];
  roadmapPhases: {
    phase: string;
    timeframe: string;
    focus: string;
    milestones: string[];
  }[];
  weeklyObjectives: {
    week: string;
    objective: string;
    timeAllocation: string;
  }[];
  recommendedResources: {
    title: string;
    format: string;
    whyForYou: string;
    tier: "free" | "community" | "membership";
  }[];
  nextFocus7Days: string;
  generatedBy: "groq" | "fallback";
  modelUsed: string;
}

export type CriteriaRating = "strong" | "moderate" | "limited";

export interface PathwayEvaluation {
  pathway: "PATH_A" | "PATH_B";
  readinessScore: number;
  criteriaBreakdown: {
    recurringIncome: { status: CriteriaRating; note: string };
    discretionaryCapital: { status: CriteriaRating; note: string };
    tradingExperience: { status: CriteriaRating; note: string };
    availableTime: { status: CriteriaRating; note: string };
    realisticExpectations: { status: CriteriaRating; note: string };
    riskAwareness: { status: CriteriaRating; note: string };
    commitment: { status: CriteriaRating; note: string };
    genuineInterest: { status: CriteriaRating; note: string };
  };
  internalReasoning: string;
  userFacingNextStepTitle: string;
  userFacingNextStepMessage: string;
  evaluatedBy: "groq" | "fallback";
}

export type FollowUpStatus =
  | "not_consented"
  | "scheduled"
  | "sent_awaiting_reply"
  | "replied_active"
  | "consultation_offered"
  | "consultation_booked"
  | "completed_no_response";

export interface SmsMessageRecord {
  id: string;
  direction: "outbound" | "inbound";
  body: string;
  timestamp: string;
  providerStatus: "sent_twilio" | "simulated_local" | "inbound_webhook" | "inbound_simulated";
  offeredConsultation?: boolean;
}

export interface ConsultationBooking {
  bookedAt: string;
  preferredSlot: string;
  timezone: string;
  focusTopic: string;
}

export interface EmailDeliveryRecord {
  status: "sent_resend" | "sent_smtp" | "simulated_local" | "failed";
  sentAt: string;
  to: string;
  subject: string;
  htmlPreview: string;
  errorMessage?: string;
}

export interface SubmissionRecord {
  id: string;
  createdAt: string;
  assessment: AssessmentInput;
  report: PersonalizedReport;
  pathwayEvaluation: PathwayEvaluation;
  emailDelivery: EmailDeliveryRecord;
  followUpStatus: FollowUpStatus;
  followUpDueAt: string | null;
  followUpSentAt: string | null;
  smsHistory: SmsMessageRecord[];
  consultationBooking: ConsultationBooking | null;
}
