import "server-only";

import { prisma } from "@/lib/prisma";

import { generateOrderAccessToken, generateOrderNumber } from "./order-number";
import type { OrderAmounts } from "./pricing";
import type { AdminOrderRow, OrderStatusView } from "./types";

export async function findActiveProductForOrder(productId: string) {
  return prisma.product.findFirst({
    where: { id: productId, status: "ACTIVE" },
    select: { id: true, name: true, slug: true, price: true, stock: true },
  });
}

export type PendingOrderItem = {
  productId: string;
  productName: string;
  productSlug: string;
  amounts: OrderAmounts;
  customText: string;
};

export type ShippingData = {
  recipientName: string;
  addressLine: string;
  addressLine2?: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
  shippingNote?: string;
};

export async function createPendingOrder(input: {
  items: PendingOrderItem[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shipping?: ShippingData;
}) {
  const orderNumber = generateOrderNumber();
  const accessToken = generateOrderAccessToken();
  const first = input.items[0];
  const grossAmount = input.items.reduce((sum, item) => sum + item.amounts.grossAmount, 0);
  const subtotal = input.items.reduce((sum, item) => sum + item.amounts.subtotal, 0);
  const discountAmount = input.items.reduce((sum, item) => sum + item.amounts.discountAmount, 0);

  return prisma.$transaction(async (tx) => {
    // Cek & kurangi stok secara atomik.
    for (const item of input.items) {
      const updated = await tx.product.updateMany({
        where: { id: item.productId, status: "ACTIVE", stock: { gte: item.amounts.quantity } },
        data: { stock: { decrement: item.amounts.quantity } },
      });
      if (updated.count !== 1) {
        throw new Error(`STOCK_INSUFFICIENT:${item.productName}`);
      }
    }

    return tx.order.create({
      data: {
        orderNumber,
        accessToken,
        status: "PENDING",
        currency: "IDR",
        productId: first.productId,
        productName: first.productName,
        productSlug: first.productSlug,
        unitPrice: first.amounts.unitPrice,
        quantity: first.amounts.quantity,
        subtotal,
        discountAmount,
        grossAmount,
        customText: first.customText || null,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        recipientName: input.shipping?.recipientName ?? input.customerName,
        addressLine: input.shipping?.addressLine,
        addressLine2: input.shipping?.addressLine2 || null,
        city: input.shipping?.city,
        province: input.shipping?.province,
        postalCode: input.shipping?.postalCode,
        country: input.shipping?.country ?? "Indonesia",
        shippingNote: input.shipping?.shippingNote || null,
        items: {
          create: input.items.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            productSlug: item.productSlug,
            unitPrice: item.amounts.unitPrice,
            quantity: item.amounts.quantity,
            subtotal: item.amounts.subtotal,
            discountAmount: item.amounts.discountAmount,
            grossAmount: item.amounts.grossAmount,
            customText: item.customText || null,
          })),
        },
      },
    });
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
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: { select: { productId: true, quantity: true } } },
    });
    if (!order) return;
    if (order.status === "FAILED") return; // idempotent
    await tx.order.update({ where: { id: orderId }, data: { status: "FAILED" } });
    for (const item of order.items) {
      if (item.productId) {
        await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } }).catch(() => undefined);
      }
    }
  });
}

export async function getOrderAccessRecord(
  orderNumber: string,
  accessToken: string,
) {
  if (!accessToken) {
    return null;
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      grossAmount: true,
      accessToken: true,
      snapToken: true,
    },
  });

  if (!order || order.accessToken !== accessToken) {
    return null;
  }

  return order;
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
    include: { items: { select: { productId: true, productName: true, quantity: true } } },
  });

  if (!order || order.accessToken !== accessToken) {
    return null;
  }

  return {
    orderNumber: order.orderNumber,
    status: order.status,
    productId: order.productId,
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
    items: order.items.map((i) => ({ productId: i.productId, productName: i.productName, quantity: i.quantity })),
  };
}

export async function listCustomerOrders(customerEmail: string) {
  return prisma.order.findMany({
    where: { customerEmail },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      items: {
        select: { id: true, productId: true, productName: true, productSlug: true, quantity: true, grossAmount: true },
      },
    },
  });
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
