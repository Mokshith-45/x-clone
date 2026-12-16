// Defines the public profile shape and validation shared by client and server.
import { z } from "zod";

export const profileColumns =
  "id, username, display_name, bio, avatar_url, avatar_public_id, created_at, updated_at";
export const publicProfileColumns =
  "id, username, display_name, bio, avatar_url, created_at";

export const publicProfileRowSchema = z.object({
  id: z.string().uuid(),
  username: z.string(),
  display_name: z.string(),
  bio: z.string().nullable(),
  avatar_url: z.string().nullable(),
  created_at: z.string(),
});

/**
 * Validates editable profile fields and normalizes usernames before persistence.
 */
export const profileEditSchema = z
  .object({
    display_name: z.string().trim().min(1, "Display name is required.").max(50),
    username: z
      .string()
      .trim()
      .transform((value) => value.toLowerCase())
      .pipe(
        z
          .string()
          .min(3, "Username must be at least 3 characters.")
          .max(20, "Username must be 20 characters or fewer.")
          .regex(
            /^[a-z0-9_]+$/,
            "Use only letters, numbers, and underscores.",
          ),
      ),
    bio: z.string().max(160, "Bio must be 160 characters or fewer."),
  })
  .strict();

export type ProfileEditInput = z.infer<typeof profileEditSchema>;

export const followRequestSchema = z
  .object({ followingId: z.string().uuid() })
  .strict();
