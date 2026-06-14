// CLI entry to run the email scheduler once, e.g.:
//   npm run scheduler:run -- --now=2024-06-15T07:30:00Z
// The optional --now lets you fast-forward "now" to test phase transitions
// without waiting for real days to pass.
import { runScheduler } from "./engine.js";
import { prisma } from "../db.js";

function parseArgs(argv: string[]): { now?: Date; respectWindow: boolean } {
  const out: { now?: Date; respectWindow: boolean } = { respectWindow: false };
  for (const arg of argv) {
    const match = /^--now=(.+)$/.exec(arg);
    if (match) {
      const d = new Date(match[1]);
      if (!Number.isNaN(d.getTime())) out.now = d;
    }
    if (arg === "--window") out.respectWindow = true;
  }
  return out;
}

async function main() {
  // The CLI is for on-demand testing, so it forces by default (bypasses the
  // local-morning gate). Pass --window to honour the send-hour gate instead.
  const { now, respectWindow } = parseArgs(process.argv.slice(2));
  const result = await runScheduler(now ?? new Date(), {
    force: !respectWindow,
  });
  console.log("Scheduler result:", result);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
