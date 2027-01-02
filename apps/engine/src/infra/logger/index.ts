import { pino } from "pino";
import { config } from "@/infra/config";

/**
 * Structured logger. JSON in production so collectors can parse it, and
 * human-readable output in development.
 */
export const logger = pino({
  level: config.logLevel(),
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      'res.headers["set-cookie"]',
      "headers.authorization",
      "headers.cookie",
      ...["accessToken", "refreshToken", "access_token", "refresh_token", "password", "apiKey", "signedUrl"].flatMap(
        (key) => [key, "*." + key],
      ),
    ],
    censor: "[redacted]",
  },
  ...(config.isProduction()
    ? {}
    : {
        transport: {
          target: "pino-pretty",
          options: { colorize: true, translateTime: "SYS:HH:MM:ss.l", ignore: "pid,hostname" },
        },
      }),
});
