import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Compass,
  Mail,
  MessageSquare,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Youtube,
} from "lucide-react";
import { PrintButton } from "@/components/PrintButton";
import { getSubmissionById } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ReportPage(context: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await context.params;
  const submission = await getSubmissionById(id);

  if (!submission) {
    notFound();
  }

  const { assessment, report, pathwayEvaluation, emailDelivery, followUpStatus, followUpDueAt } =
    submission;
  const isPathA = pathwayEvaluation.pathway === "PATH_A";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Top Status Strip */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-3 text-xs text-emerald-200">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-emerald-400" />
            {emailDelivery.status === "sent_resend" || emailDelivery.status === "sent_smtp"
              ? `Report emailed to ${assessment.email}`
              : `Email copy prepared for ${assessment.email} (local preview in Console)`}
          </span>
          {followUpStatus === "scheduled" && followUpDueAt && (
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <MessageSquare className="h-3.5 w-3.5 text-amber-300" />
              7-day SMS check-in scheduled ({new Date(followUpDueAt).toLocaleDateString()})
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <PrintButton />
          <Link
            href={`/admin?selected=${submission.id}`}
            className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/25 print:hidden"
          >
            Inspect Pathway &amp; Stage 3 Console
          </Link>
        </div>
      </div>

      {/* Report Hero */}
      <section className="rounded-2xl border border-white/10 bg-[#0e131b] p-6 sm:p-9 shadow-2xl">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 font-semibold uppercase tracking-wider text-emerald-300">
            Stage 2 · Personalized Blueprint
          </span>
          <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 font-medium text-amber-200">
            Archetype: {report.traderArchetype}
          </span>
          <span className="text-slate-500">
            Built for {assessment.firstName} {assessment.lastName}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-semibold leading-tight text-white sm:text-4xl">
          {report.headline}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-200">
          {report.greetingSummary}
        </p>

        <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#07090d]/80 p-5">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Compass className="h-4 w-4 text-emerald-400" />
            Your Current Trading Profile
          </div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">
            {report.currentProfileAnalysis}
          </p>
        </div>
      </section>

      {/* Strengths / Weaknesses / Opportunities */}
      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-emerald-500/20 bg-[#0e131b] p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Your Strengths
          </div>
          <ul className="space-y-2.5 text-xs leading-relaxed text-slate-300">
            {report.strengths.map((item, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-amber-500/20 bg-[#0e131b] p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            Weaknesses &amp; Blind Spots
          </div>
          <ul className="space-y-2.5 text-xs leading-relaxed text-slate-300">
            {report.weaknessesAndBlindSpots.map((item, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-sky-500/20 bg-[#0e131b] p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-sky-300">
            <TrendingUp className="h-4 w-4" />
            Biggest Opportunities
          </div>
          <ul className="space-y-2.5 text-xs leading-relaxed text-slate-300">
            {report.biggestOpportunities.map((item, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-300" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Personalized Educational Roadmap */}
      <section className="mt-6 rounded-2xl border border-white/10 bg-[#0e131b] p-6 sm:p-8">
        <div className="mb-5 flex items-center gap-2">
          <Target className="h-5 w-5 text-amber-300" />
          <h2 className="text-xl font-semibold text-white">Personalized Educational Roadmap</h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {report.roadmapPhases.map((phase, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-white/[0.08] bg-[#07090d]/85 p-4 flex flex-col justify-between"
            >
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-widest text-amber-300">
                  {phase.timeframe}
                </div>
                <h3 className="mt-1 text-base font-semibold text-white">{phase.phase}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{phase.focus}</p>
              </div>
              <ul className="mt-4 space-y-1.5 border-t border-white/[0.06] pt-3 text-xs text-slate-400">
                {phase.milestones.map((m, mi) => (
                  <li key={mi} className="flex items-start gap-1.5">
                    <span className="text-emerald-400">•</span>
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Practical Weekly Objectives */}
      <section className="mt-6 rounded-2xl border border-white/10 bg-[#0e131b] p-6 sm:p-8">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-emerald-400" />
            <h2 className="text-xl font-semibold text-white">Practical Weekly Objectives</h2>
          </div>
          <span className="text-xs text-slate-400">
            Calibrated to your schedule ({assessment.weeklyHours})
          </span>
        </div>

        <div className="divide-y divide-white/[0.07] rounded-xl border border-white/[0.08] bg-[#07090d]/70">
          {report.weeklyObjectives.map((w, i) => (
            <div
              key={i}
              className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <div className="flex items-start gap-3">
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300 shrink-0">
                  {w.week}
                </span>
                <p className="text-sm text-slate-200">{w.objective}</p>
              </div>
              <span className="text-xs text-slate-400 shrink-0">{w.timeAllocation}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Recommended Resources + Immediate Focus */}
      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#0e131b] p-6">
          <div className="mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-emerald-400" />
            <h2 className="text-lg font-semibold text-white">Recommended Educational Resources</h2>
          </div>
          <div className="space-y-3">
            {report.recommendedResources.map((res, i) => (
              <div
                key={i}
                className="rounded-xl border border-white/[0.07] bg-[#07090d]/75 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white">{res.title}</span>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] uppercase tracking-wider text-slate-300">
                    {res.format}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{res.whyForYou}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-[#0e131b] to-[#14191f] p-6 flex flex-col justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-300">
              <Sparkles className="h-4 w-4" />
              What To Focus On Next (Next 7 Days)
            </div>
            <p className="text-sm leading-relaxed text-slate-200">{report.nextFocus7Days}</p>
          </div>
          <div className="mt-6 rounded-xl border border-white/10 bg-black/25 p-3.5 text-xs text-slate-400">
            Keep this single priority front-and-center this week before adding any extra complexity.
          </div>
        </div>
      </section>

      {/* Pathway-Specific Next Steps (Path A vs Path B) */}
      <section
        className={`mt-6 rounded-2xl border p-6 sm:p-8 ${
          isPathA
            ? "border-emerald-500/35 bg-gradient-to-br from-[#0d1c17] to-[#0e131b]"
            : "border-white/15 bg-[#0e131b]"
        }`}
      >
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
          {isPathA ? "Community & Mentorship Options" : "Free Spectre Ecosystem"}
        </div>
        <h2 className="mt-2 text-2xl font-semibold text-white">
          {pathwayEvaluation.userFacingNextStepTitle}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-200">
          {pathwayEvaluation.userFacingNextStepMessage}
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {/* Free Spectre Discord — included for BOTH Path A and Path B */}
          <div className="rounded-xl border border-white/10 bg-[#07090d]/85 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Users className="h-4 w-4 text-emerald-400" />
              Free Spectre Discord Community
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Join fellow traders, review weekly educational breakdowns, and build disciplined habits
              in a grounded community—100% free.
            </p>
            <a
              href="#free-discord"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
            >
              Join Free Discord <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {isPathA ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <Sparkles className="h-4 w-4" />
                Spectre Paid Discord &amp; Mentorship (Optional)
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                Full structured curriculum, live market prep sessions, trade review feedback, and
                direct access to Spectre mentorship—whenever you choose to explore it.
              </p>
              <a
                href="#paid-membership"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200"
              >
                Explore Paid Membership Details <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#07090d]/85 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Youtube className="h-4 w-4 text-amber-300" />
                Spectre YouTube &amp; TikTok Library
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Free step-by-step lessons on market structure, risk sizing, and trading psychology
                designed to strengthen your foundation before risking capital.
              </p>
              <div className="mt-3 flex items-center gap-4 text-xs font-semibold text-amber-300">
                <a href="#youtube" className="hover:text-amber-200">
                  Watch on YouTube →
                </a>
                <a href="#tiktok" className="hover:text-amber-200">
                  Follow on TikTok →
                </a>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
