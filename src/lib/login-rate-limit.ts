import { checkRateLimit } from "@/lib/rate-limit";

const WINDOW_MS = 15 * 60 * 1000;
/** Default 20; raise via LOGIN_RATE_LIMIT_MAX for long local test suites. */
const MAX_ATTEMPTS = Math.max(
  5,
  Number(process.env.LOGIN_RATE_LIMIT_MAX) || 20,
);

/** Login throttle (per process). */
export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSec?: number;
} {
  return checkRateLimit(key, MAX_ATTEMPTS, WINDOW_MS);
}
