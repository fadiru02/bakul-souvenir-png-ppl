import "server-only";

import { prisma } from "@/lib/prisma";

import { DEFAULT_SITE_SETTINGS } from "./defaults";
import type {
  FeaturedProductCandidate,
  HomepageDocumentData,
  HomepageFeaturedProductData,
  SiteSettingsData,
} from "./types";

export async function getAdminSiteSettings(): Promise<SiteSettingsData> {
  const settings = await prisma.siteSetting.findUnique({
    where: { id: "default" },
  });

  if (!settings) {
    return DEFAULT_SITE_SETTINGS;
  }

  return {
    whatsappNumber: settings.whatsappNumber,
    instagramUsername: settings.instagramUsername,
    instagramUrl: settings.instagramUrl,
    email: settings.email ?? "",
    address: settings.address,
    openingHours: settings.openingHours,
    mapLatitude: Number(settings.mapLatitude),
    mapLongitude: Number(settings.mapLongitude),
    mapUrl: settings.mapUrl,
    aboutTitle: settings.aboutTitle,
    aboutDescription: settings.aboutDescription,
    aboutImageUrl: settings.aboutImageUrl,
    aboutSince: settings.aboutSince ?? "",
  };
}

export async function listAdminHomepageDocuments(): Promise<
  HomepageDocumentData[]
> {
  const documents = await prisma.homepageDocument.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return documents.map((item) => ({
    id: item.id,
    title: item.title,
    tag: item.tag,
    quote: item.quote,
    imageUrl: item.imageUrl,
    sortOrder: item.sortOrder,
    isActive: item.isActive,
  }));
}

export async function getHomepageDocumentById(id: string) {
  return prisma.homepageDocument.findUnique({ where: { id } });
}

export async function listAdminFeaturedProducts(): Promise<
  HomepageFeaturedProductData[]
> {
  const featured = await prisma.homepageFeaturedProduct.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      productId: true,
      sortOrder: true,
      isActive: true,
      product: {
        select: {
          name: true,
          slug: true,
          price: true,
          status: true,
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
            select: { url: true },
          },
        },
      },
    },
  });

  return featured.map((item) => ({
    id: item.id,
    productId: item.productId,
    name: item.product.name,
    slug: item.product.slug,
    price: item.product.price,
    status: item.product.status,
    primaryImageUrl: item.product.images[0]?.url ?? null,
    sortOrder: item.sortOrder,
    isActive: item.isActive,
  }));
}

export async function listFeaturedProductCandidates(): Promise<
  FeaturedProductCandidate[]
> {
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      status: true,
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
        select: { url: true },
      },
    },
  });

  return products.map((product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    price: product.price,
    status: product.status,
    primaryImageUrl: product.images[0]?.url ?? null,
  }));
}
