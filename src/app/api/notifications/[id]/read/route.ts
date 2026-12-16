// Marks only the authenticated recipient's selected notification as read.
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginMutation } from "@/lib/request-security";

const uuidSchema = z.string().uuid();

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

/**
 * Restricts the update to is_read, notification ID, and the verified recipient.
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSameOriginMutation(request)) {
    return privateJson({ error: "Request origin is not allowed." }, 403);
  }
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return privateJson({ error: "This notification address is invalid." }, 400);
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return privateJson({ error: "Authentication is required." }, 401);
  }

  const { data: updated, error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id)
    .eq("recipient_id", user.id)
    .eq("is_read", false)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("Notification read update failed.", {
      code: error.code,
      message: error.message,
    });
    return privateJson({ error: "Unable to mark this notification as read." }, 500);
  }
  if (updated) return privateJson({ id, isRead: true, changed: true });

  const { data: existing, error: verifyError } = await supabase
    .from("notifications")
    .select("id, is_read")
    .eq("id", id)
    .eq("recipient_id", user.id)
    .maybeSingle();
  if (verifyError) {
    return privateJson({ error: "The notification state could not be confirmed." }, 503);
  }
  if (!existing) return privateJson({ error: "This notification could not be found." }, 404);
  return privateJson({ id, isRead: existing.is_read, changed: false });
}
