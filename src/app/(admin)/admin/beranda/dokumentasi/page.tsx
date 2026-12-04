import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";

import { FlashMessage } from "@/components/admin/flash-message";
import { HomepageDocumentDialog } from "@/components/admin/homepage-document-dialog";
import { HomepageDocumentTable } from "@/components/admin/homepage-document-table";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { listAdminHomepageDocuments } from "@/features/site/admin-repository";
import { requireAdmin } from "@/features/auth/dal";

export const instant = false;

export const metadata: Metadata = {
  title: "Dokumentasi Beranda",
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getFlash(params: Record<string, string | string[] | undefined>) {
  const saved = first(params.saved);
  const deleted = first(params.deleted);
  const error = first(params.error);

  if (saved === "created") {
    return { message: "Dokumentasi berhasil ditambahkan." };
  }

  if (saved === "updated") {
    return { message: "Dokumentasi berhasil diperbarui." };
  }

  if (deleted) {
    return { message: "Dokumentasi berhasil dihapus." };
  }

  if (error) {
    return { message: error, variant: "destructive" as const };
  }

  return null;
}

export default async function HomepageDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  await connection();
  await requireAdmin();
  const documents = await listAdminHomepageDocuments();
  const flash = getFlash(params);

  return (
    <>
      <PageHeader
        title="Dokumentasi Beranda"
        description="Kelola dokumentasi dan portofolio yang tampil di beranda."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/admin/beranda">
                <ArrowLeft aria-hidden="true" />
                Kembali
              </Link>
            </Button>
            <HomepageDocumentDialog />
          </div>
        }
      />

      {flash ? (
        <FlashMessage message={flash.message} variant={flash.variant} />
      ) : null}

      <HomepageDocumentTable documents={documents} />
    </>
  );
}
