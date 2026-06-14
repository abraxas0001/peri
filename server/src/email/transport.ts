import nodemailer, { type Transporter } from "nodemailer";

import { env, isEmailConfigured } from "../env.js";

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!isEmailConfigured) return null;
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth:
      env.SMTP_USER && env.SMTP_PASSWORD
        ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
        : undefined,
  });
  return transporter;
}

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: {
    filename: string;
    content: Buffer;
    cid: string;
  }[];
}

// Sends an email via the configured SMTP transport. Returns false (without
// throwing) when email isn't configured, so the scheduler can run in dev safely.
export async function sendEmail(message: OutgoingEmail): Promise<boolean> {
  const tx = getTransporter();
  if (!tx) {
    console.warn("[email] SMTP not configured — skipping send to", message.to);
    return false;
  }

  const from = env.MAIL_FROM_NAME
    ? `"${env.MAIL_FROM_NAME}" <${env.MAIL_FROM}>`
    : env.MAIL_FROM;

  await tx.sendMail({
    from,
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
    attachments: message.attachments,
  });

  return true;
}

// Checks SMTP connectivity + auth without sending anything.
export async function verifyTransport(): Promise<boolean> {
  const tx = getTransporter();
  if (!tx) {
    console.warn("[email] SMTP not configured");
    return false;
  }
  await tx.verify();
  return true;
}
