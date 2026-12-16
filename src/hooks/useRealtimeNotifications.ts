"use client";

// Maintains one authenticated, user-filtered notification channel per app session.
import { useEffect } from "react";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { notificationRowSchema } from "@/lib/notifications/contracts";
import { notificationKeys } from "@/hooks/useNotifications";
import { createClient } from "@/lib/supabase/client";

const updatedRecipientSchema = z.object({ recipient_id: z.string().uuid() });

/**
 * Invalidates authoritative notification queries after inserts, updates, or reconnects.
 */
export function useRealtimeNotifications() {
  const { user, status } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  useEffect(() => {
    if (status !== "authenticated" || !userId) return;

    const supabase = createClient();
    let active = true;
    let warnedUnavailable = false;
    const reconcile = () => {
      if (!active) return;
      void Promise.all([
        queryClient.invalidateQueries({
          queryKey: notificationKeys.list(userId),
        }),
        queryClient.invalidateQueries({
          queryKey: notificationKeys.unreadCount(userId),
        }),
      ]);
    };
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${userId}`,
        },
        (payload) => {
          const parsed = notificationRowSchema.safeParse(payload.new);
          if (!active || !parsed.success || parsed.data.recipient_id !== userId) {
            return;
          }
          reconcile();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${userId}`,
        },
        (payload) => {
          const parsed = updatedRecipientSchema.safeParse(payload.new);
          if (!active || !parsed.success || parsed.data.recipient_id !== userId) {
            return;
          }
          reconcile();
        },
      )
      .subscribe((subscriptionStatus, error) => {
        if (!active) return;
        if (subscriptionStatus === "SUBSCRIBED") {
          warnedUnavailable = false;
          reconcile();
        } else if (
          subscriptionStatus === "CHANNEL_ERROR" ||
          subscriptionStatus === "TIMED_OUT" ||
          subscriptionStatus === "CLOSED"
        ) {
          reconcile();
          if (warnedUnavailable) return;
          warnedUnavailable = true;
          console.warn(
            "Notification Realtime is unavailable; notification queries will refresh on focus and reconnect.",
            {
              status: subscriptionStatus,
              message:
                error?.message ?? "The connection closed without error details.",
            },
          );
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, status, userId]);
}
