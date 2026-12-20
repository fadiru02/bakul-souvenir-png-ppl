import type { Metadata } from "next";
import Script from "next/script";
import { Suspense } from "react";

import { PublicAuthMenu } from "@/components/public/public-auth-menu";
import { PublicFooter } from "@/components/public/public-footer";
import { PublicHeader } from "@/components/public/public-header";
import { getSiteUrl } from "@/lib/site";
import { snapClientKey, snapScriptUrl } from "@/lib/snap";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Katalog Souvenir Custom",
    template: "%s | Bakul Souvenir",
  },
  description:
    "Bakul Souvenir menyediakan souvenir custom untuk kantor, pernikahan, dan hadiah spesial dengan harga yang jelas.",
};

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="public-theme flex min-h-svh flex-col bg-page text-ink">
      <a href="#main-content" className="skip-link">
        Lewati ke konten utama
      </a>
      <PublicHeader
        authSlot={
          <Suspense fallback={null}>
            <PublicAuthMenu />
          </Suspense>
        }
      />
      <main id="main-content" className="flex-1">{children}</main>
      <PublicFooter />
      {snapClientKey() ? (
        <Script
          src={snapScriptUrl()}
          data-client-key={snapClientKey()}
          strategy="afterInteractive"
        />
      ) : null}
    </div>
  );
}