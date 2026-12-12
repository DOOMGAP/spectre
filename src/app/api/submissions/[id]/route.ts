import { NextResponse } from "next/server";
import { getSubmissionById } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const submission = await getSubmissionById(id);
    if (!submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    }
    return NextResponse.json({ submission });
  } catch (err) {
    console.error("[SPECTRE] get submission error:", err);
    return NextResponse.json({ error: "Failed to load submission" }, { status: 500 });
  }
}
