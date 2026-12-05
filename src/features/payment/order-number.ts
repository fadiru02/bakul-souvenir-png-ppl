import "server-only";

import { randomUUID } from "node:crypto";

// order_id Midtrans: unik, maks 50 karakter, tanpa karakter aneh.
export function generateOrderNumber(): string {
  return `order-${randomUUID()}`; // 6 + 36 = 42 karakter
}

// Token akses unguessable untuk halaman konfirmasi (bukan order id Midtrans).
export function generateOrderAccessToken(): string {
  return randomUUID().replace(/-/g, ""); // 32 hex
}
