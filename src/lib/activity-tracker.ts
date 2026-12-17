"use client";

const SESSION_ID_KEY = "abolila-session-id";

export type ActivityAction =
  | "view_product"
  | "add_to_cart"
  | "start_checkout"
  | "complete_order"
  | "cancel_order";

function generateSessionId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 10);
  return `${timestamp}-${random}`;
}

export function getSessionId(): string {
  if (typeof window === "undefined") {
    return "";
  }

  let sessionId = localStorage.getItem(SESSION_ID_KEY);
  if (!sessionId) {
    sessionId = generateSessionId();
    localStorage.setItem(SESSION_ID_KEY, sessionId);
  }
  return sessionId;
}

export async function trackActivity(
  action: ActivityAction,
  options?: {
    productId?: string;
    orderId?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  const sessionId = getSessionId();
  if (!sessionId) return;

  try {
    await fetch("/api/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        action,
        productId: options?.productId,
        orderId: options?.orderId,
        metadata: options?.metadata,
      }),
    });
  } catch (error) {
    console.error("Failed to track activity:", error);
  }
}

export function useActivityTracker() {
  const track = (
    action: ActivityAction,
    options?: {
      productId?: string;
      orderId?: string;
      metadata?: Record<string, unknown>;
    }
  ) => {
    trackActivity(action, options);
  };

  return { track, getSessionId };
}
