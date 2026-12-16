// Keeps Cloudinary credentials and avatar/post image operations on the server.
import "server-only";
import { randomUUID } from "node:crypto";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";

const avatarRoot = "x-clone/avatars";
const postRoot = "x-clone/posts";

/**
 * Loads validated server-only Cloudinary credentials when an image operation runs.
 */
export function getCloudinaryClient() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary image operations are unavailable. Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
  return cloudinary;
}

/**
 * Confirms that a public ID is a generated avatar asset owned by this user.
 */
export function isOwnedAvatarPublicId(userId: string, publicId: string): boolean {
  return new RegExp(
    `^${avatarRoot}/${userId}/[0-9a-f-]{36}$`,
    "i",
  ).test(publicId);
}

/**
 * Confirms that a public ID belongs to an authenticated user's post namespace.
 */
export function isOwnedPostPublicId(userId: string, publicId: string): boolean {
  return new RegExp(
    `^${postRoot}/${userId}/[0-9a-f-]{36}$`,
    "i",
  ).test(publicId);
}

/**
 * Uploads validated post image bytes without cropping their aspect ratio.
 */
export function uploadPostImage(
  userId: string,
  bytes: Buffer,
): Promise<UploadApiResponse> {
  const client = getCloudinaryClient();
  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder: `${postRoot}/${userId}`,
        public_id: randomUUID(),
        resource_type: "image",
        overwrite: false,
        unique_filename: false,
        use_filename: false,
        quality: "auto",
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, result) => {
        if (error) reject(error);
        else if (!result) reject(new Error("Cloudinary returned no upload result."));
        else resolve(result);
      },
    );
    stream.end(bytes);
  });
}

/**
 * Uploads sanitized image bytes under an unguessable, user-scoped Cloudinary ID.
 */
export function uploadAvatar(
  userId: string,
  bytes: Buffer,
): Promise<UploadApiResponse> {
  const client = getCloudinaryClient();
  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder: `${avatarRoot}/${userId}`,
        public_id: randomUUID(),
        resource_type: "image",
        overwrite: false,
        unique_filename: false,
        use_filename: false,
        transformation: [
          {
            width: 400,
            height: 400,
            crop: "fill",
            gravity: "auto",
            quality: "auto",
            fetch_format: "auto",
          },
        ],
      },
      (error, result) => {
        if (error) reject(error);
        else if (!result) reject(new Error("Cloudinary returned no upload result."));
        else resolve(result);
      },
    );
    stream.end(bytes);
  });
}

/**
 * Deletes a Cloudinary asset only when its public ID belongs to the current user.
 */
export async function deleteAvatar(
  userId: string,
  publicId: string,
): Promise<boolean> {
  if (!isOwnedAvatarPublicId(userId, publicId)) return false;

  const result = await getCloudinaryClient().uploader.destroy(publicId, {
    invalidate: true,
    resource_type: "image",
  });
  return result.result === "ok" || result.result === "not found";
}

/**
 * Deletes a Cloudinary post image only within the authenticated user's namespace.
 */
export async function deletePostImage(
  userId: string,
  publicId: string,
): Promise<boolean> {
  if (!isOwnedPostPublicId(userId, publicId)) return false;

  const result = await getCloudinaryClient().uploader.destroy(publicId, {
    invalidate: true,
    resource_type: "image",
  });
  return result.result === "ok" || result.result === "not found";
}
