import "dotenv/config";
import { z } from "zod";

// Centralized, validated environment configuration. SMTP/scheduler values are
// optional because they are only required once the email engine (Stage 3) runs;
// the API and auth boot without them.
const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().default(8787),
  HOST: z.string().default("0.0.0.0"),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  // Clerk
  CLERK_PUBLISHABLE_KEY: z.string().min(1, "CLERK_PUBLISHABLE_KEY is required"),
  CLERK_SECRET_KEY: z.string().min(1, "CLERK_SECRET_KEY is required"),
  CLERK_WEBHOOK_SECRET: z.string().optional(),

  // Comma-separated list of allowed web origins (the Vite app + any deployed URL).
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:5173,http://localhost:3000"),

  // Public URL of the frontend, used in email CTAs.
  APP_URL: z.string().default("http://localhost:5173"),

  // Shared secret protecting POST /internal/run-scheduler (called by Railway Cron).
  SCHEDULER_SECRET: z.string().optional(),

  // SMTP (Stage 3). Optional until the email engine is wired up.
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_SECURE: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  MAIL_FROM_NAME: z.string().default("Peri"),

  // Email engine tuning.
  NOTIFY_SEND_HOUR: z.coerce.number().min(0).max(23).default(7), // local hour to deliver
  PERIOD_REMINDER_LEAD_DAYS: z.coerce.number().min(0).max(14).default(2),
  // Run an in-process hourly cron (handy for single-instance hosts without a
  // platform cron). Production usually drives /internal/run-scheduler externally.
  SCHEDULER_IN_PROCESS: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "❌ Invalid environment configuration:\n",
    parsed.error.flatten().fieldErrors,
  );
  throw new Error("Invalid environment configuration");
}

export const env = parsed.data;

export const corsOrigins = env.CORS_ORIGINS.split(",")
  .map((o) => o.trim())
  .filter(Boolean);

export const isEmailConfigured = Boolean(
  env.SMTP_HOST && env.SMTP_PORT && env.MAIL_FROM,
);
