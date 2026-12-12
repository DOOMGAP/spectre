"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Ban,
  CalendarCheck,
  CheckCircle2,
  ExternalLink,
  FastForward,
  FileText,
  Mail,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { SubmissionRecord } from "@/lib/types";

type TabId = "pathway" | "stage3" | "email" | "raw";

const STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  not_consented: {
    label: "No SMS Consent",
    cls: "border-slate-600/40 bg-slate-800/40 text-slate-300",
  },
  scheduled: {
    label: "7-Day SMS Scheduled",
    cls: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
  sent_awaiting_reply: {
    label: "Check-In Sent · Awaiting Reply",
    cls: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  },
  replied_active: {
    label: "Replied · Active SMS Chat",
    cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  },
  consultation_offered: {
    label: "15-Min Call Offered",
    cls: "border-emerald-400/50 bg-emerald-500/20 text-emerald-200",
  },
  consultation_booked: {
    label: "15-Min Call Booked",
    cls: "border-emerald-400 bg-emerald-500/25 text-white",
  },
  completed_no_response: {
    label: "No Reply · Closed Quietly",
    cls: "border-slate-500/40 bg-slate-700/30 text-slate-300",
  },
};

function AdminConsoleInner() {
  const searchParams = useSearchParams();
  const initialSelected = searchParams.get("selected");

  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelected);
  const [tab, setTab] = useState<TabId>("pathway");
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [replyInput, setReplyInput] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/submissions", { cache: "no-store" });
      const data = (await res.json()) as { submissions?: SubmissionRecord[] };
      const list = data.submissions || [];
      setSubmissions(list);
      setSelectedId((prev) => {
        if (prev && list.some((s) => s.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const selected = submissions.find((s) => s.id === selectedId) ?? null;

  async function triggerSevenDaySms(id: string) {
    setBusyAction("trigger_sms");
    setToast(null);
    try {
      const res = await fetch("/api/cron/follow-ups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceSubmissionId: id }),
      });
      const data = (await res.json()) as { processedCount?: number };
      await loadAll();
      setToast(
        data.processedCount
          ? "7-day personalized SMS check-in generated and sent."
          : "No eligible scheduled SMS (already sent or no SMS consent)."
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function closeSilently(id: string) {
    setBusyAction("close_silent");
    setToast(null);
    try {
      await fetch(`/api/submissions/${id}/close-silent`, { method: "POST" });
      await loadAll();
      setToast("Marked as no response — Spectre will not send any follow-up spam.");
    } finally {
      setBusyAction(null);
    }
  }

  async function sendSimulatedReply(id: string, messageText: string) {
    if (!messageText.trim()) return;
    setBusyAction("reply");
    setToast(null);
    try {
      const res = await fetch("/api/sms/inbound", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: id, message: messageText }),
      });
      if (res.ok) {
        setReplyInput("");
        await loadAll();
      }
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
            Spectre Operations &amp; Automation
          </div>
          <h1 className="mt-1 text-2xl font-semibold text-white">
            Pathway Evaluation, Email Logs &amp; Stage 3 SMS Follow-Up
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <Link
            href="/"
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            + New Assessment
          </Link>
        </div>
      </div>

      {toast && (
        <div className="mb-5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          {toast}
        </div>
      )}

      {loading && submissions.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0e131b] p-10 text-center text-sm text-slate-400">
          Loading Spectre assessments...
        </div>
      ) : submissions.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0e131b] p-10 text-center">
          <p className="text-base font-medium text-white">No assessments submitted yet</p>
          <p className="mt-2 text-sm text-slate-400">
            Complete the Stage 1 interactive assessment first to inspect the AI report, Path A/B
            evaluation, email delivery, and 7-day SMS follow-up flow.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Launch Stage 1 Assessment
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[310px_1fr]">
          {/* Left Sidebar: Submissions */}
          <aside className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
              Participants ({submissions.length})
            </div>
            {submissions.map((sub) => {
              const active = sub.id === selected?.id;
              const isA = sub.pathwayEvaluation.pathway === "PATH_A";
              const st = STATUS_BADGES[sub.followUpStatus] ?? STATUS_BADGES.scheduled;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(sub.id);
                    setToast(null);
                  }}
                  className={`w-full rounded-xl border p-3.5 text-left transition cursor-pointer ${
                    active
                      ? "border-emerald-500/60 bg-emerald-500/[0.08]"
                      : "border-white/10 bg-[#0e131b] hover:border-white/25"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-white">
                      {sub.assessment.firstName} {sub.assessment.lastName}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isA
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                          : "bg-sky-500/20 text-sky-300 border border-sky-500/40"
                      }`}
                    >
                      {isA ? "PATH A" : "PATH B"}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-400 truncate">
                    {sub.report.traderArchetype} · {sub.assessment.email}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className={`rounded-md border px-2 py-0.5 text-[10px] ${st.cls}`}>
                      {st.label}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {new Date(sub.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Right Panel: Selected Participant Details */}
          {selected && (
            <div className="rounded-2xl border border-white/10 bg-[#0e131b] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold text-white">
                      {selected.assessment.firstName} {selected.assessment.lastName}
                    </h2>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        selected.pathwayEvaluation.pathway === "PATH_A"
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : "border-sky-500/40 bg-sky-500/15 text-sky-300"
                      }`}
                    >
                      {selected.pathwayEvaluation.pathway === "PATH_A"
                        ? "PATH A · Can Help Now (Paid Option Shown)"
                        : "PATH B · Free Ecosystem Only"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {selected.assessment.occupation} · Capital: {selected.assessment.discretionaryCapital} ·
                    Income: {selected.assessment.recurringIncome} · Score:{" "}
                    <strong className="text-white">{selected.pathwayEvaluation.readinessScore}/100</strong>
                  </p>
                </div>

                <Link
                  href={`/report/${selected.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
                >
                  Open Live Report
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Tabs */}
              <div className="mt-4 flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
                {[
                  { id: "pathway", label: "Pathway Evaluation", icon: Sparkles },
                  { id: "stage3", label: "Stage 3 · 7-Day SMS & Consult", icon: MessageSquare },
                  { id: "email", label: "Stage 2 · Email Delivery", icon: Mail },
                  { id: "raw", label: "Assessment Answers", icon: FileText },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id as TabId)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                        active
                          ? "bg-emerald-500 text-slate-950 font-semibold"
                          : "bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: PATHWAY EVALUATION */}
              {tab === "pathway" && (
                <div className="mt-5 space-y-5">
                  <div className="rounded-xl border border-white/10 bg-[#07090d]/85 p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                      AI Evaluation Reasoning (Internal)
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-200">
                      {selected.pathwayEvaluation.internalReasoning}
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {Object.entries(selected.pathwayEvaluation.criteriaBreakdown).map(
                      ([key, val]) => {
                        const badgeCls =
                          val.status === "strong"
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                            : val.status === "moderate"
                              ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                              : "border-rose-500/40 bg-rose-500/15 text-rose-300";
                        return (
                          <div
                            key={key}
                            className="rounded-xl border border-white/[0.08] bg-[#07090d]/70 p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold capitalize text-white">
                                {key.replace(/([A-Z])/g, " $1")}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${badgeCls}`}
                              >
                                {val.status}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-slate-400">{val.note}</p>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: STAGE 3 SMS & CONSULTATION */}
              {tab === "stage3" && (
                <div className="mt-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#07090d]/85 p-4">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        7-Day Follow-Up Status
                      </div>
                      <div className="text-sm font-medium text-white">
                        {STATUS_BADGES[selected.followUpStatus]?.label}
                      </div>
                      <div className="text-xs text-slate-400">
                        {selected.assessment.smsConsent
                          ? `SMS Consent: Granted (${selected.assessment.phone}) · Scheduled for ${
                              selected.followUpDueAt
                                ? new Date(selected.followUpDueAt).toLocaleString()
                                : "—"
                            }`
                          : "User did not opt in to SMS follow-up — zero texts will be sent."}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {selected.followUpStatus === "scheduled" && (
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => void triggerSevenDaySms(selected.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                        >
                          <FastForward className="h-3.5 w-3.5" />
                          {busyAction === "trigger_sms"
                            ? "Generating SMS..."
                            : "Fast-Forward 7 Days & Send Check-In"}
                        </button>
                      )}

                      {selected.followUpStatus === "sent_awaiting_reply" && (
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => void closeSilently(selected.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.09] cursor-pointer"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Simulate No Response (Stop Silently)
                        </button>
                      )}
                    </div>
                  </div>

                  {selected.consultationBooking && (
                    <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex items-center gap-3">
                      <CalendarCheck className="h-5 w-5 text-emerald-400 shrink-0" />
                      <div className="text-xs text-emerald-100">
                        <strong>Free 15-Min Consultation Booked:</strong>{" "}
                        {selected.consultationBooking.preferredSlot} (
                        {selected.consultationBooking.timezone})
                        {selected.consultationBooking.focusTopic &&
                          ` — Focus: "${selected.consultationBooking.focusTopic}"`}
                      </div>
                    </div>
                  )}

                  {/* SMS Conversation Thread */}
                  <div className="rounded-xl border border-white/10 bg-[#07090d] p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>SMS Conversation Thread (Remembers Assessment + Report)</span>
                      <span>
                        {selected.smsHistory.length}{" "}
                        {selected.smsHistory.length === 1 ? "message" : "messages"}
                      </span>
                    </div>

                    {selected.smsHistory.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-500">
                        {selected.followUpStatus === "scheduled"
                          ? 'No messages sent yet. Click "Fast-Forward 7 Days & Send Check-In" above to test the Day-7 SMS.'
                          : "No SMS messages for this participant."}
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                        {selected.smsHistory.map((m) => (
                          <div
                            key={m.id}
                            className={`flex flex-col ${
                              m.direction === "outbound" ? "items-start" : "items-end"
                            }`}
                          >
                            <div
                              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                                m.direction === "outbound"
                                  ? "border border-emerald-500/30 bg-emerald-500/10 text-slate-100"
                                  : "bg-white/10 text-white"
                              }`}
                            >
                              {m.body}
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500 px-1">
                              <span>
                                {m.direction === "outbound"
                                  ? "Spectre"
                                  : selected.assessment.firstName}
                              </span>
                              <span>·</span>
                              <span>{new Date(m.timestamp).toLocaleTimeString()}</span>
                              {m.offeredConsultation && (
                                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-300">
                                  15-Min Free Call Offered
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Reply Simulator */}
                    {selected.smsHistory.length > 0 &&
                      selected.followUpStatus !== "completed_no_response" && (
                        <div className="border-t border-white/[0.08] pt-3 space-y-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            <span className="text-[11px] text-slate-400 mr-1">
                              Quick test reply as {selected.assessment.firstName}:
                            </span>
                            {[
                              "Hey! I started journaling like the roadmap said, but I still got frustrated after 2 losses yesterday.",
                              "Honestly been busy with work and stuck on how to size my trades safely.",
                            ].map((preset, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setReplyInput(preset)}
                                className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-slate-300 hover:bg-white/[0.08] cursor-pointer"
                              >
                                Preset {idx + 1}
                              </button>
                            ))}
                          </div>

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={replyInput}
                              onChange={(e) => setReplyInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  void sendSimulatedReply(selected.id, replyInput);
                                }
                              }}
                              placeholder={`Simulate ${selected.assessment.firstName} replying by text...`}
                              className="flex-1 rounded-xl border border-white/15 bg-[#0e131b] px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={busyAction !== null || !replyInput.trim()}
                              onClick={() => void sendSimulatedReply(selected.id, replyInput)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                            >
                              <Send className="h-3.5 w-3.5" />
                              {busyAction === "reply" ? "Replying..." : "Send Reply"}
                            </button>
                          </div>
                        </div>
                      )}

                    {selected.followUpStatus === "completed_no_response" && (
                      <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-xs text-slate-400">
                        <ShieldAlert className="h-4 w-4 text-slate-400 shrink-0" />
                        No response received — conversation closed silently per Spectre’s no-spam rule.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: STAGE 2 EMAIL */}
              {tab === "email" && (
                <div className="mt-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#07090d]/85 p-4 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-white font-medium">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        To: {selected.emailDelivery.to} · Subject: {selected.emailDelivery.subject}
                      </div>
                      <div className="text-slate-400">
                        Delivery mode: <strong>{selected.emailDelivery.status}</strong> ·{" "}
                        {new Date(selected.emailDelivery.sentAt).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-white/15 bg-[#07090d]">
                    <iframe
                      title="Email Preview"
                      srcDoc={selected.emailDelivery.htmlPreview}
                      className="h-[540px] w-full bg-[#07090d]"
                    />
                  </div>
                </div>
              )}

              {/* TAB 4: RAW ASSESSMENT */}
              {tab === "raw" && (
                <div className="mt-5 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    {Object.entries(selected.assessment)
                      .filter(([k]) => k !== "adaptiveFollowUps")
                      .map(([k, v]) => (
                        <div
                          key={k}
                          className="rounded-xl border border-white/[0.07] bg-[#07090d]/70 p-3"
                        >
                          <div className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">
                            {k.replace(/([A-Z])/g, " $1")}
                          </div>
                          <div className="mt-1 text-slate-100">
                            {Array.isArray(v) ? v.join(", ") : String(v)}
                          </div>
                        </div>
                      ))}
                  </div>

                  {selected.assessment.adaptiveFollowUps.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                        AI Adaptive Follow-Up Q&amp;A
                      </div>
                      {selected.assessment.adaptiveFollowUps.map((q) => (
                        <div
                          key={q.id}
                          className="rounded-xl border border-white/10 bg-[#07090d]/70 p-3.5 text-xs"
                        >
                          <div className="font-medium text-white">{q.question}</div>
                          <div className="mt-1.5 text-emerald-300">Answer: {q.answer}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-slate-400">
          Loading Console...
        </div>
      }
    >
      <AdminConsoleInner />
    </Suspense>
  );
}
