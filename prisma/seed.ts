import "dotenv/config";

import { hash } from "bcryptjs";

import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client";
import {
  DEFAULT_HOMEPAGE_DOCUMENTS,
  DEFAULT_SITE_SETTINGS,
} from "../src/features/site/defaults";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set.");
}

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(databaseUrl),
});

type SeedProduct = {
  name: string;
  slug: string;
  description: string;
  price: number;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  tags: string[];
  colors: string[];
  materials: string[];
};

const products: SeedProduct[] = [
  {
    name: "Tote Bag Kanvas Custom",
    slug: "tote-bag-kanvas-custom",
    description:
      "Tote bag kanvas tebal dengan sablon custom. Cocok untuk souvenir kantor, seminar, dan pernikahan.",
    price: 45000,
    status: "ACTIVE",
    tags: ["souvenir", "custom", "handmade"],
    colors: [],
    materials: [],
  },
  {
    name: "Mug Keramik Premium",
    slug: "mug-keramik-premium",
    description:
      "Mug keramik premium 350 ml dengan opsi cetak logo full color.",
    price: 35000,
    status: "ACTIVE",
    tags: ["souvenir", "custom"],
    colors: [],
    materials: [],
  },
  {
    name: "Gantungan Kunci Kayu Ukir",
    slug: "gantungan-kunci-kayu-ukir",
    description:
      "Gantungan kunci kayu ukir dengan nama atau logo. Dikerjakan handmade oleh pengrajin lokal.",
    price: 15000,
    status: "ACTIVE",
    tags: ["souvenir", "handmade", "murah"],
    colors: [],
    materials: [],
  },
  {
    name: "Lanyard Custom Printing",
    slug: "lanyard-custom-printing",
    description:
      "Lanyard printing full color dengan hook dan safety clip. Minimum order 50 pcs.",
    price: 12000,
    status: "ACTIVE",
    tags: ["souvenir", "custom"],
    colors: [],
    materials: [],
  },
  {
    name: "Pulpen Metal Eksklusif",
    slug: "pulpen-metal-eksklusif",
    description:
      "Pulpen metal dengan ukiran laser logo perusahaan. Packing box tersedia.",
    price: 28000,
    status: "ACTIVE",
    tags: ["souvenir", "premium"],
    colors: [],
    materials: [],
  },
];
async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminName = process.env.SEED_ADMIN_NAME ?? "Administrator";

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set before seeding.",
    );
  }

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash: await hash(adminPassword, 12),
    },
  });

  const groupDefinitions = [
    {
      key: "tag",
      label: "Tag Produk",
      type: "MULTI_SELECT" as const,
      isSystem: true,
      sortOrder: 0,
      options: [
        "souvenir",
        "custom",
        "handmade",
        "premium",
        "murah",
      ],
    },
  ];

  const optionIds = new Map<string, Map<string, string>>();

  for (const definition of groupDefinitions) {
    const group = await prisma.filterGroup.upsert({
      where: { key: definition.key },
      update: {
        label: definition.label,
        type: definition.type,
        sortOrder: definition.sortOrder,
      },
      create: {
        key: definition.key,
        label: definition.label,
        type: definition.type,
        isSystem: definition.isSystem,
        sortOrder: definition.sortOrder,
      },
    });

    const groupOptions = new Map<string, string>();

    for (const [index, slug] of definition.options.entries()) {
      const option = await prisma.filterOption.upsert({
        where: {
          groupId_slug: { groupId: group.id, slug },
        },
        update: {
          label: slug
            .split("-")
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(" "),
          sortOrder: index,
        },
        create: {
          groupId: group.id,
          label: slug
            .split("-")
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(" "),
          slug,
          sortOrder: index,
        },
      });

      groupOptions.set(slug, option.id);
    }

    optionIds.set(definition.key, groupOptions);
  }

  for (const item of products) {
    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        description: item.description,
        price: item.price,
        status: item.status,
      },
      create: {
        name: item.name,
        slug: item.slug,
        description: item.description,
        price: item.price,
        status: item.status,
      },
    });

    const tags = optionIds.get("tag");
    const colors = optionIds.get("warna");
    const materials = optionIds.get("bahan");

    const selectedIds = [
      ...item.tags.map((slug) => tags?.get(slug)),
      ...item.colors.map((slug) => colors?.get(slug)),
      ...item.materials.map((slug) => materials?.get(slug)),
    ].filter((id): id is string => Boolean(id));

    await prisma.productFilterValue.deleteMany({
      where: { productId: product.id },
    });

    await prisma.productFilterValue.createMany({
      data: selectedIds.map((optionId) => ({
        productId: product.id,
        optionId,
      })),
    });
  }

  await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      whatsappNumber: DEFAULT_SITE_SETTINGS.whatsappNumber,
      instagramUsername: DEFAULT_SITE_SETTINGS.instagramUsername,
      instagramUrl: DEFAULT_SITE_SETTINGS.instagramUrl,
      email: DEFAULT_SITE_SETTINGS.email || null,
      address: DEFAULT_SITE_SETTINGS.address,
      openingHours: DEFAULT_SITE_SETTINGS.openingHours,
      mapLatitude: DEFAULT_SITE_SETTINGS.mapLatitude,
      mapLongitude: DEFAULT_SITE_SETTINGS.mapLongitude,
      mapUrl: DEFAULT_SITE_SETTINGS.mapUrl,
      aboutTitle: DEFAULT_SITE_SETTINGS.aboutTitle,
      aboutDescription: DEFAULT_SITE_SETTINGS.aboutDescription,
      aboutImageUrl: DEFAULT_SITE_SETTINGS.aboutImageUrl,
      aboutSince: DEFAULT_SITE_SETTINGS.aboutSince || null,
    },
  });

  const existingDocuments = await prisma.homepageDocument.count();
  if (existingDocuments === 0) {
    await prisma.homepageDocument.createMany({
      data: DEFAULT_HOMEPAGE_DOCUMENTS.map((item, index) => ({
        id: `seed-document-${index + 1}`,
        title: item.title,
        tag: item.tag,
        quote: item.quote,
        imageUrl: item.imageUrl,
        sortOrder: item.sortOrder,
        isActive: item.isActive,
      })),
    });
  }

  const existingFeatured = await prisma.homepageFeaturedProduct.count();
  if (existingFeatured === 0) {
    const featuredProducts = await prisma.product.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ createdAt: "desc" }, { name: "asc" }],
      take: 4,
      select: { id: true },
    });

    if (featuredProducts.length > 0) {
      await prisma.homepageFeaturedProduct.createMany({
        data: featuredProducts.map((product, index) => ({
          productId: product.id,
          sortOrder: index,
          isActive: true,
        })),
        skipDuplicates: true,
      });
    }
  }

  console.log(
    `Seed selesai: ${products.length} produk, ${groupDefinitions.length} group filter, ${DEFAULT_HOMEPAGE_DOCUMENTS.length} dokumentasi default, admin ${adminEmail}.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
