"use client";

import { FormEvent, useState } from "react";
import { MapPin, MessageCircle, Send } from "lucide-react";

import type { SiteSettingsData } from "@/features/site/types";
import { formatWhatsappDisplay } from "@/features/site/validation";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="18" height="18" x="3" y="3" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ContactLocationSection({
  settings,
}: {
  settings: SiteSettingsData;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [need, setNeed] = useState("");
  const [idea, setIdea] = useState("");

  const whatsappNumber = settings.whatsappNumber;
  const whatsappDisplay = formatWhatsappDisplay(whatsappNumber);
  const openingHoursLines = settings.openingHours
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const mapEmbedUrl = `https://maps.google.com/maps?q=${settings.mapLatitude},${settings.mapLongitude}&z=17&output=embed`;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = [
      "Halo Bakul Souvenir, saya ingin konsultasi souvenir.",
      name ? `Nama: ${name}` : null,
      phone ? `WhatsApp: ${phone}` : null,
      need ? `Kebutuhan: ${need}` : null,
      idea ? `Detail: ${idea}` : null,
    ]
      .filter(Boolean)
      .join("\n");
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <section id="kontak" className="section grid w-full bg-white lg:grid-cols-2">
      <div className="bg-ink p-8 text-white sm:p-12 lg:p-16 xl:p-20">
        <div className="max-w-2xl">
          <div className="eyebrow light">Mari bercerita</div>
          <h2 className="mt-5 font-heading text-4xl font-semibold leading-tight sm:text-5xl">
            Punya ide souvenir sendiri?
          </h2>
          <p className="mt-5 max-w-lg text-base leading-8 text-white/72">
            Ceritakan kebutuhanmu. Tim kami siap membantu dari ide, desain, hingga
            produk tiba di tangan.
          </p>

          <div className="mt-8 flex flex-col gap-4 text-sm sm:flex-row sm:gap-8">
            <a
              className="flex items-center gap-3 font-semibold hover:text-mustard"
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="grid size-10 place-items-center bg-white/15">
                <MessageCircle className="size-5" aria-hidden="true" />
              </span>
              {whatsappDisplay}
            </a>
            <a
              className="flex items-center gap-3 font-semibold hover:text-mustard"
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="grid size-10 place-items-center bg-white/15">
                <InstagramIcon className="size-5" />
              </span>
              @{settings.instagramUsername}
            </a>
          </div>

          <form className="mt-10 grid gap-5 sm:grid-cols-2" onSubmit={handleSubmit}>
            <label className="field">
              <span>Nama lengkap</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                placeholder="Masukkan nama"
              />
            </label>
            <label className="field">
              <span>Nomor WhatsApp</span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="08xx xxxx xxxx"
              />
            </label>
            <label className="field sm:col-span-2">
              <span>Kebutuhan souvenir</span>
              <select
                value={need}
                onChange={(event) => setNeed(event.target.value)}
              >
                <option value="" disabled>
                  Pilih jenis kebutuhan
                </option>
                <option value="Pernikahan">Pernikahan</option>
                <option value="Ulang Tahun">Ulang Tahun</option>
                <option value="Acara Kantor">Acara Kantor</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </label>
            <label className="field sm:col-span-2">
              <span>Ceritakan idemu</span>
              <textarea
                value={idea}
                onChange={(event) => setIdea(event.target.value)}
                rows={4}
                placeholder="Jelaskan konsep, jumlah, dan tenggat waktu..."
              />
            </label>
            <button type="submit" className="button-primary sm:col-span-2 sm:w-fit">
              Kirim pesan
              <Send className="size-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>

      <div id="lokasi" className="flex min-h-full flex-col bg-white">
        <div className="p-8 sm:p-12 lg:p-16 xl:p-20">
          <div className="eyebrow">Datang &amp; lihat langsung</div>
          <h2 className="mt-5 font-heading text-4xl font-semibold leading-tight text-ink sm:text-5xl">
            Lokasi Workshop &amp; Toko
          </h2>
          <p className="mt-5 max-w-lg leading-8 text-ink/72">
            Kunjungi workshop kami untuk melihat sample material kayu, akrilik,
            dan kuningan serta berkonsultasi langsung dengan tim desain.
          </p>
          <div className="mt-8 space-y-5 text-sm text-ink/75">
            <div className="flex gap-4">
              <MapPin className="mt-0.5 size-5 shrink-0 text-forest" aria-hidden="true" />
              <div>
                <p className="font-bold text-ink">Alamat Workshop</p>
                <p className="mt-1 leading-7">{settings.address}</p>
              </div>
            </div>
            <div className="flex gap-4">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center text-forest" aria-hidden="true">
                <span className="size-3 border-2 border-current" />
              </span>
              <div>
                <p className="font-bold text-ink">Jam Operasional</p>
                {openingHoursLines.map((line) => (
                  <p key={line} className="mt-1 leading-7 first:mt-1">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </div>
          <a
            href={settings.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="button-secondary mt-10"
          >
            Buka di Google Maps
            <Send className="size-4" aria-hidden="true" />
          </a>
        </div>

        <div className="relative min-h-[430px] flex-1 overflow-hidden border-t border-forest/10 bg-[#f0ece3]">
          <iframe
            title="Lokasi Bakul Souvenir"
            src={mapEmbedUrl}
            className="absolute inset-0 h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
          <div className="map-badge">
            <span className="grid size-10 place-items-center bg-forest text-white">
              <MapPin className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Bakul Souvenir</p>
              <p className="text-xs text-ink/60">Workshop &amp; Toko</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}