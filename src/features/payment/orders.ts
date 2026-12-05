import "server-only";

import { prisma } from "@/lib/prisma";

import { generateOrderAccessToken, generateOrderNumber } from "./order-number";
import type { OrderAmounts } from "./pricing";
import type { AdminOrderRow, OrderStatusView } from "./types";

export async function findActiveProductForOrder(productId: string) {
  return prisma.product.findFirst({
    where: { id: productId, status: "ACTIVE" },
    select: { id: true, name: true, slug: true, price: true },
  });
}

export async function createPendingOrder(input: {
  productId: string;
  productName: string;
  productSlug: string;
  amounts: OrderAmounts;
  customText: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}) {
  const orderNumber = generateOrderNumber();
  const accessToken = generateOrderAccessToken();

  return prisma.order.create({
    data: {
      orderNumber,
      accessToken,
      status: "PENDING",
      currency: "IDR",
      productId: input.productId,
      productName: input.productName,
      productSlug: input.productSlug,
      unitPrice: input.amounts.unitPrice,
      quantity: input.amounts.quantity,
      subtotal: input.amounts.subtotal,
      discountAmount: input.amounts.discountAmount,
      grossAmount: input.amounts.grossAmount,
      customText: input.customText || null,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
    },
  });
}

export async function saveSnapToken(
  orderId: string,
  snapToken: string,
  redirectUrl: string,
) {
  await prisma.order.update({
    where: { id: orderId },
    data: { snapToken, redirectUrl },
  });
}

export async function markOrderFailed(orderId: string) {
  await prisma.order.update({
    where: { id: orderId },
    data: { status: "FAILED" },
  });
}

export async function getOrderByNumber(
  orderNumber: string,
  accessToken: string,
): Promise<OrderStatusView | null> {
  if (!accessToken) {
    return null;
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
  });

  if (!order || order.accessToken !== accessToken) {
    return null;
  }

  return {
    orderNumber: order.orderNumber,
    status: order.status,
    productName: order.productName,
    productSlug: order.productSlug,
    unitPrice: order.unitPrice,
    quantity: order.quantity,
    subtotal: order.subtotal,
    discountAmount: order.discountAmount,
    grossAmount: order.grossAmount,
    currency: order.currency,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    customText: order.customText,
    midtransPaymentType: order.midtransPaymentType,
    paidAt: order.paidAt,
    createdAt: order.createdAt,
  };
}

export async function listAdminOrders(): Promise<AdminOrderRow[]> {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    productName: order.productName,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    grossAmount: order.grossAmount,
    midtransPaymentType: order.midtransPaymentType,
    paidAt: order.paidAt,
    createdAt: order.createdAt,
  }));
}

export async function getAdminOrderById(id: string) {
  return prisma.order.findUnique({ where: { id } });
}
