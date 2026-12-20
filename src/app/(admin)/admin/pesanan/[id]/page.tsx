import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { PageHeader } from "@/components/admin/page-header";
import { OrderStatusActions } from "@/components/admin/order-status-actions";
import { requireAdmin } from "@/features/auth/dal";
import { getAdminOrderById } from "@/features/payment/orders";
import { ORDER_STATUS_LABEL } from "@/features/payment/types";
import { formatDateTime, formatRupiah } from "@/lib/format";

export const instant = false;

export const metadata: Metadata = {
  title: "Detail pesanan",
};

export default async function PesananDetailAdminPage({
  params,
}: PageProps<"/admin/pesanan/[id]">) {
  const { id } = await params;
  await connection();
  await requireAdmin();

  const order = await getAdminOrderById(id);

  if (!order) {
    notFound();
  }

  return (
    <>
      <PageHeader
        eyebrow="Transaksi"
        title={`Pesanan ${order.orderNumber}`}
        description={
          ORDER_STATUS_LABEL[order.status] ?? order.status
        }
        actions={
          <Link href="/admin/pesanan" className="text-sm underline">
            Kembali
          </Link>
        }
      />

      <OrderStatusActions orderId={order.id} status={order.status} />

      <div className="grid gap-4 md:grid-cols-2">
        <Section title="Pesanan">
          <Row label="Nomor" value={order.orderNumber} />
          <Row label="Status" value={ORDER_STATUS_LABEL[order.status] ?? order.status} />
          <Row label="Produk" value={order.productName} />
          <Row label="Jumlah" value={`${order.quantity} pcs`} />
          <Row label="Harga satuan" value={formatRupiah(order.unitPrice)} />
          <Row label="Subtotal" value={formatRupiah(order.subtotal)} />
          <Row label="Diskon" value={formatRupiah(order.discountAmount)} />
          <Row label="Total" value={formatRupiah(order.grossAmount)} />
          <Row label="Mata uang" value={order.currency} />
          <Row label="Detail custom" value={order.customText ?? "-"} />
          <Row label="Dibuat" value={formatDateTime(order.createdAt)} />
          <Row label="Dibayar" value={order.paidAt ? formatDateTime(order.paidAt) : "-"} />
        </Section>

        <Section title="Pembeli & Midtrans">
          <Row label="Nama" value={order.customerName} />
          <Row label="Email" value={order.customerEmail} />
          <Row label="Telepon" value={order.customerPhone} />
          <Row label="Midtrans order" value={order.orderNumber} />
          <Row label="Transaction ID" value={order.midtransTransactionId ?? "-"} />
          <Row label="Payment type" value={order.midtransPaymentType ?? "-"} />
          <Row label="Fraud status" value={order.midtransFraudStatus ?? "-"} />
          <Row label="Status Midtrans" value={order.midtransStatus ?? "-"} />
        </Section>
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border p-4">
      <h2 className="text-base font-semibold">{title}</h2>
      <dl className="mt-3 space-y-1.5 text-sm">{children}</dl>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-t pt-1.5 first:border-t-0 first:pt-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
