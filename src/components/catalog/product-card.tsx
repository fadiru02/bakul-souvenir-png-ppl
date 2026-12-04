import Link from "next/link";
import { MessageCircle } from "lucide-react";

import { ImagePlaceholder } from "@/components/public/image-placeholder";
import { formatRupiah } from "@/features/catalog/service";
import type { PublicProduct } from "@/features/catalog/public-types";

export function ProductCard({
  product,
  whatsappNumber,
}: {
  product: PublicProduct;
  whatsappNumber: string;
}) {
  const tags =
    product.filterGroups.find((group) => group.key === "tag")?.options ?? [];
  const primaryTag = tags[0];
  const categoryLabel = primaryTag?.label ?? "Produk";

  const whatsappMessage = encodeURIComponent(
    `Halo Bakul Souvenir, saya tertarik dengan ${product.name} (${formatRupiah(product.price)}). Mohon info lebih lanjut.`,
  );
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;

  return (
    <article className="catalog-product-card group flex h-full flex-col">
      <Link href={`/produk/${product.slug}`} className="block">
        <div className="product-image">
          {product.primaryImageUrl ? (
            <img src={product.primaryImageUrl} alt={product.name} loading="lazy" />
          ) : (
            <ImagePlaceholder
              className="h-full w-full"
              label={`Contoh produk ${product.name}`}
              compact
            />
          )}
          {primaryTag ? <span className="product-badge">{primaryTag.label}</span> : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link href={`/produk/${product.slug}`} className="block">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-forest/75">
            {categoryLabel}
          </p>
          <h3 className="mt-2 font-heading text-xl font-semibold leading-snug text-ink group-hover:text-clay">
            {product.name}
          </h3>
        </Link>

        <p className="mt-2 text-lg font-bold text-ink">
          {formatRupiah(product.price)}{" "}
          <span className="text-xs font-medium text-ink/55">/pcs</span>
        </p>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex w-full items-center justify-center gap-2 border border-forest/20 py-2.5 text-xs font-bold text-forest hover:border-forest hover:bg-forest hover:text-white"
        >
          <MessageCircle className="size-4" aria-hidden="true" />
          Pesan via WA
        </a>
      </div>
    </article>
  );
}

