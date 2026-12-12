import nodemailer from "nodemailer";
import type {
  AssessmentInput,
  EmailDeliveryRecord,
  PathwayEvaluation,
  PersonalizedReport,
} from "./types";

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildReportEmailHtml(params: {
  reportId: string;
  assessment: AssessmentInput;
  report: PersonalizedReport;
  pathway: PathwayEvaluation;
}): { subject: string; html: string } {
  const { reportId, assessment, report, pathway } = params;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const reportUrl = `${appUrl}/report/${reportId}`;
  const subject = `${assessment.firstName}, your personalized Spectre Trading Blueprint`;

  const isPathA = pathway.pathway === "PATH_A";

  const strengthsHtml = report.strengths
    .map((s) => `<li style="margin-bottom:8px;color:#d6dde8;">${escapeHtml(s)}</li>`)
    .join("");

  const weaknessesHtml = report.weaknessesAndBlindSpots
    .map((w) => `<li style="margin-bottom:8px;color:#d6dde8;">${escapeHtml(w)}</li>`)
    .join("");

  const opportunitiesHtml = report.biggestOpportunities
    .map((o) => `<li style="margin-bottom:8px;color:#d6dde8;">${escapeHtml(o)}</li>`)
    .join("");

  const weeklyHtml = report.weeklyObjectives
    .map(
      (w) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #1e293b;color:#10b981;font-weight:600;white-space:nowrap;">${escapeHtml(w.week)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #1e293b;color:#e2e8f0;">${escapeHtml(w.objective)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #1e293b;color:#94a3b8;font-size:13px;">${escapeHtml(w.timeAllocation)}</td>
      </tr>`
    )
    .join("");

  const roadmapHtml = report.roadmapPhases
    .map(
      (p) => `
      <div style="background:#0e1520;border:1px solid #1e293b;border-radius:10px;padding:16px;margin-bottom:12px;">
        <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#d4af37;font-weight:600;">${escapeHtml(p.timeframe)}</div>
        <div style="font-size:16px;font-weight:700;color:#f8fafc;margin-top:4px;">${escapeHtml(p.phase)}</div>
        <p style="font-size:14px;color:#cbd5e1;margin:8px 0;">${escapeHtml(p.focus)}</p>
        <ul style="margin:6px 0 0 18px;padding:0;color:#94a3b8;font-size:13px;">
          ${p.milestones.map((m) => `<li style="margin-bottom:4px;">${escapeHtml(m)}</li>`).join("")}
        </ul>
      </div>`
    )
    .join("");

  const resourcesHtml = report.recommendedResources
    .map(
      (r) => `
      <li style="margin-bottom:10px;color:#d6dde8;">
        <strong style="color:#f8fafc;">${escapeHtml(r.title)}</strong>
        <span style="color:#10b981;font-size:12px;"> (${escapeHtml(r.format)})</span><br/>
        <span style="color:#94a3b8;font-size:13px;">${escapeHtml(r.whyForYou)}</span>
      </li>`
    )
    .join("");

  const pathwaySection = isPathA
    ? `
      <div style="background:#0f1b17;border:1px solid #10b981;border-radius:12px;padding:20px;margin-top:24px;">
        <h3 style="margin:0 0 8px;color:#10b981;font-size:17px;">${escapeHtml(pathway.userFacingNextStepTitle)}</h3>
        <p style="margin:0 0 14px;color:#dbe4ee;font-size:14px;line-height:1.6;">
          ${escapeHtml(pathway.userFacingNextStepMessage)}
        </p>
        <ul style="margin:0;padding-left:18px;color:#cbd5e1;font-size:14px;line-height:1.6;">
          <li><strong>Free Spectre Community:</strong> Join our open Discord channels for weekly breakdowns and process discussions.</li>
          <li><strong>Paid Spectre Discord Membership &amp; Mentorship (Optional):</strong> Full structured curriculum, live market workshops, trade review feedback, and direct mentorship access when you're ready.</li>
        </ul>
      </div>`
    : `
      <div style="background:#0e1520;border:1px solid #334155;border-radius:12px;padding:20px;margin-top:24px;">
        <h3 style="margin:0 0 8px;color:#34d399;font-size:17px;">${escapeHtml(pathway.userFacingNextStepTitle)}</h3>
        <p style="margin:0 0 14px;color:#dbe4ee;font-size:14px;line-height:1.6;">
          ${escapeHtml(pathway.userFacingNextStepMessage)}
        </p>
        <ul style="margin:0;padding-left:18px;color:#cbd5e1;font-size:14px;line-height:1.6;">
          <li><strong>Free Spectre Discord Community:</strong> Connect with peers and review weekly educational posts.</li>
          <li><strong>Spectre YouTube &amp; TikTok:</strong> Free foundational video breakdowns on risk, psychology, and market structure.</li>
          <li><strong>Your Personal Roadmap:</strong> Focus 100% on Week 1 above before risking unnecessary capital.</li>
        </ul>
      </div>`;

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background:#07090d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f1f5f9;">
  <div style="max-width:660px;margin:0 auto;padding:32px 20px;">
    <div style="border-bottom:1px solid #1e293b;padding-bottom:18px;margin-bottom:24px;">
      <div style="font-size:12px;letter-spacing:0.22em;color:#10b981;font-weight:700;">SPECTRE · PERSONALIZED ASSESSMENT REPORT</div>
      <h1 style="margin:10px 0 6px;font-size:26px;line-height:1.25;color:#ffffff;">${escapeHtml(report.headline)}</h1>
      <div style="font-size:13px;color:#94a3b8;">Prepared for ${escapeHtml(assessment.firstName)} · Archetype: <strong style="color:#d4af37;">${escapeHtml(report.traderArchetype)}</strong></div>
    </div>

    <p style="font-size:15px;line-height:1.7;color:#e2e8f0;margin-bottom:22px;">
      ${escapeHtml(report.greetingSummary)}
    </p>

    <div style="background:#0e131b;border:1px solid #1e293b;border-radius:12px;padding:18px;margin-bottom:20px;">
      <h2 style="margin:0 0 10px;font-size:16px;color:#f8fafc;">Your Current Trading Profile</h2>
      <p style="margin:0;font-size:14px;line-height:1.7;color:#cbd5e1;white-space:pre-line;">${escapeHtml(report.currentProfileAnalysis)}</p>
    </div>

    <div style="background:#0e131b;border:1px solid #1e293b;border-radius:12px;padding:18px;margin-bottom:20px;">
      <h2 style="margin:0 0 10px;font-size:16px;color:#10b981;">Strengths to Build On</h2>
      <ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.6;">${strengthsHtml}</ul>
    </div>

    <div style="background:#0e131b;border:1px solid #1e293b;border-radius:12px;padding:18px;margin-bottom:20px;">
      <h2 style="margin:0 0 10px;font-size:16px;color:#f59e0b;">Weaknesses &amp; Blind Spots</h2>
      <ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.6;">${weaknessesHtml}</ul>
    </div>

    <div style="background:#0e131b;border:1px solid #1e293b;border-radius:12px;padding:18px;margin-bottom:20px;">
      <h2 style="margin:0 0 10px;font-size:16px;color:#d4af37;">Biggest Opportunities for Improvement</h2>
      <ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.6;">${opportunitiesHtml}</ul>
    </div>

    <h2 style="margin:24px 0 12px;font-size:18px;color:#ffffff;">Personalized Educational Roadmap</h2>
    ${roadmapHtml}

    <h2 style="margin:24px 0 12px;font-size:18px;color:#ffffff;">Practical Weekly Objectives</h2>
    <table style="width:100%;border-collapse:collapse;background:#0e131b;border:1px solid #1e293b;border-radius:10px;overflow:hidden;font-size:14px;">
      ${weeklyHtml}
    </table>

    <div style="background:#0e131b;border:1px solid #1e293b;border-radius:12px;padding:18px;margin-top:20px;">
      <h2 style="margin:0 0 10px;font-size:16px;color:#f8fafc;">Recommended Resources</h2>
      <ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.6;">${resourcesHtml}</ul>
    </div>

    <div style="background:#111827;border-left:4px solid #d4af37;border-radius:8px;padding:16px;margin-top:20px;">
      <div style="font-size:12px;letter-spacing:0.1em;text-transform:uppercase;color:#d4af37;font-weight:700;">What to Focus On Next (Next 7 Days)</div>
      <p style="margin:8px 0 0;font-size:14px;line-height:1.6;color:#f1f5f9;">${escapeHtml(report.nextFocus7Days)}</p>
    </div>

    ${pathwaySection}

    <div style="text-align:center;margin-top:28px;">
      <a href="${escapeHtml(reportUrl)}" style="display:inline-block;background:#10b981;color:#04120c;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:8px;font-size:14px;">
        View Interactive Report Online
      </a>
    </div>

    <p style="margin-top:28px;font-size:12px;color:#64748b;text-align:center;">
      Sent by SPECTRE · Educational &amp; informational blueprint, not personalized financial advice.
    </p>
  </div>
</body>
</html>`;

  return { subject, html };
}

export async function sendReportEmail(params: {
  reportId: string;
  assessment: AssessmentInput;
  report: PersonalizedReport;
  pathway: PathwayEvaluation;
}): Promise<EmailDeliveryRecord> {
  const { subject, html } = buildReportEmailHtml(params);
  const to = params.assessment.email;
  const from = process.env.EMAIL_FROM || "SPECTRE <reports@spectre.local>";
  const now = new Date().toISOString();

  // Option A: Resend API
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({ from, to: [to], subject, html }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Resend ${res.status}: ${text}`);
      }

      return {
        status: "sent_resend",
        sentAt: now,
        to,
        subject,
        htmlPreview: html,
      };
    } catch (err) {
      return {
        status: "failed",
        sentAt: now,
        to,
        subject,
        htmlPreview: html,
        errorMessage: err instanceof Error ? err.message : String(err),
      };
    }
  }

  // Option B: Nodemailer SMTP
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT || 587) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({ from, to, subject, html });
      return {
        status: "sent_smtp",
        sentAt: now,
        to,
        subject,
        htmlPreview: html,
      };
    } catch (err) {
      return {
        status: "failed",
        sentAt: now,
        to,
        subject,
        htmlPreview: html,
        errorMessage: err instanceof Error ? err.message : String(err),
      };
    }
  }

  // Local Sandbox Mode: Store full HTML preview in DB for instant inspection
  return {
    status: "simulated_local",
    sentAt: now,
    to,
    subject,
    htmlPreview: html,
  };
}
