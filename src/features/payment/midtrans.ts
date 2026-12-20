import "server-only";

import MidtransClient from "midtrans-client";

import type { OrderAmounts } from "./pricing";

// Konfigurasi Midtrans. Server key TIDAK PERNAH dikirim ke client.
const isProduction =
  (process.env.MIDTRANS_IS_PRODUCTION ?? "false").toLowerCase() === "true";

const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
const clientKey = process.env.MIDTRANS_CLIENT_KEY?.trim() ?? "";
const signatureSecretKey =
  process.env.MIDTRANS_SIGNATURE_SECRET_KEY?.trim() || serverKey;

export const MIDTRANS_CURRENCY = "IDR";

export function isMidtransConfigured(): boolean {
  return serverKey.length > 0;
}

export function getMidtransServerKey(): string {
  return serverKey;
}

// Signature Secret Key dipakai untuk verifikasi signature_key notifikasi.
// Fallback ke server key untuk kompatibilitas akun lama, tapi sebaiknya
// set MIDTRANS_SIGNATURE_SECRET_KEY secara eksplisit.
export function getMidtransSignatureSecretKey(): string {
  return signatureSecretKey;
}

export function isMidtransProduction(): boolean {
  return isProduction;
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
  items: {
    productId: string;
    productName: string;
    amounts: OrderAmounts;
    customText: string;
  }[];
  grossAmount: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  finishUrl?: string;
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

function formatJakartaTime(date: Date): string {
  const offsetMs = 7 * 60 * 60 * 1000;
  const jakarta = new Date(date.getTime() + offsetMs);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${jakarta.getUTCFullYear()}-${pad(jakarta.getUTCMonth() + 1)}-${pad(jakarta.getUTCDate())} ${pad(jakarta.getUTCHours())}:${pad(jakarta.getUTCMinutes())}:${pad(jakarta.getUTCSeconds())} +0700`;
}

// Buat transaksi Snap. item_details WAJIB berjumlah == gross_amount.
// Diskon kuantitas dikirim sebagai baris negatif agar total cocok.
export async function createSnapTransaction(
  input: CreateSnapTransactionInput,
): Promise<SnapTransactionResult> {
  const { firstName, lastName } = splitName(input.customerName);

  const itemDetails = input.items.flatMap((item, index) => {
    const lines = [
      {
        id: item.productId,
        price: item.amounts.unitPrice,
        quantity: item.amounts.quantity,
        name: truncate(item.productName, 50),
        category: "souvenir",
        merchant_name: "Bakul Souvenir",
      },
    ];

    if (item.amounts.discountAmount > 0) {
      lines.push({
        id: `discount-${index}`,
        price: -item.amounts.discountAmount,
        quantity: 1,
        name: `Diskon kuantitas ${Math.round(item.amounts.discountRate * 100)}%`,
        category: "souvenir",
        merchant_name: "Bakul Souvenir",
      });
    }

    return lines;
  });

  const first = input.items[0];

  const response = await getSnap().createTransaction({
    transaction_details: {
      order_id: input.orderNumber,
      gross_amount: input.grossAmount,
    },
    currency: MIDTRANS_CURRENCY,
    item_details: itemDetails,
    customer_details: {
      first_name: truncate(firstName, 150),
      last_name: truncate(lastName, 150),
      email: input.customerEmail,
      phone: input.customerPhone,
    },
    credit_card: {
      secure: true,
    },
    ...(input.finishUrl ? { callbacks: { finish: input.finishUrl } } : {}),
    expiry: {
      start_time: formatJakartaTime(new Date()),
      duration: 24,
      unit: "hours",
    },
    custom_field1: truncate(input.orderNumber, 50),
    custom_field2: first?.customText ? truncate(first.customText, 255) : "",
    metadata: {
      product_id: first?.productId,
      quantity: first?.amounts.quantity,
    },
  });

  return {
    token: response.token,
    redirectUrl: response.redirect_url,
  };
}

export type MidtransStatusResponse = {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  fraud_status?: string;
  transaction_id?: string;
  payment_type?: string;
  status_message?: string;
  [key: string]: unknown;
};

export async function fetchMidtransTransactionStatus(
  orderNumber: string,
  snapToken?: string | null,
): Promise<MidtransStatusResponse> {
  if (!serverKey) {
    throw new Error("MIDTRANS_SERVER_KEY belum diatur.");
  }

  const baseApiUrl = isProduction
    ? "https://api.midtrans.com"
    : "https://api.sandbox.midtrans.com";
  const baseAppUrl = isProduction
    ? "https://app.midtrans.com"
    : "https://app.sandbox.midtrans.com";
  const auth = Buffer.from(`${serverKey}:`).toString("base64");

  // Utamakan endpoint status Snap (berbasis snapToken) karena server key dengan
  // izin terbatas (mis. hanya Snap) bisa ditolak "Access denied" oleh Core API
  // GET /v2/{order_id}/status. Jika gagal, jatuh ke Core API seperti semula.
  if (snapToken) {
    const snapResponse = await fetch(
      `${baseAppUrl}/snap/v1/transactions/${encodeURIComponent(snapToken)}/status`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Basic ${auth}`,
        },
        cache: "no-store",
      },
    );

    const snapBody = (await snapResponse.json().catch(() => ({}))) as MidtransStatusResponse;

    if (snapResponse.ok && typeof snapBody.transaction_status === "string") {
      return snapBody;
    }
  }

  const response = await fetch(
    `${baseApiUrl}/v2/${encodeURIComponent(orderNumber)}/status`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${auth}`,
      },
      cache: "no-store",
    },
  );

  const body = (await response.json().catch(() => ({}))) as MidtransStatusResponse;

  if (!response.ok) {
    const message =
      typeof body.status_message === "string"
        ? body.status_message
        : `HTTP ${response.status}`;
    throw new Error(`Gagal mengambil status Midtrans: ${message}`);
  }

  return body;
}
