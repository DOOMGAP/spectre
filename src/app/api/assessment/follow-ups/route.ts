import { NextResponse } from "next/server";
import { generateAdaptiveFollowUps } from "@/lib/groq";
import type { AssessmentInput } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<AssessmentInput>;
    const result = await generateAdaptiveFollowUps(body);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[SPECTRE] adaptive follow-ups error:", err);
    return NextResponse.json(
      { error: "Unable to generate adaptive follow-up questions." },
      { status: 500 }
    );
  }
}
