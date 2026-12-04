"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ImagePlaceholder } from "@/components/public/image-placeholder";
import { formatRupiah } from "@/lib/format";
import type { PublicProduct } from "@/features/catalog/public-types";
import { useIsMobile } from "@/hooks/use-mobile";

const quantityPresets = [
  { value: "50", label: "50 pcs", discount: "Hemat 5%" },
  { value: "100", label: "100 pcs", discount: "Hemat 10%" },
  { value: "500", label: "500+ pcs", discount: "Hemat 15%" },
] as const;

export function OrderWhatsAppSheet({
  product,
  whatsappNumber,
}: {
  product: PublicProduct;
  whatsappNumber: string;
}) {
  const isMobile = useIsMobile();
  const [quantity, setQuantity] = useState("");
  const [customText, setCustomText] = useState("");
  const [open, setOpen] = useState(false);

  const leadTime = "7-14 hari kerja";

  const quantityNumber = Number(quantity.replace(/\D/g, ""));
  const hasQuantity = Number.isFinite(quantityNumber) && quantityNumber > 0;
  const discountRate =
    quantityNumber >= 500 ? 0.15 : quantityNumber >= 100 ? 0.1 : quantityNumber >= 50 ? 0.05 : 0;
  const subtotal = hasQuantity ? product.price * quantityNumber : 0;
  const discountAmount = Math.round(subtotal * discountRate);
  const estimatedTotal = subtotal - discountAmount;

  function handleContinue() {
    const message = [
      "Halo Bakul Souvenir, saya ingin memesan produk berikut:",
      `Produk: ${product.name}`,
      `Harga satuan: ${formatRupiah(product.price)} /pcs`,
      hasQuantity ? `Jumlah: ${quantityNumber} pcs` : null,
      hasQuantity ? `Subtotal: ${formatRupiah(subtotal)}` : null,
      hasQuantity && discountRate > 0
        ? `Diskon (${Math.round(discountRate * 100)}%): -${formatRupiah(discountAmount)}`
        : null,
      hasQuantity ? `Estimasi total: ${formatRupiah(estimatedTotal)}` : null,
      customText ? `Detail custom: ${customText}` : null,
      "Mohon konfirmasi total, material, dan proses pemesanan. Terima kasih.",
    ]
      .filter(Boolean)
      .join("\n");
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button className="w-full bg-forest text-white hover:bg-clay sm:w-auto">
          <MessageCircle data-icon="inline-start" aria-hidden="true" />
          Pesan Produk via WhatsApp
        </Button>
      </SheetTrigger>
      <SheetContent side={isMobile ? "bottom" : "right"} className="max-w-[512px] bg-white">
        <SheetHeader>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">
            Generator pesanan
          </p>
          <SheetTitle className="font-heading text-2xl text-ink">
            Pesan via WhatsApp
          </SheetTitle>
          <SheetDescription className="text-ink/60">
            Lengkapi detail pesanan, lalu lanjutkan ke WhatsApp.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-4">
          <div className="flex items-center gap-3 border border-mustard/40 bg-white p-3">
            {product.primaryImageUrl ? (
              <img
                src={product.primaryImageUrl}
                alt={product.name}
                className="size-16 shrink-0 object-cover"
              />
            ) : (
              <ImagePlaceholder className="size-16 shrink-0" label={product.name} compact />
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-forest/75">
                {product.filterGroups[0]?.label ?? "Produk"}
              </p>
              <p className="truncate font-heading text-base font-semibold text-ink">
                {product.name}
              </p>
              <p className="text-xs text-ink/55">Lead time: {leadTime}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="order-quantity" className="text-sm font-medium text-ink">
              Jumlah pesanan
            </label>
            <Input
              id="order-quantity"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder="Masukkan jumlah (pcs)"
              className="border-forest/15"
            />
            <div className="flex flex-wrap gap-2">
              {quantityPresets.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setQuantity(preset.value)}
                  className="border border-mustard/50 px-3 py-1.5 text-xs text-ink hover:border-forest hover:bg-cream"
                >
                  <span className="font-semibold">{preset.label}</span>
                  <span className="ml-1 text-forest">{preset.discount}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="order-custom" className="text-sm font-medium text-ink">
              Teks atau detail custom
            </label>
            <Textarea
              id="order-custom"
              value={customText}
              onChange={(event) => setCustomText(event.target.value)}
              rows={4}
              placeholder="Contoh: logo perusahaan, nama tamu, warna, ukuran..."
              className="border-forest/15"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-ink">
              Pilih referensi logo/desain
            </label>
            <input
              type="file"
              className="block w-full text-sm text-ink/70 file:mr-3 file:border-0 file:bg-cream file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-ink"
            />
            <p className="text-xs text-ink/55">
              Lampirkan file referensi; tim kami akan meminta ulang via WhatsApp bila diperlukan.
            </p>
          </div>

          <div className="border border-mustard/40 bg-cream p-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest">
              Ringkasan harga setelah diskon
            </p>
            <div className="mt-3 space-y-1.5 text-sm text-ink">
              <div className="flex items-center justify-between">
                <span>Harga satuan</span>
                <span>{formatRupiah(product.price)} /pcs</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Jumlah</span>
                <span>{hasQuantity ? `${quantityNumber} pcs` : "-"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Subtotal</span>
                <span>{hasQuantity ? formatRupiah(subtotal) : "-"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Diskon {discountRate > 0 ? `(${Math.round(discountRate * 100)}%)` : ""}</span>
                <span>
                  {hasQuantity && discountRate > 0 ? `-${formatRupiah(discountAmount)}` : "-"}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-mustard/40 pt-2 font-semibold">
                <span>Estimasi total</span>
                <span className="font-heading text-xl text-clay">
                  {hasQuantity ? formatRupiah(estimatedTotal) : formatRupiah(product.price)}
                </span>
              </div>
            </div>
            <p className="mt-3 text-xs text-ink/55">
              Diskon kuantitas berlaku untuk 50 pcs (5%), 100 pcs (10%), dan 500+ pcs
              (15%). Harga final dikonfirmasi oleh tim kami.
            </p>
          </div>
        </div>

        <div className="border-t border-mustard/30 p-4">
          <Button
            onClick={handleContinue}
            className="w-full bg-forest text-white hover:bg-clay"
          >
            Lanjutkan ke WhatsApp
          </Button>
          <p className="mt-2 text-center text-xs text-ink/55">
            Anda akan diarahkan ke WhatsApp.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}