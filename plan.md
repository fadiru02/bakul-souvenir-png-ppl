# Plan & TODO — Integrasi Midtrans Payment Gateway

Dokumen ini merangkum **kondisi saat ini**, **yang perlu kamu lakukan**, dan
**saran dari rencana yang belum diimplementasikan**. Sumber kebenaran skema:
`prisma/schema.prisma`. Bahasa UI tetap Indonesia.

## Konteks perubahan

Sebelumnya project tidak punya metode pembayaran; pembelian hanya **generate
chat WhatsApp** (`wa.me`) dari **card katalog produk** (`ProductCard`) dan
halaman detail (`OrderWhatsAppSheet`). Sekarang pembelian diarahkan ke
**Midtrans**, dengan **popup custom** pembayaran.

### Nama database diubah

`bakul_souvenir` → **`bakul_souvenir_ppl`**, supaya tidak bercampur/menimpa
project sebelumnya.

- `.env` `DATABASE_URL` diarahkan ke `.../bakul_souvenir_ppl`.
- `.env.example`, `README.md`, `AGENTS.md` diperbarui.
- Database baru `bakul_souvenir_ppl` dibuat; **`bakul_souvenir` lama dibiarkan
  utuh** (tidak di-drop).
- Migrasi (5) + seed dijalankan ke `bakul_souvenir_ppl`.
- Untuk production, pastikan `DATABASE_URL` memakai nama DB `bakul_souvenir_ppl`
  dan user DB punya hak `CREATE/ALTER` untuk `prisma migrate deploy`.

---

## Yang sudah dilakukan

- `npm install` + `npm install midtrans-client`; Prisma Client di-generate.
- `.env` dari `.env.example`; kunci Midtrans placeholder ditambah.
- Schema Prisma + migrasi:
  - `OrderStatus`, `Order`, `PaymentEvent`.
  - `Order`: `orderNumber` unik (order_id Midtrans ≤50), `accessToken` unik,
    snapshot produk, `unitPrice`, `quantity`, `subtotal`, `discountAmount`,
    `grossAmount` (**Int Rupiah**), `currency`, `customText`, data pembeli,
    `snapToken`, `redirectUrl`, `midtransTransactionId`, `midtransPaymentType`,
    `midtransFraudStatus`, `midtransStatus`, `paidAt`, `expiredAt`, status.
  - `PaymentEvent`: audit + idempotensi (`eventKey` unik sha256 raw,
    `signatureVerified`, `rawPayload`, `transactionStatus`, `fraudStatus`,
    `statusCode`, `grossAmount`, `midtransTransactionId`).
- `src/features/payment/`:
  - `midtrans.ts` server-only `midtrans-client` Snap `createTransaction`.
  - `actions.ts` Server Action `createOrderAndSnapToken`.
  - `webhook.ts` signature + mapping + idempoten + `processMidtransNotification`.
  - `pricing.ts` server-authoritative + klien pratinjau.
  - `orders.ts`, `validation.ts`, `types.ts`, `order-number.ts`,
    `order-rate-limit.ts`.
- `src/app/api/midtrans/notification/route.ts` webhook.
- `src/components/catalog/order-payment-dialog.tsx` popup custom; pemicu di
  `ProductCard` + `/produk/[slug]`; `order-whatsapp-sheet.tsx` dihapus.
- `src/lib/snap.ts`; `src/types/midtrans-client.d.ts`, `src/types/snap.d.ts`.
- `/pesanan/[orderId]?token=...` konfirmasi; `/admin/pesanan`, `/admin/pesanan/[id]`;
  nav admin "Pesanan".
- **Kebenaran pembayaran**: harga/total dihitung ulang server dari DB; hanya
  produk `ACTIVE`; `item_details` total == `gross_amount`; `PAID` **hanya** dari
  webhook terverifikasi; signature SHA512 + cocokkan `orderNumber` +
  `grossAmount`; **idempoten**; tidak downgrade `PAID`; **tidak `use cache`**;
  `instant=false` + `connection()`.
- **Keamanan privasi**: `orderNumber` + `accessToken` unguessable; `noindex`;
  data pribadi pembeli tidak ditampilkan publik; `accessToken` diverifikasi
  server.
- **Kontak WhatsApp tetap**; bukan jalur pembayaran.
- `README.md`, `AGENTS.md`, `.env.example` diperbarui.
- Verifikasi: `npm run typecheck` ✅; `npm run lint` **0 error**; `npm run build`
  ✅ (dengan catatan **Next security** di bawah); `prisma migrate deploy` ✅;
  `db:seed` ✅. **Logika webhook** dites terhadap MySQL dengan notifikasi
  self-signed (**belum** uji end-to-end Midtrans sandbox sungguhan).

---

## Yang perlu kamu lakukan

### 1. Kredensial Midtrans
Isi `.env` (jangan commit `.env`; `.env` gitignored):

