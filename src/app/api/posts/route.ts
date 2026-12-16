// Creates authenticated posts and serves cursor-paginated profile post lists.
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginMutation } from "@/lib/request-security";
import { publicProfileColumns } from "@/lib/profile-schema";
import {
  deletePostImage,
  uploadPostImage,
} from "@/lib/cloudinary/server";
import { MAX_AVATAR_BYTES } from "@/lib/avatar-constants";
import { validatePostImage } from "@/lib/avatar-validation";
import { fetchPostPage, decodePostCursor } from "@/lib/posts/server";
import {
  MAX_POST_PAGE_SIZE,
  POST_PAGE_SIZE,
  postTextSchema,
  type PostWithAuthor,
} from "@/lib/posts/contracts";

export const runtime = "nodejs";

const uuidSchema = z.string().uuid();
const postColumns = "id, user_id, content, image_url, created_at";

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

/**
 * Verifies the request session and rejects mutations from other origins.
 */
async function authenticatedUser(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return { response: privateJson({ error: "Request origin is not allowed." }, 403) };
  }
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    return { response: privateJson({ error: "Authentication is required." }, 401) };
  }
  return { supabase, user };
}

/**
 * Authenticates a profile-post request and returns its stable cursor page.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return privateJson({ error: "Authentication is required." }, 401);
  }

  const params = request.nextUrl.searchParams;
  const authorId = params.get("authorId");
  if (!authorId || !uuidSchema.safeParse(authorId).success) {
    return privateJson({ error: "A valid profile is required." }, 400);
  }

  if (params.get("countOnly") === "true") {
    const { count, error } = await supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", authorId);
    if (error || count === null) {
      return privateJson({ error: "Unable to load the post count." }, 500);
    }
    return privateJson({ count });
  }

  const limitValue = params.get("limit");
  const limit = limitValue === null ? POST_PAGE_SIZE : Number(limitValue);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_POST_PAGE_SIZE) {
    return privateJson({ error: "Post page size must be between 1 and 20." }, 400);
  }

  let cursor;
  try {
    cursor = decodePostCursor(params.get("cursor"));
  } catch {
    return privateJson({ error: "The post cursor is invalid." }, 400);
  }

  try {
    const page = await fetchPostPage(supabase, user.id, {
      authorId,
      cursor,
      limit,
    });
    return privateJson(page);
  } catch {
    return privateJson({ error: "Unable to load posts. Please try again." }, 500);
  }
}

/**
 * Validates an optional image, inserts a post as the verified user, and cleans up
 * uploaded media if the database definitively did not create its post.
 */
export async function POST(request: NextRequest) {
  const auth = await authenticatedUser(request);
  if ("response" in auth) return auth.response;

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_AVATAR_BYTES + 64_000) {
    return privateJson({ error: "Choose an image smaller than 3 MB." }, 413);
  }

  let entries: Array<{ key: string; value: FormDataEntryValue }>;
  try {
    const formData = await request.formData();
    entries = [];
    formData.forEach((value, key) => entries.push({ key, value }));
  } catch {
    return privateJson({ error: "The post submission could not be read." }, 400);
  }

  const contentEntry = entries.find((entry) => entry.key === "content")?.value;
  const imageEntries = entries.filter((entry) => entry.key === "image");
  if (
    entries.some((entry) => entry.key !== "content" && entry.key !== "image") ||
    typeof contentEntry !== "string" ||
    imageEntries.length > 1 ||
    (imageEntries.length === 1 && !(imageEntries[0].value instanceof File))
  ) {
    return privateJson({ error: "The post submission is invalid." }, 400);
  }

  const parsedContent = postTextSchema.safeParse(contentEntry);
  if (!parsedContent.success) {
    return privateJson(
      { error: "Posts must be 280 characters or fewer." },
      400,
    );
  }
  const imageFile =
    imageEntries[0]?.value instanceof File ? imageEntries[0].value : null;
  if (!parsedContent.data.trim() && !imageFile) {
    return privateJson({ error: "Write something or attach an image." }, 400);
  }

  let imageBytes: Buffer | null = null;
  if (imageFile) {
    try {
      imageBytes = await validatePostImage(imageFile);
    } catch (error) {
      return privateJson(
        {
          error:
            error instanceof Error
              ? error.message
              : "The selected image is invalid.",
        },
        400,
      );
    }
  }

  const { data: author, error: authorError } = await auth.supabase
    .from("profiles")
    .select(publicProfileColumns)
    .eq("id", auth.user.id)
    .maybeSingle();
  if (authorError) {
    return privateJson({ error: "Unable to load your profile." }, 500);
  }
  if (!author) {
    return privateJson({ error: "Your profile could not be found." }, 404);
  }

  let uploaded: Awaited<ReturnType<typeof uploadPostImage>> | null = null;
  if (imageBytes) {
    try {
      uploaded = await uploadPostImage(auth.user.id, imageBytes);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.startsWith("Cloudinary image operations are unavailable.")
      ) {
        return privateJson({ error: error.message }, 503);
      }
      console.error("Cloudinary post image upload failed.");
      return privateJson({ error: "Image upload failed. Your draft is still available." }, 502);
    }
  }

  const insertResult = await auth.supabase
    .from("posts")
    .insert({
      user_id: auth.user.id,
      content: parsedContent.data,
      image_url: uploaded?.secure_url ?? null,
      image_public_id: uploaded?.public_id ?? null,
    })
    .select(postColumns)
    .maybeSingle();

  let created = insertResult.data;
  if (insertResult.error) {
    if (uploaded) {
      const { data: verified, error: verifyError } = await auth.supabase
        .from("posts")
        .select(postColumns)
        .eq("user_id", auth.user.id)
        .eq("image_public_id", uploaded.public_id)
        .maybeSingle();

      if (verified) {
        created = verified;
      } else if (verifyError) {
        console.warn("Post insertion outcome is unknown; uploaded image cleanup was skipped.");
        return privateJson(
          { error: "We couldn't confirm whether the post was published. Check your profile before retrying." },
          503,
        );
      } else {
        try {
          const removed = await deletePostImage(auth.user.id, uploaded.public_id);
          if (!removed) console.warn("Unreferenced post image cleanup was not confirmed.");
        } catch {
          console.warn("Unreferenced post image cleanup failed after insertion.");
        }
        return privateJson({ error: "Unable to publish your post. Your draft is still available." }, 500);
      }
    } else {
      console.error("Text-only post insertion failed.");
      return privateJson({ error: "Unable to publish your post. Your draft is still available." }, 500);
    }
  }

  if (!created) {
    return privateJson({ error: "The post could not be created." }, 500);
  }

  const result: PostWithAuthor = {
    id: created.id,
    user_id: created.user_id,
    content: created.content,
    image_url: created.image_url,
    created_at: created.created_at,
    engagement: {
      likeCount: 0,
      replyCount: 0,
      isLikedByViewer: false,
    },
    author: {
      id: author.id,
      username: author.username,
      display_name: author.display_name,
      avatar_url: author.avatar_url,
    },
    isOwner: true,
  };
  return privateJson({ post: result }, 201);
}
