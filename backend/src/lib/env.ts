import "dotenv/config";
import * as z from "zod";

export const GEMINI_KEY_PLACEHOLDER = "TWOJ_KLUCZ_API_GOOGLE_AI_STUDIO";

export const env = z
  .object({
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    /** Klucz z Google AI Studio. Placeholder = asystent wyłączony (503). */
    GEMINI_API_KEY: z.string().min(1).default(GEMINI_KEY_PLACEHOLDER),
    GEMINI_MODEL: z.string().min(1).default("gemini-3.1-flash-lite"),
  })
  .parse(process.env);
