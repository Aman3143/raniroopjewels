import crypto from "crypto";
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { AppError } from "@/lib/errors";
import {
  type MediaFolder,
  normalizeMediaFolder,
  validateImageUploadBuffer,
  validateSafeStorageKey,
} from "@/lib/media/validation";

export type StorageProviderName = "s3" | "cloudinary" | "none";

export interface UploadedImageResult {
  url: string;
  storageKey: string;
  provider: "s3" | "cloudinary";
  folder: MediaFolder;
  mimeType: string;
  fileSizeBytes: number;
}

// ============================================================================
// PROVIDER CONFIGURATION (Amazon S3 Primary on AWS EC2 + Cloudinary Fallback)
// ============================================================================

function getS3Config() {
  const bucket = process.env.AWS_S3_BUCKET?.trim();
  const region = process.env.AWS_REGION?.trim();
  if (!bucket || !region) return null;

  const publicBaseUrl = process.env.AWS_S3_PUBLIC_BASE_URL?.trim() || null;
  const keyPrefix = (process.env.AWS_S3_KEY_PREFIX?.trim() || "rani-roop").replace(
    /^\/+|\/+$/g,
    ""
  );
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();

  return {
    bucket,
    region,
    publicBaseUrl: publicBaseUrl ? publicBaseUrl.replace(/\/+$/, "") : null,
    keyPrefix,
    credentials:
      accessKeyId && secretAccessKey
        ? { accessKeyId, secretAccessKey }
        : undefined, // Falls back cleanly to EC2 IAM Instance Role credential chain
  };
}

function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const baseFolder =
    process.env.CLOUDINARY_UPLOAD_FOLDER?.trim() || "rani-roop-ornaments";

  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret, baseFolder };
}

export function getActiveStorageProvider(): StorageProviderName {
  if (getS3Config()) return "s3";
  if (getCloudinaryConfig()) return "cloudinary";
  return "none";
}

export function isCloudStorageConfigured(): boolean {
  return getActiveStorageProvider() !== "none";
}

function buildS3Client(cfg: NonNullable<ReturnType<typeof getS3Config>>): S3Client {
  return new S3Client({
    region: cfg.region,
    ...(cfg.credentials ? { credentials: cfg.credentials } : {}),
  });
}

function signCloudinaryParams(
  params: Record<string, string>,
  apiSecret: string
): string {
  const sorted = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return crypto
    .createHash("sha1")
    .update(sorted + apiSecret)
    .digest("hex");
}

// ============================================================================
// UPLOAD (Private S3 Objects + CloudFront OAC Preferred; Cloudinary Fallback)
// ============================================================================

