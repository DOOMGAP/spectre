import type { SmsMessageRecord } from "./types";

export async function sendSmsMessage(params: {
  to: string;
  body: string;
  offeredConsultation?: boolean;
}): Promise<SmsMessageRecord> {
  const { to, body, offeredConsultation } = params;
  const now = new Date().toISOString();
  const id = `sms_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;

  if (sid && token && from && to) {
    try {
      const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
      const form = new URLSearchParams({
        To: to,
        From: from,
        Body: body,
      });
      const auth = Buffer.from(`${sid}:${token}`).toString("base64");
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Twilio ${res.status}: ${text}`);
      }

      return {
        id,
        direction: "outbound",
        body,
        timestamp: now,
        providerStatus: "sent_twilio",
        offeredConsultation,
      };
    } catch (err) {
      console.error("[SPECTRE SMS] Twilio send failed, falling back to local log:", err);
    }
  }

  return {
    id,
    direction: "outbound",
    body,
    timestamp: now,
    providerStatus: "simulated_local",
    offeredConsultation,
  };
}
