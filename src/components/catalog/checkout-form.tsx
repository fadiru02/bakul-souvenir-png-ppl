"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";

import { formatRupiah } from "@/lib/format";
import { loadSnapJs } from "@/lib/snap";
import { computeOrderAmounts } from "@/features/payment/pricing";
import { checkoutCart, createOrderAndSnapToken, syncOrderStatusPublic } from "@/features/payment/actions";

type LineItem = {
  key: string;
  productId: string;
  name: string;
  slug: string;
  price: number;
  quantity: number;
  stock: number;
  imageUrl: string | null;
  customText: string;
};

type Summary = { subtotal: number; discountAmount: number; grossAmount: number };

export function CheckoutForm({
  mode,
  items,
  defaultRecipientName,
  defaultEmail,
  defaultPhone,
}: {
  mode: "cart" | "single";
  items: LineItem[];
  summary: Summary;
  defaultRecipientName: string;
  defaultEmail: string;
  defaultPhone: string;
}) {
  const router = useRouter();
  const [qty, setQty] = useState(items[0]?.quantity ?? 1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [form, setForm] = useState({
    recipientName: defaultRecipientName,
    customerPhone: defaultPhone,
    addressLine: "",
    addressLine2: "",
    city: "",
    province: "",
    postalCode: "",
    country: "Indonesia",
    shippingNote: "",
    customText: items[0]?.customText ?? "",
  });

  function setField(name: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  const liveItems = useMemo(() => {
    if (mode === "single" && items[0]) {
      const q = Math.max(1, Math.min(items[0].stock || 1, qty));
      return [{ ...items[0], quantity: q }];
    }
    return items;
  }, [items, mode, qty]);

  const liveSummary = useMemo(() => {
    return liveItems.reduce(
      (acc, item) => {
        const a = computeOrderAmounts(item.price, item.quantity);
        acc.subtotal += a.subtotal;
        acc.discountAmount += a.discountAmount;
        acc.grossAmount += a.grossAmount;
        return acc;
      },
      { subtotal: 0, discountAmount: 0, grossAmount: 0 },
    );
  }, [liveItems]);

  async function handlePay() {
    setError(null);
    setFieldErrors({});
    setSubmitting(true);
    try {
      const shipping = {
        recipientName: form.recipientName,
        customerPhone: form.customerPhone,
        addressLine: form.addressLine,
        addressLine2: form.addressLine2,
        city: form.city,
        province: form.province,
        postalCode: form.postalCode,
        country: form.country,
        shippingNote: form.shippingNote,
      };

      const result = mode === "cart"
        ? await checkoutCart(items.map((i) => i.key), shipping)
        : await (async () => {
            const fd = new FormData();
            const item = liveItems[0];
            fd.set("productId", item.productId);
            fd.set("quantity", String(item.quantity));
            fd.set("customText", form.customText);
            fd.set("recipientName", form.recipientName);
            fd.set("customerPhone", form.customerPhone);
            fd.set("addressLine", form.addressLine);
            fd.set("addressLine2", form.addressLine2);
            fd.set("city", form.city);
            fd.set("province", form.province);
            fd.set("postalCode", form.postalCode);
            fd.set("country", form.country);
            fd.set("shippingNote", form.shippingNote);
            return createOrderAndSnapToken(fd);
          })();

      if (!result.ok) {
        if (result.requiresAuth) {
          router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
          return;
        }
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }

      const goToOrder = () => {
        router.push(`/pesanan/${result.orderNumber}?token=${encodeURIComponent(result.accessToken)}`);
      };

      const syncAndGo = async () => {
        try {
          await syncOrderStatusPublic(result.orderNumber, result.accessToken);
        } catch {
          // Webhook tetap jadi sumber kebenaran; redirect tetap dilanjutkan.
        } finally {
          goToOrder();
        }
      };

      try {
        await loadSnapJs();
        if (!window.snap) throw new Error("snap.js tidak tersedia");
        window.snap.pay(result.snapToken, {
          onSuccess: () => {
            void syncAndGo();
          },
          onPending: () => {
            void syncAndGo();
          },
          onError: () => setError("Pembayaran gagal diproses. Silakan coba lagi atau pilih metode lain."),
          onClose: () => {},
        });
      } catch (snapError) {
        console.error("[midtrans] gagal membuka Snap", snapError);
        window.location.href = result.redirectUrl;
      }
    } catch (e) {
      console.error("[checkout] error", e);
      setError("Terjadi kesalahan. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  const fe = (name: string) => fieldErrors[name]?.[0];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_460px] lg:items-start">
      <div className="space-y-6">
        <div className="border border-mustard/40 bg-white p-6">
          <h2 className="font-heading text-2xl font-semibold text-ink">Informasi Pengiriman</h2>
          <p className="mt-1 text-sm text-ink/55">Data ini dipakai untuk pengiriman dan konfirmasi pesanan.</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Nama penerima" id="recipientName" value={form.recipientName} onChange={(v) => setField("recipientName", v)} error={fe("recipientName")} required />
            <Field label="Nomor WhatsApp" id="customerPhone" value={form.customerPhone} onChange={(v) => setField("customerPhone", v)} error={fe("customerPhone")} required placeholder="08xxxxxxxxxx" />
            <div className="sm:col-span-2">
              <Field label="Email akun" id="email" value={defaultEmail} onChange={() => {}} disabled />
            </div>
            <div className="sm:col-span-2">
              <Field label="Alamat" id="addressLine" value={form.addressLine} onChange={(v) => setField("addressLine", v)} error={fe("addressLine")} required placeholder="Nama jalan, nomor rumah, RT/RW" />
            </div>
            <div className="sm:col-span-2">
              <Field label="Apartemen/suite (opsional)" id="addressLine2" value={form.addressLine2} onChange={(v) => setField("addressLine2", v)} error={fe("addressLine2")} />
            </div>
            <Field label="Kota/Kabupaten" id="city" value={form.city} onChange={(v) => setField("city", v)} error={fe("city")} required />
            <Field label="Provinsi" id="province" value={form.province} onChange={(v) => setField("province", v)} error={fe("province")} required />
            <Field label="Kode pos" id="postalCode" value={form.postalCode} onChange={(v) => setField("postalCode", v)} error={fe("postalCode")} required />
            <Field label="Negara" id="country" value={form.country} onChange={(v) => setField("country", v)} error={fe("country")} required />
            <div className="sm:col-span-2">
              <label htmlFor="shippingNote" className="mb-1.5 block text-sm font-medium text-ink">Catatan pengiriman (opsional)</label>
              <textarea id="shippingNote" value={form.shippingNote} onChange={(e) => setField("shippingNote", e.target.value)} rows={3} maxLength={1000} className="w-full border border-forest/20 bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-forest" placeholder="Catatan untuk kurir atau pengiriman" />
              {fe("shippingNote") ? <p className="mt-1 text-xs text-red-600">{fe("shippingNote")}</p> : null}
            </div>
            {mode === "single" ? (
              <div className="sm:col-span-2">
                <label htmlFor="customText" className="mb-1.5 block text-sm font-medium text-ink">Detail custom (opsional)</label>
                <textarea id="customText" value={form.customText} onChange={(e) => setField("customText", e.target.value)} rows={3} maxLength={1000} className="w-full border border-forest/20 bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-forest" placeholder="Nama, logo, warna, ucapan, dll." />
              </div>
            ) : null}
          </div>
        </div>

        {error ? <p role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={handlePay} disabled={submitting} className="button-primary disabled:opacity-60">
            <CreditCard className="size-4" aria-hidden="true" />
            {submitting ? "Memproses..." : "Lanjutkan ke pembayaran Midtrans"}
          </button>
          <Link href={mode === "cart" ? "/keranjang" : "/produk"} className="button-secondary">
            Kembali
          </Link>
        </div>
        <p className="text-xs text-ink/55">Pembayaran diproses aman oleh Midtrans. Data kartu tidak disimpan di server kami.</p>
      </div>

      <aside className="border border-mustard/40 bg-white p-6 lg:sticky lg:top-28">
        <h2 className="font-heading text-2xl font-semibold text-ink">Produk</h2>
        <div className="mt-5 space-y-4">
          {liveItems.map((item) => (
            <div key={item.key} className="flex gap-4 border-b border-mustard/25 pb-4 last:border-b-0 last:pb-0">
              <div className="h-24 w-20 shrink-0 overflow-hidden bg-sand/40">
                {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" /> : <div className="h-full w-full" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-heading text-lg font-semibold leading-snug text-ink">{item.name}</p>
                <p className="mt-1 text-sm text-ink/55">Jumlah: {item.quantity}</p>
                {mode === "single" ? (
                  <div className="mt-2 flex items-center gap-2">
                    <label htmlFor="qty" className="text-xs text-ink/60">Qty</label>
                    <input id="qty" type="number" min={1} max={item.stock} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(item.stock || 1, Number(e.target.value) || 1)))} className="w-20 border border-forest/20 px-2 py-1 text-sm" />
                    <span className="text-xs text-ink/45">Stok {item.stock}</span>
                  </div>
                ) : null}
                <p className="mt-2 font-semibold text-ink">{formatRupiah(item.price * item.quantity)}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-3 border-t border-mustard/30 pt-4 text-sm">
          <Row label="Subtotal" value={formatRupiah(liveSummary.subtotal)} />
          <Row label="Diskon kuantitas" value={liveSummary.discountAmount > 0 ? `- ${formatRupiah(liveSummary.discountAmount)}` : "-"} />
          <Row label="Pengiriman" value="Dikonfirmasi via WhatsApp" muted />
          <div className="border-t border-mustard/30 pt-3">
            <Row label="Total" value={formatRupiah(liveSummary.grossAmount)} bold />
          </div>
        </div>
        <p className="mt-4 text-xs leading-5 text-ink/50">Total final dihitung ulang di server. Diskon: 50 pcs (5%), 100 pcs (10%), 500+ pcs (15%).</p>
      </aside>
    </div>
  );
}

function Field({ label, id, value, onChange, error, required, placeholder, disabled }: { label: string; id: string; value: string; onChange: (v: string) => void; error?: string; required?: boolean; placeholder?: string; disabled?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      <input id={id} name={id} value={value} onChange={(e) => onChange(e.target.value)} required={required} placeholder={placeholder} disabled={disabled} className="w-full border border-forest/20 bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-forest disabled:bg-sand/30 disabled:text-ink/60" />
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

function Row({ label, value, bold, muted }: { label: string; value: string; bold?: boolean; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={bold ? "font-medium text-ink" : "text-ink/70"}>{label}</span>
      <span className={bold ? "font-heading text-2xl font-semibold text-clay" : muted ? "text-right text-ink/55" : "font-medium text-ink"}>{value}</span>
    </div>
  );
}