```dotenv
MIDTRANS_SERVER_KEY=""               # SERVER ONLY, jangan diekspos
MIDTRANS_CLIENT_KEY=""               # client key Midtrans
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=""   # client key publik untuk snap.js
MIDTRANS_IS_PRODUCTION="false"       # sandbox untuk development
NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION="false"
```

- Ambil **Server Key** & **Client Key** dari dashboard Midtrans (Sandbox
  `dashboard.sandbox.midtrans.com/settings/config_info`; production dari
  dashboard production).
- **Server key hanya server**; client key boleh publik. `NEXT_PUBLIC_*` tidak
  di-commit.
- **Jangan kumpulkan nomor kartu mentah di server**; Midtrans menangani
  tokenisasi & 3DS.

### 2. Webhook Notification URL
Di dashboard Midtrans → Settings → Configuration → **Payment Notification URL**:

```
https://<domain-publik>/api/midtrans/notification
```

- `SITE_URL` production `https://...`. **HTTPS** wajib production.
- `/api/midtrans/notification` **tidak** melewati proxy `src/proxy.ts` (matcher
  mengecualikan `api`); harus **publik & menjangkau server**. Untuk dev lokal,
  pakai tunnel (mis. ngrok) karena `localhost` tak terjangkau Midtrans.
- Midtrans **retry** notifikasi; server kita **idempoten**. Balas 200 untuk
  notifikasi sah.

### 3. Database
```bash
npx prisma migrate dev --name ...     # atau npm run db:deploy (production)
npm run db:generate
npm run db:seed                        # development
```
DB `bakul_souvenir_ppl` sudah dipakai lokal. Jangan `db:reset`/drop `bakul_souvenir`
project sebelumnya.

### 4. Verifikasi
```bash
npm run typecheck
npm run lint
npm run build            # kalau SecurityFatalError, ulangi perintah identik
```

**Uji sandbox end-to-end** (kunci sandbox + **kartu test Midtrans**):
- Happy path `settlement` → `PAID`.
- `pending` → `PENDING`.
- `deny` / `failure` → `FAILED`.
- `cancel` → `CANCELLED`; `expire` → `EXPIRED`.
- `capture` + `fraud_status=accept` → `PAID`.
- `capture` + `fraud_status=challenge` → `CHALLENGE` (review admin manual).
- `capture` + `fraud_status=deny` → `FAILED`.
- `refund` → `REFUNDED`; `partial_refund` → `PARTIALLY_REFUNDED`; `chargeback`.
- **Duplikat** notifikasi identik → tidak dobel.
- **`gross_amount` dimanipulasi** → tidak lunas.
- **signature salah** → 403.
- `order_id` tak dikenal → dicatat, tidak ubah order.
- Cek halaman `/pesanan/...` fresh (tidak di-cache) & admin `/admin/pesanan`.

### 5. Persiapan production
- Env production: `MIDTRANS_IS_PRODUCTION=true` +
  `NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION=true`, kunci **production**.
- HTTPS + webhook URL production + `SITE_URL`.
- Rate-limit order saat ini **in-memory**; untuk multi-instance pindah **Redis/DB**.
- **`docs/database-schema.*`** sudah divergen dari `prisma/schema.prisma`;
  perbarui bila perlu. **`DESIGN.md`** ordering masih "MODAL PESAN WHATSAPP".

---

## Keamanan Next.js (wajib)

**Next.js 16.4.3 terkena *known security vulnerability*.** `npm run build`
memunculkan `SecurityFatalError`, **meminta perintah identik diulang**, lalu
berhasil dengan peringatan. `npm audit` juga melaporkan vulnerability
(11 moderate, 3 high, 1 critical). Disarankan upgrade keamanan dari direktori
app:

```bash
next upgrade --agent=security --internal-nudge-id=053f6b78-f87d-4733-9bbe-b0980942f17a
```

Referensi: `https://registry.npmjs.org/-/npm/v1/security/advisories/bulk`.
(`npm audit fix --force` **tidak** dijalankan karena bisa memecahkan; keputusan
tetap di tanganmu.)

---

## Saran dari rencana yang belum diimplementasikan

Ini saran; **tidak** dikerjakan di implementasi ini. 

### A. Dua jalur produk (sangat disarankan untuk souvenir custom)
Produk souvenir sering harga tidak pasti. Saat ini **semua** produk `ACTIVE`
harga tetap langsung Midtrans.
- **Produk harga tetap** → bayar instan (yang sudah dibangun).
- **Produk custom** (logo/nama/warna/ukuran/kuantitas besar/kerumitan) →
  **jalur "Permintaan penawaran"**, bukan order bayar. Admin menetapkan harga
  final + material + minimal order, lalu mengirim **link pembayaran Midtrans**
  (snap token / `redirect_url`) atau memanggil Snap setelah disetujui.
