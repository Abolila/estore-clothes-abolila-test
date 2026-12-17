/**
 * Smart Checkout System for ABOLILA Store
 * 
 * AI-powered checkout features with simple algorithms that can be upgraded later.
 * 
 * Features:
 * - Smart address detection from phone prefix
 * - Intelligent delivery estimation
 * - Cart suggestions (free shipping, bundles)
 * - Fraud prevention signals
 * - Conversion optimization utilities
 */

import { deliveryZones, type DeliveryZone } from "./delivery-zones";

// ============================================================================
// TYPES
// ============================================================================

export interface CartItem {
  variantId: string;
  productId: string;
  productSlug: string;
  name: string;
  price: number;
  quantity: number;
  maxStock: number;
  categoryId?: string;
}

export interface AddressSuggestion {
  id: string;
  fullAddress: string;
  zoneId: string;
  cityId: string;
  address: string;
  usedAt: Date;
}

export interface DeliveryEstimate {
  minDays: number;
  maxDays: number;
  minDate: Date;
  maxDate: Date;
  confidence: "high" | "medium" | "low";
  factors: string[];
}

export interface CartSuggestion {
  type: "free_shipping" | "bulk_discount" | "low_stock" | "bundle";
  message: string;
  messageAr: string;
  messageHe: string;
  value?: number;
  productIds?: string[];
  priority: number;
}

export interface FraudSignal {
  type: string;
  score: number;
  reason: string;
}

export interface FraudCheck {
  score: number;
  signals: FraudSignal[];
  action: "allow" | "review" | "block";
}

export interface ConversionSignal {
  type: string;
  triggered: boolean;
  action?: string;
}

// ============================================================================
// SMART ADDRESS DETECTION
// ============================================================================

const PHONE_PREFIX_ZONES: Record<string, { zoneId: string; cityId?: string }> = {
  "+97022": { zoneId: "west-bank", cityId: "bethlehem" },
  "+97023": { zoneId: "west-bank", cityId: "jenin" },
  "+97024": { zoneId: "west-bank", cityId: "nablus" },
  "+97025": { zoneId: "west-bank", cityId: "hebron" },
  "+97026": { zoneId: "west-bank", cityId: "ramallah" },
  "+97027": { zoneId: "jerusalem" },
  "+97228": { zoneId: "west-bank" },
  "+97229": { zoneId: "west-bank" },
  "+9722": { zoneId: "jerusalem" },
  "+9723": { zoneId: "israel", cityId: "tel-aviv" },
  "+9724": { zoneId: "israel", cityId: "haifa" },
  "+9728": { zoneId: "israel" },
  "+9729": { zoneId: "israel" },
  "+97059": { zoneId: "west-bank" },
  "+97056": { zoneId: "west-bank" },
};

/**
 * Detect likely delivery zone from phone number prefix
 * Uses Palestinian/Israeli phone numbering patterns
 */
export function detectZoneFromPhone(phone: string): { zoneId: string; cityId?: string } | null {
  const cleanPhone = phone.replace(/\s/g, "");
  
  for (const [prefix, zone] of Object.entries(PHONE_PREFIX_ZONES)) {
    if (cleanPhone.startsWith(prefix)) {
      return zone;
    }
  }
  
  if (cleanPhone.startsWith("+970")) {
    return { zoneId: "west-bank" };
  }
  if (cleanPhone.startsWith("+972")) {
    return { zoneId: "israel" };
  }
  
  return null;
}

const ADDRESS_STORAGE_KEY = "abolila-saved-addresses";
const MAX_SAVED_ADDRESSES = 5;

/**
 * Save address to localStorage for future suggestions
 */
