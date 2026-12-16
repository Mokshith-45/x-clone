"use client";

// Coordinates one accessible, themed confirmation dialog for the whole app.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export type ConfirmationOptions = {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "destructive";
  onConfirm?: () => void | Promise<void>;
};

type ConfirmationRequest = ConfirmationOptions & {
  id: number;
  resolve: (confirmed: boolean) => void;
};

type ConfirmationContextValue = {
  confirm: (options: ConfirmationOptions) => Promise<boolean>;
};

const ConfirmationContext = createContext<ConfirmationContextValue | null>(null);

/**
 * Renders a shared modal and safely resolves queued confirmation requests.
 */
export function ConfirmationProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<ConfirmationRequest[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const nextId = useRef(0);
  const pendingRef = useRef(false);
  const queueRef = useRef(queue);
  queueRef.current = queue;

  const confirm = useCallback((options: ConfirmationOptions) => {
    return new Promise<boolean>((resolve) => {
      const request: ConfirmationRequest = {
        ...options,
        id: ++nextId.current,
        resolve,
      };
      setQueue((current) => [...current, request]);
    });
  }, []);

  const finish = useCallback((confirmed: boolean) => {
    const request = queueRef.current[0];
    if (!request) return;
    request.resolve(confirmed);
    setQueue((current) => current.filter((entry) => entry.id !== request.id));
    pendingRef.current = false;
    setPending(false);
    setError("");
  }, []);

  const active = queue[0];

  async function accept() {
    if (!active || pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError("");
    try {
      await active.onConfirm?.();
      finish(true);
    } catch {
      setError("We couldn't complete this action. Please try again.");
      pendingRef.current = false;
      setPending(false);
    }
  }

  function cancel() {
    if (!pendingRef.current) finish(false);
  }

  useEffect(
    () => () => {
      queueRef.current.forEach((request) => request.resolve(false));
    },
    [],
  );

  return (
    <ConfirmationContext.Provider value={{ confirm }}>
      {children}
      <AlertDialog
        open={Boolean(active)}
        onOpenChange={(open) => {
          if (!open) cancel();
        }}
      >
        <AlertDialogContent>
          {active && (
            <div className="space-y-4 p-6">
            <div className="flex items-start gap-3">
              {active.variant === "destructive" && (
                <AlertTriangle
                  aria-hidden="true"
                  className="mt-1 size-5 shrink-0 text-red-500"
                />
              )}
              <div className="min-w-0 flex-1">
                <AlertDialogTitle>
                  {active.title}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {active.description}
                </AlertDialogDescription>
              </div>
              <button
                type="button"
                aria-label="Close confirmation"
                disabled={pending}
                onClick={cancel}
                className="rounded-full p-1 text-muted hover:bg-surface disabled:opacity-50"
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>
            {error && (
              <p role="alert" className="text-sm text-red-500">
                {error}
              </p>
            )}
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant={active.variant === "destructive" ? "destructive" : "solid"}
                disabled={pending}
                onClick={() => void accept()}
                className="w-full py-3"
              >
                {pending ? "Please wait…" : active.confirmLabel ?? "Confirm"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={cancel}
                className="w-full py-3"
              >
                {active.cancelLabel ?? "Cancel"}
              </Button>
            </div>
          </div>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmationContext.Provider>
  );
}

/**
 * Returns the promise-based confirmation function from the app provider.
 */
export function useConfirmation(): ConfirmationContextValue {
  const context = useContext(ConfirmationContext);
  if (!context) {
    throw new Error("useConfirmation must be used within a ConfirmationProvider.");
  }
  return context;
}