export async function uploadMediaToCloud(params: {
  buffer: Buffer;
  declaredMimeType?: string | null;
  originalFilename?: string | null;
  folder?: string | null;
}): Promise<UploadedImageResult> {
  const validated = validateImageUploadBuffer({
    buffer: params.buffer,
    declaredMimeType: params.declaredMimeType,
    originalFilename: params.originalFilename,
  });
  const folder = normalizeMediaFolder(params.folder);

  // 1. Amazon S3 (Primary on AWS EC2; private object delivered via CloudFront OAC)
  const s3Cfg = getS3Config();
  if (s3Cfg) {
    const key = validateSafeStorageKey(
      `${s3Cfg.keyPrefix}/${folder}/${crypto.randomUUID()}.${validated.extension}`
    );
    const client = buildS3Client(s3Cfg);

    try {
      await client.send(
        new PutObjectCommand({
          Bucket: s3Cfg.bucket,
          Key: key,
          Body: params.buffer,
          ContentType: validated.mimeType,
          CacheControl: "public, max-age=31536000, immutable",
          // No public-read ACL — keep S3 objects private for CloudFront OAC delivery
        })
      );
    } catch {
      throw new AppError(
        "Amazon S3 upload failed. Verify bucket permissions and IAM role/credentials.",
        502,
        "STORAGE_UPLOAD_FAILED"
      );
    }

    const baseUrl =
      s3Cfg.publicBaseUrl ??
      `https://${s3Cfg.bucket}.s3.${s3Cfg.region}.amazonaws.com`;

    return {
      url: `${baseUrl}/${key}`,
      storageKey: key,
      provider: "s3",
      folder,
      mimeType: validated.mimeType,
      fileSizeBytes: validated.fileSizeBytes,
    };
  }

  // 2. Cloudinary (Preserved compatibility fallback)
  const cloudCfg = getCloudinaryConfig();
  if (cloudCfg) {
    const targetFolder = `${cloudCfg.baseFolder}/${folder}`;
    const timestamp = String(Math.floor(Date.now() / 1000));
    const publicId = `rr_${crypto.randomUUID()}`;
    const signature = signCloudinaryParams(
      { folder: targetFolder, public_id: publicId, timestamp },
      cloudCfg.apiSecret
    );

    const form = new FormData();
    const blob = new Blob([new Uint8Array(params.buffer)], {
      type: validated.mimeType,
    });
    form.append("file", blob, `${publicId}.${validated.extension}`);
    form.append("api_key", cloudCfg.apiKey);
    form.append("timestamp", timestamp);
    form.append("folder", targetFolder);
    form.append("public_id", publicId);
    form.append("signature", signature);

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      cloudCfg.cloudName
    )}/image/upload`;

    const response = await fetch(endpoint, { method: "POST", body: form });
    if (!response.ok) {
      throw new AppError(
        "Cloud image upload failed. Please try again.",
        502,
        "STORAGE_UPLOAD_FAILED"
      );
    }

    const payload = (await response.json()) as {
      secure_url?: string;
      public_id?: string;
      bytes?: number;
    };

    if (!payload.secure_url || !payload.public_id) {
      throw new AppError(
        "Unexpected response from cloud image storage.",
        502,
        "STORAGE_UPLOAD_FAILED"
      );
    }

    return {
      url: payload.secure_url,
      storageKey: payload.public_id,
      provider: "cloudinary",
      folder,
      mimeType: validated.mimeType,
      fileSizeBytes: payload.bytes ?? validated.fileSizeBytes,
    };
  }

  throw new AppError(
    "Persistent image storage is not configured. Configure Amazon S3 (AWS_REGION, AWS_S3_BUCKET, and IAM Role or AWS credentials) or Cloudinary in .env to enable file uploads.",
    503,
    "STORAGE_NOT_CONFIGURED"
  );
}

/**
 * Backward-compatible alias used by Phase 6 Product Image Management.
 */
export async function uploadProductImageToCloud(params: {
  buffer: Buffer;
  declaredMimeType?: string | null;
  originalFilename?: string | null;
}): Promise<UploadedImageResult> {
  return uploadMediaToCloud({ ...params, folder: "products" });
}

// ============================================================================
// SAFE OBJECT DELETION (Only called after DB reference checks pass)
// ============================================================================

export async function deleteCloudImageByKey(
  storageKey: string,
  providerHint?: "s3" | "cloudinary" | string
): Promise<void> {
  if (!storageKey) return;
  const safeKey = validateSafeStorageKey(storageKey);

  const s3Cfg = getS3Config();
  if (s3Cfg && (!providerHint || providerHint === "s3")) {
    const client = buildS3Client(s3Cfg);
    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: s3Cfg.bucket,
          Key: safeKey,
        })
      );
    } catch {
      console.error("[S3_DELETE_ERROR]", safeKey);
    }
    return;
  }

  const cloudCfg = getCloudinaryConfig();
  if (cloudCfg && (!providerHint || providerHint === "cloudinary")) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = signCloudinaryParams(
      { public_id: safeKey, timestamp },
      cloudCfg.apiSecret
    );

    const form = new FormData();
    form.append("public_id", safeKey);
    form.append("api_key", cloudCfg.apiKey);
    form.append("timestamp", timestamp);
    form.append("signature", signature);

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      cloudCfg.cloudName
    )}/image/destroy`;

    const res = await fetch(endpoint, { method: "POST", body: form });
    if (!res.ok) {
      console.error("[CLOUDINARY_DELETE_ERROR]", res.status);
    }
  }
}
