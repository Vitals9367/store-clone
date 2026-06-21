import { z } from "zod";

/** Schema for all environment variables the API needs. */
export const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  REDIS_HOST: z.string().min(1).default("localhost"),
  REDIS_PORT: z.coerce.number().default(6380),
  DATABASE_URL: z.string().url().default("postgresql://cloner:cloner@localhost:5434/cloner"),
  CLONER_DATA_DIR: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

/**
 * ConfigModule `validate` hook — runs once at startup. Throws (failing boot)
 * on a missing or malformed variable, and returns the coerced/typed values
 * that ConfigService then serves.
 */
export function validate(config: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  return parsed.data;
}
