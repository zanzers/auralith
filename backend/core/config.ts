import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  AURALITH_DATA_DIR: z.string().optional(),
});

export const config = envSchema.parse(process.env);