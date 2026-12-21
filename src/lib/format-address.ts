/** Display a stored shipping address without repeating the same street. */

export function streetFromAddress(addr: unknown): string {
  if (typeof addr === "string") {
    return uniqueParts(addr.split(",").map((part) => part.trim()))[0] || "";
  }
  if (addr && typeof addr === "object") {
    const a = addr as Record<string, unknown>;
    return text(a.street) || text(a.address) || text(a.area);
  }
  return "";
}

export function distinctArea(area: string | null | undefined, street: string): string {
  const value = (area || "").trim();
  if (!value) return "";
  if (street && value.toLowerCase() === street.toLowerCase()) return "";
  return value;
}

export function formatOrderAddress(
  addr: unknown,
  shippingCity?: string | null,
): string {
  if (typeof addr === "string") {
    const parts = uniqueParts(addr.split(",").map((part) => part.trim()));
    return parts.join(", ") || "—";
  }
  if (addr && typeof addr === "object") {
    const a = addr as Record<string, unknown>;
    const street = text(a.street) || text(a.address);
    const city = text(a.cityName) || text(a.city) || text(shippingCity);
    const area = distinctArea(text(a.area), street);
    const zone = text(a.zoneName) || text(a.zone);
    return uniqueParts([street, city, area, zone]).join(", ") || "—";
  }
  return text(shippingCity) || "—";
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function uniqueParts(parts: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    const key = part.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(part);
  }
  return out;
}
