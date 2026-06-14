// Verifies SMTP connectivity + auth without sending an email.
//   npm run email:verify
import { verifyTransport } from "../src/email/transport.js";

verifyTransport()
  .then((ok) => {
    if (ok) {
      console.log("✓ SMTP connection + authentication OK");
      process.exit(0);
    } else {
      console.log("SMTP is not configured");
      process.exit(1);
    }
  })
  .catch((err) => {
    console.error("✗ SMTP verification failed:");
    console.error(err);
    process.exit(1);
  });
