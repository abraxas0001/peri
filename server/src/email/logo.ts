import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// The company logo from the repository, embedded in emails as a CID attachment
// (so it renders without external hosting). Resolved relative to this module so
// it works regardless of the process working directory.
export const LOGO_CID = "peri-logo";

let cached: Buffer | null = null;

export function getLogoAttachment() {
  if (!cached) {
    const logoPath = fileURLToPath(
      new URL(
        "../../../info/icons/logo_by_nabhel/Peri logo (128x128).png",
        import.meta.url,
      ),
    );
    cached = readFileSync(logoPath);
  }

  return {
    filename: "peri-logo.png",
    content: cached,
    cid: LOGO_CID,
  };
}
