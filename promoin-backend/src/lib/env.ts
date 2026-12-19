import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16, "JWT_SECRET minimal 16 karakter"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  GOOGLE_CLIENT_ID: z.string().default(""),
  EMAIL_API_KEY: z.string().default(""),
  EMAIL_FROM: z.string().default("Promoin <no-reply@promoin.local>"),
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  SMTP_SECURE: z
    .string()
    .default("false")
    .transform((v) => v === "true"),
  ADMIN_EMAIL: z.string().default(""),
  AI_CONFIDENCE_THRESHOLD: z.coerce.number().int().min(0).max(100).default(80),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Membaca dan memvalidasi variabel lingkungan sekali saja. */
export function env(): Env {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
      throw new Error(`Variabel .env tidak valid:\n- ${issues.join("\n- ")}`);
    }
    cached = parsed.data;
  }
  return cached;
}
