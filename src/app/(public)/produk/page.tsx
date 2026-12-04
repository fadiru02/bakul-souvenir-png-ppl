import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

import { CatalogFilters } from "@/components/catalog/catalog-filters";
import { CatalogPagination } from "@/components/catalog/catalog-pagination";
import { CatalogSkeleton } from "@/components/catalog/catalog-skeleton";
import { ProductCard } from "@/components/catalog/product-card";
import { ContactLocationSection } from "@/components/public/contact-location";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { parsePublicProductFilters } from "@/features/catalog/public-filters";
import {
  getPublicFilterGroups,
  listPublicProducts,
} from "@/features/catalog/public-repository";
import { getPublicSiteSettings } from "@/features/site/public-repository";

export const metadata: Metadata = {
  title: "Katalog Lengkap Souvenir",
  description:
    "Jelajahi koleksi souvenir custom Bakul Souvenir untuk kantor, pernikahan, komunitas, dan hadiah spesial.",
  alternates: { canonical: "/produk" },
};

async function CatalogContent({
  searchParams,
}: Pick<PageProps<"/produk">, "searchParams">) {
  const params = await searchParams;
  const [groups, settings] = await Promise.all([
    getPublicFilterGroups(),
    getPublicSiteSettings(),
  ]);
  const filters = parsePublicProductFilters(params, groups);
  const list = await listPublicProducts(filters);
  const hasFilters =
    Boolean(filters.q) ||
    filters.priceRange !== "all" ||
    Object.keys(filters.selections).length > 0;

  return (
    <>
      <CatalogFilters groups={groups} filters={filters} />

      <div className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-forest/10 pb-4">
          <p className="text-sm font-medium text-ink/65">
            <span className="font-bold text-ink">{list.total}</span> produk ditemukan
          </p>
          {hasFilters ? (
            <Link
              href="/produk"
              className="text-xs font-bold text-forest hover:text-clay"
            >
              Reset filter
            </Link>
          ) : null}
        </div>

        {list.items.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.items.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                whatsappNumber={settings.whatsappNumber}
              />
            ))}
          </div>
        ) : (
          <Empty className="border border-mustard/40 bg-white p-10">
            <EmptyMedia variant="icon">
              <RotateCcw aria-hidden="true" />
            </EmptyMedia>
            <EmptyHeader>
              <EmptyTitle>Produk tidak ditemukan</EmptyTitle>
              <EmptyDescription>
                {hasFilters
                  ? "Coba kata kunci lain atau hapus sebagian filter yang sedang aktif."
                  : "Belum ada produk aktif yang bisa ditampilkan saat ini."}
              </EmptyDescription>
            </EmptyHeader>
            {hasFilters ? (
              <EmptyContent>
                <Button asChild variant="outline" className="border-mustard">
                  <Link href="/produk">
                    <RotateCcw data-icon="inline-start" aria-hidden="true" />
                    Reset filter
                  </Link>
                </Button>
              </EmptyContent>
            ) : null}
          </Empty>
        )}

        <div className="mt-8">
          <CatalogPagination filters={filters} list={list} />
        </div>
      </div>
    </>
  );
}

export default async function PublicProductsPage({
  searchParams,
}: PageProps<"/produk">) {
  const settings = await getPublicSiteSettings();

  return (
    <>
      <section className="border-b border-mustard/20 bg-clay">
        <div className="page-wrap py-12 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-mustard">
            Semua koleksi
          </p>
          <h1 className="mt-4 font-heading text-4xl font-semibold leading-tight text-white sm:text-5xl">
            Katalog Lengkap Souvenir
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-8 text-white/72">
            Jelajahi koleksi vandel, plakat, ganci, jam, dan signage yang dapat disesuaikan
            untuk berbagai kebutuhan.
          </p>
        </div>
      </section>

      <section className="page-wrap py-12 sm:py-16">
        <Suspense fallback={<CatalogSkeleton />}>
          <CatalogContent searchParams={searchParams} />
        </Suspense>
      </section>

      <ContactLocationSection settings={settings} />
    </>
  );
}