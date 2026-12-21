import { AppError } from "@/lib/errors";

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export const MIME_TO_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export const ALLOWED_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
  "avif",
]);

export const ALLOWED_MEDIA_FOLDERS = new Set([
  "products",
  "banners",
  "categories",
  "collections",
  "general",
]);

export type MediaFolder =
  | "products"
  | "banners"
  | "categories"
  | "collections"
  | "general";

export function normalizeMediaFolder(raw?: string | null): MediaFolder {
  const cleaned = (raw ?? "general").trim().toLowerCase();
  if (ALLOWED_MEDIA_FOLDERS.has(cleaned)) {
    return cleaned as MediaFolder;
  }
  return "general";
}

export function validateFilenameExtension(filename?: string | null): void {
  if (!filename) return;
  const trimmed = filename.trim();
  if (!trimmed.includes(".")) return;
  const ext = trimmed.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new AppError(
      "Unsupported file extension. Allowed formats: .jpg, .jpeg, .png, .webp, .avif.",
      400,
      "UNSUPPORTED_EXTENSION"
    );
  }
}

export function validateSafeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) {
    throw new AppError("Image URL cannot be empty.", 400, "INVALID_IMAGE_URL");
  }
  if (trimmed.startsWith("/images/") && !trimmed.includes("..")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      throw new AppError(
        "External image URLs must use HTTPS.",
        400,
        "INVALID_IMAGE_URL"
      );
    }
    return trimmed;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError("Invalid image URL format.", 400, "INVALID_IMAGE_URL");
  }
}

export function validateSafeStorageKey(key: string): string {
  const trimmed = key.trim();
  if (
    !trimmed ||
    trimmed.length > 260 ||
    trimmed.includes("..") ||
    trimmed.startsWith("/") ||
    !/^[a-zA-Z0-9/_\-.]+$/.test(trimmed)
  ) {
    throw new AppError(
      "Invalid media storage key format.",
      400,
      "INVALID_STORAGE_KEY"
    );
  }
  return trimmed;
}

/**
 * Inspects file magic bytes so spoofed extensions or non-image payloads
 * (HTML, SVG/XSS, scripts) are rejected at the server boundary.
 */
export function detectImageMimeFromMagicBytes(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  // AVIF: ....ftypavif or ....ftypavis
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return "image/avif";
    }
  }

  return null;
}

export function validateImageUploadBuffer(params: {
  buffer: Buffer;
  declaredMimeType?: string | null;
  originalFilename?: string | null;
}) {
  const { buffer, declaredMimeType, originalFilename } = params;

  validateFilenameExtension(originalFilename);

  if (!buffer || buffer.length === 0) {
    throw new AppError("Uploaded image file is empty.", 400, "EMPTY_FILE");
  }

  if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
    throw new AppError(
      "Image exceeds the maximum allowed size of 5 MB.",
      413,
      "FILE_TOO_LARGE"
    );
  }

  if (declaredMimeType && !ALLOWED_IMAGE_MIME_TYPES.has(declaredMimeType)) {
    throw new AppError(
      "Unsupported image type. Allowed formats: JPEG, PNG, WebP, AVIF.",
      400,
      "UNSUPPORTED_MEDIA_TYPE"
    );
  }

  const detectedMime = detectImageMimeFromMagicBytes(buffer);
  if (!detectedMime || !ALLOWED_IMAGE_MIME_TYPES.has(detectedMime)) {
    throw new AppError(
      "Uploaded file content is not a valid JPEG, PNG, WebP, or AVIF image.",
      400,
      "INVALID_IMAGE_CONTENT"
    );
  }

  return {
    mimeType: detectedMime,
    extension: MIME_TO_EXTENSION[detectedMime] ?? "jpg",
    fileSizeBytes: buffer.length,
  };
}
