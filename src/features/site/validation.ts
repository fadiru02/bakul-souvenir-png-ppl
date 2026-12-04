import { z } from "zod";

export function normalizeWhatsappNumber(value: string) {
  const digits = value.replace(/\D/g, "");

  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }

  if (digits.startsWith("62")) {
    return digits;
  }

  if (digits.startsWith("8")) {
    return `62${digits}`;
  }

  return digits;
}

export function formatWhatsappDisplay(value: string) {
  const normalized = normalizeWhatsappNumber(value);

  if (!normalized.startsWith("62")) {
    return value.trim();
  }

  const local = normalized.slice(2);
  const groups = [local.slice(0, 3), local.slice(3, 7), local.slice(7)].filter(
    Boolean,
  );

  return `+62 ${groups.join("-")}`;
}

const whatsappSchema = z
  .string()
  .trim()
  .min(8, "Nomor WhatsApp minimal 8 digit.")
  .max(20, "Nomor WhatsApp terlalu panjang.")
  .transform(normalizeWhatsappNumber)
  .refine((value) => /^62\d{8,15}$/.test(value), {
    message: "Nomor WhatsApp harus format Indonesia yang valid, misalnya 08123456789.",
  });

const urlSchema = z
  .string()
  .trim()
  .url("URL tidak valid.")
  .max(500, "URL terlalu panjang.");

const optionalEmailSchema = z
  .string()
  .trim()
  .max(191, "Email terlalu panjang.")
  .refine((value) => value === "" || z.string().email().safeParse(value).success, {
    message: "Email tidak valid.",
  })
  .transform((value) => (value === "" ? null : value));

const latitudeSchema = z.preprocess(
  (value) => (value === "" || value == null ? Number.NaN : Number(value)),
  z
    .number()
    .finite("Latitude harus berupa angka.")
    .min(-90, "Latitude tidak valid.")
    .max(90, "Latitude tidak valid."),
);

const longitudeSchema = z.preprocess(
  (value) => (value === "" || value == null ? Number.NaN : Number(value)),
  z
    .number()
    .finite("Longitude harus berupa angka.")
    .min(-180, "Longitude tidak valid.")
    .max(180, "Longitude tidak valid."),
);

const checkboxSchema = z.preprocess(
  (value) => value === "on" || value === "true" || value === true,
  z.boolean(),
);

const sortOrderSchema = z.preprocess(
  (value) => (value === "" || value == null ? 0 : Number(value)),
  z
    .number()
    .int("Urutan harus bilangan bulat.")
    .min(0, "Urutan minimal 0.")
    .max(9999, "Urutan maksimal 9999."),
);

export const siteSettingsSchema = z.object({
  whatsappNumber: whatsappSchema,
  instagramUsername: z
    .string()
    .trim()
    .min(2, "Username Instagram minimal 2 karakter.")
    .max(100, "Username Instagram maksimal 100 karakter.")
    .transform((value) => value.replace(/^@/, "")),
  instagramUrl: urlSchema,
  email: optionalEmailSchema,
  address: z
    .string()
    .trim()
    .min(10, "Alamat minimal 10 karakter.")
    .max(1000, "Alamat maksimal 1000 karakter."),
  openingHours: z
    .string()
    .trim()
    .min(5, "Jam operasional minimal 5 karakter.")
    .max(500, "Jam operasional maksimal 500 karakter."),
  mapLatitude: latitudeSchema,
  mapLongitude: longitudeSchema,
  mapUrl: urlSchema,
  aboutTitle: z
    .string()
    .trim()
    .min(5, "Judul tentang kami minimal 5 karakter.")
    .max(200, "Judul tentang kami maksimal 200 karakter."),
  aboutDescription: z
    .string()
    .trim()
    .min(20, "Deskripsi tentang kami minimal 20 karakter.")
    .max(5000, "Deskripsi tentang kami maksimal 5000 karakter."),
  aboutSince: z
    .string()
    .trim()
    .max(50, "Teks sejak maksimal 50 karakter.")
    .transform((value) => (value === "" ? null : value)),
});

export const homepageDocumentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Judul minimal 3 karakter.")
    .max(150, "Judul maksimal 150 karakter."),
  tag: z
    .string()
    .trim()
    .min(2, "Tag minimal 2 karakter.")
    .max(100, "Tag maksimal 100 karakter."),
  quote: z
    .string()
    .trim()
    .min(5, "Kutipan minimal 5 karakter.")
    .max(500, "Kutipan maksimal 500 karakter."),
  sortOrder: sortOrderSchema,
  isActive: checkboxSchema,
});

export const featuredProductSchema = z.object({
  productId: z.string().trim().min(1, "Produk wajib dipilih."),
  sortOrder: sortOrderSchema,
  isActive: checkboxSchema,
});

export function readSiteSettingsFormData(formData: FormData) {
  return {
    whatsappNumber: formData.get("whatsappNumber"),
    instagramUsername: formData.get("instagramUsername"),
    instagramUrl: formData.get("instagramUrl"),
    email: formData.get("email"),
    address: formData.get("address"),
    openingHours: formData.get("openingHours"),
    mapLatitude: formData.get("mapLatitude"),
    mapLongitude: formData.get("mapLongitude"),
    mapUrl: formData.get("mapUrl"),
    aboutTitle: formData.get("aboutTitle"),
    aboutDescription: formData.get("aboutDescription"),
    aboutSince: formData.get("aboutSince"),
  };
}

export function readHomepageDocumentFormData(formData: FormData) {
  return {
    title: formData.get("title"),
    tag: formData.get("tag"),
    quote: formData.get("quote"),
    sortOrder: formData.get("sortOrder"),
    isActive: formData.get("isActive"),
  };
}

export function readFeaturedProductFormData(formData: FormData) {
  return {
    productId: formData.get("productId"),
    sortOrder: formData.get("sortOrder"),
    isActive: formData.get("isActive"),
  };
}

export function flattenSiteFieldErrors(
  error: z.ZodError,
): Record<string, string[]> {
  return error.flatten().fieldErrors;
}