export function saveAddress(address: Omit<AddressSuggestion, "id" | "usedAt">): void {
  if (typeof window === "undefined") return;
  
  try {
    const stored = localStorage.getItem(ADDRESS_STORAGE_KEY);
    const addresses: AddressSuggestion[] = stored ? JSON.parse(stored) : [];
    
    const existing = addresses.findIndex(
      (a) => a.zoneId === address.zoneId && 
             a.cityId === address.cityId && 
             a.address === address.address
    );
    
    if (existing >= 0) {
      addresses[existing].usedAt = new Date();
    } else {
      addresses.unshift({
        ...address,
        id: Math.random().toString(36).substring(2, 9),
        usedAt: new Date(),
      });
    }
    
    const trimmed = addresses
      .sort((a, b) => new Date(b.usedAt).getTime() - new Date(a.usedAt).getTime())
      .slice(0, MAX_SAVED_ADDRESSES);
    
    localStorage.setItem(ADDRESS_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    console.error("Failed to save address");
  }
}

/**
 * Get previously saved addresses
 */
export function getSavedAddresses(): AddressSuggestion[] {
  if (typeof window === "undefined") return [];
  
  try {
    const stored = localStorage.getItem(ADDRESS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

// ============================================================================
// INTELLIGENT DELIVERY ESTIMATION
// ============================================================================

interface DeliveryFactors {
  zone: DeliveryZone;
  orderTime: Date;
  currentOrderVolume?: number;
  historicalAvgDays?: number;
}

/**
 * Calculate intelligent delivery estimate based on multiple factors
 * 
 * Factors considered:
 * - Base zone delivery time
 * - Day of week (Friday/Saturday delays in some areas)
 * - Time of day (after 2pm = next day processing)
 * - Current order volume (future: from admin dashboard)
 * - Historical delivery times (future: from completed orders)
 */
export function calculateDeliveryEstimate(factors: DeliveryFactors): DeliveryEstimate {
  const { zone, orderTime } = factors;
  
  let minDays = zone.estimatedDays;
  let maxDays = zone.estimatedDaysMax;
  const factorsList: string[] = [];
  let confidence: "high" | "medium" | "low" = "high";
  
  const hour = orderTime.getHours();
  if (hour >= 14) {
    minDays += 1;
    maxDays += 1;
    factorsList.push("after_cutoff");
  }
  
  const dayOfWeek = orderTime.getDay();
  if (dayOfWeek === 4) {
    minDays += 1;
    maxDays += 2;
    factorsList.push("thursday_order");
    confidence = "medium";
  } else if (dayOfWeek === 5) {
    minDays += 2;
    maxDays += 2;
    factorsList.push("friday_order");
    confidence = "medium";
  } else if (dayOfWeek === 6) {
    minDays += 1;
    maxDays += 1;
    factorsList.push("saturday_order");
  }
  
  if (factors.currentOrderVolume && factors.currentOrderVolume > 50) {
    minDays += 1;
    maxDays += 1;
    factorsList.push("high_volume");
    confidence = "medium";
  }
  
  if (factors.historicalAvgDays) {
    const historicalMin = Math.floor(factors.historicalAvgDays);
    const historicalMax = Math.ceil(factors.historicalAvgDays * 1.3);
    minDays = Math.max(minDays, historicalMin);
    maxDays = Math.max(maxDays, historicalMax);
    factorsList.push("historical_data");
  }
  
  const minDate = new Date(orderTime);
  minDate.setDate(minDate.getDate() + minDays);
  skipWeekends(minDate);
  
  const maxDate = new Date(orderTime);
  maxDate.setDate(maxDate.getDate() + maxDays);
  skipWeekends(maxDate);
  
  return {
    minDays,
    maxDays,
    minDate,
    maxDate,
    confidence,
    factors: factorsList,
  };
}

function skipWeekends(date: Date): void {
  while (date.getDay() === 5 || date.getDay() === 6) {
    date.setDate(date.getDate() + 1);
  }
}

/**
 * Format delivery estimate for display
 */
export function formatDeliveryEstimate(
  estimate: DeliveryEstimate,
  locale: string
): string {
  const dateOptions: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "short",
    day: "numeric",
  };
  
  const localeCode = locale === "ar" ? "ar-SA" : locale === "he" ? "he-IL" : "en-US";
  const minStr = estimate.minDate.toLocaleDateString(localeCode, dateOptions);
  const maxStr = estimate.maxDate.toLocaleDateString(localeCode, dateOptions);
  
  if (estimate.minDays === estimate.maxDays) {
    return minStr;
  }
  
  return `${minStr} - ${maxStr}`;
}

// ============================================================================
// SMART CART SUGGESTIONS
// ============================================================================

const FREE_SHIPPING_THRESHOLD = 200;
const BULK_DISCOUNT_THRESHOLD = 3;
const BULK_DISCOUNT_PERCENT = 10;
const LOW_STOCK_WARNING_THRESHOLD = 3;

/**
 * Generate smart suggestions for the cart
 */
export function getCartSuggestions(
  items: CartItem[],
  subtotal: number,
  shipping: number
): CartSuggestion[] {
  const suggestions: CartSuggestion[] = [];
  
  if (subtotal < FREE_SHIPPING_THRESHOLD && shipping > 0) {
    const remaining = FREE_SHIPPING_THRESHOLD - subtotal;
    suggestions.push({
      type: "free_shipping",
      message: `Add ₪${remaining.toFixed(0)} more for free shipping!`,
      messageAr: `أضف ₪${remaining.toFixed(0)} للحصول على شحن مجاني!`,
      messageHe: `הוסף ₪${remaining.toFixed(0)} למשלוח חינם!`,
      value: remaining,
      priority: 10,
    });
  }
  
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  if (totalQuantity < BULK_DISCOUNT_THRESHOLD) {
    const remaining = BULK_DISCOUNT_THRESHOLD - totalQuantity;
    suggestions.push({
      type: "bulk_discount",
      message: `Add ${remaining} more item${remaining > 1 ? "s" : ""} for ${BULK_DISCOUNT_PERCENT}% off!`,
      messageAr: `أضف ${remaining} منتج${remaining > 1 ? "ات" : ""} إضافي للحصول على خصم ${BULK_DISCOUNT_PERCENT}%!`,
      messageHe: `הוסף עוד ${remaining} פריט${remaining > 1 ? "ים" : ""} להנחה של ${BULK_DISCOUNT_PERCENT}%!`,
      value: remaining,
      priority: 8,
    });
  }
  
  const lowStockItems = items.filter(
    (item) => item.maxStock <= LOW_STOCK_WARNING_THRESHOLD && item.maxStock > 0
  );
  for (const item of lowStockItems) {
    suggestions.push({
      type: "low_stock",
      message: `Only ${item.maxStock} left of "${item.name}"`,
      messageAr: `فقط ${item.maxStock} متبقي من "${item.name}"`,
      messageHe: `נותרו רק ${item.maxStock} מ-"${item.name}"`,
      value: item.maxStock,
      productIds: [item.productId],
      priority: 9,
    });
  }
  
  return suggestions.sort((a, b) => b.priority - a.priority);
}

/**
 * Calculate how much more needed for free shipping
 */
export function calculateFreeShippingGap(
  subtotal: number,
  threshold: number = FREE_SHIPPING_THRESHOLD,
): number {
  if (subtotal >= threshold) return 0;
  return threshold - subtotal;
}

// ============================================================================
// FRAUD PREVENTION (SIMPLE)
// ============================================================================

const FRAUD_STORAGE_KEY = "abolila-order-attempts";
const MAX_FAILED_ATTEMPTS = 3;
const ATTEMPT_WINDOW_MS = 30 * 60 * 1000;

interface OrderAttempt {
  timestamp: number;
  phone: string;
  success: boolean;
}

/**
 * Record an order attempt for fraud detection
 */
export function recordOrderAttempt(phone: string, success: boolean): void {
  if (typeof window === "undefined") return;
  
  try {
    const stored = localStorage.getItem(FRAUD_STORAGE_KEY);
    const attempts: OrderAttempt[] = stored ? JSON.parse(stored) : [];
    
    attempts.push({
      timestamp: Date.now(),
      phone,
      success,
    });
    
    const cutoff = Date.now() - ATTEMPT_WINDOW_MS;
    const recent = attempts.filter((a) => a.timestamp > cutoff);
    
    localStorage.setItem(FRAUD_STORAGE_KEY, JSON.stringify(recent));
  } catch {
    console.error("Failed to record order attempt");
  }
}

/**
 * Check for fraud signals based on order patterns
 * Returns a score (0-100) and recommended action
 */
export function checkFraudSignals(
  phone: string,
  orderTotal: number,
  items: CartItem[]
): FraudCheck {
  const signals: FraudSignal[] = [];
  let score = 0;
  
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem(FRAUD_STORAGE_KEY);
      const attempts: OrderAttempt[] = stored ? JSON.parse(stored) : [];
      const cutoff = Date.now() - ATTEMPT_WINDOW_MS;
      const recentFailed = attempts.filter(
        (a) => a.timestamp > cutoff && !a.success
      );
      
      if (recentFailed.length >= MAX_FAILED_ATTEMPTS) {
        signals.push({
          type: "velocity",
          score: 40,
          reason: `${recentFailed.length} failed attempts in last 30 minutes`,
        });
        score += 40;
      } else if (recentFailed.length >= 2) {
        signals.push({
          type: "velocity",
          score: 20,
          reason: `${recentFailed.length} failed attempts recently`,
        });
        score += 20;
      }
    } catch {
      // Ignore localStorage errors
    }
  }
  
  if (orderTotal > 2000) {
    signals.push({
      type: "high_value",
      score: 15,
      reason: `High order value: ₪${orderTotal}`,
    });
    score += 15;
  }
  
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  if (totalQuantity > 10) {
    signals.push({
      type: "bulk_order",
      score: 10,
      reason: `Bulk order: ${totalQuantity} items`,
    });
    score += 10;
  }
  
  const uniqueProducts = new Set(items.map((i) => i.productId)).size;
  if (totalQuantity > 5 && uniqueProducts === 1) {
    signals.push({
      type: "single_product_bulk",
      score: 20,
      reason: "Multiple units of single product",
    });
    score += 20;
  }
  
  let action: "allow" | "review" | "block" = "allow";
  if (score >= 60) {
    action = "block";
  } else if (score >= 30) {
    action = "review";
  }
  
  return { score, signals, action };
}

// ============================================================================
// CONVERSION OPTIMIZATION
// ============================================================================

const EXIT_INTENT_STORAGE_KEY = "abolila-exit-intent-shown";
const CART_ABANDON_KEY = "abolila-cart-abandon-time";
const ABANDON_THRESHOLD_MS = 10 * 60 * 1000;

/**
 * Detect exit intent (desktop: mouse leaves viewport, mobile: fast scroll up)
 */
export function setupExitIntentDetection(
  onExitIntent: () => void
): () => void {
  if (typeof window === "undefined") return () => {};
  
  const shown = sessionStorage.getItem(EXIT_INTENT_STORAGE_KEY);
  if (shown) return () => {};
  
  let lastScrollY = window.scrollY;
  let scrollVelocity = 0;
  let lastScrollTime = Date.now();
  
  const handleMouseLeave = (e: MouseEvent) => {
    if (e.clientY <= 0) {
      sessionStorage.setItem(EXIT_INTENT_STORAGE_KEY, "true");
      onExitIntent();
    }
  };
  
  const handleScroll = () => {
    const now = Date.now();
    const timeDelta = now - lastScrollTime;
    const scrollDelta = window.scrollY - lastScrollY;
    
    if (timeDelta > 0) {
      scrollVelocity = scrollDelta / timeDelta;
    }
    
    if (scrollVelocity < -2 && window.scrollY < 200) {
      sessionStorage.setItem(EXIT_INTENT_STORAGE_KEY, "true");
      onExitIntent();
    }
    
    lastScrollY = window.scrollY;
    lastScrollTime = now;
  };
  
  document.addEventListener("mouseleave", handleMouseLeave);
  window.addEventListener("scroll", handleScroll, { passive: true });
  
  return () => {
    document.removeEventListener("mouseleave", handleMouseLeave);
    window.removeEventListener("scroll", handleScroll);
  };
}

/**
 * Track cart abandonment timing
 */
export function trackCartActivity(): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(CART_ABANDON_KEY, Date.now().toString());
}

