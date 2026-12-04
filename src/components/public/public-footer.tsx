import Link from "next/link";

import { getPublicSiteSettings } from "@/features/site/public-repository";

const helpLinks = [
  "Cara Pemesanan",
  "Pengiriman",
  "Kebijakan Pengembalian",
  "Syarat & Ketentuan",
] as const;

export async function PublicFooter() {
  const settings = await getPublicSiteSettings();

  return (
    <footer className="bg-ink text-white">
      <div className="page-wrap py-16">
        <div className="grid gap-12 border-b border-white/10 pb-12 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="inline-flex items-center gap-3" aria-label="Bakul Souvenir Ponorogo">
              <img
                src="/bakul-souvenir-bs-logo.png"
                alt="Logo Bakul Souvenir"
                className="h-12 w-auto shrink-0 object-contain sm:h-14"
              />
              <span className="min-w-0">
                <span className="block font-sans text-sm font-bold uppercase tracking-[0.06em] text-white sm:text-[0.95rem]">
                  Bakul Souvenir
                </span>
                <span className="block text-[11px] font-medium tracking-[0.18em] text-white/65 uppercase">
                  Ponorogo
                </span>
              </span>
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-7 text-white/65">
              Hadiah kecil yang membawa cerita besar dari tangan perajin lokal
              Ponorogo.
            </p>
          </div>

          <div>
            <p className="footer-heading">Jelajahi</p>
            <ul className="footer-links">
              <li><Link href="/">Beranda</Link></li>
              <li><Link href="/produk">Katalog Produk</Link></li>
              <li><Link href="/#tentang">Tentang Kami</Link></li>
              <li><Link href="/#kontak">Hubungi Kami</Link></li>
            </ul>
          </div>

          <div>
            <p className="footer-heading">Bantuan</p>
            <ul className="footer-links">
              {helpLinks.map((item) => (
                <li key={item}>
                  <Link href="/#kontak">{item}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="footer-heading">Kunjungi Kami</p>
            <p className="text-sm leading-7 text-white/65">{settings.address}</p>
            {settings.email ? (
              <p className="mt-4 text-sm text-white/65">
                <a href={`mailto:${settings.email}`} className="hover:text-mustard">
                  {settings.email}
                </a>
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-7 text-sm text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Bakul Souvenir Ponorogo. Dibuat dengan sepenuh hati.</p>
          <p>Pembayaran aman • Produk lokal • Kemasan rapi</p>
        </div>
      </div>
    </footer>
  );
}