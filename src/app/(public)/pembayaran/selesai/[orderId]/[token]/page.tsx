import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { PaymentFinishVerifier } from "@/components/catalog/payment-finish-verifier";
import { getOrderAccessRecord } from "@/features/payment/orders";

export const instant = false;

export const metadata: Metadata = {
  title: "Memverifikasi pembayaran",
  robots: { index: false, follow: false },
};

export default async function PaymentFinishPage({
  params,
}: PageProps<"/pembayaran/selesai/[orderId]/[token]">) {
  const { orderId, token } = await params;
  await connection();

  const order = await getOrderAccessRecord(orderId, token);

  if (!order) {
    notFound();
  }

  return (
    <PaymentFinishVerifier
      orderNumber={order.orderNumber}
      accessToken={order.accessToken}
    />
  );
}
