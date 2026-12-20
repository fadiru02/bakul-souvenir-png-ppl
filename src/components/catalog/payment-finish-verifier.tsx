"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { syncOrderStatusPublic } from "@/features/payment/actions";

export function PaymentFinishVerifier({
  orderNumber,
  accessToken,
}: {
  orderNumber: string;
  accessToken: string;
}) {
  const router = useRouter();
  const syncPromiseRef = useRef<Promise<unknown> | null>(null);
  const detailUrl = `/pesanan/${encodeURIComponent(orderNumber)}?token=${encodeURIComponent(accessToken)}`;

  useEffect(() => {
    let cancelled = false;

    if (!syncPromiseRef.current) {
      syncPromiseRef.current = syncOrderStatusPublic(orderNumber, accessToken).catch(
        (error) => {
          console.error("[midtrans] gagal sinkronisasi setelah pembayaran", error);
        },
      );
    }

    void syncPromiseRef.current.then(() => {
      if (!cancelled) {
        router.replace(detailUrl);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [accessToken, detailUrl, orderNumber, router]);

  return (
    <section className="page-wrap py-10 sm:py-14">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-col items-center gap-4 border border-mustard/40 bg-white p-8 text-center">
          <Loader2 className="size-8 animate-spin text-forest" aria-hidden="true" />
          <div>
            <h1 className="font-heading text-2xl font-semibold text-ink">
              Memverifikasi status pembayaran
            </h1>
            <p className="mt-2 text-sm text-ink/60">
              Mohon tunggu sebentar, Anda akan diarahkan ke detail transaksi.
            </p>
          </div>
          <a
            href={detailUrl}
            className="text-sm font-semibold text-forest underline underline-offset-4 hover:text-forest/80"
          >
            Buka detail transaksi sekarang
          </a>
        </div>
      </div>
    </section>
  );
}
