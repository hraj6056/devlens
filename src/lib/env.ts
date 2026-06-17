import { z } from "zod";

/**
 * Server-only environment schema. Keys are optional now (no provider wired yet);
 * features that need them should call `requireEnv("KEY")` and fail loudly.
 */
const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  GOOGLE_PAGESPEED_API_KEY: z.string().min(1).optional(),
  GEMINI_API_KEY: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

const parsed = serverEnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  throw new Error("Invalid environment variables. See .env.example.");
}

export const env: ServerEnv = parsed.data;

/** Read a required key at call time; throws with a clear message if missing. */
export function requireEnv<K extends keyof ServerEnv>(key: K): NonNullable<ServerEnv[K]> {
  const value = env[key];
  if (value === undefined || value === null || value === "") {
    throw new Error(`Missing required env var "${String(key)}". Add it to .env.local (see .env.example).`);
  }
  return value as NonNullable<ServerEnv[K]>;
}
