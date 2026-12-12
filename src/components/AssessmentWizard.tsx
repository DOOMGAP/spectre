"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ASSESSMENT_STEPS, type AssessmentStepDef } from "@/lib/assessment-questions";
import type { AdaptiveFollowUpItem, AssessmentInput } from "@/lib/types";

const INITIAL_DATA: AssessmentInput = {
  firstName: "",
  lastName: "",
  ageRange: "",
  occupation: "",
  workSchedule: "",
  recurringIncome: "",
  discretionaryCapital: "",
  financialPressure: "",
  tradingExperience: "",
  instrumentsTraded: [],
  stocksOptionsScenario: "",
  weeklyHours: "",
  marketWindow: "",
  lossStreakReaction: "",
  fomoReaction: "",
  disciplineConsistency: "",
  primaryGoal: "",
  timelineExpectation: "",
  biggestFrustration: "",
  whatTheyNeedHelpWith: "",
  adaptiveFollowUps: [],
  email: "",
  phone: "",
  emailConsent: true,
  smsConsent: false,
};

function resolveText(
  val: string | ((answers: Record<string, unknown>) => string) | undefined,
  answers: AssessmentInput
): string {
  if (!val) return "";
  return typeof val === "function" ? val(answers as unknown as Record<string, unknown>) : val;
}

