// Perhitungan harga pesanan. Bersifat murni & dipakai di server (sumber
// kebenaran) sekaligus klien (pratinjau). Jangan pernah percaya total dari
// client; server selalu menghitung ulang dari harga produk di database.

export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 100_000;

// Diskon kuantitas — harus sama persis dengan yang ditampilkan di UI.
export const QUANTITY_DISCOUNT_TIERS = [
  { minQuantity: 500, rate: 0.15, label: "Hemat 15%" },
  { minQuantity: 100, rate: 0.1, label: "Hemat 10%" },
  { minQuantity: 50, rate: 0.05, label: "Hemat 5%" },
] as const;

export const QUANTITY_PRESETS = [
  { value: "50", label: "50 pcs", discount: "Hemat 5%" },
  { value: "100", label: "100 pcs", discount: "Hemat 10%" },
  { value: "500", label: "500+ pcs", discount: "Hemat 15%" },
] as const;

export function clampQuantity(raw: number): number {
  if (!Number.isFinite(raw)) {
    return MIN_QUANTITY;
  }

  const integer = Math.floor(raw);

  if (integer < MIN_QUANTITY) {
    return MIN_QUANTITY;
  }

  if (integer > MAX_QUANTITY) {
    return MAX_QUANTITY;
  }

  return integer;
}

export function quantityDiscountRate(quantity: number): number {
  for (const tier of QUANTITY_DISCOUNT_TIERS) {
    if (quantity >= tier.minQuantity) {
      return tier.rate;
    }
  }

  return 0;
}

export type OrderAmounts = {
  unitPrice: number;
  quantity: number;
  subtotal: number;
  discountRate: number;
  discountAmount: number;
  grossAmount: number;
};

export function computeOrderAmounts(
  unitPrice: number,
  rawQuantity: number,
): OrderAmounts {
  // Harga produk adalah Int Rupiah; jaga tetap bulat non-negatif.
  const safeUnitPrice = Number.isFinite(unitPrice)
    ? Math.max(0, Math.round(unitPrice))
    : 0;
  const quantity = clampQuantity(rawQuantity);
  const subtotal = safeUnitPrice * quantity;
  const discountRate = quantityDiscountRate(quantity);
  const discountAmount = Math.round(subtotal * discountRate);
  const grossAmount = subtotal - discountAmount;

  return {
    unitPrice: safeUnitPrice,
    quantity,
    subtotal,
    discountRate,
    discountAmount,
    grossAmount,
  };
}
