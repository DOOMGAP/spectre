import { NextResponse } from "next/server";
import { findSubmissionByPhone, getSubmissionById, updateSubmission } from "@/lib/db";
import { generateSmsConversationReply } from "@/lib/groq";
import { sendSmsMessage } from "@/lib/sms";
import type { SmsMessageRecord } from "@/lib/types";

function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";
    const isFormEncoded = contentType.includes("application/x-www-form-urlencoded");

    let submissionId: string | undefined;
    let fromPhone = "";
    let inboundText = "";

    if (isFormEncoded) {
      const form = new URLSearchParams(await req.text());
      fromPhone = form.get("From") || "";
      inboundText = (form.get("Body") || "").trim();
    } else {
      const json = (await req.json()) as {
        submissionId?: string;
        fromPhone?: string;
        message?: string;
      };
      submissionId = json.submissionId;
      fromPhone = json.fromPhone || "";
      inboundText = (json.message || "").trim();
    }

    if (!inboundText) {
      return NextResponse.json({ error: "Inbound message body is required" }, { status: 400 });
    }

    const submission = submissionId
      ? await getSubmissionById(submissionId)
      : await findSubmissionByPhone(fromPhone);

    if (!submission) {
      return NextResponse.json({ error: "Matching submission not found" }, { status: 404 });
    }

    const now = new Date().toISOString();
    const inboundRecord: SmsMessageRecord = {
      id: `sms_in_${Date.now().toString(36)}`,
      direction: "inbound",
      body: inboundText,
      timestamp: now,
      providerStatus: isFormEncoded ? "inbound_webhook" : "inbound_simulated",
    };

    const withInbound = await updateSubmission(submission.id, (existing) => ({
      ...existing,
      followUpStatus:
        existing.followUpStatus === "consultation_booked"
          ? "consultation_booked"
          : "replied_active",
      smsHistory: [...existing.smsHistory, inboundRecord],
    }));

    if (!withInbound) {
      return NextResponse.json({ error: "Submission update failed" }, { status: 500 });
    }

    // Generate natural, context-aware Groq AI reply (referencing assessment & report)
    const { replyText, offerConsultation } = await generateSmsConversationReply(
      withInbound,
      inboundText
    );

    let outboundRecord: SmsMessageRecord;
    if (isFormEncoded) {
      // TwiML delivers the reply directly for Twilio webhooks without duplicate REST call
      outboundRecord = {
        id: `sms_out_${Date.now().toString(36)}`,
        direction: "outbound",
        body: replyText,
        timestamp: new Date().toISOString(),
        providerStatus: "sent_twilio",
        offeredConsultation: offerConsultation,
      };
    } else {
      outboundRecord = await sendSmsMessage({
        to: withInbound.assessment.phone,
        body: replyText,
        offeredConsultation: offerConsultation,
      });
    }

    const updated = await updateSubmission(submission.id, (existing) => ({
      ...existing,
      followUpStatus:
        existing.followUpStatus === "consultation_booked"
          ? "consultation_booked"
          : offerConsultation || existing.followUpStatus === "consultation_offered"
            ? "consultation_offered"
            : "replied_active",
      smsHistory: [...existing.smsHistory, outboundRecord],
    }));

    if (isFormEncoded) {
      const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${escapeXml(replyText)}</Message></Response>`;
      return new NextResponse(twiml, {
        status: 200,
        headers: { "Content-Type": "text/xml" },
      });
    }

    return NextResponse.json({
      submission: updated,
      reply: outboundRecord,
      offerConsultation,
    });
  } catch (err) {
    console.error("[SPECTRE] inbound SMS error:", err);
    return NextResponse.json({ error: "Failed to process SMS reply" }, { status: 500 });
  }
}