/**
 * Check if cart was abandoned and should show recovery message
 */
export function checkCartAbandonment(): boolean {
  if (typeof window === "undefined") return false;
  
  const lastActivity = localStorage.getItem(CART_ABANDON_KEY);
  if (!lastActivity) return false;
  
  const elapsed = Date.now() - parseInt(lastActivity, 10);
  return elapsed > ABANDON_THRESHOLD_MS;
}

/**
 * Get trust signals to show based on checkout stage
 */
export function getTrustSignals(
  stage: "cart" | "checkout" | "payment",
  locale: string
): string[] {
  const signals: Record<string, Record<string, string[]>> = {
    cart: {
      ar: ["🔒 معاملة آمنة", "📦 إرجاع مجاني خلال 14 يوم", "💳 الدفع عند الاستلام"],
      he: ["🔒 עסקה מאובטחת", "📦 החזרה חינם תוך 14 יום", "💳 תשלום במשלוח"],
      en: ["🔒 Secure checkout", "📦 Free returns within 14 days", "💳 Cash on delivery"],
    },
    checkout: {
      ar: ["✅ لا حاجة لإنشاء حساب", "📱 سنتصل لتأكيد الطلب", "🚚 توصيل سريع"],
      he: ["✅ לא צריך חשבון", "📱 נתקשר לאישור", "🚚 משלוח מהיר"],
      en: ["✅ No account needed", "📱 We'll call to confirm", "🚚 Fast delivery"],
    },
    payment: {
      ar: ["💵 ادفع فقط عند الاستلام", "🛡️ ضمان الجودة", "📞 دعم على مدار الساعة"],
      he: ["💵 שלם רק בקבלה", "🛡️ אחריות איכות", "📞 תמיכה 24/7"],
      en: ["💵 Pay only on delivery", "🛡️ Quality guarantee", "📞 24/7 support"],
    },
  };
  
  return signals[stage]?.[locale] || signals[stage]?.en || [];
}

