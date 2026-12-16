// Authenticates avatar changes and coordinates safe Cloudinary/Postgres cleanup.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { deleteAvatar, isOwnedAvatarPublicId, uploadAvatar } from "@/lib/cloudinary/server";
import { MAX_AVATAR_BYTES } from "@/lib/avatar-constants";
import { validateAvatarImage } from "@/lib/avatar-validation";
import { isSameOriginMutation } from "@/lib/request-security";
import { profileColumns, publicProfileColumns } from "@/lib/profile-schema";
import type { PublicProfileRow } from "@/types/database.types";

export const runtime = "nodejs";

type AvatarResponse = {
  profile: PublicProfileRow;
  warning: string | null;
};

/**
 * Requires a same-origin mutation and returns a server-verified Supabase user.
 */
async function getAuthenticatedUser(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return { response: NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 }) };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { response: NextResponse.json({ error: "Authentication is required." }, { status: 401 }) };
  }
  return { supabase, user };
}

/**
 * Removes only a namespaced prior asset and returns a sanitized cleanup warning.
 */
async function cleanupAvatar(userId: string, publicId: string | null): Promise<string | null> {
  if (!publicId) return null;
  if (!isOwnedAvatarPublicId(userId, publicId)) {
    console.warn("Avatar cleanup skipped because the stored asset is outside the user's avatar namespace.");
    return "The profile was saved, but an older image could not be safely removed.";
  }
  try {
    const deleted = await deleteAvatar(userId, publicId);
    if (!deleted) {
      console.warn("Avatar cleanup was not confirmed by Cloudinary.");
      return "The profile was saved, but an older image could not be removed.";
    }
    return null;
  } catch {
    console.warn("Avatar cleanup failed after the profile was saved.");
    return "The profile was saved, but an older image could not be removed.";
  }
}

/**
 * Validates one image, uploads it, conditionally updates the profile, then cleans up.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedUser(request);
  if ("response" in auth) return auth.response;

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_AVATAR_BYTES + 64_000) {
    return NextResponse.json({ error: "Choose an image smaller than 3 MB." }, { status: 413 });
  }

  let entries: Array<{ key: string; value: FormDataEntryValue }>;
  try {
    const formData = await request.formData();
    entries = [];
    formData.forEach((value, key) => entries.push({ key, value }));
  } catch {
    return NextResponse.json({ error: "The image upload could not be read." }, { status: 400 });
  }

  const imageEntry = entries[0]?.value;
  if (
    entries.length !== 1 ||
    entries[0].key !== "file" ||
    !(imageEntry instanceof File)
  ) {
    return NextResponse.json({ error: "Upload exactly one image file." }, { status: 400 });
  }

  let image: Buffer;
  try {
    image = await validateAvatarImage(imageEntry);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "The selected image is invalid." },
      { status: 400 },
    );
  }

  const { data: current, error: readError } = await auth.supabase
    .from("profiles")
    .select(profileColumns)
    .eq("id", auth.user.id)
    .maybeSingle();

  if (readError) {
    return NextResponse.json({ error: "Unable to load your current profile." }, { status: 500 });
  }
  if (!current) {
    return NextResponse.json({ error: "Your profile could not be found." }, { status: 404 });
  }

  let uploaded;
  try {
    uploaded = await uploadAvatar(auth.user.id, image);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Cloudinary image operations are unavailable.")) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Cloudinary avatar upload failed.");
    return NextResponse.json({ error: "Avatar upload failed. Please try again." }, { status: 502 });
  }

  let update = auth.supabase
    .from("profiles")
    .update({
      avatar_url: uploaded.secure_url,
      avatar_public_id: uploaded.public_id,
    })
    .eq("id", auth.user.id);
  update = current.avatar_public_id
    ? update.eq("avatar_public_id", current.avatar_public_id)
    : update.is("avatar_public_id", null);

  const { data: profile, error: updateError } = await update
    .select(publicProfileColumns)
    .maybeSingle();

  if (updateError || !profile) {
    try {
      await deleteAvatar(auth.user.id, uploaded.public_id);
    } catch {
      console.warn("New avatar cleanup failed after the profile update did not succeed.");
    }
    if (updateError) {
      return NextResponse.json({ error: "Unable to save the uploaded avatar." }, { status: 500 });
    }
    return NextResponse.json(
      { error: "Your avatar changed in another request. Reload your profile and try again." },
      { status: 409 },
    );
  }

  const warning = await cleanupAvatar(auth.user.id, current.avatar_public_id);
  const response: AvatarResponse = { profile, warning };
  return NextResponse.json(response);
}

/**
 * Clears avatar references first and deletes only the authenticated user's asset.
 */
export async function DELETE(request: NextRequest) {
  const auth = await getAuthenticatedUser(request);
  if ("response" in auth) return auth.response;

  const { data: current, error: readError } = await auth.supabase
    .from("profiles")
    .select(profileColumns)
    .eq("id", auth.user.id)
    .maybeSingle();

  if (readError) {
    return NextResponse.json({ error: "Unable to load your current profile." }, { status: 500 });
  }
  if (!current) {
    return NextResponse.json({ error: "Your profile could not be found." }, { status: 404 });
  }
  if (!current.avatar_url && !current.avatar_public_id) {
    const publicProfile: PublicProfileRow = {
      id: current.id,
      username: current.username,
      display_name: current.display_name,
      bio: current.bio,
      avatar_url: current.avatar_url,
      created_at: current.created_at,
    };
    return NextResponse.json({ profile: publicProfile, warning: null } satisfies AvatarResponse);
  }

  let update = auth.supabase
    .from("profiles")
    .update({ avatar_url: null, avatar_public_id: null })
    .eq("id", auth.user.id);
  update = current.avatar_public_id
    ? update.eq("avatar_public_id", current.avatar_public_id)
    : update.is("avatar_public_id", null);

  const { data: profile, error: updateError } = await update
    .select(publicProfileColumns)
    .maybeSingle();

  if (updateError) {
    return NextResponse.json({ error: "Unable to remove your avatar." }, { status: 500 });
  }
  if (!profile) {
    return NextResponse.json(
      { error: "Your avatar changed in another request. Reload your profile and try again." },
      { status: 409 },
    );
  }

  const warning = await cleanupAvatar(auth.user.id, current.avatar_public_id);
  const response: AvatarResponse = { profile, warning };
  return NextResponse.json(response);
}
