"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ImagePlaceholder } from "@/components/public/image-placeholder";
import { createOrderAndSnapToken } from "@/features/payment/actions";
import {
  computeOrderAmounts,
  QUANTITY_PRESETS,
} from "@/features/payment/pricing";
import { formatRupiah } from "@/lib/format";
import { loadSnapJs } from "@/lib/snap";
import type { PublicProduct } from "@/features/catalog/public-types";

const LEAD_TIME = "7-14 hari kerja";

export function OrderPaymentDialog({
  product,
  triggerLabel = "Bayar sekarang",
  triggerClassName,
}: {
  product: PublicProduct;
  triggerLabel?: string;
  triggerClassName?: string;
}) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState("1");
  const [customText, setCustomText] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const quantityNumber = Number(quantity.replace(/\D/g, ""));
  const hasQuantity = Number.isFinite(quantityNumber) && quantityNumber > 0;
  const preview = computeOrderAmounts(
    product.price,
    hasQuantity ? quantityNumber : 1,
  );

  async function handlePay() {
    setError(null);
    setFieldErrors({});

    const formData = new FormData();
    formData.set("productId", product.id);
    formData.set("quantity", hasQuantity ? String(quantityNumber) : "1");
    formData.set("customText", customText);
    formData.set("customerName", customerName);
    formData.set("customerEmail", customerEmail);
    formData.set("customerPhone", customerPhone);

    setSubmitting(true);

    try {
      const result = await createOrderAndSnapToken(formData);

      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }

      // Buka popup pembayaran Midtrans (Snap). Kebenaran status tetap dari
      // webhook server; di sini hanya arahkan pengguna ke halaman konfirmasi.
      try {
        await loadSnapJs();

        if (!window.snap) {
          throw new Error("snap.js tidak tersedia");
        }

        window.snap.pay(result.snapToken, {
          onSuccess: () => {
            setOpen(false);
            router.push(
              `/pesanan/${result.orderNumber}?token=${encodeURIComponent(result.accessToken)}`,
            );
          },
          onPending: () => {
            setOpen(false);
            router.push(
              `/pesanan/${result.orderNumber}?token=${encodeURIComponent(result.accessToken)}`,
            );
          },
          onError: () => {
            setError(
              "Pembayaran gagal diproses. Silakan coba lagi atau pilih metode lain.",
            );
          },
          onClose: () => {
            // Pengguna menutup popup; pesanan tetap PENDING & bisa dicek di halaman konfirmasi.
          },
        });
      } catch (snapError) {
        console.error("[midtrans] gagal membuka Snap", snapError);
        // Fallback: redirect ke halaman pembayaran Midtrans.
        window.location.href = result.redirectUrl;
      }
    } catch (unknownError) {
      console.error("[midtrans] gagal membuat pesanan", unknownError);
      setError("Terjadi kesalahan. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={triggerClassName}>
          <CreditCard className="size-4" aria-hidden="true" />
          {triggerLabel}
        </button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto bg-white">
        <DialogHeader>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">
            Pembayaran Midtrans
          </p>
          <DialogTitle className="font-heading text-2xl text-ink">
            Pesan &amp; bayar produk
          </DialogTitle>
          <DialogDescription className="text-ink/60">
            Lengkapi detail pesanan, lalu lanjutkan ke pembayaran aman Midtrans.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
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
              <p className="truncate font-heading text-base font-semibold text-ink">
                {product.name}
              </p>
              <p className="text-xs text-ink/55">{formatRupiah(product.price)} /pcs</p>
              <p className="text-xs text-ink/55">Lead time: {LEAD_TIME}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pay-quantity" className="text-sm font-medium text-ink">
              Jumlah pesanan (pcs)
            </label>
            <Input
              id="pay-quantity"
              inputMode="numeric"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder="Masukkan jumlah (pcs)"
              className="border-forest/15"
            />
            <div className="flex flex-wrap gap-2">
              {QUANTITY_PRESETS.map((preset) => (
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
            <label htmlFor="pay-custom" className="text-sm font-medium text-ink">
              Teks atau detail custom (opsional)
            </label>
            <Textarea
              id="pay-custom"
              value={customText}
              onChange={(event) => setCustomText(event.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Contoh: logo perusahaan, nama tamu, warna, ukuran..."
              className="border-forest/15"
            />
            <p className="text-xs text-ink/55">
              File referensi logo/desain akan diminta ulang oleh tim kami; tidak
              dilampirkan ke pembayaran. Catatan di atas ikut tersimpan di pesanan.
            </p>
          </div>

          <fieldset className="space-y-3 border border-mustard/40 p-3">
            <legend className="px-1 text-xs font-bold uppercase tracking-[0.2em] text-forest">
              Data pembeli
            </legend>

            <div className="space-y-1.5">
              <label htmlFor="pay-name" className="text-sm font-medium text-ink">
                Nama pembeli
              </label>
              <Input
                id="pay-name"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Nama lengkap"
                className="border-forest/15"
              />
              {fieldErrors.customerName?.[0] ? (
                <p className="text-xs text-red-600">{fieldErrors.customerName[0]}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pay-email" className="text-sm font-medium text-ink">
                Email
              </label>
              <Input
                id="pay-email"
                type="email"
                value={customerEmail}
                onChange={(event) => setCustomerEmail(event.target.value)}
                placeholder="email@contoh.com"
                className="border-forest/15"
              />
              {fieldErrors.customerEmail?.[0] ? (
                <p className="text-xs text-red-600">{fieldErrors.customerEmail[0]}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pay-phone" className="text-sm font-medium text-ink">
                Nomor telepon / WhatsApp
              </label>
              <Input
                id="pay-phone"
                inputMode="tel"
                value={customerPhone}
                onChange={(event) => setCustomerPhone(event.target.value)}
                placeholder="08xxxxxxxxxx"
                className="border-forest/15"
              />
              {fieldErrors.customerPhone?.[0] ? (
                <p className="text-xs text-red-600">{fieldErrors.customerPhone[0]}</p>
              ) : null}
            </div>
          </fieldset>

          <div className="space-y-1.5 border border-mustard/40 bg-cream p-4 text-sm text-ink">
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
              <span>{hasQuantity ? formatRupiah(preview.subtotal) : "-"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>
                Diskon {preview.discountRate > 0 ? `(${Math.round(preview.discountRate * 100)}%)` : ""}
              </span>
              <span>
                {hasQuantity && preview.discountAmount > 0
                  ? `-${formatRupiah(preview.discountAmount)}`
                  : "-"}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-mustard/40 pt-2 font-semibold">
              <span>Total dibayar</span>
              <span className="font-heading text-xl text-clay">
                {formatRupiah(preview.grossAmount)}
              </span>
            </div>
            <p className="pt-1 text-xs text-ink/55">
              Total final dihitung ulang di server. Diskon kuantitas: 50 pcs (5%),
              100 pcs (10%), 500+ pcs (15%).
            </p>
          </div>

          {error ? (
            <p role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          ) : null}
        </div>

        <div className="border-t border-mustard/30 pt-4">
          <Button
            type="button"
            onClick={handlePay}
            disabled={submitting}
            className="w-full bg-forest text-white hover:bg-clay"
          >
            <CreditCard data-icon="inline-start" aria-hidden="true" />
            {submitting ? "Memproses..." : "Lanjutkan ke pembayaran Midtrans"}
          </Button>
          <p className="mt-2 text-center text-xs text-ink/55">
            Pembayaran diproses aman oleh Midtrans. Data kartu tidak disimpan di server kami.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
