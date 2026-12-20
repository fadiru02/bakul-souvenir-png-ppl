"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";

import {
  markOrderCompleted,
  markOrderPaidManually,
  syncOrderStatusFromMidtrans,
} from "@/features/payment/actions";

type Props = {
  orderId: string;
  status: string;
};

export function OrderStatusActions({ orderId, status }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function run(action: (id: string) => Promise<{ ok: boolean; message: string }>) {
    setMessage(null);
    startTransition(async () => {
      const result = await action(orderId);
      setMessage({ ok: result.ok, text: result.message });
      if (result.ok) {
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div>
        <h2 className="text-base font-semibold">Aksi status</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Sinkronkan dengan Midtrans jika status pembayaran belum berubah, atau tandai selesai setelah pesanan diproses.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(syncOrderStatusFromMidtrans)}
          className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw className={`size-4 ${pending ? "animate-spin" : ""}`} aria-hidden="true" />
          Sinkronkan status Midtrans
        </button>

        {(status === "PENDING" || status === "CHALLENGE") ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              const ok = window.confirm(
                "Tandai pesanan ini sebagai lunas secara manual? Gunakan hanya jika Anda sudah memverifikasi pembayaran settlement di dashboard Midtrans.",
              );
              if (ok) run(markOrderPaidManually);
            }}
            className="inline-flex items-center gap-2 rounded-md border border-emerald-700 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
          >
            <ShieldCheck className="size-4" aria-hidden="true" />
            Tandai lunas manual
          </button>
        ) : null}

        {status === "PAID" ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => run(markOrderCompleted)}
            className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Tandai selesai
          </button>
        ) : null}
      </div>

      {message ? (
        <p
          className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-600"}`}
          role="status"
        >
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
