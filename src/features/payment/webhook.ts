import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

import type { OrderStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

import { getMidtransServerKey } from "./midtrans";

export type MidtransNotification = {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  fraud_status?: string;
  transaction_id?: string;
  payment_type?: string;
  transaction_type?: string;
  currency?: string;
  [key: string]: unknown;
};

// SHA512(order_id + status_code + gross_amount + serverKey), bandingkan timing-safe.
export function verifyMidtransSignature(notification: MidtransNotification): boolean {
  const orderId = stringify(notification.order_id);
  const statusCode = stringify(notification.status_code);
  const grossAmount = stringify(notification.gross_amount);
  const signatureKey = stringify(notification.signature_key);
  const serverKey = getMidtransServerKey();

  if (!serverKey || !signatureKey) {
    return false;
  }

  const expected = createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signatureKey, "utf8");

  if (a.length !== b.length) {
    return false;
  }

  return timingSafeEqual(a, b);
}

function stringify(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number") {
    return String(value);
  }

  return "";
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

// Mapping status Midtrans -> OrderStatus. null = jangan ubah status order.
export function mapTransactionStatus(
  transactionStatus: string,
  fraudStatus: string,
): OrderStatus | null {
  switch (transactionStatus) {
    case "capture":
      // Kartu kredit. accept=lunas; challenge=review manual; deny=fraud.
      if (fraudStatus === "challenge") {
        return "CHALLENGE";
      }
      if (fraudStatus === "deny") {
        return "FAILED";
      }
      return "PAID";
    case "settlement":
      return "PAID";
    case "authorize":
      // pre-authorization; menunggu capture/settlement.
      return "PENDING";
    case "pending":
      return "PENDING";
    case "deny":
      return "FAILED";
    case "failure":
      return "FAILED";
    case "cancel":
      return "CANCELLED";
    case "expire":
      return "EXPIRED";
    case "refund":
      return "REFUNDED";
    case "partial_refund":
      return "PARTIALLY_REFUNDED";
    case "chargeback":
      return "CHARGEBACK";
    default:
      return null;
  }
}

// Status yang tidak boleh menurunkan order yang sudah final.
const FINAL_PAID: OrderStatus = "PAID";

function shouldApplyStatus(current: OrderStatus, next: OrderStatus): boolean {
  // Jangan downgrade order yang sudah lunas kembali ke pending/gagal.
  if (
    current === FINAL_PAID &&
    (next === "PENDING" || next === "FAILED" || next === "CANCELLED" || next === "EXPIRED")
  ) {
    return false;
  }

  return true;
}

export type ProcessResult = {
  ok: boolean;
  duplicate: boolean;
  orderFound: boolean;
  orderStatus: OrderStatus | null;
};

export async function processMidtransNotification(
  notification: MidtransNotification,
  rawBody: string,
  signatureVerified: boolean,
): Promise<ProcessResult> {
  const orderNumber = stringify(notification.order_id);
  const transactionStatus = stringify(notification.transaction_status);
  const fraudStatus = stringify(notification.fraud_status);
  const statusCode = stringify(notification.status_code) || null;
  const grossAmount = stringify(notification.gross_amount) || null;
  const transactionId = stringify(notification.transaction_id) || null;
  const paymentType = stringify(notification.payment_type) || null;

  const order = orderNumber
    ? await prisma.order.findUnique({ where: { orderNumber } })
    : null;

  const eventKey = sha256(rawBody);
  const nextStatus = mapTransactionStatus(transactionStatus, fraudStatus);

  // Catat event untuk audit + idempotensi. eventKey unik mencegah pemrosesan ganda.
  let duplicate = false;

  try {
    await prisma.paymentEvent.create({
      data: {
        orderId: order?.id ?? null,
        orderNumber: orderNumber || "unknown",
        eventKey,
        midtransTransactionId: transactionId,
        transactionStatus: transactionStatus || "unknown",
        fraudStatus: fraudStatus || null,
        statusCode,
        grossAmount,
        signatureVerified,
        rawPayload: (notification ?? {}) as object,
        processedAt: new Date(),
      },
    });
  } catch (error) {
    // P2002 -> event identik sudah pernah dicatat; anggap duplikat.
    if (isUniqueViolation(error)) {
      duplicate = true;
    } else {
      throw error;
    }
  }

  if (!order) {
    return {
      ok: true,
      duplicate,
      orderFound: false,
      orderStatus: null,
    };
  }

  if (duplicate) {
    return {
      ok: true,
      duplicate: true,
      orderFound: true,
      orderStatus: order.status,
    };
  }

  // Verifikasi total untuk transisi ke lunas: gross_amount harus cocok order.
  const amountMatches =
    grossAmount === null || Number(grossAmount) === order.grossAmount;
  let appliedStatus = nextStatus;

  if (
    appliedStatus === "PAID" &&
    !amountMatches
  ) {
    console.error("[midtrans] gross_amount mismatch", {
      orderNumber,
      expected: order.grossAmount,
      received: grossAmount,
    });
    appliedStatus = null;
  }

  const data: Record<string, unknown> = {
    midtransTransactionId: transactionId ?? order.midtransTransactionId,
    midtransPaymentType: paymentType ?? order.midtransPaymentType,
    midtransFraudStatus: fraudStatus || order.midtransFraudStatus,
    midtransStatus: transactionStatus || order.midtransStatus,
  };

  if (appliedStatus && shouldApplyStatus(order.status, appliedStatus)) {
    data.status = appliedStatus;

    if (appliedStatus === "PAID" && !order.paidAt) {
      data.paidAt = new Date();
    }
  }

  await prisma.order.update({ where: { id: order.id }, data });

  return {
    ok: true,
    duplicate,
    orderFound: true,
    orderStatus:
      (data.status as OrderStatus | undefined) ?? order.status,
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}
