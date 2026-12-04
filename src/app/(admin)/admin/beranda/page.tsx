import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, FileImage, Star } from "lucide-react";

import { FlashMessage } from "@/components/admin/flash-message";
import { PageHeader } from "@/components/admin/page-header";
import { SiteSettingsForm } from "@/components/admin/site-settings-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  getAdminSiteSettings,
  listAdminFeaturedProducts,
  listAdminHomepageDocuments,
} from "@/features/site/admin-repository";
import { requireAdmin } from "@/features/auth/dal";

export const instant = false;

export const metadata: Metadata = {
  title: "Beranda",
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getFlash(params: Record<string, string | string[] | undefined>) {
  const saved = first(params.saved);
  const error = first(params.error);

  if (saved === "settings") {
    return { message: "Pengaturan beranda berhasil disimpan." };
  }

  if (error) {
    return { message: error, variant: "destructive" as const };
  }

  return null;
}

export default async function AdminBerandaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  await connection();
  await requireAdmin();

  const [settings, documents, featured] = await Promise.all([
    getAdminSiteSettings(),
    listAdminHomepageDocuments(),
    listAdminFeaturedProducts(),
  ]);

  const flash = getFlash(params);

  return (
    <>
      <PageHeader
        title="Beranda"
        description="Kelola konten beranda situs publik: kontak, lokasi, tentang kami, produk unggulan, dan dokumentasi."
      />

      {flash ? (
        <FlashMessage message={flash.message} variant={flash.variant} />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
            <div className="space-y-1.5">
              <CardTitle className="flex items-center gap-2 text-base">
                <Star className="size-4" aria-hidden="true" />
                Produk Unggulan
              </CardTitle>
              <CardDescription>
                {featured.length} produk di daftar unggulan. Tampilkan produk
                pilihan di beranda.
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/beranda/produk-unggulan">
                Kelola
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
            <div className="space-y-1.5">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileImage className="size-4" aria-hidden="true" />
                Dokumentasi
              </CardTitle>
              <CardDescription>
                {documents.length} item dokumentasi/portofolio untuk ditampilkan
                di beranda.
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/beranda/dokumentasi">
                Kelola
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </CardHeader>
        </Card>
      </div>

      <SiteSettingsForm settings={settings} />
    </>
  );
}
