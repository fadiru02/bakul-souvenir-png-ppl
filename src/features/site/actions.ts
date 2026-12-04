"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/features/auth/dal";
import { prisma } from "@/lib/prisma";
import { deleteUploadedFile, isUploadUrl, saveImage } from "@/lib/uploads";

import { SITE_CACHE_TAGS } from "./cache-tags";
import { CATALOG_CACHE_TAGS } from "@/features/catalog/cache-tags";
import type { SiteFormState } from "./types";
import {
  featuredProductSchema,
  flattenSiteFieldErrors,
  homepageDocumentSchema,
  readFeaturedProductFormData,
  readHomepageDocumentFormData,
  readSiteSettingsFormData,
  siteSettingsSchema,
} from "./validation";

function mutationError(error: unknown): SiteFormState {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  ) {
    return { error: "Data sudah ada. Periksa kembali input Anda." };
  }

  return { error: "Terjadi kesalahan saat menyimpan data. Coba lagi." };
}

function revalidateSite() {
  revalidatePath("/");
  revalidatePath("/produk");
  revalidatePath("/produk/[slug]", "page");
  revalidatePath("/admin/beranda");
  revalidatePath("/admin/beranda/produk-unggulan");
  revalidatePath("/admin/beranda/dokumentasi");
  updateTag(SITE_CACHE_TAGS.settings);
  updateTag(SITE_CACHE_TAGS.featured);
  updateTag(SITE_CACHE_TAGS.documents);
  updateTag(CATALOG_CACHE_TAGS.products);
}

export async function updateSiteSettings(
  _previousState: SiteFormState,
  formData: FormData,
): Promise<SiteFormState> {
  await requireAdmin();

  const parsed = siteSettingsSchema.safeParse(
    readSiteSettingsFormData(formData),
  );

  if (!parsed.success) {
    return { fieldErrors: flattenSiteFieldErrors(parsed.error) };
  }

  const existing = await prisma.siteSetting.findUnique({
    where: { id: "default" },
    select: { aboutImageUrl: true },
  });

  const aboutImageFile = formData.get("aboutImage");
  let aboutImageUrl = existing?.aboutImageUrl ?? null;
  const removeAboutImage = formData.get("removeAboutImage") === "true";

  try {
    if (aboutImageFile instanceof File && aboutImageFile.size > 0) {
      const newUrl = await saveImage(aboutImageFile, {
        folder: "homepage",
        prefix: "about",
      });

      if (aboutImageUrl && isUploadUrl(aboutImageUrl)) {
        await deleteUploadedFile(aboutImageUrl);
      }

      aboutImageUrl = newUrl;
    } else if (removeAboutImage) {
      if (aboutImageUrl && isUploadUrl(aboutImageUrl)) {
        await deleteUploadedFile(aboutImageUrl);
      }
      aboutImageUrl = null;
    }

    await prisma.siteSetting.upsert({
      where: { id: "default" },
      update: {
        whatsappNumber: parsed.data.whatsappNumber,
        instagramUsername: parsed.data.instagramUsername,
        instagramUrl: parsed.data.instagramUrl,
        email: parsed.data.email,
        address: parsed.data.address,
        openingHours: parsed.data.openingHours,
        mapLatitude: parsed.data.mapLatitude,
        mapLongitude: parsed.data.mapLongitude,
        mapUrl: parsed.data.mapUrl,
        aboutTitle: parsed.data.aboutTitle,
        aboutDescription: parsed.data.aboutDescription,
        aboutSince: parsed.data.aboutSince,
        aboutImageUrl,
      },
      create: {
        id: "default",
        whatsappNumber: parsed.data.whatsappNumber,
        instagramUsername: parsed.data.instagramUsername,
        instagramUrl: parsed.data.instagramUrl,
        email: parsed.data.email,
        address: parsed.data.address,
        openingHours: parsed.data.openingHours,
        mapLatitude: parsed.data.mapLatitude,
        mapLongitude: parsed.data.mapLongitude,
        mapUrl: parsed.data.mapUrl,
        aboutTitle: parsed.data.aboutTitle,
        aboutDescription: parsed.data.aboutDescription,
        aboutSince: parsed.data.aboutSince,
        aboutImageUrl,
      },
    });
  } catch (error) {
    return mutationError(error);
  }

  revalidateSite();
  redirect("/admin/beranda?saved=settings");
}

export async function createHomepageDocument(
  _previousState: SiteFormState,
  formData: FormData,
): Promise<SiteFormState> {
  await requireAdmin();

  const parsed = homepageDocumentSchema.safeParse(
    readHomepageDocumentFormData(formData),
  );

  if (!parsed.success) {
    return { fieldErrors: flattenSiteFieldErrors(parsed.error) };
  }

  const imageFile = formData.get("image");
  if (!(imageFile instanceof File) || imageFile.size === 0) {
    return { fieldErrors: { image: ["Gambar dokumentasi wajib diunggah."] } };
  }

  try {
    const imageUrl = await saveImage(imageFile, {
      folder: "homepage",
      prefix: "document",
    });

    await prisma.homepageDocument.create({
      data: {
        title: parsed.data.title,
        tag: parsed.data.tag,
        quote: parsed.data.quote,
        imageUrl,
        sortOrder: parsed.data.sortOrder,
        isActive: parsed.data.isActive,
      },
    });
  } catch (error) {
    return mutationError(error);
  }

  revalidateSite();
  redirect("/admin/beranda/dokumentasi?saved=created");
}

