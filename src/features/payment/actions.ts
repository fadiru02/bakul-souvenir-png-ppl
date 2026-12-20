"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { requireAdmin, getCurrentUser } from "@/features/auth/dal";
import { prisma } from "@/lib/prisma";

import { createSnapTransaction, fetchMidtransTransactionStatus, isMidtransConfigured } from "./midtrans";
import { checkOrderRateLimit } from "./order-rate-limit";
import {
  createPendingOrder,
  findActiveProductForOrder,
  markOrderFailed,
  saveSnapToken,
  type PendingOrderItem,
  type ShippingData,
} from "./orders";
import { computeOrderAmounts } from "./pricing";
import type { CreateOrderResult } from "./types";
import {
  flattenFieldErrors,
  orderSchema,
  readOrderFormData,
  readShippingFormData,
  shippingSchema,
} from "./validation";
import { processMidtransNotification, type MidtransNotification } from "./webhook";

async function getClientIp(): Promise<string> {
  const headerList = await headers();
  const forwardedFor = headerList.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0]?.trim() || "unknown";
  return headerList.get("x-real-ip")?.trim() || "unknown";
}

async function requireCustomer() {
  const user = await getCurrentUser();
  if (!user || user.role !== "CUSTOMER") return null;
  return user;
}

async function rateLimited() {
  const ip = await getClientIp();
  return !checkOrderRateLimit(`order:${ip}`).allowed;
}

function stockErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.startsWith("STOCK_INSUFFICIENT:")) {
    const name = error.message.split(":")[1] || "Produk";
    return `Stok ${name} tidak mencukupi.`;
  }
  return null;
}

