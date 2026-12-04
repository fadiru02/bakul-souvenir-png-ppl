import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";

import { FeaturedProductDialog } from "@/components/admin/featured-product-dialog";
import { FeaturedProductTable } from "@/components/admin/featured-product-table";
import { FlashMessage } from "@/components/admin/flash-message";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import {
  listAdminFeaturedProducts,
  listFeaturedProductCandidates,
} from "@/features/site/admin-repository";
import { requireAdmin } from "@/features/auth/dal";

export const instant = false;

export const metadata: Metadata = {
  title: "Produk Unggulan",
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getFlash(params: Record<string, string | string[] | undefined>) {
  const saved = first(params.saved);
  const deleted = first(params.deleted);
  const error = first(params.error);

  if (saved === "created") {
    return { message: "Produk unggulan berhasil ditambahkan." };
  }

  if (saved === "updated") {
    return { message: "Produk unggulan berhasil diperbarui." };
  }

  if (deleted) {
    return { message: "Produk unggulan berhasil dihapus." };
  }

  if (error) {
    return { message: error, variant: "destructive" as const };
  }

  return null;
}

export default async function FeaturedProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  await connection();
  await requireAdmin();

  const [featured, candidates] = await Promise.all([
    listAdminFeaturedProducts(),
    listFeaturedProductCandidates(),
  ]);

  const featuredIds = new Set(featured.map((item) => item.productId));
  const availableCandidates = candidates.filter(
    (candidate) => !featuredIds.has(candidate.id),
  );

  const flash = getFlash(params);

  return (
    <>
      <PageHeader
        title="Produk Unggulan"
        description="Pilih produk yang ditampilkan di bagian produk unggulan beranda."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/admin/beranda">
                <ArrowLeft aria-hidden="true" />
                Kembali
              </Link>
            </Button>
            <FeaturedProductDialog candidates={availableCandidates} />
          </div>
        }
      />

      {flash ? (
        <FlashMessage message={flash.message} variant={flash.variant} />
      ) : null}

      <FeaturedProductTable featured={featured} candidates={availableCandidates} />
    </>
  );
}
