import { env } from "../env.js";
import { LOGO_CID } from "./logo.js";
import type { EmailContent } from "./phaseCopy.js";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Renders branded, responsive, inline-styled HTML for an email. The Peri logo is
// referenced via cid: so it renders without external image hosting.
export function renderEmailHtml(content: EmailContent): string {
  const accent = content.accentColor;
  const appUrl = env.APP_URL;

  const bulletsHtml = content.bullets.length
    ? `<table role="presentation" width="100%" style="margin:8px 0 4px;">${content.bullets
        .map(
          (b) => `
          <tr>
            <td style="vertical-align:top;width:24px;color:${accent};font-size:16px;line-height:24px;">•</td>
            <td style="font-size:15px;line-height:24px;color:#3a3a44;padding-bottom:6px;">${escapeHtml(
              b,
            )}</td>
          </tr>`,
        )
        .join("")}</table>`
    : "";

  const paragraphsHtml = content.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px;font-size:16px;line-height:26px;color:#3a3a44;">${escapeHtml(
          p,
        )}</p>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>${escapeHtml(content.heading)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f3f2ff;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <span style="display:none!important;opacity:0;color:transparent;height:0;width:0;overflow:hidden;">${escapeHtml(
      content.preheader,
    )}</span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f2ff;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 6px 24px rgba(76,59,157,0.10);">
            <tr>
              <td style="background:${accent};height:6px;line-height:6px;font-size:6px;">&nbsp;</td>
            </tr>
            <tr>
              <td style="padding:28px 32px 0;text-align:center;">
                <img src="cid:${LOGO_CID}" width="56" height="56" alt="Peri" style="border-radius:14px;" />
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 4px;text-align:center;">
                <div style="font-size:40px;line-height:48px;">${content.emoji}</div>
                <h1 style="margin:8px 0 0;font-size:24px;line-height:32px;color:#1f1d2b;font-weight:700;">${escapeHtml(
                  content.heading,
                )}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px 4px;">
                ${paragraphsHtml}
                ${bulletsHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:14px 32px 28px;text-align:center;">
                <a href="${appUrl}" style="display:inline-block;background:${accent};color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:12px 26px;border-radius:999px;">Open Peri</a>
                <p style="margin:18px 0 0;font-size:13px;line-height:20px;color:#8a8a96;">${escapeHtml(
                  content.footerNote,
                )}</p>
              </td>
            </tr>
          </table>
          <p style="max-width:560px;margin:18px auto 0;font-size:12px;line-height:18px;color:#a09bbd;text-align:center;">
            You're receiving this because email notifications are on in Peri.<br />
            Manage your preferences any time in the app.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

// Plaintext alternative for deliverability and text-only clients.
export function renderEmailText(content: EmailContent): string {
  const lines: string[] = [];
  lines.push(content.heading);
  lines.push("");
  for (const p of content.paragraphs) lines.push(p);
  if (content.bullets.length) {
    lines.push("");
    for (const b of content.bullets) lines.push(`- ${b}`);
  }
  lines.push("");
  lines.push(content.footerNote);
  lines.push("");
  lines.push(`Open Peri: ${env.APP_URL}`);
  return lines.join("\n");
}
