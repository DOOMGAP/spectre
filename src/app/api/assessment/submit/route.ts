import { NextResponse } from "next/server";
import { z } from "zod";
import { saveSubmission } from "@/lib/db";
import { sendReportEmail } from "@/lib/email";
import { evaluateUserPathway, generatePersonalizedReport } from "@/lib/groq";
import type { AssessmentInput, SubmissionRecord } from "@/lib/types";

const SubmissionSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().optional().default(""),
  ageRange: z.string().min(1),
  occupation: z.string().trim().min(1),
  workSchedule: z.string().min(1),
  recurringIncome: z.string().min(1),
  discretionaryCapital: z.string().min(1),
  financialPressure: z.string().min(1),
  tradingExperience: z.string().min(1),
  instrumentsTraded: z.array(z.string()).min(1),
  stocksOptionsScenario: z.string().min(1),
  weeklyHours: z.string().min(1),
  marketWindow: z.string().min(1),
  lossStreakReaction: z.string().min(1),
  fomoReaction: z.string().min(1),
  disciplineConsistency: z.string().min(1),
  primaryGoal: z.string().min(1),
  timelineExpectation: z.string().min(1),
  biggestFrustration: z.string().trim().min(3),
  whatTheyNeedHelpWith: z.string().trim().min(3),
  adaptiveFollowUps: z
    .array(
      z.object({
        id: z.string(),
        question: z.string(),
        contextHint: z.string(),
        answer: z.string(),
      })
    )
    .default([]),
  email: z.string().trim().email("Valid email is required"),
  phone: z.string().trim().optional().default(""),
  emailConsent: z.boolean().refine((v) => v === true, "Email consent is required to deliver your report"),
  smsConsent: z.boolean().default(false),
});

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = SubmissionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid assessment submission", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const assessment: AssessmentInput = parsed.data;
    const id = `spc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date();

    // Stage 2A: Generate personalized report with Groq
    const report = await generatePersonalizedReport(assessment);

    // Stage 2B: Evaluate report + assessment against Two User Pathways
    const pathwayEvaluation = await evaluateUserPathway(assessment, report);

    // Stage 2C: Deliver initial personalized report by EMAIL immediately
    const emailDelivery = await sendReportEmail({
      reportId: id,
      assessment,
      report,
      pathway: pathwayEvaluation,
    });

    // Stage 3: Schedule 7-day automated SMS check-in ONLY if user explicitly consented and provided phone
    const hasSmsOptIn = Boolean(assessment.smsConsent && assessment.phone.trim().length >= 7);
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const record: SubmissionRecord = {
      id,
      createdAt: now.toISOString(),
      assessment,
      report,
      pathwayEvaluation,
      emailDelivery,
      followUpStatus: hasSmsOptIn ? "scheduled" : "not_consented",
      followUpDueAt: hasSmsOptIn ? sevenDaysLater : null,
      followUpSentAt: null,
      smsHistory: [],
      consultationBooking: null,
    };

    await saveSubmission(record);

    return NextResponse.json({ id, submission: record }, { status: 201 });
  } catch (err) {
    console.error("[SPECTRE] submit error:", err);
    return NextResponse.json(
      { error: "Failed to process assessment and generate report." },
      { status: 500 }
    );
  }
}
