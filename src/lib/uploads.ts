import "server-only";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function getUploadDir() {
  const configured = process.env.UPLOAD_DIR?.trim();

  if (configured) {
    return path.resolve(/* turbopackIgnore: true */ configured);
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "UPLOAD_DIR wajib diisi pada environment production (mis. /home/user/domains/domain/uploads).",
    );
  }

  return path.resolve(/* turbopackIgnore: true */ process.cwd(), "uploads");
}

export function isUploadUrl(url: string) {
  return url.startsWith("/uploads/");
}

export function resolveUploadPath(url: string) {
  if (!isUploadUrl(url)) {
    return null;
  }

  const uploadDir = path.resolve(/* turbopackIgnore: true */ getUploadDir());
  const relativePath = url.replace(/^\/uploads\//, "");
  const filePath = path.resolve(/* turbopackIgnore: true */ uploadDir, relativePath);

  if (!filePath.startsWith(uploadDir + path.sep)) {
    return null;
  }

  return filePath;
}

export async function saveProductImage(file: File, productId: string) {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("File gambar tidak valid.");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Ukuran gambar maksimal 5 MB.");
  }

  const extension = path.extname(file.name).toLowerCase() || ".jpg";

  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw new Error("Format gambar harus JPG, PNG, atau WebP.");
  }

  const uploadDir = getUploadDir();
  const targetDir = path.join(/* turbopackIgnore: true */ uploadDir, "products");

  await mkdir(targetDir, { recursive: true });

  const safeBaseName = `${productId}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
  const fileName = `${safeBaseName}${extension}`;
  const filePath = path.join(targetDir, fileName);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  return `/uploads/products/${fileName}`;
}

export async function deleteUploadedFile(url: string) {
  const filePath = resolveUploadPath(url);

  if (!filePath) {
    return;
  }

  try {
    await unlink(filePath);
  } catch {
    // Abaikan file yang sudah tidak ada.
  }
}