export async function updateHomepageDocument(
  id: string,
  _previousState: SiteFormState,
  formData: FormData,
): Promise<SiteFormState> {
  await requireAdmin();

  const parsed = homepageDocumentSchema.safeParse(
    readHomepageDocumentFormData(formData),
  );

  if (!parsed.success) {
    return { fieldErrors: flattenSiteFieldErrors(parsed.error) };
  }

  const existing = await prisma.homepageDocument.findUnique({
    where: { id },
    select: { imageUrl: true },
  });

  if (!existing) {
    return { error: "Dokumentasi tidak ditemukan." };
  }

  const imageFile = formData.get("image");
  let imageUrl = existing.imageUrl;

  try {
    if (imageFile instanceof File && imageFile.size > 0) {
      const newUrl = await saveImage(imageFile, {
        folder: "homepage",
        prefix: "document",
      });

      if (isUploadUrl(existing.imageUrl)) {
        await deleteUploadedFile(existing.imageUrl);
      }

      imageUrl = newUrl;
    }

    await prisma.homepageDocument.update({
      where: { id },
      data: {
        title: parsed.data.title,
        tag: parsed.data.tag,
        quote: parsed.data.quote,
        imageUrl,
        sortOrder: parsed.data.sortOrder,
        isActive: parsed.data.isActive,
      },
    });
  } catch (error) {
    return mutationError(error);
  }

  revalidateSite();
  redirect("/admin/beranda/dokumentasi?saved=updated");
}

export async function deleteHomepageDocument(id: string) {
  await requireAdmin();

  const existing = await prisma.homepageDocument.findUnique({
    where: { id },
    select: { imageUrl: true },
  });

  try {
    await prisma.homepageDocument.delete({ where: { id } });
  } catch {
    redirect("/admin/beranda/dokumentasi?error=Dokumentasi+tidak+ditemukan.");
  }

  if (existing?.imageUrl && isUploadUrl(existing.imageUrl)) {
    await deleteUploadedFile(existing.imageUrl);
  }

  revalidateSite();
  redirect("/admin/beranda/dokumentasi?deleted=1");
}

export async function addFeaturedProduct(
  _previousState: SiteFormState,
  formData: FormData,
): Promise<SiteFormState> {
  await requireAdmin();

  const parsed = featuredProductSchema.safeParse(
    readFeaturedProductFormData(formData),
  );

  if (!parsed.success) {
    return { fieldErrors: flattenSiteFieldErrors(parsed.error) };
  }

  const product = await prisma.product.findUnique({
    where: { id: parsed.data.productId },
    select: { id: true, status: true },
  });

  if (!product) {
    return { error: "Produk tidak ditemukan." };
  }

  if (product.status !== "ACTIVE") {
    return { error: "Hanya produk ACTIVE yang bisa dijadikan produk unggulan." };
  }

  try {
    await prisma.homepageFeaturedProduct.create({
      data: {
        productId: parsed.data.productId,
        sortOrder: parsed.data.sortOrder,
        isActive: parsed.data.isActive,
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return { error: "Produk ini sudah ada di daftar produk unggulan." };
    }

    return mutationError(error);
  }

  revalidateSite();
  redirect("/admin/beranda/produk-unggulan?saved=created");
}

export async function updateFeaturedProduct(
  id: string,
  _previousState: SiteFormState,
  formData: FormData,
): Promise<SiteFormState> {
  await requireAdmin();

  const parsed = featuredProductSchema.safeParse(
    readFeaturedProductFormData(formData),
  );

  if (!parsed.success) {
    return { fieldErrors: flattenSiteFieldErrors(parsed.error) };
  }

  try {
    await prisma.homepageFeaturedProduct.update({
      where: { id },
      data: {
        sortOrder: parsed.data.sortOrder,
        isActive: parsed.data.isActive,
      },
    });
  } catch (error) {
    return mutationError(error);
  }

  revalidateSite();
  redirect("/admin/beranda/produk-unggulan?saved=updated");
}

export async function deleteFeaturedProduct(id: string) {
  await requireAdmin();

  try {
    await prisma.homepageFeaturedProduct.delete({ where: { id } });
  } catch {
    redirect("/admin/beranda/produk-unggulan?error=Produk+unggulan+tidak+ditemukan.");
  }

  revalidateSite();
  redirect("/admin/beranda/produk-unggulan?deleted=1");
}
