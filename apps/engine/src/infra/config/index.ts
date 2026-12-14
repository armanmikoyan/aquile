import { DEFAULT_CATALOG_SYNC_INTERVAL_MS, DEFAULT_CORS_ORIGIN, DEFAULT_PORT } from "./constants";
import { parseOrigins, positiveInt, r2Endpoint, required } from "./utils";

/** Sandbox unless production asks for live; an unknown value never turns live mode on by accident. */
function paddleEnvironment(): "sandbox" | "production" {
  if (process.env.PADDLE_ENVIRONMENT === "sandbox") return "sandbox";
  if (process.env.PADDLE_ENVIRONMENT === "production") return "production";

  return process.env.NODE_ENV === "production" ? "production" : "sandbox";
}

/**
 * Environment access for the engine. Values are read on demand so importing the
 * module never requires a configured environment: the build and typecheck run
 * without one, and a missing value fails the request that needs it.
 */
export const config = {
  databaseUrl: () => required("DATABASE_URL"),
  supabaseUrl: () => required("SUPABASE_URL"),
  supabaseKey: () => required("SUPABASE_PUBLISHABLE_KEY"),
  r2Endpoint: () => process.env.R2_ENDPOINT || r2Endpoint(required("R2_ACCOUNT_ID")),
  r2AccessKeyId: () => required("R2_ACCESS_KEY_ID"),
  r2SecretAccessKey: () => required("R2_SECRET_ACCESS_KEY"),
  r2StaticBucket: () => required("R2_STATIC_BUCKET"),
  r2StaticPublicUrl: () => process.env.R2_STATIC_PUBLIC_URL || null,
  r2MediaBucket: () => required("R2_MEDIA_BUCKET"),
  runwareApiKey: () => required("RUNWARE_API_KEY"),
  paddleApiKey: () => required("PADDLE_API_KEY"),
  paddleWebhookSecret: () => required("PADDLE_WEBHOOK_SECRET"),
  paddleProductId: () => required("PADDLE_PRODUCT_ID"),
  paddleEnvironment,
  corsOrigins: () => parseOrigins(process.env.CORS_ORIGIN ?? DEFAULT_CORS_ORIGIN),
  port: () => positiveInt("PORT", DEFAULT_PORT),
  catalogSyncIntervalMs: () => positiveInt("CATALOG_SYNC_INTERVAL_MS", DEFAULT_CATALOG_SYNC_INTERVAL_MS),
  isProduction: () => process.env.NODE_ENV === "production",
  logLevel: () => process.env.LOG_LEVEL ?? (config.isProduction() ? "info" : "debug"),
};
