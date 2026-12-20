import { createHash, timingSafeEqual } from "node:crypto";

import type { OrderStatus } from "@/generated/prisma/client";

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

export function normalizeGrossAmount(value: string | null): number | null {
  if (value === null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed.replace(/,/g, ""));
  if (!Number.isFinite(parsed)) return null;
  return Math.round(parsed);
}

export function amountsMatch(notifGross: string | null, orderGross: number): boolean {
  const normalized = normalizeGrossAmount(notifGross);
  if (normalized === null) {
    // Tidak ada nominal pada notifikasi -> jangan blokir pembaruan status.
    return notifGross === null || notifGross.trim() === "";
  }
  return normalized === orderGross;
}

// SHA512(order_id + status_code + gross_amount + signatureSecretKey).
export function verifyMidtransSignature(
  notification: MidtransNotification,
  signatureSecretKey: string,
): boolean {
  const orderId = stringify(notification.order_id);
  const statusCode = stringify(notification.status_code);
  const grossAmount = stringify(notification.gross_amount);
  const signatureKey = stringify(notification.signature_key);

  if (!signatureSecretKey || !signatureKey) {
    return false;
  }

  const expected = createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${signatureSecretKey}`)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signatureKey, "utf8");

  if (a.length !== b.length) {
    return false;
  }

  return timingSafeEqual(a, b);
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

const FINAL_STATUSES: ReadonlySet<OrderStatus> = new Set([
  "PAID",
  "COMPLETED",
]);

export function shouldApplyStatus(current: OrderStatus, next: OrderStatus): boolean {
  // Order yang sudah selesai diproses admin tidak boleh diubah oleh webhook.
  if (current === "COMPLETED") {
    return false;
  }

  // Jangan downgrade order yang sudah lunas ke status lebih rendah / review.
  // Refund/chargeback tetap diizinkan sebagai transisi valid setelah PAID.
  if (FINAL_STATUSES.has(current)) {
    const allowedAfterPaid: ReadonlySet<OrderStatus> = new Set([
      "PAID",
      "REFUNDED",
      "PARTIALLY_REFUNDED",
      "CHARGEBACK",
    ]);
    return allowedAfterPaid.has(next);
  }

  return true;
}

export function sanitizeNotificationPayload(
  notification: MidtransNotification,
): object {
  const allow = [
    "order_id",
    "transaction_id",
    "transaction_status",
    "status_code",
    "gross_amount",
    "currency",
    "payment_type",
    "fraud_status",
    "transaction_time",
    "settlement_time",
    "expiry_time",
    "status_message",
    "merchant_id",
    "masked_card",
    "bank",
    "store",
    "va_numbers",
    "permata_va_number",
    "payment_amounts",
    "paid_at",
    "refund_amount",
    "refunds",
    "refund_chargeback_id",
    "refund_reason",
    "refund_key",
    "custom_field1",
  ] as const;

  const out: Record<string, unknown> = {};
  for (const key of allow) {
    if (notification[key] !== undefined) {
      out[key] = notification[key];
    }
  }

  if (notification.metadata && typeof notification.metadata === "object") {
    out.metadata = notification.metadata;
  }

  return out;
}