async function placeOrder(args: {
  items: PendingOrderItem[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shipping: ShippingData;
  purchasedCartIds?: string[];
}): Promise<CreateOrderResult> {
  if (!isMidtransConfigured()) {
    return { ok: false, error: "Pembayaran belum dikonfigurasi. Hubungi pengelola toko atau coba lagi nanti." };
  }
  if (await rateLimited()) {
    return { ok: false, error: "Terlalu banyak permintaan. Coba lagi sebentar." };
  }

  const grossAmount = args.items.reduce((sum, item) => sum + item.amounts.grossAmount, 0);
  if (args.items.length === 0 || grossAmount < 1) {
    return { ok: false, error: "Total pembayaran tidak valid." };
  }

  let order;
  try {
    order = await createPendingOrder({
      items: args.items,
      customerName: args.customerName,
      customerEmail: args.customerEmail,
      customerPhone: args.customerPhone,
      shipping: args.shipping,
    });
  } catch (error) {
    const msg = stockErrorMessage(error);
    if (msg) return { ok: false, error: msg };
    console.error("[checkout] gagal membuat order", error);
    return { ok: false, error: "Gagal membuat pesanan. Coba lagi." };
  }

  try {
    const snap = await createSnapTransaction({
      orderNumber: order.orderNumber,
      items: args.items,
      grossAmount,
      customerName: args.customerName,
      customerEmail: args.customerEmail,
      customerPhone: args.customerPhone,
    });

    await saveSnapToken(order.id, snap.token, snap.redirectUrl);

    if (args.purchasedCartIds?.length) {
      await prisma.cartItem.deleteMany({ where: { id: { in: args.purchasedCartIds } } });
      revalidatePath("/keranjang");
    }
    revalidatePath("/produk");

    return {
      ok: true,
      orderNumber: order.orderNumber,
      accessToken: order.accessToken,
      snapToken: snap.token,
      redirectUrl: snap.redirectUrl,
      grossAmount,
    };
  } catch (error) {
    console.error("[midtrans] gagal membuat transaksi Snap", error);
    await markOrderFailed(order.id).catch(() => undefined);
    return { ok: false, error: "Gagal menghubungi payment gateway. Pesanan belum diproses; coba lagi." };
  }
}

export async function checkoutCart(
  cartItemIds: string[],
  shipping: unknown,
): Promise<CreateOrderResult> {
  const user = await requireCustomer();
  if (!user) return { ok: false, error: "Silakan masuk sebagai pelanggan sebelum memesan.", requiresAuth: true };
  if (!Array.isArray(cartItemIds) || cartItemIds.length === 0) {
    return { ok: false, error: "Pilih minimal satu produk untuk checkout." };
  }

  const parsedShipping = shippingSchema.safeParse(shipping);
  if (!parsedShipping.success) {
    return { ok: false, error: "Periksa kembali data pengiriman Anda.", fieldErrors: flattenFieldErrors(parsedShipping.error) };
  }

  const cartItems = await prisma.cartItem.findMany({
    where: { id: { in: cartItemIds }, userId: user.id },
    include: { product: true },
  });
  if (cartItems.length !== cartItemIds.length) {
    return { ok: false, error: "Ada item keranjang yang tidak ditemukan." };
  }

  for (const entry of cartItems) {
    if (entry.quantity > entry.product.stock) {
      return { ok: false, error: `Stok ${entry.product.name} tidak mencukupi (tersisa ${entry.product.stock}).` };
    }
  }

  const items: PendingOrderItem[] = cartItems.map((entry) => ({
    productId: entry.product.id,
    productName: entry.product.name,
    productSlug: entry.product.slug,
    amounts: computeOrderAmounts(entry.product.price, entry.quantity),
    customText: entry.customText ?? "",
  }));

  return placeOrder({
    items,
    customerName: user.name,
    customerEmail: user.email,
    customerPhone: parsedShipping.data.customerPhone,
    shipping: parsedShipping.data,
    purchasedCartIds: cartItemIds,
  });
}

export async function createOrderAndSnapToken(formData: FormData): Promise<CreateOrderResult> {
  const parsed = orderSchema.safeParse(readOrderFormData(formData));
  if (!parsed.success) {
    return { ok: false, error: "Periksa kembali isian pesanan Anda.", fieldErrors: flattenFieldErrors(parsed.error) };
  }
  const parsedShipping = shippingSchema.safeParse(readShippingFormData(formData));
  if (!parsedShipping.success) {
    return { ok: false, error: "Periksa kembali data pengiriman Anda.", fieldErrors: flattenFieldErrors(parsedShipping.error) };
  }

  const user = await requireCustomer();
  if (!user) return { ok: false, error: "Silakan masuk sebagai pelanggan sebelum memesan.", requiresAuth: true };

  const product = await findActiveProductForOrder(parsed.data.productId);
  if (!product) return { ok: false, error: "Produk tidak ditemukan atau tidak aktif." };
  if (parsed.data.quantity > product.stock) {
    return { ok: false, error: "Stok produk tidak mencukupi.", fieldErrors: { quantity: [`Stok tersisa ${product.stock} pcs.`] } };
  }

  return placeOrder({
    items: [{
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      amounts: computeOrderAmounts(product.price, parsed.data.quantity),
      customText: parsed.data.customText,
    }],
    customerName: user.name,
    customerEmail: user.email,
    customerPhone: parsedShipping.data.customerPhone,
    shipping: parsedShipping.data,
  });
}

export type AdminOrderActionResult = {
  ok: boolean;
  message: string;
};

async function syncOrderStatusInternal(order: {
  id: string;
  orderNumber: string;
  status: string;
  grossAmount: number;
}, source: "admin-sync" | "public-sync"): Promise<AdminOrderActionResult & { status?: string | null }> {
  let statusResponse: MidtransNotification;
  try {
    statusResponse = (await fetchMidtransTransactionStatus(order.orderNumber)) as MidtransNotification;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menghubungi Midtrans.";
    return { ok: false, message };
  }

  const rawBody = JSON.stringify({
    source,
    order_id: order.orderNumber,
    transaction_status: statusResponse.transaction_status,
    status_code: statusResponse.status_code,
    gross_amount: statusResponse.gross_amount,
    fraud_status: statusResponse.fraud_status,
    transaction_id: statusResponse.transaction_id,
    payment_type: statusResponse.payment_type,
    signature_key: statusResponse.signature_key,
  });

  try {
    const result = await processMidtransNotification(statusResponse, rawBody, true);

    revalidatePath("/admin/pesanan");
    revalidatePath(`/admin/pesanan/${order.id}`);
    revalidatePath(`/pesanan/${order.orderNumber}`);

    if (!result.orderFound) {
      return { ok: false, message: "Pesanan tidak ditemukan saat sinkronisasi." };
    }

    if (result.reason === "gross_amount_mismatch") {
      const received = String(statusResponse.gross_amount ?? "-");
      return {
        ok: false,
        status: result.orderStatus,
        message: `Status Midtrans ${String(statusResponse.transaction_status ?? "-")}, tetapi nominal tidak cocok (order: ${order.grossAmount}, Midtrans: ${received}). Status tidak diubah.`,
      };
    }

    if (result.orderStatus === order.status) {
      return {
        ok: true,
        status: result.orderStatus,
        message: `Status diperiksa. Status tetap ${result.orderStatus ?? order.status} (Midtrans: ${String(statusResponse.transaction_status ?? "-")}).`,
      };
    }

    return {
      ok: true,
      status: result.orderStatus,
      message: `Status diperbarui menjadi ${result.orderStatus ?? "-"} (Midtrans: ${String(statusResponse.transaction_status ?? "-")}).`,
    };
  } catch (error) {
    console.error("[midtrans] gagal sinkronisasi status order", error);
    return { ok: false, message: "Gagal menyinkronkan status pesanan." };
  }
}

export async function syncOrderStatusFromMidtrans(orderId: string): Promise<AdminOrderActionResult> {
  await requireAdmin();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, orderNumber: true, status: true, grossAmount: true },
  });

  if (!order) {
    return { ok: false, message: "Pesanan tidak ditemukan." };
  }

  return syncOrderStatusInternal(order, "admin-sync");
}

