import "server-only";

import MidtransClient from "midtrans-client";

import type { OrderAmounts } from "./pricing";

// Konfigurasi Midtrans. Server key TIDAK PERNAH dikirim ke client.
const isProduction =
  (process.env.MIDTRANS_IS_PRODUCTION ?? "false").toLowerCase() === "true";

const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
const clientKey = process.env.MIDTRANS_CLIENT_KEY?.trim() ?? "";

export const MIDTRANS_CURRENCY = "IDR";

export function isMidtransConfigured(): boolean {
  return serverKey.length > 0;
}

export function getMidtransServerKey(): string {
  return serverKey;
}

export function midtransSnapScriptUrl(): string {
  return isProduction
    ? "https://app.midtrans.com/snap/snap.js"
    : "https://app.sandbox.midtrans.com/snap/snap.js";
}

export function midtransSnapScriptDataClientKey(): string {
  return clientKey;
}

let cachedSnap: InstanceType<typeof MidtransClient.Snap> | null = null;

function getSnap() {
  if (!serverKey) {
    throw new Error(
      "MIDTRANS_SERVER_KEY belum diatur. Isi environment Midtrans untuk memproses pembayaran.",
    );
  }

  if (!cachedSnap) {
    cachedSnap = new MidtransClient.Snap({
      isProduction,
      serverKey,
      clientKey,
    });
  }

  return cachedSnap;
}

export type CreateSnapTransactionInput = {
  orderNumber: string;
  productId: string;
  productName: string;
  amounts: OrderAmounts;
  customText: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
};

export type SnapTransactionResult = {
  token: string;
  redirectUrl: string;
};

function splitName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);

  if (parts.length <= 1) {
    return { firstName: parts[0] ?? fullName, lastName: "" };
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max);
}

// Buat transaksi Snap. item_details WAJIB berjumlah == gross_amount.
// Diskon kuantitas dikirim sebagai baris negatif agar total cocok.
export async function createSnapTransaction(
  input: CreateSnapTransactionInput,
): Promise<SnapTransactionResult> {
  const { amounts } = input;
  const { firstName, lastName } = splitName(input.customerName);

  const itemDetails = [
    {
      id: input.productId,
      price: amounts.unitPrice,
      quantity: amounts.quantity,
      name: truncate(input.productName, 50),
      category: "souvenir",
      merchant_name: "Bakul Souvenir",
    },
  ];

  if (amounts.discountAmount > 0) {
    itemDetails.push({
      id: "discount",
      price: -amounts.discountAmount,
      quantity: 1,
      name: `Diskon kuantitas ${Math.round(amounts.discountRate * 100)}%`,
      category: "souvenir",
      merchant_name: "Bakul Souvenir",
    });
  }

  const response = await getSnap().createTransaction({
    transaction_details: {
      order_id: input.orderNumber,
      gross_amount: amounts.grossAmount,
    },
    currency: MIDTRANS_CURRENCY,
    item_details: itemDetails,
    customer_details: {
      first_name: truncate(firstName, 150),
      last_name: truncate(lastName, 150),
      email: input.customerEmail,
      phone: input.customerPhone,
    },
    custom_field1: truncate(input.orderNumber, 50),
    custom_field2: input.customText ? truncate(input.customText, 255) : "",
    metadata: {
      product_id: input.productId,
      quantity: amounts.quantity,
    },
  });

  return {
    token: response.token,
    redirectUrl: response.redirect_url,
  };
}
