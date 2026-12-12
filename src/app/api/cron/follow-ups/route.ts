import { NextResponse } from "next/server";
import { getSubmissionById, listSubmissions, updateSubmission } from "@/lib/db";
import { generateSevenDayFollowUpSms } from "@/lib/groq";
import { sendSmsMessage } from "@/lib/sms";

async function processDueFollowUps(forceSubmissionId?: string) {
  const now = new Date();
  const candidates = forceSubmissionId
    ? [await getSubmissionById(forceSubmissionId)].filter((x): x is NonNullable<typeof x> => Boolean(x))
    : await listSubmissions();

  const processed: { id: string; firstName: string; message: string; status: string }[] = [];

  for (const sub of candidates) {
    if (!sub.assessment.smsConsent || !sub.assessment.phone) {
      continue;
    }

    // Strict one-shot rule: only send if status is still "scheduled" (never chase non-responders!)
    const isDue =
      forceSubmissionId === sub.id
        ? sub.followUpStatus === "scheduled"
        : sub.followUpStatus === "scheduled" &&
          sub.followUpDueAt !== null &&
          new Date(sub.followUpDueAt).getTime() <= now.getTime();

    if (!isDue) continue;

    const smsBody = await generateSevenDayFollowUpSms(sub);
    const smsRecord = await sendSmsMessage({
      to: sub.assessment.phone,
      body: smsBody,
      offeredConsultation: false,
    });

    await updateSubmission(sub.id, (existing) => ({
      ...existing,
      followUpStatus: "sent_awaiting_reply",
      followUpSentAt: now.toISOString(),
      smsHistory: [...existing.smsHistory, smsRecord],
    }));

    processed.push({
      id: sub.id,
      firstName: sub.assessment.firstName,
      message: smsBody,
      status: "sent_awaiting_reply",
    });
  }

  return processed;
}

export async function POST(req: Request) {
  try {
    let forceSubmissionId: string | undefined;
    try {
      const body = (await req.json()) as { forceSubmissionId?: string };
      forceSubmissionId = body.forceSubmissionId;
    } catch {
      // Empty body allowed for cron triggers
    }

    const processed = await processDueFollowUps(forceSubmissionId);
    return NextResponse.json({
      processedCount: processed.length,
      processed,
    });
  } catch (err) {
    console.error("[SPECTRE] follow-up cron error:", err);
    return NextResponse.json({ error: "Failed to run 7-day follow-ups" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (secret && authHeader && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const processed = await processDueFollowUps();
  return NextResponse.json({
    processedCount: processed.length,
    processed,
  });
}