export async function syncOrderStatusPublic(
  orderNumber: string,
  accessToken: string,
): Promise<AdminOrderActionResult & { status?: string | null }> {
  if (!orderNumber || !accessToken) {
    return { ok: false, message: "Akses pesanan tidak valid." };
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: { id: true, orderNumber: true, status: true, grossAmount: true, accessToken: true },
  });

  if (!order || order.accessToken !== accessToken) {
    return { ok: false, message: "Pesanan tidak ditemukan." };
  }

  // Jangan spam Midtrans untuk order yang sudah final.
  if (order.status === "PAID" || order.status === "COMPLETED" || order.status === "REFUNDED" || order.status === "PARTIALLY_REFUNDED") {
    return { ok: true, status: order.status, message: "Status sudah final." };
  }

  return syncOrderStatusInternal(order, "public-sync");
}

export async function markOrderCompleted(orderId: string): Promise<AdminOrderActionResult> {
  await requireAdmin();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, orderNumber: true, status: true },
  });

  if (!order) {
    return { ok: false, message: "Pesanan tidak ditemukan." };
  }

  if (order.status !== "PAID") {
    return {
      ok: false,
      message: "Hanya pesanan yang sudah lunas yang bisa ditandai selesai.",
    };
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { status: "COMPLETED" },
  });

  revalidatePath("/admin/pesanan");
  revalidatePath(`/admin/pesanan/${order.id}`);
  revalidatePath(`/pesanan/${order.orderNumber}`);

  return { ok: true, message: "Pesanan ditandai selesai." };
}

export async function markOrderPaidManually(orderId: string): Promise<AdminOrderActionResult> {
  await requireAdmin();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, orderNumber: true, status: true, paidAt: true },
  });

  if (!order) {
    return { ok: false, message: "Pesanan tidak ditemukan." };
  }

  if (order.status !== "PENDING" && order.status !== "CHALLENGE") {
    return {
      ok: false,
      message: "Hanya pesanan menunggu pembayaran/perlu review yang bisa ditandai lunas manual.",
    };
  }

  await prisma.order.update({
    where: { id: orderId },
    data: {
      status: "PAID",
      paidAt: order.paidAt ?? new Date(),
    },
  });

  revalidatePath("/admin/pesanan");
  revalidatePath(`/admin/pesanan/${order.id}`);
  revalidatePath(`/pesanan/${order.orderNumber}`);

  return { ok: true, message: "Pesanan ditandai lunas secara manual." };
}