export function AssessmentWizard() {
  const router = useRouter();
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<AssessmentInput>(INITIAL_DATA);
  const [error, setError] = useState<string | null>(null);

  const [loadingAdaptive, setLoadingAdaptive] = useState(false);
  const [adaptiveLoaded, setAdaptiveLoaded] = useState(false);
  const [adaptiveSource, setAdaptiveSource] = useState<"groq" | "fallback" | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitPhase, setSubmitPhase] = useState("");

  const step: AssessmentStepDef = ASSESSMENT_STEPS[stepIdx];
  const progressPct = Math.round((stepIdx / (ASSESSMENT_STEPS.length - 1)) * 100);

  const currentOptions = useMemo(() => {
    if (!step.options) return [];
    return typeof step.options === "function"
      ? step.options(answers as unknown as Record<string, unknown>)
      : step.options;
  }, [step, answers]);

  // Fetch AI-generated adaptive follow-ups when reaching the adaptive_ai step
  useEffect(() => {
    if (step.kind !== "adaptive_ai" || adaptiveLoaded || loadingAdaptive) return;

    let cancelled = false;
    setLoadingAdaptive(true);

    fetch("/api/assessment/follow-ups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(answers),
    })
      .then((res) => res.json())
      .then((data: { questions?: AdaptiveFollowUpItem[]; source?: "groq" | "fallback" }) => {
        if (cancelled) return;
        if (Array.isArray(data.questions) && data.questions.length > 0) {
          setAnswers((prev) => ({
            ...prev,
            adaptiveFollowUps: data.questions!,
          }));
          setAdaptiveSource(data.source ?? "groq");
        }
        setAdaptiveLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setAdaptiveLoaded(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingAdaptive(false);
      });

    return () => {
      cancelled = true;
    };
  }, [step.kind, adaptiveLoaded, loadingAdaptive, answers]);

  function validateCurrentStep(): string | null {
    if (step.kind === "intro") return null;

    if (step.kind === "text" || step.kind === "textarea") {
      const val = String((answers as unknown as Record<string, unknown>)[step.field!] ?? "").trim();
      if (step.required && val.length < (step.kind === "textarea" ? 5 : 1)) {
        return step.kind === "textarea"
          ? "Please share a brief, honest answer (at least a few words)."
          : "Please enter an answer to continue.";
      }
      return null;
    }

    if (step.kind === "single") {
      const val = String((answers as unknown as Record<string, unknown>)[step.field!] ?? "");
      if (step.required && !val) return "Please choose the option that fits best.";
      return null;
    }

    if (step.kind === "multi") {
      const arr = ((answers as unknown as Record<string, unknown>)[step.field!] as string[]) || [];
      if (step.required && arr.length === 0) return "Select at least one option.";
      return null;
    }

    if (step.kind === "adaptive_ai") {
      if (loadingAdaptive) return "Generating your personalized follow-up questions...";
      const unanswered = answers.adaptiveFollowUps.some((q) => q.answer.trim().length < 3);
      if (unanswered) return "Please answer both tailored follow-up questions so your report is accurate.";
      return null;
    }

    if (step.kind === "contact") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answers.email.trim())) {
        return "Please enter a valid email address so we can deliver your report.";
      }
      if (!answers.emailConsent) {
        return "Please confirm consent to receive your personalized report via email.";
      }
      if (answers.smsConsent && answers.phone.trim().replace(/[^\d]/g, "").length < 7) {
        return "Please enter a valid phone number for your 7-day SMS check-in (or uncheck SMS opt-in).";
      }
      return null;
    }

    return null;
  }

  function goNext() {
    const err = validateCurrentStep();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    if (stepIdx < ASSESSMENT_STEPS.length - 1) {
      setStepIdx((i) => i + 1);
    }
  }

  function goBack() {
    setError(null);
    if (stepIdx > 0) {
      setStepIdx((i) => i - 1);
    }
  }

  function handleSingleSelect(value: string) {
    if (!step.field) return;
    setError(null);
    setAnswers((prev) => ({ ...prev, [step.field!]: value }));
    // Smooth Typeform-style auto-advance
    setTimeout(() => {
      setStepIdx((i) => (i === stepIdx && i < ASSESSMENT_STEPS.length - 1 ? i + 1 : i));
    }, 220);
  }

  function handleMultiToggle(value: string) {
    if (!step.field) return;
    setError(null);
    setAnswers((prev) => {
      const existing = prev.instrumentsTraded;
      let next: string[];
      if (value === "none_yet") {
        next = existing.includes("none_yet") ? [] : ["none_yet"];
      } else {
        const withoutNone = existing.filter((v) => v !== "none_yet");
        next = withoutNone.includes(value)
          ? withoutNone.filter((v) => v !== value)
          : [...withoutNone, value];
      }
      return { ...prev, instrumentsTraded: next };
    });
  }

  async function handleSubmit() {
    const err = validateCurrentStep();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setSubmitting(true);
    setSubmitPhase("Analyzing your profile, psychology & capital reality...");

    const timer1 = setTimeout(() => {
      setSubmitPhase("Building your personalized educational roadmap & weekly objectives...");
    }, 1800);
    const timer2 = setTimeout(() => {
      setSubmitPhase("Evaluating pathway alignment & emailing your report...");
    }, 3800);

    try {
      const res = await fetch("/api/assessment/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(answers),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !data.id) {
        throw new Error(data.error || "Failed to generate report");
      }
      router.push(`/report/${data.id}`);
    } catch (e) {
      setSubmitting(false);
      setError(e instanceof Error ? e.message : "Something went wrong submitting your assessment.");
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
    }
  }

  // Keyboard support: Enter advances text/single/intro steps
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && step.kind !== "textarea" && step.kind !== "adaptive_ai" && step.kind !== "contact") {
      e.preventDefault();
      goNext();
    }
  }

  if (submitting) {
    return (
      <div className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0e131b] p-8 text-center shadow-2xl">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/40 bg-emerald-500/10">
          <Sparkles className="h-8 w-8 animate-pulse text-emerald-400" />
        </div>
        <h2 className="text-2xl font-semibold text-white">
          Crafting {answers.firstName ? `${answers.firstName}’s` : "Your"} Personalized Report
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">{submitPhase}</p>
        <div className="mt-8 h-1.5 w-64 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-emerald-500 to-amber-400" />
        </div>
      </div>
    );
  }

  return (
    <div onKeyDown={handleKeyDown} className="mx-auto max-w-2xl">
      {/* Progress Header */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-[0.16em] text-emerald-400">
            {step.section}
          </span>
          <span className="text-slate-400">
            {stepIdx === 0 ? "3–4 min interactive assessment" : `${progressPct}% complete`}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-amber-300 transition-all duration-300"
            style={{ width: `${Math.max(stepIdx === 0 ? 4 : progressPct, 4)}%` }}
          />
        </div>
      </div>

      {/* Main Card */}
      <div
        key={step.id}
        className="animate-step-in rounded-2xl border border-white/[0.09] bg-[#0e131b]/95 p-6 shadow-2xl sm:p-9"
      >
        {step.kind === "intro" && (
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Stage 1 · Personalized Assessment · Zero Judgment
            </div>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
              {resolveText(step.title, answers)}
            </h1>
            <p className="text-base leading-relaxed text-slate-300">
              {resolveText(step.subtitle, answers)}
            </p>

            <div className="grid gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 text-sm text-slate-300 sm:grid-cols-3">
              <div>
                <div className="font-semibold text-emerald-400">Why Honesty Wins</div>
                <p className="mt-1 text-xs text-slate-400">
                  Exaggerating capital or experience gives you the wrong plan. Real answers unlock real value.
                </p>
              </div>
              <div>
                <div className="font-semibold text-amber-300">Everyone Gets a Plan</div>
                <p className="mt-1 text-xs text-slate-400">
                  Regardless of account size, you immediately receive a full custom roadmap on-screen &amp; by email.
                </p>
              </div>
              <div>
                <div className="font-semibold text-sky-300">Adaptive AI Depth</div>
                <p className="mt-1 text-xs text-slate-400">
                  Behavioral scenarios + tailored AI follow-ups tuned to your exact routine.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 cursor-pointer"
              >
                Start Personal Assessment
                <ArrowRight className="h-4 w-4" />
              </button>
              <span className="ml-4 text-xs text-slate-500">Press Enter ↵</span>
            </div>
          </div>
        )}

        {step.kind !== "intro" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold leading-snug text-white sm:text-[26px]">
                {resolveText(step.title, answers)}
              </h2>
              {step.subtitle && (
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {resolveText(step.subtitle, answers)}
                </p>
              )}
            </div>

            {/* Text Input */}
            {step.kind === "text" && step.field && (
              <input
                type="text"
                autoFocus
                value={String((answers as unknown as Record<string, unknown>)[step.field] ?? "")}
                onChange={(e) => {
                  setError(null);
                  setAnswers((prev) => ({ ...prev, [step.field!]: e.target.value }));
                }}
                placeholder={step.placeholder}
                className="w-full rounded-xl border border-white/15 bg-[#07090d] px-4 py-3.5 text-base text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            )}

            {/* Textarea Input */}
            {step.kind === "textarea" && step.field && (
              <textarea
                rows={4}
                autoFocus
                value={String((answers as unknown as Record<string, unknown>)[step.field] ?? "")}
                onChange={(e) => {
                  setError(null);
                  setAnswers((prev) => ({ ...prev, [step.field!]: e.target.value }));
                }}
                placeholder={step.placeholder}
                className="w-full rounded-xl border border-white/15 bg-[#07090d] px-4 py-3.5 text-base text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            )}

            {/* Single Select */}
            {step.kind === "single" && step.field && (
              <div className="space-y-2.5">
                {currentOptions.map((opt, idx) => {
                  const selected =
                    String((answers as unknown as Record<string, unknown>)[step.field!] ?? "") ===
                    opt.value;
                  const letter = String.fromCharCode(65 + idx);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSingleSelect(opt.value)}
                      className={`group flex w-full items-start gap-3.5 rounded-xl border px-4 py-3.5 text-left transition cursor-pointer ${
                        selected
                          ? "border-emerald-500 bg-emerald-500/12 text-white"
                          : "border-white/10 bg-[#07090d]/70 text-slate-200 hover:border-white/25 hover:bg-white/[0.04]"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold ${
                          selected
                            ? "border-emerald-400 bg-emerald-500 text-slate-950"
                            : "border-white/15 bg-white/[0.04] text-slate-400 group-hover:border-white/30"
                        }`}
                      >
                        {selected ? <Check className="h-3.5 w-3.5" /> : letter}
                      </span>
                      <div className="flex-1">
                        <div className="text-sm font-medium sm:text-[15px]">{opt.label}</div>
                        {opt.sublabel && (
                          <div className="mt-0.5 text-xs text-slate-400">{opt.sublabel}</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Multi Select */}
            {step.kind === "multi" && (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {currentOptions.map((opt) => {
                  const selected = answers.instrumentsTraded.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleMultiToggle(opt.value)}
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition cursor-pointer ${
                        selected
                          ? "border-emerald-500 bg-emerald-500/12 text-white"
                          : "border-white/10 bg-[#07090d]/70 text-slate-200 hover:border-white/25"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          selected
                            ? "border-emerald-400 bg-emerald-500 text-slate-950"
                            : "border-white/20 bg-transparent"
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* AI Adaptive Follow-Ups */}
            {step.kind === "adaptive_ai" && (
              <div className="space-y-5">
                {loadingAdaptive ? (
                  <div className="flex items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-5 text-sm text-emerald-200">
                    <Sparkles className="h-5 w-5 animate-spin text-emerald-400" />
                    <span>
                      Spectre AI is reviewing your answers to craft 2 personalized follow-up questions...
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1.5 text-emerald-400">
                        <Sparkles className="h-3.5 w-3.5" />
                        {adaptiveSource === "groq"
                          ? "Tailored live by Spectre AI (Groq)"
                          : "Personalized diagnostic follow-ups"}
                      </span>
                    </div>

                    {answers.adaptiveFollowUps.map((item, idx) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/10 bg-[#07090d]/80 p-4 space-y-2.5"
                      >
                        <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                          Follow-Up {idx + 1}
                        </div>
                        <p className="text-sm font-medium leading-relaxed text-white">
                          {item.question}
                        </p>
                        <p className="text-xs text-slate-400">{item.contextHint}</p>
                        <textarea
                          rows={3}
                          value={item.answer}
                          onChange={(e) => {
                            const val = e.target.value;
                            setError(null);
                            setAnswers((prev) => ({
                              ...prev,
                              adaptiveFollowUps: prev.adaptiveFollowUps.map((q) =>
                                q.id === item.id ? { ...q, answer: val } : q
                              ),
                            }));
                          }}
                          placeholder="Share your honest thoughts..."
                          className="w-full rounded-lg border border-white/15 bg-[#0e131b] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}

            {/* Contact & Consent */}
            {step.kind === "contact" && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Last Name (optional)
                    </label>
                    <input
                      type="text"
                      value={answers.lastName}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, lastName: e.target.value }))
                      }
                      placeholder="Your last name"
                      className="w-full rounded-xl border border-white/15 bg-[#07090d] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Email Address <span className="text-emerald-400">*</span>
                    </label>
                    <input
                      type="email"
                      value={answers.email}
                      onChange={(e) => {
                        setError(null);
                        setAnswers((prev) => ({ ...prev, email: e.target.value }));
                      }}
                      placeholder="you@domain.com"
                      className="w-full rounded-xl border border-white/15 bg-[#07090d] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Mobile Phone Number (for optional 7-day check-in text)
                  </label>
                  <input
                    type="tel"
                    value={answers.phone}
                    onChange={(e) => {
                      setError(null);
                      setAnswers((prev) => ({ ...prev, phone: e.target.value }));
                    }}
                    placeholder="+1 (555) 234-5678"
                    className="w-full rounded-xl border border-white/15 bg-[#07090d] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-3 rounded-xl border border-white/10 bg-[#07090d]/80 p-4 text-xs leading-relaxed text-slate-300">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={answers.emailConsent}
                      onChange={(e) => {
                        setError(null);
                        setAnswers((prev) => ({ ...prev, emailConsent: e.target.checked }));
                      }}
                      className="mt-0.5 h-4 w-4 rounded border-white/30 accent-emerald-500"
                    />
                    <span>
                      <strong>Email Report Consent (Required):</strong> Yes, generate my personalized
                      Spectre report and email me a copy along with my free educational resources.
                    </span>
                  </label>

                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={answers.smsConsent}
                      onChange={(e) => {
                        setError(null);
                        setAnswers((prev) => ({ ...prev, smsConsent: e.target.checked }));
                      }}
                      className="mt-0.5 h-4 w-4 rounded border-white/30 accent-emerald-500"
                    />
                    <span>
                      <strong>7-Day SMS Check-In Consent (Optional):</strong> Yes, text me once in ~7
                      days to check how I’m getting on with my roadmap. I understand you will{" "}
                      <span className="text-emerald-300">never spam or chase me</span> if I don’t reply.
                    </span>
                  </label>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Lock className="h-3.5 w-3.5 text-slate-400" />
                  Your answers are private and used exclusively to build your plan.
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                {error}
              </div>
            )}

            {/* Navigation Footer */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={goBack}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.05] hover:text-white cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>

              {step.kind === "contact" ? (
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 cursor-pointer"
                >
                  Generate My Personalized Report
                  <Sparkles className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={goNext}
                  disabled={loadingAdaptive}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-slate-200 disabled:opacity-50 cursor-pointer"
                >
                  Continue
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
