import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { MAX_AVATAR_BYTES } from "@/lib/avatar-constants";
import { validateAvatarImage } from "@/lib/avatar-validation";

/**
 * Creates a small valid PNG fixture for the image validation tests.
 */
async function createPngFile(): Promise<File> {
  const buffer = await sharp({
    create: {
      width: 2,
      height: 2,
      channels: 3,
      background: { r: 24, g: 156, b: 240 },
    },
  })
    .png()
    .toBuffer();
  return new File([new Uint8Array(buffer)], "avatar.png", {
    type: "image/png",
  });
}

describe("validateAvatarImage", () => {
  it("decodes a supported image and returns a normalized WebP avatar", async () => {
    const result = await validateAvatarImage(await createPngFile());
    const metadata = await sharp(result).metadata();

    expect(metadata.format).toBe("webp");
    expect(metadata.width).toBe(400);
    expect(metadata.height).toBe(400);
  });

  it("rejects images larger than the server-side size limit", async () => {
    const file = new File(
      [new Uint8Array(MAX_AVATAR_BYTES + 1)],
      "oversized.png",
      { type: "image/png" },
    );

    await expect(validateAvatarImage(file)).rejects.toThrow(
      "Choose an image smaller than 3 MB.",
    );
  });

  it("rejects unsupported image formats even when the file is below the limit", async () => {
    const file = new File(
      [
        '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>',
      ],
      "avatar.svg",
      { type: "image/svg+xml" },
    );

    await expect(validateAvatarImage(file)).rejects.toThrow(
      "Choose a valid JPEG, PNG, or WebP image.",
    );
  });
});
