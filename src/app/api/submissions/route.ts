import { NextResponse } from "next/server";
import { listSubmissions } from "@/lib/db";

export async function GET() {
  try {
    const submissions = await listSubmissions();
    return NextResponse.json({ submissions });
  } catch (err) {
    console.error("[SPECTRE] list submissions error:", err);
    return NextResponse.json({ error: "Failed to load submissions" }, { status: 500 });
  }
}
