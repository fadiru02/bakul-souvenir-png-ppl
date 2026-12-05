"use server";

import { headers } from "next/headers";

import { createSnapTransaction, isMidtransConfigured } from "./midtrans";
import { checkOrderRateLimit } from "./order-rate-limit";
import {
  createPendingOrder,
  findActiveProductForOrder,
  markOrderFailed,
  saveSnapToken,
} from "./orders";
import { computeOrderAmounts } from "./pricing";
import type { CreateOrderResult } from "./types";
import { flattenFieldErrors, orderSchema, readOrderFormData } from "./validation";

async function getClientIp(): Promise<string> {
  const headerList = await headers();
  const forwardedFor = headerList.get("x-forwarded-for");

  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() || "unknown";
  }

  return headerList.get("x-real-ip")?.trim() || "unknown";
}

// Membuat order PENDING lalu meminta snap token ke Midtrans.
// Harga & total SELALU dihitung ulang di server dari produk di database;
// tidak ada harga/total dari client yang dipercaya.
export async function createOrderAndSnapToken(
  formData: FormData,
): Promise<CreateOrderResult> {
  const parsed = orderSchema.safeParse(readOrderFormData(formData));

  if (!parsed.success) {
    return {
      ok: false,
      error: "Periksa kembali isian pesanan Anda.",
      fieldErrors: flattenFieldErrors(parsed.error),
    };
  }

  if (!isMidtransConfigured()) {
    return {
      ok: false,
      error:
        "Pembayaran belum dikonfigurasi. Hubungi pengelola toko atau coba lagi nanti.",
    };
  }

  const ip = await getClientIp();
  const rateLimit = checkOrderRateLimit(`order:${ip}`);

  if (!rateLimit.allowed) {
    return {
      ok: false,
      error: "Terlalu banyak permintaan. Coba lagi sebentar.",
    };
  }

  const product = await findActiveProductForOrder(parsed.data.productId);

  if (!product) {
    return { ok: false, error: "Produk tidak ditemukan atau tidak aktif." };
  }

  // Teks custom disimpan apa adanya (tanpa mengubah harga).
  const amounts = computeOrderAmounts(product.price, parsed.data.quantity);

  if (amounts.grossAmount < 1) {
    return { ok: false, error: "Total pembayaran tidak valid." };
  }

  const order = await createPendingOrder({
    productId: product.id,
    productName: product.name,
    productSlug: product.slug,
    amounts,
    customText: parsed.data.customText,
    customerName: parsed.data.customerName,
    customerEmail: parsed.data.customerEmail,
    customerPhone: parsed.data.customerPhone,
  });

  try {
    const snap = await createSnapTransaction({
      orderNumber: order.orderNumber,
      productId: product.id,
      productName: product.name,
      amounts,
      customText: parsed.data.customText,
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail,
      customerPhone: parsed.data.customerPhone,
    });

    await saveSnapToken(order.id, snap.token, snap.redirectUrl);

    return {
      ok: true,
      orderNumber: order.orderNumber,
      accessToken: order.accessToken,
      snapToken: snap.token,
      redirectUrl: snap.redirectUrl,
      grossAmount: amounts.grossAmount,
    };
  } catch (error) {
    console.error("[midtrans] gagal membuat transaksi Snap", error);
    await markOrderFailed(order.id).catch(() => undefined);

    return {
      ok: false,
      error:
        "Gagal menghubungi payment gateway. Pesanan belum diproses; coba lagi.",
    };
  }
}
