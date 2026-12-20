import type { OrderStatus } from "@/generated/prisma/client";

export type CreateOrderResult =
  | {
      ok: true;
      orderNumber: string;
      accessToken: string;
      snapToken: string;
      redirectUrl: string;
      grossAmount: number;
    }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
      requiresAuth?: boolean;
    };

export type OrderStatusView = {
  orderNumber: string;
  status: OrderStatus;
  productId: string | null;
  productName: string;
  productSlug: string | null;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  discountAmount: number;
  grossAmount: number;
  currency: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customText: string | null;
  midtransPaymentType: string | null;
  paidAt: Date | null;
  createdAt: Date;
  items: {
    productId: string | null;
    productName: string;
    quantity: number;
  }[];
};

export type AdminOrderRow = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  productName: string;
  customerName: string;
  customerEmail: string;
  grossAmount: number;
  midtransPaymentType: string | null;
  paidAt: Date | null;
  createdAt: Date;
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Menunggu pembayaran",
  PAID: "Lunas",
  CHALLENGE: "Perlu review",
  CANCELLED: "Dibatalkan",
  EXPIRED: "Kedaluwarsa",
  FAILED: "Gagal",
  REFUNDED: "Dikembalikan",
  PARTIALLY_REFUNDED: "Dikembalikan sebagian",
  CHARGEBACK: "Chargeback",
  COMPLETED: "Selesai",
};
