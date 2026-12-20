import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, MessageCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { OrderStatusRefresh } from "@/components/catalog/order-status-refresh";
import { ORDER_STATUS_LABEL } from "@/features/payment/types";
import { getOrderByNumber } from "@/features/payment/orders";
import { formatDateTime, formatRupiah } from "@/lib/format";

export const instant = false;

export const metadata: Metadata = {
  title: "Konfirmasi pesanan",
  robots: { index: false, follow: false },
};

function statusVariant(status: string) {
  if (status === "PAID" || status === "COMPLETED") {
    return "bg-forest text-white hover:bg-forest";
  }

  if (status === "FAILED" || status === "CANCELLED" || status === "EXPIRED") {
    return "bg-red-100 text-red-700 hover:bg-red-100";
  }

  return "bg-cream text-ink hover:bg-cream";
}

export default async function PesananPage({
  params,
  searchParams,
}: PageProps<"/pesanan/[orderId]">) {
  const { orderId } = await params;
  const query = await searchParams;
  const token = typeof query.token === "string" ? query.token : "";
  await connection();

  const order = await getOrderByNumber(orderId, token);

  if (!order) {
    notFound();
  }

  const statusLabel = ORDER_STATUS_LABEL[order.status] ?? order.status;

  return (
    <section className="page-wrap py-10 sm:py-14">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">
            Pesanan
          </p>
          <h1 className="mt-2 font-heading text-3xl font-semibold text-ink">
            Konfirmasi pesanan
          </h1>
          <p className="mt-2 text-sm text-ink/60">
            Nomor pesanan <span className="font-semibold text-ink">{order.orderNumber}</span>
          </p>
        </div>

        <div className="border border-mustard/40 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="font-heading text-lg font-semibold text-ink">Status</p>
            <Badge className={statusVariant(order.status)}>{statusLabel}</Badge>
          </div>

          {order.status === "PENDING" ? (
            <div className="mt-3 text-sm text-ink/60">
              <p>
                Menunggu konfirmasi pembayaran dari Midtrans. Status diperbarui
                otomatis setelah pembayaran terverifikasi.
              </p>
              <OrderStatusRefresh orderNumber={order.orderNumber} accessToken={token} />
            </div>
          ) : null}

          {order.status === "PAID" ? (
            <p className="mt-3 text-sm text-ink/60">
              Pembayaran terverifikasi. Terima kasih! Tim kami akan menghubungi
              Anda untuk proses selanjutnya.
            </p>
          ) : null}

          {order.status === "COMPLETED" ? (
            <p className="mt-3 text-sm text-ink/60">
              Pesanan sudah selesai diproses. Terima kasih telah memesan di Bakul Souvenir.
            </p>
          ) : null}

          {order.status === "CHALLENGE" ? (
            <p className="mt-3 text-sm text-ink/60">
              Pembayaran perlu ditinjau manual oleh tim kami. Kami akan
              menghubungi Anda.
            </p>
          ) : null}

          {(order.status === "FAILED" ||
            order.status === "CANCELLED" ||
            order.status === "EXPIRED") ? (
            <p className="mt-3 text-sm text-ink/60">
              Pembayaran tidak diproses. Anda dapat membuat pesanan baru dari
              katalog.
            </p>
          ) : null}
        </div>

        <div className="border border-mustard/40 bg-white p-5 text-sm text-ink">
          <h2 className="font-heading text-lg font-semibold">Rincian</h2>
          <dl className="mt-3 space-y-1.5">
            <Row label="Produk" value={order.productName} />
            <Row label="Jumlah" value={`${order.quantity} pcs`} />
            <Row label="Harga satuan" value={formatRupiah(order.unitPrice)} />
            <Row label="Subtotal" value={formatRupiah(order.subtotal)} />
            {order.discountAmount > 0 ? (
              <Row label="Diskon" value={`-${formatRupiah(order.discountAmount)}`} />
            ) : null}
            <Row label="Total" value={formatRupiah(order.grossAmount)} />
            <Row label="Mata uang" value={order.currency} />
            <Row label="Pembayaran" value={order.midtransPaymentType ?? "-"} />
            <Row label="Nama pembeli" value={order.customerName} />
            {order.customText ? <Row label="Detail custom" value={order.customText} /> : null}
            <Row label="Dibuat" value={formatDateTime(order.createdAt)} />
            {order.paidAt ? <Row label="Dibayar" value={formatDateTime(order.paidAt)} /> : null}
          </dl>
        </div>

        <div className="border border-mustard/40 bg-white p-5">
          <h2 className="font-heading text-lg font-semibold text-ink">Butuh bantuan untuk pesanan ini?</h2>
          <p className="mt-1 text-sm text-ink/60">Chat admin sesuai produk yang Anda pesan.</p>
          <div className="mt-4 space-y-3">
            {(order.items.length > 0 ? order.items : [{ productId: order.productId, productName: order.productName, quantity: order.quantity }]).map((item, idx) => (
              <div key={`${item.productId ?? "p"}-${idx}`} className="flex flex-wrap items-center justify-between gap-3 border-t border-mustard/20 pt-3 first:border-t-0 first:pt-0">
                <div>
                  <p className="font-medium text-ink">{item.productName}</p>
                  <p className="text-xs text-ink/55">{item.quantity} pcs</p>
                </div>
                {item.productId ? (
                  <Link href={`/chat?product=${encodeURIComponent(item.productId)}`} className="inline-flex items-center gap-2 border border-forest/20 px-3 py-2 text-xs font-semibold text-forest hover:border-forest hover:bg-forest hover:text-white">
                    <MessageCircle className="size-4" aria-hidden="true" />
                    Chat produk ini
                  </Link>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <Link href="/produk" className="button-secondary inline-flex items-center gap-2">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali ke Katalog
        </Link>
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-t border-mustard/20 pt-1.5 first:border-t-0 first:pt-0">
      <dt className="text-ink/55">{label}</dt>
      <dd className="text-right font-medium text-ink">{value}</dd>
    </div>
  );
}
