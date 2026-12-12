import { NextResponse } from "next/server";
import { z } from "zod";
import { getSubmissionById, updateSubmission } from "@/lib/db";

const BookingSchema = z.object({
  submissionId: z.string().min(1),
  preferredSlot: z.string().min(1),
  timezone: z.string().min(1),
  focusTopic: z.string().optional().default(""),
});

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = BookingSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid booking details" }, { status: 400 });
    }

    const { submissionId, preferredSlot, timezone, focusTopic } = parsed.data;
    const existing = await getSubmissionById(submissionId);
    if (!existing) {
      return NextResponse.json({ error: "Assessment record not found" }, { status: 404 });
    }

    const updated = await updateSubmission(submissionId, (sub) => ({
      ...sub,
      followUpStatus: "consultation_booked",
      consultationBooking: {
        bookedAt: new Date().toISOString(),
        preferredSlot,
        timezone,
        focusTopic,
      },
    }));

    return NextResponse.json({ submission: updated });
  } catch (err) {
    console.error("[SPECTRE] booking error:", err);
    return NextResponse.json({ error: "Failed to book consultation" }, { status: 500 });
  }
}
