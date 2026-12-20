import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import {
  amountsMatch,
  mapTransactionStatus,
  normalizeGrossAmount,
  sanitizeNotificationPayload,
  sha256,
  shouldApplyStatus,
  verifyMidtransSignature,
} from "../webhook-logic";

function sign(orderId: string, statusCode: string, grossAmount: string, key: string) {
  return createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${key}`)
    .digest("hex");
}

test("verifyMidtransSignature accepts valid signature", () => {
  const key = "SB-Mid-server-TEST";
  const notification = {
    order_id: "order-1",
    status_code: "200",
    gross_amount: "28000.00",
    signature_key: sign("order-1", "200", "28000.00", key),
    transaction_status: "settlement",
  };

  assert.equal(verifyMidtransSignature(notification, key), true);
});

test("verifyMidtransSignature rejects invalid signature", () => {
  const notification = {
    order_id: "order-1",
    status_code: "200",
    gross_amount: "28000.00",
    signature_key: "bad-signature",
  };

  assert.equal(verifyMidtransSignature(notification, "SB-Mid-server-TEST"), false);
});

test("verifyMidtransSignature rejects wrong key", () => {
  const notification = {
    order_id: "order-1",
    status_code: "200",
    gross_amount: "28000.00",
    signature_key: sign("order-1", "200", "28000.00", "real-key"),
  };

  assert.equal(verifyMidtransSignature(notification, "wrong-key"), false);
});

test("verifyMidtransSignature rejects missing key or signature", () => {
  assert.equal(verifyMidtransSignature({ order_id: "x" }, ""), false);
  assert.equal(verifyMidtransSignature({ order_id: "x", status_code: "200", gross_amount: "1" }, "key"), false);
});

test("mapTransactionStatus maps Midtrans statuses", () => {
  assert.equal(mapTransactionStatus("settlement", ""), "PAID");
  assert.equal(mapTransactionStatus("capture", "accept"), "PAID");
  assert.equal(mapTransactionStatus("capture", "challenge"), "CHALLENGE");
  assert.equal(mapTransactionStatus("capture", "deny"), "FAILED");
  assert.equal(mapTransactionStatus("pending", ""), "PENDING");
  assert.equal(mapTransactionStatus("deny", ""), "FAILED");
  assert.equal(mapTransactionStatus("expire", ""), "EXPIRED");
  assert.equal(mapTransactionStatus("cancel", ""), "CANCELLED");
  assert.equal(mapTransactionStatus("refund", ""), "REFUNDED");
  assert.equal(mapTransactionStatus("partial_refund", ""), "PARTIALLY_REFUNDED");
  assert.equal(mapTransactionStatus("chargeback", ""), "CHARGEBACK");
  assert.equal(mapTransactionStatus("unknown", ""), null);
});

test("amountsMatch normalizes gross amount formats", () => {
  assert.equal(amountsMatch("28000.00", 28000), true);
  assert.equal(amountsMatch("28000", 28000), true);
  assert.equal(amountsMatch("28,000.00", 28000), true);
  assert.equal(amountsMatch("28001.00", 28000), false);
  assert.equal(amountsMatch(null, 28000), true);
  assert.equal(amountsMatch("", 28000), true);
  assert.equal(amountsMatch("abc", 28000), false);
});

test("normalizeGrossAmount returns normalized integer", () => {
  assert.equal(normalizeGrossAmount("28000.00"), 28000);
  assert.equal(normalizeGrossAmount(" 28000.00 "), 28000);
  assert.equal(normalizeGrossAmount(null), null);
  assert.equal(normalizeGrossAmount(""), null);
});

test("shouldApplyStatus blocks downgrades and allows valid transitions", () => {
  assert.equal(shouldApplyStatus("PENDING", "PAID"), true);
  assert.equal(shouldApplyStatus("PENDING", "EXPIRED"), true);
  assert.equal(shouldApplyStatus("CHALLENGE", "PAID"), true);

  // Paid must not be downgraded.
  assert.equal(shouldApplyStatus("PAID", "PENDING"), false);
  assert.equal(shouldApplyStatus("PAID", "FAILED"), false);
  assert.equal(shouldApplyStatus("PAID", "CANCELLED"), false);
  assert.equal(shouldApplyStatus("PAID", "EXPIRED"), false);
  assert.equal(shouldApplyStatus("PAID", "CHALLENGE"), false);

  // Refund transitions after paid are valid.
  assert.equal(shouldApplyStatus("PAID", "REFUNDED"), true);
  assert.equal(shouldApplyStatus("PAID", "PARTIALLY_REFUNDED"), true);
  assert.equal(shouldApplyStatus("PAID", "CHARGEBACK"), true);

  // Completed is final.
  assert.equal(shouldApplyStatus("COMPLETED", "PAID"), false);
  assert.equal(shouldApplyStatus("COMPLETED", "PENDING"), false);
  assert.equal(shouldApplyStatus("COMPLETED", "REFUNDED"), false);
});

test("sanitizeNotificationPayload keeps audit fields and drops PII", () => {
  const payload = sanitizeNotificationPayload({
    order_id: "order-1",
    transaction_status: "settlement",
    status_code: "200",
    gross_amount: "28000.00",
    signature_key: "secret-derived-signature",
    customer_details: { email: "user@example.com", phone: "0812" },
    fraud_status: "accept",
    metadata: { product_id: "p1" },
  });

  assert.deepEqual(payload, {
    order_id: "order-1",
    transaction_status: "settlement",
    status_code: "200",
    gross_amount: "28000.00",
    fraud_status: "accept",
    metadata: { product_id: "p1" },
  });
});

test("sha256 is stable", () => {
  assert.equal(sha256("abc"), sha256("abc"));
  assert.notEqual(sha256("abc"), sha256("abcd"));
});
