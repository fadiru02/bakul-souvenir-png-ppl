import "server-only";

import type { OrderStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

import { getMidtransSignatureSecretKey } from "./midtrans";
import {
  amountsMatch,
  mapTransactionStatus,
  normalizeGrossAmount,
  sanitizeNotificationPayload,
  sha256,
  shouldApplyStatus,
  verifyMidtransSignature as verifyMidtransSignatureWithKey,
  type MidtransNotification,
} from "./webhook-logic";

export type { MidtransNotification };
export {
  amountsMatch,
  mapTransactionStatus,
  normalizeGrossAmount,
  sanitizeNotificationPayload,
  sha256,
  shouldApplyStatus,
};

// SHA512(order_id + status_code + gross_amount + signatureSecretKey).
// Gunakan Signature Secret Key (bukan Server Key) sesuai aturan Midtrans saat ini.
export function verifyMidtransSignature(notification: MidtransNotification): boolean {
  return verifyMidtransSignatureWithKey(notification, getMidtransSignatureSecretKey());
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

export type ProcessResult = {
  ok: boolean;
  duplicate: boolean;
  orderFound: boolean;
  orderStatus: OrderStatus | null;
  applied: boolean;
  reason?: string;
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
    ? await prisma.order.findUnique({
        where: { orderNumber },
        include: { items: { select: { productId: true, quantity: true } } },
      })
    : null;

  const eventKey = sha256(rawBody);
  const nextStatus = mapTransactionStatus(transactionStatus, fraudStatus);

  // Catat event untuk audit + idempotensi. eventKey unik mencegah duplikat.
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
        rawPayload: sanitizeNotificationPayload(notification),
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
      applied: false,
      reason: "order_not_found",
    };
  }

  // Verifikasi total untuk transisi ke lunas: gross_amount harus cocok order.
  const amountMatches = amountsMatch(grossAmount, order.grossAmount);
  let appliedStatus = nextStatus;

  if (appliedStatus === "PAID" && !amountMatches) {
    console.error("[midtrans] gross_amount mismatch", {
      orderNumber,
      expected: order.grossAmount,
      received: grossAmount,
      normalizedReceived: normalizeGrossAmount(grossAmount),
      duplicate,
    });
    appliedStatus = null;
  }

  // Jika duplikat, tetap izinkan pemulihan order yang masih pending/challenge
  // ketika notifikasi sah menunjukkan PAID dan nominal valid. Ini memperbaiki
  // kasus order nyangkut karena mismatch/partial failure pada pemrosesan awal.
  if (duplicate) {
    const canRecover =
      signatureVerified &&
      appliedStatus === "PAID" &&
      (order.status === "PENDING" || order.status === "CHALLENGE");

    if (!canRecover) {
      return {
        ok: true,
        duplicate: true,
        orderFound: true,
        orderStatus: order.status,
        applied: false,
        reason: "duplicate",
      };
    }
  }

  const data: Record<string, unknown> = {
    midtransTransactionId: transactionId ?? order.midtransTransactionId,
    midtransPaymentType: paymentType ?? order.midtransPaymentType,
    midtransFraudStatus: fraudStatus || order.midtransFraudStatus,
    midtransStatus: transactionStatus || order.midtransStatus,
  };

  let willApplyStatus = false;
  if (appliedStatus && shouldApplyStatus(order.status, appliedStatus)) {
    data.status = appliedStatus;
    willApplyStatus = true;

    if (appliedStatus === "PAID" && !order.paidAt) {
      data.paidAt = new Date();
    }
  }

  const releaseStatuses: OrderStatus[] = ["CANCELLED", "EXPIRED", "FAILED"];
  const next = data.status as OrderStatus | undefined;
  const shouldRestoreStock =
    next &&
    releaseStatuses.includes(next) &&
    (order.status === "PENDING" || order.status === "CHALLENGE");

  if (shouldRestoreStock) {
    await prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order.id }, data });
      for (const item of order.items) {
        if (item.productId) {
          await tx.product
            .update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            })
            .catch(() => undefined);
        }
      }
    });
  } else {
    await prisma.order.update({ where: { id: order.id }, data });
  }

  const finalStatus = (data.status as OrderStatus | undefined) ?? order.status;

  return {
    ok: true,
    duplicate,
    orderFound: true,
    orderStatus: finalStatus,
    applied: willApplyStatus || (!duplicate && Object.keys(data).length > 0),
    reason:
      !willApplyStatus && appliedStatus === null && nextStatus === "PAID" && !amountMatches
        ? "gross_amount_mismatch"
        : undefined,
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
