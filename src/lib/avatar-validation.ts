// Validates and re-encodes supported avatar and post images before Cloudinary.
import sharp from "sharp";
import { MAX_AVATAR_BYTES } from "@/lib/avatar-constants";
const allowedFormats = new Set(["jpeg", "png", "webp"]);

/**
 * Decodes an allowed image and returns a safe, size-limited WebP avatar buffer.
 */
export async function validateAvatarImage(file: File): Promise<Buffer> {
  const input = await readSupportedImage(file);
  return sharp(input)
    .rotate()
    .resize(400, 400, { fit: "cover", position: "attention" })
    .webp({ quality: 88 })
    .toBuffer();
}

/**
 * Re-encodes an allowed post image without cropping its original aspect ratio.
 */
export async function validatePostImage(file: File): Promise<Buffer> {
  const input = await readSupportedImage(file);
  return sharp(input)
    .rotate()
    .resize(2400, 2400, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 88 })
    .toBuffer();
}

/**
 * Checks file size and decoded image format instead of trusting browser metadata.
 */
async function readSupportedImage(file: File): Promise<Buffer> {
  if (file.size < 1 || file.size > MAX_AVATAR_BYTES) {
    throw new Error("Choose an image smaller than 3 MB.");
  }

  const input = Buffer.from(await file.arrayBuffer());
  const image = sharp(input, {
    failOn: "error",
    limitInputPixels: 40_000_000,
  });
  const metadata = await image.metadata();

  if (!metadata.format || !allowedFormats.has(metadata.format)) {
    throw new Error("Choose a valid JPEG, PNG, or WebP image.");
  }
  if (!metadata.width || !metadata.height) {
    throw new Error("The selected image could not be decoded.");
  }
  return input;
}
