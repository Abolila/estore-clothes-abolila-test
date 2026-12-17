import { Suspense } from "react";
import OrderConfirmationClient from "./OrderConfirmationClient";

export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          Loading…
        </div>
      }
    >
      <OrderConfirmationClient />
    </Suspense>
  );
}