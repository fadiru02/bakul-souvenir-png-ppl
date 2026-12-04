import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Heart,
  MessageCircle,
  Package,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";

import { ContactLocationSection } from "@/components/public/contact-location";
import { ImagePlaceholder } from "@/components/public/image-placeholder";
import { ProductCard } from "@/components/catalog/product-card";
import {
  getPublicFeaturedProducts,
  getPublicHomepageDocuments,
  getPublicSiteSettings,
} from "@/features/site/public-repository";

export const metadata: Metadata = {
  title: "Souvenir Custom untuk Momen Berharga",
};

const benefits = ["Bisa custom", "Harga grosir", "Kirim se-Indonesia"];

const stats = [
  { value: "500+", label: "Produk dibuat", icon: Package },
  { value: "200+", label: "Pelanggan bahagia", icon: Heart },
  { value: "50+", label: "Pilihan desain", icon: Sparkles },
  { value: "38", label: "Kota terjangkau", icon: Truck },
];

const testimonials = [
  {
    quote:
      "Hasilnya lebih cantik dari ekspektasi. Detail nama custom-nya rapi dan semua tamu suka!",
    name: "Nadia A.",
    type: "Souvenir Pernikahan",
  },
  {
    quote:
      "Admin sangat membantu dari pilih desain sampai pengiriman. Datang tepat waktu dan aman.",
    name: "Maya Putri",
    type: "Hampers Ulang Tahun",
  },
  {
    quote:
      "Sudah tiga kali repeat order untuk acara kantor. Kualitas konsisten dan harganya bersahabat.",
    name: "Dimas P.",
    type: "Pesanan Korporat",
  },
];

