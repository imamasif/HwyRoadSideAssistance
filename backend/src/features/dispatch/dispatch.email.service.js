import nodemailer from "nodemailer";

let cachedTransporter = null;

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null;
  }
  cachedTransporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: SMTP_SECURE === "true" || Number(SMTP_PORT) === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
  return cachedTransporter;
}

/**
 * Sends a real SMTP dispatch email alert to a registered Tow Company when:
 *  - A stranded motorist requests help near them (`NEW_SOS_NEARBY`), OR
 *  - A motorist commits & locks their bid (`BID_WON`).
 * Gracefully degrades to `QUEUED_NO_SMTP` in local dev/test environments without SMTP env vars.
 */
export async function sendDispatchEmail({ to, subject, html, text }) {
  if (!to || !String(to).includes("@")) {
    return { status: "SKIPPED_NO_EMAIL", error: "" };
  }
  const transporter = getTransporter();
  if (!transporter) {
    return { status: "QUEUED_NO_SMTP", error: "" };
  }
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || "no-reply@iipccanada.com";
  try {
    await transporter.sendMail({ from, to, subject, text, html });
    return { status: "SENT", error: "" };
  } catch (err) {
    return { status: "FAILED", error: err?.message || "SMTP send error" };
  }
}
