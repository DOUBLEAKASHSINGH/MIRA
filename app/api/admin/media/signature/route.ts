import crypto from "crypto";
import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { CATALOGUE_ROLES, requireApiAdmin } from "@/lib/auth/rbac";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireApiAdmin(CATALOGUE_ROLES);
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as {
    folder?: string;
    mimeType?: string;
    fileSizeBytes?: number;
  };

  if (body.mimeType && !ALLOWED_MIME.has(body.mimeType)) {
    return apiError(
      "UNSUPPORTED_FORMAT",
      "Only JPEG, PNG, and WEBP product photos are allowed.",
      400
    );
  }
  if (body.fileSizeBytes && body.fileSizeBytes > MAX_BYTES) {
    return apiError(
      "FILE_TOO_LARGE",
      "Maximum product image file size is 5MB.",
      400
    );
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return apiError(
      "CLOUDINARY_NOT_CONFIGURED",
      "Cloudinary API credentials are not configured in .env. You can still attach image URLs directly.",
      503
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = body.folder || "mira/products";
  const stringToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto
    .createHash("sha1")
    .update(stringToSign)
    .digest("hex");

  return apiSuccess({
    timestamp,
    signature,
    apiKey,
    cloudName,
    folder,
  });
}