export default async function PublicHomePage() {
  const [featured, documents, settings] = await Promise.all([
    getPublicFeaturedProducts(),
    getPublicHomepageDocuments(),
    getPublicSiteSettings(),
  ]);

  const aboutParagraphs = settings.aboutDescription
    .split(/\r?\n\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <>
      <section id="beranda" className="overflow-hidden">
        <div className="page-wrap grid min-h-[690px] items-center gap-12 py-16 lg:grid-cols-[0.92fr_1.08fr] lg:py-20">
          <div>
            <h1 className="mt-6 max-w-xl font-heading text-5xl font-semibold leading-[0.98] tracking-[-0.04em] text-ink sm:text-6xl lg:text-7xl">
              Souvenir unik,{" "}
              <span className="italic text-clay">dibuat spesial</span> dari
              Ponorogo.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-ink/72 sm:text-lg">
              Temukan koleksi hadiah dan kerajinan tangan penuh makna—dibuat teliti oleh
              perajin lokal untuk setiap momen istimewa Anda.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/produk" className="button-primary">
                Jelajahi katalog
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <a
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="button-secondary"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Butuh cepat? Hubungi kami
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-7 gap-y-3 text-sm font-semibold text-forest/75">
              {benefits.map((benefit) => (
                <span key={benefit} className="flex items-center gap-2">
                  <Check className="size-4 text-forest" aria-hidden="true" />
                  {benefit}
                </span>
              ))}
            </div>
          </div>

          <div className="relative min-h-[430px] sm:min-h-[560px]">
            <div className="absolute right-0 bottom-0 h-[92%] w-[88%] sm:w-[82%]">
              <ImagePlaceholder
                className="h-full w-full"
                src="https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1500&q=88"
                label="Contoh produk Bakul Souvenir"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/45 to-transparent px-6 py-7 text-white sm:px-8 sm:py-8">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/72">
                  Koleksi terbaru
                </p>
                <p className="mt-2 font-heading text-3xl font-semibold sm:text-4xl">
                  Cerita Kecil dari Ponorogo
                </p>
              </div>
            </div>

            <div className="absolute left-0 top-0 h-[37%] w-[38%] border-[7px] border-cream bg-white sm:w-[40%]">
              <ImagePlaceholder
                className="h-full w-full border-0"
                src="https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=900&q=88"
                label="Contoh detail produk souvenir custom"
                compact
              />
            </div>

            <div className="absolute bottom-7 left-0 w-[62%] max-w-[300px] bg-white p-5 shadow-xl shadow-forest/10 sm:p-6">
              <div className="flex items-center gap-1 text-mustard">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star key={index} className="size-4 fill-current" aria-hidden="true" />
                ))}
              </div>
              <p className="mt-2 font-heading text-2xl font-bold text-ink">4.9 dari 5</p>
              <p className="text-xs font-semibold text-clay">200+ pelanggan bahagia</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-forest/10 bg-cream">
        <div className="page-wrap grid grid-cols-2 divide-x divide-y divide-forest/10 md:grid-cols-4 md:divide-y-0">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex items-center justify-center gap-3 px-4 py-7 sm:gap-4 sm:py-9"
            >
              <stat.icon className="size-7 shrink-0 text-clay" aria-hidden="true" />
              <div>
                <p className="font-heading text-2xl font-bold text-ink sm:text-3xl">
                  {stat.value}
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/55">
                  {stat.label}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="produk-unggulan" className="section py-20 sm:py-24">
        <div className="page-wrap">
          <div className="mx-auto max-w-2xl text-center">
            <div className="eyebrow">Pilihan terbaik kami</div>
            <h2 className="section-title mt-4">Produk Unggulan</h2>
            <p className="mt-4 leading-7 text-ink/70">
              Koleksi pilihan yang paling banyak dipesan untuk hadiah, acara perusahaan, dan
              momen istimewa.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {featured.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                whatsappNumber={settings.whatsappNumber}
              />
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link href="/produk" className="button-primary">
              Lihat Semua Produk di Katalog
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section id="tentang" className="overflow-hidden py-20 text-white sm:py-24" style={{ backgroundColor: "#1a4241" }}>
        <div className="page-wrap grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="relative">
            {settings.aboutImageUrl ? (
              <img
                src={settings.aboutImageUrl}
                alt="Tentang Bakul Souvenir"
                className="aspect-[4/4.4] w-full object-cover"
                loading="lazy"
              />
            ) : (
              <ImagePlaceholder
                className="aspect-[4/4.4] w-full"
                label="Contoh proses pembuatan souvenir"
              />
            )}
            {settings.aboutSince ? (
              <div className="absolute -right-2 -bottom-5 max-w-[220px] border border-mustard bg-white p-5 text-ink sm:right-5">
                <p className="font-heading text-3xl font-bold">{settings.aboutSince}</p>
                <p className="mt-1 text-xs font-semibold leading-5 text-clay">
                  Tumbuh bersama perajin lokal Ponorogo.
                </p>
              </div>
            ) : null}
          </div>

          <div>
            <div className="eyebrow light">Tentang kami</div>
            <h2 className="mt-5 font-heading text-4xl font-semibold leading-tight sm:text-5xl">
              {settings.aboutTitle}
            </h2>
            {aboutParagraphs.map((paragraph) => (
              <p key={paragraph} className="mt-4 leading-8 text-white/70 first:mt-6">
                {paragraph}
              </p>
            ))}
            <Link
              href="/#kontak"
              className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-mustard hover:text-white"
            >
              Kenal lebih dekat
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section id="portofolio" className="section bg-cream py-20 sm:py-24">
        <div className="page-wrap">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="eyebrow">Dipercaya di hari istimewa</div>
              <h2 className="section-title mt-4">Dokumentasi &amp; Portofolio Event</h2>
              <p className="mt-4 leading-7 text-ink/70">
                Inspirasi aplikasi souvenir untuk pernikahan, acara perusahaan, dan momen
                kelulusan.
              </p>
            </div>
            <p className="border border-forest/15 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-clay">
              Portofolio pelanggan
            </p>
          </div>

          {documents.length > 0 ? (
            <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-5">
              <article className="portfolio-card group min-h-[320px] md:col-span-2 lg:col-span-3 lg:row-span-2 lg:min-h-[625px]">
                <img src={documents[0].imageUrl} alt={documents[0].title} loading="lazy" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/20 to-transparent p-6 text-white sm:p-8">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-mustard">
                    {documents[0].tag}
                  </p>
                  <p className="mt-2 font-heading text-3xl font-semibold sm:text-4xl">
                    {documents[0].title}
                  </p>
                  <p className="mt-3 max-w-lg text-sm leading-7 text-white/80">
                    “{documents[0].quote}”
                  </p>
                </div>
              </article>

              {documents.slice(1, 3).map((item) => (
                <article
                  key={item.id}
                  className="portfolio-card group min-h-[300px] md:col-span-1 lg:col-span-2"
                >
                  <img src={item.imageUrl} alt={item.title} loading="lazy" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/20 to-transparent p-6 text-white">
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-mustard">
                      {item.tag}
                    </p>
                    <p className="mt-2 font-heading text-2xl font-semibold">{item.title}</p>
                    <p className="mt-2 text-sm leading-6 text-white/80">“{item.quote}”</p>
                  </div>
                </article>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="section bg-cream pb-20 sm:pb-24">
        <div className="page-wrap">
          <div className="mx-auto max-w-2xl text-center">
            <div className="eyebrow">Kata mereka</div>
            <h2 className="section-title mt-4">Cerita dari pelanggan</h2>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {testimonials.map((item, index) => (
              <article
                key={item.name}
                className={`testimonial ${index === 1 ? "featured md:-translate-y-4" : ""}`}
              >
                <div className="flex items-center gap-1 text-mustard">
                  {Array.from({ length: 5 }).map((_, starIndex) => (
                    <Star key={starIndex} className="size-4 fill-current" aria-hidden="true" />
                  ))}
                </div>
                <p className="mt-5 font-heading text-xl leading-9 text-ink">“{item.quote}”</p>
                <div className="mt-7 border-t border-forest/10 pt-5">
                  <p className="text-sm font-bold text-ink">{item.name}</p>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/45">
                    {item.type}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <ContactLocationSection settings={settings} />
    </>
  );
}
