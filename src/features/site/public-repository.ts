import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { CATALOG_CACHE_TAGS } from "@/features/catalog/cache-tags";
import type { PublicProduct } from "@/features/catalog/public-types";

import { SITE_CACHE_TAGS } from "./cache-tags";
import { DEFAULT_HOMEPAGE_DOCUMENTS, DEFAULT_SITE_SETTINGS } from "./defaults";
import type { HomepageDocumentData, SiteSettingsData } from "./types";

const featuredProductSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  price: true,
  images: {
    orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
    select: {
      url: true,
      alt: true,
    },
  },
  filterValues: {
    where: {
      option: {
        isActive: true,
        group: { isActive: true },
      },
    },
    select: {
      option: {
        select: {
          id: true,
          label: true,
          slug: true,
          sortOrder: true,
          group: {
            select: {
              key: true,
              label: true,
              sortOrder: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.ProductSelect;

type FeaturedProductPayload = Prisma.ProductGetPayload<{
  select: typeof featuredProductSelect;
}>;

function mapPublicProduct(product: FeaturedProductPayload): PublicProduct {
  const groupMap = new Map<
    string,
    {
      key: string;
      label: string;
      sortOrder: number;
      options: {
        id: string;
        label: string;
        slug: string;
        sortOrder: number;
      }[];
    }
  >();

  for (const { option } of product.filterValues) {
    const group = groupMap.get(option.group.key) ?? {
      key: option.group.key,
      label: option.group.label,
      sortOrder: option.group.sortOrder,
      options: [],
    };

    group.options.push({
      id: option.id,
      label: option.label,
      slug: option.slug,
      sortOrder: option.sortOrder,
    });
    groupMap.set(option.group.key, group);
  }

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: product.price,
    primaryImageUrl: product.images[0]?.url ?? null,
    images: product.images.map((image) => ({
      url: image.url,
      alt: image.alt,
    })),
    filterGroups: [...groupMap.values()]
      .sort(
        (a, b) =>
          a.sortOrder - b.sortOrder || a.label.localeCompare(b.label, "id"),
      )
      .map((group) => ({
        key: group.key,
        label: group.label,
        options: group.options
          .sort(
            (a, b) =>
              a.sortOrder - b.sortOrder ||
              a.label.localeCompare(b.label, "id"),
          )
          .map((option) => ({
            id: option.id,
            label: option.label,
            slug: option.slug,
          })),
      })),
  };
}

export async function getPublicSiteSettings(): Promise<SiteSettingsData> {
  "use cache";

  cacheLife("hours");
  cacheTag(SITE_CACHE_TAGS.settings);

  try {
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
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function getPublicHomepageDocuments(): Promise<
  HomepageDocumentData[]
> {
  "use cache";

  cacheLife("hours");
  cacheTag(SITE_CACHE_TAGS.documents);

  try {
    const documents = await prisma.homepageDocument.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    if (documents.length === 0) {
      return DEFAULT_HOMEPAGE_DOCUMENTS.map((item, index) => ({
        id: `default-${index}`,
        ...item,
      }));
    }

    return documents.map((item) => ({
      id: item.id,
      title: item.title,
      tag: item.tag,
      quote: item.quote,
      imageUrl: item.imageUrl,
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    }));
  } catch {
    return DEFAULT_HOMEPAGE_DOCUMENTS.map((item, index) => ({
      id: `default-${index}`,
      ...item,
    }));
  }
}

export async function getPublicFeaturedProducts(): Promise<PublicProduct[]> {
  "use cache";

  cacheLife("hours");
  cacheTag(SITE_CACHE_TAGS.featured);
  cacheTag(CATALOG_CACHE_TAGS.products);

  try {
    const featured = await prisma.homepageFeaturedProduct.findMany({
      where: {
        isActive: true,
        product: { status: "ACTIVE" },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      take: 8,
      select: {
        product: { select: featuredProductSelect },
      },
    });

    if (featured.length > 0) {
      return featured.map((item) => mapPublicProduct(item.product));
    }
  } catch {
    // Fallback to newest active products below.
  }

  const fallback = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ createdAt: "desc" }, { name: "asc" }],
    take: 4,
    select: featuredProductSelect,
  });

  return fallback.map(mapPublicProduct);
}
