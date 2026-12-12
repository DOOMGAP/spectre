"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Calendar, CheckCircle2, Clock, PhoneCall } from "lucide-react";

const SLOTS = [
  "Tomorrow · 10:00 AM",
  "Tomorrow · 2:30 PM",
  "In 2 Days · 11:30 AM",
  "In 2 Days · 5:00 PM",
  "In 3 Days · 1:00 PM",
];

function BookingForm() {
  const searchParams = useSearchParams();
  const submissionId = searchParams.get("id") || "";

  const [selectedSlot, setSelectedSlot] = useState(SLOTS[0]);
  const [timezone, setTimezone] = useState("America/New_York (EST/EDT)");
  const [focusTopic, setFocusTopic] = useState("");
  const [saving, setSaving] = useState(false);
  const [booked, setBooked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!submissionId) {
      setError("Missing assessment ID in booking link.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/consultation/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId,
          preferredSlot: selectedSlot,
          timezone,
          focusTopic,
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "Unable to book slot");
      }
      setBooked(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed");
    } finally {
      setSaving(false);
    }
  }

  if (booked) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-emerald-500/35 bg-[#0e131b] p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-semibold text-white">
          Your Free 15-Minute Spectre Call Is Confirmed
        </h1>
        <p className="mt-3 text-sm text-slate-300">
          We’ve reserved <strong className="text-white">{selectedSlot}</strong> ({timezone}).
          Spectre will review your original assessment and roadmap beforehand so every minute is
          focused on your real questions.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href={`/report/${submissionId}`}
            className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.06]"
          >
            Back to My Report
          </Link>
          <Link
            href={`/admin?selected=${submissionId}`}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            View in Console
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleConfirm}
      className="mx-auto max-w-lg rounded-2xl border border-white/10 bg-[#0e131b] p-6 sm:p-8 space-y-5"
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
        <PhoneCall className="h-3.5 w-3.5" />
        Completely Free · 15-Minute Phone Consultation
      </div>
      <h1 className="text-2xl font-semibold text-white">
        Book Your 15-Minute Check-In Call With Spectre
      </h1>
      <p className="text-sm leading-relaxed text-slate-400">
        No obligation, no hard pitch—just 15 focused minutes to walk through the challenges you’ve
        hit since receiving your roadmap.
      </p>

      <div>
        <label className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-300">
          <Calendar className="h-3.5 w-3.5 text-emerald-400" />
          Choose a 15-Minute Window
        </label>
        <div className="grid gap-2">
          {SLOTS.map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setSelectedSlot(slot)}
              className={`rounded-xl border px-4 py-2.5 text-left text-sm transition cursor-pointer ${
                selectedSlot === slot
                  ? "border-emerald-500 bg-emerald-500/15 text-white"
                  : "border-white/10 bg-[#07090d] text-slate-300 hover:border-white/25"
              }`}
            >
              {slot}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
          <Clock className="h-3.5 w-3.5 text-emerald-400" />
          Your Timezone
        </label>
        <input
          type="text"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          className="w-full rounded-xl border border-white/15 bg-[#07090d] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-300">
          What would you most like to cover on the call? (optional)
        </label>
        <textarea
          rows={3}
          value={focusTopic}
          onChange={(e) => setFocusTopic(e.target.value)}
          placeholder="e.g., Staying disciplined after two red days..."
          className="w-full rounded-xl border border-white/15 bg-[#07090d] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
      >
        {saving ? "Confirming..." : "Confirm Free 15-Minute Consultation"}
      </button>
    </form>
  );
}

export default function BookPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="text-center text-sm text-slate-400">Loading...</div>}>
        <BookingForm />
      </Suspense>
    </div>
  );
}
