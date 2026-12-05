// Pemuat snap.js Midtrans untuk komponen client. Menyuntikkan <script> sekali.
const SNAP_SCRIPT_URL = {
  sandbox: "https://app.sandbox.midtrans.com/snap/snap.js",
  production: "https://app.midtrans.com/snap/snap.js",
} as const;

export function snapScriptUrl(): string {
  return process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true"
    ? SNAP_SCRIPT_URL.production
    : SNAP_SCRIPT_URL.sandbox;
}

export function snapClientKey(): string {
  return process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.trim() ?? "";
}

let snapPromise: Promise<void> | null = null;

export function loadSnapJs(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }

  if (window.snap) {
    return Promise.resolve();
  }

  if (snapPromise) {
    return snapPromise;
  }

  snapPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${snapScriptUrl()}"]`,
    );

    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () =>
        reject(new Error("Gagal memuat snap.js Midtrans.")),
      );
      // kalau sudah loaded sebelumnya
      if (window.snap) {
        resolve();
      }
      return;
    }

    const script = document.createElement("script");
    script.src = snapScriptUrl();
    script.async = true;
    script.setAttribute("data-client-key", snapClientKey());
    script.onload = () => resolve();
    script.onerror = () => {
      snapPromise = null;
      reject(new Error("Gagal memuat snap.js Midtrans."));
    };
    document.head.appendChild(script);
  });

  return snapPromise;
}
