import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ImagePlaceholder } from "@/components/public/image-placeholder";
import { ContactLocationSection } from "@/components/public/contact-location";
import { OrderPaymentDialog } from "@/components/catalog/order-payment-dialog";
import { getPublicProductBySlug } from "@/features/catalog/public-repository";
import type { PublicProduct } from "@/features/catalog/public-types";
import { formatRupiah } from "@/features/catalog/service";
import { getPublicSiteSettings } from "@/features/site/public-repository";
import { getSiteUrl } from "@/lib/site";

export const instant = false;

function getDescription(description: string) {
  if (description.length <= 160) {
    return description;
  }

  return `${description.slice(0, 157)}...`;
}

export async function generateMetadata({
  params,
}: PageProps<"/produk/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProductBySlug(slug);

  if (!product) {
    return {
      title: "Produk tidak ditemukan",
      robots: { index: false, follow: true },
    };
  }

  const description = getDescription(product.description);
  const path = `/produk/${product.slug}`;

  return {
    title: product.name,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: product.name,
      description,
      type: "website",
      url: path,
      ...(product.primaryImageUrl
        ? { images: [{ url: product.primaryImageUrl }] }
        : {}),
    },
  };
}

function ProductDetail({ product }: { product: PublicProduct }) {
  const productUrl = `${getSiteUrl()}/produk/${product.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    ...(product.primaryImageUrl ? { image: product.primaryImageUrl } : {}),
    sku: product.id,
    url: productUrl,
    brand: {
      "@type": "Brand",
      name: "Bakul Souvenir",
    },
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "IDR",
      availability: "https://schema.org/InStock",
      url: productUrl,
    },
  };

  const tags =
    product.filterGroups.find((group) => group.key === "tag")?.options ?? [];
  const otherGroups = product.filterGroups.filter((group) => group.key !== "tag");
  const categoryLabel = otherGroups[0]?.label ?? "Souvenir Custom";

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <Breadcrumb className="mb-8">
        <BreadcrumbList className="flex-wrap items-center gap-2 text-sm font-medium text-ink/55">
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/produk" className="hover:text-forest">
                Katalog
              </Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage className="text-ink">{product.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="space-y-4">
          {product.images[0]?.url ? (
            <img
              src={product.images[0].url}
              alt={product.images[0].alt ?? product.name}
              className="aspect-square w-full border border-mustard/40 object-cover"
            />
          ) : (
            <ImagePlaceholder
              className="aspect-square w-full border border-mustard/40"
              label={product.name}
            />
          )}
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((index) => {
              const image = product.images[index];

              if (image?.url) {
                return (
                  <img
                    key={image.url}
                    src={image.url}
                    alt={image.alt ?? product.name}
                    className="aspect-square w-full border border-mustard/40 object-cover"
                    loading="lazy"
                  />
                );
              }

              return (
                <ImagePlaceholder
                  key={index}
                  className="aspect-square w-full border border-mustard/40"
                  label=""
                  compact
                />
              );
            })}
          </div>
        </div>

        <div className="flex flex-col justify-center">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-cream text-ink hover:bg-cream">{categoryLabel}</Badge>
            {tags.slice(0, 1).map((tag) => (
              <Badge key={tag.id} className="bg-forest text-white hover:bg-forest">
                {tag.label}
              </Badge>
            ))}
          </div>

          <h1 className="mt-4 font-heading text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            {product.name}
          </h1>
          <p className="mt-3 font-heading text-3xl font-semibold tracking-tight text-clay sm:text-4xl">
            {formatRupiah(product.price)}
            <span className="ml-2 text-sm font-normal text-ink/55">/pcs</span>
          </p>
          <p className="mt-5 whitespace-pre-line text-sm leading-7 text-ink/72 sm:text-base sm:leading-8">
            {product.description}
          </p>

          <div className="mt-7 overflow-hidden border border-mustard/40 bg-white">
            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b border-mustard/30">
                  <th className="w-40 px-4 py-3 text-left font-medium text-ink">
                    Kategori
                  </th>
                  <td className="px-4 py-3 text-ink/70">{categoryLabel}</td>
                </tr>
                <tr className="border-b border-mustard/30">
                  <th className="w-40 px-4 py-3 text-left font-medium text-ink">
                    Personalisasi
                  </th>
                  <td className="px-4 py-3 text-ink/70">
                    Logo, nama, teks, dan warna
                  </td>
                </tr>
                <tr className="border-b border-mustard/30">
                  <th className="w-40 px-4 py-3 text-left font-medium text-ink">
                    Material
                  </th>
                  <td className="px-4 py-3 text-ink/70">
                    Dapat disesuaikan dengan kebutuhan
                  </td>
                </tr>
                <tr>
                  <th className="w-40 px-4 py-3 text-left font-medium text-ink">
                    Konsultasi
                  </th>
                  <td className="px-4 py-3 text-ink/70">Gratis konsultasi desain</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <OrderPaymentDialog
              product={product}
              triggerLabel="Pesan & bayar produk"
              triggerClassName="button-primary"
            />
            <Link href="/produk" className="button-secondary">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Kembali ke Katalog
            </Link>
          </div>

          <p className="mt-4 text-xs leading-5 text-ink/55">
            Harga dapat berubah mengikuti material, ukuran, jumlah, dan tingkat kerumitan
            desain.
          </p>
        </div>
      </div>
    </>
  );
}

export default async function ProductDetailPage({
  params,
}: PageProps<"/produk/[slug]">) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    getPublicProductBySlug(slug),
    getPublicSiteSettings(),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <>
      <section className="page-wrap py-10 sm:py-14">
        <ProductDetail product={product} />
      </section>
      <ContactLocationSection settings={settings} />
    </>
  );
}