- Butuh model `Quote`/`QuoteItem` + alur admin. Mencegah memungut uang sebelum
  total final. Bisa dipisah total custom vs `gross_amount`.

### B. `snap.embed` (popup penuh branding Anda) vs `snap.pay`
Saat ini `snap.pay` (popup Midtrans di atas popup custom Anda). Midtrans punya
`window.snap.embed(token, { embedId })` untuk **me-render Snap di dalam
elemen popup custom Anda**. 
- Rekomendasi sekarang: **custom modal + `snap.pay`** (paling sederhana &
  kepatuhan).
- Bila butuh kontrol visual penuh shell popup: **custom modal + `snap.embed`**
  (isi pembayaran tetap Snap di iframe). 
- Tampilan *dalam* Snap sulit dibranding; hanya warna via dashboard. Typings
  `snap.embed` sudah tersedia di `src/types/snap.d.ts`, belum dipakai.

### C. Core API (UI pembayaran sepenuhnya custom)
`midtrans-client.CoreApi` + `charge`, tokenisasi, 3DS, status, reconciliation,
tangani tiap kanal sendiri. **Paling banyak kerja & berisiko; tidak
direkomendasikan**. Tetap wajib verifikasi webhook; **jangan** kumpulkan nomor
kartu mentah di server.

### D. Lampiran file referensi
Input referensi logo/desain di versi `OrderWhatsAppSheet` **tidak tersimpan**
dan **tidak bisa dilampirkan ke pembayaran Midtrans**. Saat ini `customText`
tersimpan di order.
- Tambah **`ReferenceAsset`** + endpoint upload publik terbatas + validasi
  tipe/ukuran; simpan URL di order.
- Atau jelaskan bahwa file referensi dikirim terpisah (kini sudah tertulis di
  UI).

### E. Admin order lebih lengkap
- Tombol admin **review challenge**, **tandai diproses/dikirim/selesai**,
  **refund** (Midtrans Refund API), **cancel**, kirim ulang notifikasi.
- **Rekonsiliasi**: kalau webhook terlewat, konfirmasi via **Midtrans Get
  Status API** sebelum menandai `PAID`.
- Admin produk: tandai produk custom vs harga tetap (terkait A).

### F. `OrderItem` / cart
Saat ini **satu produk per order** (tanpa cart). Tambah `OrderItem` + cart kalau
butuh beli banyak produk sekaligus. `item_details` Midtrans lalu multi-item;
`gross_amount` = total; diskon kuantitas per item/seluruh. 

### G. Pasca-pembayaran
Setelah `settlement`, kirim **ringkasan order** ke pembeli/admin via WhatsApp
(tetap **bukan** metode pembayaran). `customerPhone` sudah disimpan.

### H. Diskon & harga
- Diskon kuantitas **50→5%, 100→10%, 500+→15%** kini dihitung **server** +
  disinkronkan UI + baris negatif Midtrans. 
- Pertimbangkan menyimpan aturan diskon di DB/admin alih-alih hardcode. 
- **Produk custom** harga tidak pasti (lihat A); jangan bayar instan. 
- `expiry` / `page_expiry` Midtrans; `enable_payments`/`disable_payments` untuk
  membatasi kanal (QRIS, VA, e-wallet, kartu, dll.).

### I. Persistensi rate-limit
Rate-limit order (in-memory, 10/menit/IP) & login (in-memory, 5/15mnt) →
**Redis/DB** untuk multi-instance. 

### J. Pembayaran recurring / invoice
Midtrans punya `Snap` lanjutan / `Core` lain; tidak dibangun. 

---

## Catatan kejujuran

- **Belum** uji end-to-end ke Midtrans sandbox sungguhan: kunci Midtrans tidak
  tersedia di environment. Semua logika diuji terhadap **MySQL lokal** +
  notifikasi **self-signed**. 
- **Belum** diterapkan **Saran A (jalur penawaran custom)**, **B `snap.embed`**,
  **C Core API**, **D referensi file**, **E admin order lengkap**, **F
  `OrderItem`/cart**, **G pasca-pembayaran WA**, **H diskon DB**, **I rate-limit
  persisten**. 
- `docs/database-schema.*` & `DESIGN.md` **belum** diselaraskan penuh. 
- `docs/database-schema.md` sudah berbeda dari `prisma/schema.prisma` sebelumnya;
  `prisma/schema.prisma` adalah sumber kebenaran. 
- **Next.js known security vulnerability**; upgrade terpisah (lihat di atas).
- `midtrans-client` tidak ship tipe TS → `src/types/midtrans-client.d.ts`. 
- Hanya `Order` + `PaymentEvent` ditambah; tidak ada `OrderItem`, `Cart`,
  `Quote`, `ReferenceAsset`.

_Status: fitur Midtrans inti selesai; langkah user & saran tambahan tercantum di
atas._
