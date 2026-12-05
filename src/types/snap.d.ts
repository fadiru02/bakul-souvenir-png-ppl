// Midtrans Snap (snap.js) global.
interface SnapPayOptions {
  onSuccess?: (result: unknown) => void;
  onPending?: (result: unknown) => void;
  onError?: (result: unknown) => void;
  onClose?: () => void;
  // opsi lain (enable_payments, gopayMode, dll.) diteruskan ke Midtrans.
  [key: string]: unknown;
}

interface SnapEmbedOptions {
  embedId: string;
  onSuccess?: (result: unknown) => void;
  onPending?: (result: unknown) => void;
  onError?: (result: unknown) => void;
  onClose?: () => void;
  [key: string]: unknown;
}

interface MidtransSnap {
  pay(token: string, options?: SnapPayOptions): void;
  embed(token: string, options: SnapEmbedOptions): void;
}

declare global {
  interface Window {
    snap?: MidtransSnap;
  }
}

export {};
