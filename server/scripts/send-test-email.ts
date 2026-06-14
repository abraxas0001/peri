// Sends one real branded email to the configured address, to confirm SMTP works
// end-to-end (auth + send + logo + template). Run with:  npm run email:test
import { env } from "../src/env.js";
import { buildEmailContent } from "../src/email/phaseCopy.js";
import { renderEmailHtml, renderEmailText } from "../src/email/templates.js";
import { getLogoAttachment } from "../src/email/logo.js";
import { sendEmail } from "../src/email/transport.js";

async function main() {
  const to = env.MAIL_FROM ?? env.SMTP_USER;
  if (!to) {
    console.error("No MAIL_FROM / SMTP_USER configured.");
    process.exit(1);
  }

  const content = buildEmailContent("ovulation_started", {
    profileName: "Maya",
    nextPeriodStart: "2024-06-25",
    leadDays: 2,
  });

  const ok = await sendEmail({
    to,
    subject: `[Peri test] ${content.subject}`,
    html: renderEmailHtml(content),
    text: renderEmailText(content),
    attachments: [getLogoAttachment()],
  });

  console.log(
    ok
      ? `✓ Test email sent to ${to} via ${env.SMTP_HOST}`
      : "SMTP not configured — nothing sent",
  );
  process.exit(ok ? 0 : 1);
}

main().catch((err) => {
  console.error("✗ Failed to send test email:");
  console.error(err);
  process.exit(1);
});
