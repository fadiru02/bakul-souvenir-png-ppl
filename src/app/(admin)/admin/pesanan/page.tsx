import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { PageHeader } from "@/components/admin/page-header";
import { requireAdmin } from "@/features/auth/dal";
import { listAdminOrders } from "@/features/payment/orders";
import { ORDER_STATUS_LABEL } from "@/features/payment/types";
import { formatDateTime, formatRupiah } from "@/lib/format";

export const instant = false;

export const metadata: Metadata = {
  title: "Pesanan",
};

export default async function PesananAdminPage() {
  await connection();
  await requireAdmin();

  const orders = await listAdminOrders();

  return (
    <>
      <PageHeader
        title="Pesanan"
        description="Pesanan yang masuk dari katalog + pembayaran Midtrans."
      />

      {orders.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada pesanan.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Nomor</th>
                <th className="px-4 py-3 font-medium">Produk</th>
                <th className="px-4 py-3 font-medium">Pembeli</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Pembayaran</th>
                <th className="px-4 py-3 font-medium">Dibuat</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/pesanan/${order.id}`}
                      className="font-medium underline-offset-2 hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{order.productName}</td>
                  <td className="px-4 py-3">
                    <span className="block">{order.customerName}</span>
                    <span className="block text-xs text-muted-foreground">
                      {order.customerEmail}
                    </span>
                  </td>
                  <td className="px-4 py-3">{formatRupiah(order.grossAmount)}</td>
                  <td className="px-4 py-3">
                    {ORDER_STATUS_LABEL[order.status] ?? order.status}
                  </td>
                  <td className="px-4 py-3">{order.midtransPaymentType ?? "-"}</td>
                  <td className="px-4 py-3">{formatDateTime(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
