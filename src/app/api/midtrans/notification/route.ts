import { type NextRequest } from "next/server";

import {
  type MidtransNotification,
  processMidtransNotification,
  verifyMidtransSignature,
} from "@/features/payment/webhook";

// Webhook HTTP Notification Midtrans. Route handler (bukan Server Action),
// karena pemanggil adalah Midtrans, bukan browser kita. POST tidak di-cache.
// CSRF origin check Server Action TIDAK berlaku di sini, jadi kita verifikasi
// sendiri signature_key. matcher proxy mengecualikan `api`.
export async function POST(request: NextRequest) {
  let rawBody: string;

  try {
    rawBody = await request.text();
  } catch {
    return new Response("Bad Request", { status: 400 });
  }

  let notification: MidtransNotification;

  try {
    notification = rawBody ? (JSON.parse(rawBody) as MidtransNotification) : {};
  } catch {
    return new Response("Bad Request", { status: 400 });
  }

  const signatureVerified = verifyMidtransSignature(notification);

  if (!signatureVerified) {
    // Tolak notifikasi yang tidak sah; jangan pernah mengubah status order.
    return new Response("Forbidden", { status: 403 });
  }

  try {
    const result = await processMidtransNotification(
      notification,
      rawBody,
      signatureVerified,
    );

    // Selalu 200 untuk notifikasi sah (termasuk duplikat / order tak dikenal)
    // agar Midtrans berhenti retry; kami sudah mencatat eventnya.
    return Response.json({ ok: result.ok }, { status: 200 });
  } catch (error) {
    console.error("[midtrans] gagal memproses notifikasi", error);
    // 500 memberi tahu Midtrans untuk retry; pemrosesan kami idempoten.
    return new Response("Internal Server Error", { status: 500 });
  }
}

export function GET() {
  // Midtrans hanya POST; GET hanya untuk health check manual.
  return new Response("Method Not Allowed", { status: 405 });
}
