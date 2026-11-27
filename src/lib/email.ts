import nodemailer, { type Transporter } from "nodemailer";
import { fmtFee } from "./format";

// Outgoing email over SMTP, so it works with whatever the club already uses
// (Google Workspace, the web host's mail server, Postmark, Brevo...).
// Without SMTP_HOST set, emails are skipped and logged instead of sent.

let transporter: Transporter | null = null;

export function emailEnabled() {
  return Boolean(process.env.SMTP_HOST && process.env.EMAIL_FROM);
}

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT ?? 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 = TLS from the start; 587 upgrades with STARTTLS
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

type Email = { to: string; subject: string; text: string; html: string };

/** Send one email. Returns false (and logs) if email isn't set up or sending fails. Never throws. */
export async function sendEmail(email: Email) {
  if (!emailEnabled()) {
    console.info(`[email skipped: SMTP not configured] to=${email.to} subject="${email.subject}"`);
    return false;
  }
  try {
    await getTransporter().sendMail({
      from: process.env.EMAIL_FROM,
      replyTo: process.env.EMAIL_REPLY_TO || undefined,
      to: email.to,
      subject: email.subject.replace(/[\r\n]+/g, " "),
      text: email.text,
      html: email.html,
    });
    return true;
  } catch (err) {
    console.error(`[email failed] to=${email.to} subject="${email.subject}"`, err);
    return false;
  }
}

/** Escape text that came from a form before putting it in an HTML email. */
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function payLinkEmail(d: {
  to: string;
  contactName: string;
  teamName: string;
  leagueName: string;
  seasonName: string;
  feeCents: number | null;
  link: string;
}): Email {
  const first = d.contactName.trim().split(/\s+/)[0] || "there";
  const fee = fmtFee(d.feeCents);
  const feeLine = fee ? `The team fee is ${fee} (CAD).` : "We'll post the team fee on this page soon.";

  const text = [
    `Hi ${first},`,
    "",
    `Thanks for registering ${d.teamName} in ${d.leagueName} for ${d.seasonName}.`,
    "",
    `${feeLine} You can pay it online, now or later, here:`,
    d.link,
    "",
    "Keep this email: the link is how you come back to pay. Only share it with your team.",
    "",
    "See you on the field,",
    "Grand River Soccer Club",
  ].join("\n");

  const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f9fafb;font-family:Arial,Helvetica,sans-serif;color:#111827">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;padding:28px">
    <p style="margin:0 0 4px;font-size:13px;letter-spacing:1px;text-transform:uppercase;color:#2e7d32">Grand River Soccer Club</p>
    <h1 style="margin:0 0 20px;font-size:22px;color:#1b5e20">Pay your team fee</h1>
    <p>Hi ${esc(first)},</p>
    <p>Thanks for registering <strong>${esc(d.teamName)}</strong> in ${esc(d.leagueName)} for ${esc(d.seasonName)}.</p>
    <p>${esc(feeLine)} You can pay it online, now or later.</p>
    <p style="text-align:center;margin:28px 0">
      <a href="${esc(d.link)}" style="background:#7cb342;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 28px;border-radius:6px;display:inline-block">Pay team fee</a>
    </p>
    <p style="font-size:13px;color:#6b7280">Or copy this link: <a href="${esc(d.link)}" style="color:#2e7d32">${esc(d.link)}</a></p>
    <p style="font-size:13px;color:#6b7280">Keep this email: the link is how you come back to pay. Only share it with your team.</p>
    <p style="margin-top:24px">See you on the field,<br>Grand River Soccer Club</p>
  </div>
</body></html>`;

  return { to: d.to, subject: `Pay the team fee for ${d.teamName}`, text, html };
}
