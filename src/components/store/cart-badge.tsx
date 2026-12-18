"use client";

import { ShoppingCart } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { cn } from "@/lib/utils";

/** Icon + count for cart. Render inside a Link — do not nest a <button>. */
export function CartBadge({ className }: { className?: string }) {
  const { itemCount } = useCart();

  return (
    <span className={cn("relative inline-flex h-11 w-11 items-center justify-center", className)}>
      <ShoppingCart className="h-5 w-5" aria-hidden="true" />
      {itemCount > 0 && (
        <span className="absolute -end-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black text-xs font-bold text-white">
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      )}
      <span className="sr-only">Cart</span>
    </span>
  );
}
