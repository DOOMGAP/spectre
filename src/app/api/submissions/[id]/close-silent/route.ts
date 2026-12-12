import { NextResponse } from "next/server";
import { updateSubmission } from "@/lib/db";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const updated = await updateSubmission(id, (existing) => ({
    ...existing,
    followUpStatus: "completed_no_response",
  }));

  if (!updated) {
    return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  }
  return NextResponse.json({ submission: updated });
}
