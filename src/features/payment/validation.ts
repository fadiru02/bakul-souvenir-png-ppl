import { z } from "zod";

import { MAX_QUANTITY, MIN_QUANTITY } from "./pricing";

const phoneSchema = z
  .string()
  .trim()
  .min(8, "Nomor telepon minimal 8 digit.")
  .max(30, "Nomor telepon terlalu panjang.")
  .regex(/^[0-9+\-\s]+$/, "Nomor telepon hanya boleh berisi angka, +, -, atau spasi.");

export const orderSchema = z.object({
  productId: z.string().trim().min(1, "Produk tidak ditemukan."),
  quantity: z.coerce
    .number()
    .int("Jumlah harus bilangan bulat.")
    .min(MIN_QUANTITY, "Jumlah minimal 1 pcs.")
    .max(MAX_QUANTITY, `Jumlah maksimal ${MAX_QUANTITY} pcs.`),
  customText: z
    .string()
    .trim()
    .max(1000, "Detail custom maksimal 1000 karakter.")
    .optional()
    .default(""),
  customerName: z
    .string()
    .trim()
    .min(1, "Nama pembeli wajib diisi.")
    .max(150, "Nama pembeli maksimal 150 karakter."),
  customerEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("Email tidak valid.")
    .max(191, "Email terlalu panjang."),
  customerPhone: phoneSchema,
});

export type OrderInput = z.infer<typeof orderSchema>;

export function readOrderFormData(formData: FormData) {
  return {
    productId: formData.get("productId"),
    quantity: formData.get("quantity"),
    customText: formData.get("customText") ?? "",
    customerName: formData.get("customerName"),
    customerEmail: formData.get("customerEmail"),
    customerPhone: formData.get("customerPhone"),
  };
}

export function flattenFieldErrors(
  error: z.ZodError,
): Record<string, string[]> {
  return error.flatten().fieldErrors;
}
