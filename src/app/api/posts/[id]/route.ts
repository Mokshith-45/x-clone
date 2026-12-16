// Retrieves and securely deletes an individual post and its owned Cloudinary image.
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginMutation } from "@/lib/request-security";
import { deletePostImage, isOwnedPostPublicId } from "@/lib/cloudinary/server";
import { fetchPostPage } from "@/lib/posts/server";

const uuidSchema = z.string().uuid();
const postColumns = "id, user_id, image_public_id";

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

/**
 * Authenticates the viewer and returns a real post with its public author profile.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return privateJson({ error: "This post address is invalid." }, 400);
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return privateJson({ error: "Authentication is required." }, 401);
  }

  try {
    const page = await fetchPostPage(supabase, user.id, {
      postId: id,
      cursor: null,
      limit: 1,
    });
    const post = page.posts[0];
    if (!post) return privateJson({ error: "This post could not be found." }, 404);
    return privateJson({ post });
  } catch {
    return privateJson({ error: "Unable to load this post." }, 500);
  }
}

/**
 * Deletes only the verified owner's post and then cleans its namespaced image.
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSameOriginMutation(request)) {
    return privateJson({ error: "Request origin is not allowed." }, 403);
  }
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return privateJson({ error: "This post address is invalid." }, 400);
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return privateJson({ error: "Authentication is required." }, 401);
  }

  const { data: post, error: readError } = await supabase
    .from("posts")
    .select("id, user_id, image_public_id")
    .eq("id", id)
    .maybeSingle();
  if (readError) return privateJson({ error: "Unable to load this post." }, 500);
  if (!post) return privateJson({ error: "This post could not be found." }, 404);
  if (post.user_id !== user.id) {
    return privateJson({ error: "You can only delete your own posts." }, 403);
  }

  const { data: deleted, error: deleteError } = await supabase
    .from("posts")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  let deletionConfirmed = Boolean(deleted);
  if (deleteError || !deleted) {
    const { data: remaining, error: verifyError } = await supabase
      .from("posts")
      .select("id")
      .eq("id", id)
      .maybeSingle();
    if (verifyError) {
      return privateJson({ error: "The deletion outcome could not be confirmed." }, 503);
    }
    if (remaining) {
      return privateJson({ error: "This post could not be deleted." }, 500);
    }
    deletionConfirmed = true;
  }
  if (!deletionConfirmed) {
    return privateJson({ error: "This post could not be deleted." }, 500);
  }

  let warning: string | null = null;
  if (post.image_public_id) {
    if (!isOwnedPostPublicId(user.id, post.image_public_id)) {
      console.warn("Post image cleanup skipped because its asset is outside the owner's namespace.");
      warning = "The post was deleted, but its image could not be safely removed.";
    } else {
      try {
        const removed = await deletePostImage(user.id, post.image_public_id);
        if (!removed) {
          console.warn("Post image cleanup was not confirmed by Cloudinary.");
          warning = "The post was deleted, but its image could not be removed.";
        }
      } catch {
        console.warn("Post image cleanup failed after the post was deleted.");
        warning = "The post was deleted, but its image could not be removed.";
      }
    }
  }

  return privateJson({ deleted: true, warning });
}
