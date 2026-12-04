import type { SiteSettingsData } from "./types";

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  whatsappNumber: "6289636528462",
  instagramUsername: "bakul.souvenir_png",
  instagramUrl: "https://instagram.com/bakul.souvenir_png",
  email: "halo@bakulsouvenir.id",
  address:
    "Jl. Arif Rahman Hakim depan MAN 1 No. 57, Perumda, Keniten, Kec. Ponorogo, Kabupaten Ponorogo, Jawa Timur 63412",
  openingHours: "Senin–Sabtu, 08.00–17.00 WIB\nMinggu dengan perjanjian",
  mapLatitude: -7.8435346,
  mapLongitude: 111.4783667,
  mapUrl: "https://maps.google.com/?q=-7.8435346,111.4783667",
  aboutTitle: "Bukan sekadar souvenir, ini tentang cerita.",
  aboutDescription:
    "Bakul Souvenir lahir dari kecintaan pada karya tangan dan budaya Ponorogo. Kami percaya setiap perayaan layak dikenang melalui hadiah yang dibuat dengan hati.\n\nBersama perajin lokal, kami merancang souvenir yang personal, berkualitas, dan tetap ramah di kantong—dari satu buah hingga ribuan pesanan.",
  aboutImageUrl:
    "https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=1000&q=88",
  aboutSince: "Sejak 2018",
};

export const DEFAULT_HOMEPAGE_DOCUMENTS = [
  {
    title: "Pernikahan Nadia & Arif",
    tag: "Wedding • 350 pcs",
    quote: "Tamu suka sekali, semua detail nama tercetak rapi.",
    imageUrl:
      "https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=1600&q=88",
    sortOrder: 0,
    isActive: true,
  },
  {
    title: "Gathering Tim Nusantara",
    tag: "Corporate • 500 pcs",
    quote: "Selesai sesuai deadline dan pengemasan sangat aman.",
    imageUrl:
      "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=88",
    sortOrder: 1,
    isActive: true,
  },
  {
    title: "Wisuda Angkatan 2025",
    tag: "Graduation • 180 pcs",
    quote: "Desain custom-nya membuat kenang-kenangan makin spesial.",
    imageUrl:
      "https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?auto=format&fit=crop&w=1200&q=88",
    sortOrder: 2,
    isActive: true,
  },
] as const;
