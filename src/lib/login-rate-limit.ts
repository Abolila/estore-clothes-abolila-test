import { checkRateLimit } from "@/lib/rate-limit";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 20;

/** Login throttle (per process). */
export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSec?: number;
} {
  return checkRateLimit(key, MAX_ATTEMPTS, WINDOW_MS);
}
