// Renders every email type to a browser-viewable HTML file (logo inlined as a
// data URI in place of the cid: reference) so the designs can be inspected
// without a mail client. Run with:  npm run email:preview
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Provide harmless defaults so importing the env-validating modules doesn't fail
// when previewing (no DB/Clerk needed). Must be set before the dynamic imports.
process.env.DATABASE_URL ??= "postgresql://u:p@localhost:5432/preview";
process.env.CLERK_PUBLISHABLE_KEY ??= "pk_test_preview";
process.env.CLERK_SECRET_KEY ??= "sk_test_preview";
process.env.APP_URL ??= "http://localhost:5173";

const { buildEmailContent, buildPhaseStartContent } = await import(
  "../src/email/phaseCopy.js"
);
const { renderEmailHtml } = await import("../src/email/templates.js");
const { getLogoAttachment, LOGO_CID } = await import("../src/email/logo.js");

const ctx = {
  profileName: "Maya",
  nextPeriodStart: "2024-06-25",
  leadDays: 2,
};

const samples = [
  {
    file: "period_upcoming",
    content: buildEmailContent("period_upcoming", ctx),
  },
  { file: "period_started", content: buildEmailContent("period_started", ctx) },
  {
    file: "ovulation_started",
    content: buildEmailContent("ovulation_started", ctx),
  },
  {
    file: "ovulation_ended",
    content: buildEmailContent("ovulation_ended", ctx),
  },
  {
    file: "phase_started_follicular",
    content: buildPhaseStartContent("follicular", ctx),
  },
  {
    file: "phase_started_luteal",
    content: buildPhaseStartContent("luteal", ctx),
  },
];

const logo = getLogoAttachment();
const logoDataUri = `data:image/png;base64,${logo.content.toString("base64")}`;

const outDir = fileURLToPath(new URL("../.preview/", import.meta.url));
mkdirSync(outDir, { recursive: true });

for (const sample of samples) {
  const html = renderEmailHtml(sample.content).replaceAll(
    `cid:${LOGO_CID}`,
    logoDataUri,
  );
  const path = `${outDir}${sample.file}.html`;
  writeFileSync(path, html, "utf8");
  console.log(`✓ ${sample.file}.html  —  "${sample.content.subject}"`);
}

console.log(`\nRendered ${samples.length} emails to ${outDir}`);