/**
 * Calculate checkout progress percentage for progress indicator
 */
export function getCheckoutProgress(
  stage: "cart" | "shipping" | "review" | "complete"
): { percent: number; step: number; totalSteps: number } {
  const stages = { cart: 1, shipping: 2, review: 3, complete: 4 };
  const step = stages[stage];
  const totalSteps = 4;
  const percent = Math.round((step / totalSteps) * 100);
  return { percent, step, totalSteps };
}

// ============================================================================
// ORDER INTELLIGENCE (SIMPLE)
// ============================================================================

/**
 * Predict delivery success rate based on historical patterns
 * Returns a score 0-100 representing likelihood of successful delivery
 */
export function predictDeliverySuccess(
  zone: DeliveryZone,
  phone: string,
  _address: string
): number {
  let score = 85;
  
  if (zone.id === "jerusalem") {
    score += 5;
  } else if (zone.id === "west-bank") {
    score -= 5;
  }
  
  const phoneClean = phone.replace(/\s/g, "");
  if (phoneClean.startsWith("+972")) {
    score += 3;
  }
  
  return Math.min(100, Math.max(0, score));
}

/**
 * Suggest best delivery company for a zone
 */
export function suggestDeliveryCompany(zoneId: string): {
  company: string;
  reason: string;
} {
  const suggestions: Record<string, { company: string; reason: string }> = {
    "west-bank": { company: "Local Courier", reason: "Best coverage in West Bank" },
    "jerusalem": { company: "Express Delivery", reason: "Fastest for Jerusalem" },
    "israel": { company: "Israel Post", reason: "Reliable nationwide coverage" },
  };
  
  return suggestions[zoneId] || { company: "Standard Courier", reason: "Default option" };
}

