"use client";
// Mounts one query cache, auth session, toast layer, and confirmation dialog.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { AuthProvider } from "@/contexts/auth-context";
import { ConfirmationProvider } from "@/contexts/confirmation-context";
import { ToastProvider } from "@/contexts/toast-context";
import { shouldRetryQuery } from "@/lib/query-retry";
/**
 * Shares cache and application feedback providers across all route segments.
 */
export default function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: Infinity, retry: shouldRetryQuery },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <ConfirmationProvider>
          <AuthProvider>{children}</AuthProvider>
        </ConfirmationProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
