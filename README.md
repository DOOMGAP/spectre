# SPECTRE — Three-Stage Customer Experience

An interactive, adaptive trading assessment and continuous value-delivery system powered by Next.js, TypeScript, Tailwind CSS, and Groq AI.

## Stages Implemented

1. **Stage 1 — Discover & Assess (`/`)**
   - Typeform-style single-question-at-a-time conversational flow with keyboard shortcuts (`Enter` to continue) and honesty-first framing.
   - Captures personal circumstances, recurring income, discretionary capital, financial pressure, trading experience, stocks/options scenario check, weekly time, behavioral patterns (loss-streak & FOMO scenarios), goals, frustrations, plus **2 live AI-generated adaptive follow-up questions**.
   - Collects email & phone with separate explicit consent for email delivery and the 7-day SMS check-in.

2. **Stage 2 — Personalized Report & Two User Pathways (`/report/[id]`)**
   - Groq AI synthesizes a deeply personalized report (current profile, strengths, weaknesses, opportunities, 3-phase roadmap, weekly objectives calibrated to weekly hours, resources, and 7-day focus).
   - Evaluates the report + assessment against the **Two User Pathways** criteria (`PATH_A` vs `PATH_B`) ethically without judgment.
   - Immediately displays the report on-screen and emails the full HTML report via Resend/SMTP (or stores a live HTML preview locally if email keys aren't set yet).

3. **Stage 3 — Automated 7-Day SMS Follow-Up & Console (`/admin` & `/book`)**
   - Schedules a one-shot SMS check-in 7 days after report delivery **only** if `smsConsent` is checked.
   - Strict no-spam rule: if the user doesn't reply, no follow-up chase messages are ever sent.
   - When the user replies (`POST /api/sms/inbound` via Twilio webhook or `/admin` simulator), Groq remembers their original assessment, report, and thread, responds naturally, asks about challenges/progress, and offers a **completely free 15-minute phone consultation** (`/book`).

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the assessment, and `http://localhost:3000/admin` to inspect Pathway Evaluations, Email HTML previews, and simulate the 7-day SMS follow-up.

## Environment Variables (`.env.local`)

See `.env.example` for optional production integrations:
- `GROQ_API_KEY` (configured in `.env.local`)
- `RESEND_API_KEY` or `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` for live Stage 2 emails
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` for live Stage 3 SMS
- `CRON_SECRET` for securing `GET /api/cron/follow-ups` (e.g. Vercel Cron)
