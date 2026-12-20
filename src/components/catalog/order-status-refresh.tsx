"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

import { syncOrderStatusPublic } from "@/features/payment/actions";

export function OrderStatusRefresh({
  orderNumber,
  accessToken,
}: {
  orderNumber: string;
  accessToken: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function refresh() {
    setMessage(null);
    startTransition(async () => {
      const result = await syncOrderStatusPublic(orderNumber, accessToken);
      setMessage(result.message);
      router.refresh();
    });
  }

  return (
    <div className="mt-4 space-y-2">
      <button
        type="button"
        onClick={refresh}
        disabled={pending}
        className="inline-flex items-center gap-2 border border-forest/20 px-3 py-2 text-sm font-medium text-forest hover:border-forest disabled:opacity-50"
      >
        <RefreshCw className={`size-4 ${pending ? "animate-spin" : ""}`} aria-hidden="true" />
        Periksa status pembayaran
      </button>
      {message ? <p className="text-xs text-ink/60">{message}</p> : null}
    </div>
  );
}
