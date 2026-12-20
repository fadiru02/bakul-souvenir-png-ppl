import "server-only";

import { fetchMidtransTransactionStatus } from "./midtrans";
import { processMidtransNotification, type MidtransNotification } from "./webhook";

export type SyncOrderStatusInput = {
  id: string;
  orderNumber: string;
  status: string;
  grossAmount: number;
  snapToken?: string | null;
};

export type SyncOrderStatusSource = "admin-sync" | "public-sync" | "payment-return";

export type SyncOrderStatusResult = {
  ok: boolean;
  message: string;
  status?: string | null;
  processed: boolean;
  orderFound: boolean;
};

export async function syncOrderStatusWithMidtrans(
  order: SyncOrderStatusInput,
  source: SyncOrderStatusSource,
): Promise<SyncOrderStatusResult> {
  let statusResponse: MidtransNotification;
  try {
    statusResponse = (await fetchMidtransTransactionStatus(order.orderNumber, order.snapToken)) as MidtransNotification;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menghubungi Midtrans.";
    return { ok: false, message, processed: false, orderFound: false };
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

    if (!result.orderFound) {
      return {
        ok: false,
        message: "Pesanan tidak ditemukan saat sinkronisasi.",
        processed: true,
        orderFound: false,
      };
    }

    if (result.reason === "gross_amount_mismatch") {
      const received = String(statusResponse.gross_amount ?? "-");
      return {
        ok: false,
        status: result.orderStatus,
        message: `Status Midtrans ${String(statusResponse.transaction_status ?? "-")}, tetapi nominal tidak cocok (order: ${order.grossAmount}, Midtrans: ${received}). Status tidak diubah.`,
        processed: true,
        orderFound: true,
      };
    }

    if (result.orderStatus === order.status) {
      return {
        ok: true,
        status: result.orderStatus,
        message: `Status diperiksa. Status tetap ${result.orderStatus ?? order.status} (Midtrans: ${String(statusResponse.transaction_status ?? "-")}).`,
        processed: true,
        orderFound: true,
      };
    }

    return {
      ok: true,
      status: result.orderStatus,
      message: `Status diperbarui menjadi ${result.orderStatus ?? "-"} (Midtrans: ${String(statusResponse.transaction_status ?? "-")}).`,
      processed: true,
      orderFound: true,
    };
  } catch (error) {
    console.error("[midtrans] gagal sinkronisasi status order", error);
    return {
      ok: false,
      message: "Gagal menyinkronkan status pesanan.",
      processed: false,
      orderFound: false,
    };
  }
}
