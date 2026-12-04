"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Beranda" },
  { href: "/produk", label: "Katalog" },
  { href: "/#tentang", label: "Tentang Kami" },
  { href: "/#kontak", label: "Kontak" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header
      className="sticky top-0 z-40 border-b border-white/10 backdrop-blur-lg"
      style={{ backgroundColor: "rgba(26,66,65,0.95)" }}
    >
      <div className="page-wrap flex h-20 items-center justify-between gap-4 text-white">
        <Link
          href="/"
          className="group inline-flex items-center gap-3"
          aria-label="Bakul Souvenir Ponorogo"
        >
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

        <nav className="hidden items-center gap-10 lg:flex">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative pb-1 text-sm font-semibold transition-colors hover:text-mustard",
                  active
                    ? "text-mustard after:absolute after:-bottom-0.5 after:left-0 after:h-0.5 after:w-full after:bg-mustard"
                    : "text-white/85",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className="grid size-11 place-items-center text-white transition-colors hover:bg-white/10 lg:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <nav className="border-t border-white/10 bg-ink lg:hidden">
          <div className="page-wrap py-5">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "block w-full border-b border-white/10 py-3 text-left text-sm font-semibold last:border-b-0",
                    active ? "text-mustard" : "text-white",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      ) : null}
    </header>
  );
}