// ============================================================================
// NOTIFICATION HELPERS
// ============================================================================

/**
 * Generate personalized order confirmation message
 */
export function generateOrderConfirmationMessage(
  orderNumber: string,
  customerName: string,
  locale: string
): string {
  const messages: Record<string, string> = {
    ar: `شكراً ${customerName}! 🎉\n\nتم استلام طلبك رقم ${orderNumber} بنجاح.\nسنتصل بك قريباً لتأكيد الطلب والتوصيل.\n\nمتجر أبوليلى`,
    he: `תודה ${customerName}! 🎉\n\nהזמנתך מספר ${orderNumber} התקבלה בהצלחה.\nניצור איתך קשר בקרוב לאישור ומשלוח.\n\nחנות אבוליילי`,
    en: `Thank you ${customerName}! 🎉\n\nYour order ${orderNumber} has been received.\nWe'll contact you soon to confirm and deliver.\n\nABOLILA Store`,
  };
  
  return messages[locale] || messages.en;
}

/**
 * Generate WhatsApp message for order confirmation
 */
export function generateWhatsAppMessage(
  orderNumber: string,
  locale: string
): string {
  const messages: Record<string, string> = {
    ar: `مرحباً، لقد قمت بطلب رقم ${orderNumber} وأريد التأكيد`,
    he: `שלום, ביצעתי הזמנה מספר ${orderNumber} ואני רוצה לאשר`,
    en: `Hi, I placed order #${orderNumber} and want to confirm`,
  };
  
  return encodeURIComponent(messages[locale] || messages.en);
}
