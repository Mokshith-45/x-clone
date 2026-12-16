"use client";

import { z } from "zod";
import { Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/contexts/auth-context";
import { createClient } from "@/lib/supabase/client";
import InlineNotice from "@/components/ui/InlineNotice";

const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const signUpSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, "Enter your display name.")
      .max(50, "Display name must be 50 characters or fewer."),
    email: z.string().trim().email("Enter a valid email address."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z
      .string()
      .min(8, "Password must be at least 8 characters."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

const fieldClass =
  "w-full rounded border border-line bg-bg p-3 text-text placeholder:text-muted";
const buttonClass =
  "rounded-full bg-text p-3 font-bold text-bg disabled:cursor-not-allowed disabled:opacity-50";

type ConfirmationState = "pending" | "failed" | "unconfirmed";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function authErrorMessage(error: unknown, fallback: string): string {
  const code =
    isRecord(error) && typeof error.code === "string" ? error.code : "";
  const name =
    isRecord(error) && typeof error.name === "string" ? error.name : "";
  const status =
    isRecord(error) && typeof error.status === "number" ? error.status : 0;

  if (code === "email_not_confirmed") {
    return "Confirm your email before signing in. You can resend the confirmation email below.";
  }
  if (status === 429 || code === "over_email_send_rate_limit") {
    return "Too many requests. Wait a little while before trying again.";
  }
  if (error instanceof TypeError || name === "AuthRetryableFetchError") {
    return "Unable to reach Supabase. Check your connection and try again.";
  }
  return fallback;
}

// Handles Supabase sign-in, signup confirmation, and confirmation-email resends.
export default function AuthForm() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [mode, setMode] = useState<"sign-in" | "sign-up" | "confirmation">(
    "sign-in",
  );
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [resendError, setResendError] = useState("");
  const [resendNotice, setResendNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmationState, setConfirmationState] =
    useState<ConfirmationState>("pending");
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "confirmation") {
      setMode("confirmation");
      setConfirmationState("failed");
    }
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(
      () => setResendCooldown((seconds) => seconds - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const callbackUrl = () => `${window.location.origin}/auth/confirm`;

  const finishSignIn = async () => {
    const user = await refreshUser();
    if (!user) {
      setFormError(
        "Supabase did not establish a session. Confirm your email and try signing in again.",
      );
      return;
    }
    router.replace("/home");
    router.refresh();
  };

  const submitSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setFormError("");
    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check your sign-in details.");
      return;
    }

    setPending(true);
    try {
      const { error } = await createClient().auth.signInWithPassword(parsed.data);
      if (error) {
        if (error.code === "email_not_confirmed") {
          setConfirmationState("unconfirmed");
          setMode("confirmation");
          return;
        }
        setFormError(
          authErrorMessage(error, "Email or password is incorrect. Try again."),
        );
        return;
      }
      await finishSignIn();
    } catch (error) {
      setFormError(
        authErrorMessage(error, "Unable to sign in right now. Try again."),
      );
    } finally {
      setPending(false);
    }
  };

  const submitSignUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setFormError("");
    const parsed = signUpSchema.safeParse({
      displayName,
      email,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check your signup details.");
      return;
    }

    setPending(true);
    try {
      const { data, error } = await createClient().auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: { display_name: parsed.data.displayName },
          emailRedirectTo: callbackUrl(),
        },
      });

      if (error) {
        setFormError(
          authErrorMessage(error, "Unable to create your account. Try again."),
        );
        return;
      }

      if (!data.user || data.user.identities?.length === 0) {
        setFormError(
          "Supabase couldn't create a new account for this request. Try signing in or use another email address.",
        );
        return;
      }

      setEmail(parsed.data.email);
      if (data.session) {
        await finishSignIn();
        return;
      }

      setConfirmationState("pending");
      setMode("confirmation");
    } catch (error) {
      setFormError(
        authErrorMessage(error, "Unable to create your account. Try again."),
      );
    } finally {
      setPending(false);
    }
  };

  const resendConfirmation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setResendError("");
    setResendNotice("");
    const parsed = z.string().trim().email("Enter a valid email address.").safeParse(email);
    if (!parsed.success) {
      setResendError(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }

    setPending(true);
    setEmail(parsed.data);
    setResendCooldown(60);
    try {
      const { error } = await createClient().auth.resend({
        type: "signup",
        email: parsed.data,
        options: { emailRedirectTo: callbackUrl() },
      });
      if (error) {
        setResendError(
          authErrorMessage(error, "Supabase could not resend the email. Try again later."),
        );
        return;
      }
      setResendNotice(
        "Supabase accepted the resend request. Check your inbox and spam folder.",
      );
    } catch (error) {
      setResendError(
        authErrorMessage(error, "Unable to resend the email. Check your connection."),
      );
    } finally {
      setPending(false);
    }
  };

  if (mode === "confirmation") {
    const confirmationTitle =
      confirmationState === "failed"
        ? "We couldn't verify this link"
        : confirmationState === "unconfirmed"
          ? "Your email isn't confirmed yet"
          : "Check your email";
    const confirmationMessage =
      confirmationState === "failed"
        ? "This link may have expired or already been used. Try signing in with your registered email; if sign-in succeeds, your email is confirmed. If it is still unconfirmed, we'll tell you and let you resend the link."
        : confirmationState === "unconfirmed"
          ? "This account's email address has not been confirmed yet. Check your inbox for the confirmation link or request a new one below."
          : "Email confirmation is required before you can sign in. Check your inbox and follow the confirmation link. If it has not arrived, request a resend below.";

    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
        <div className="flex size-14 items-center justify-center rounded-full bg-surface text-brand">
          <Mail aria-hidden="true" className="size-7" />
        </div>
        <h1 className="text-3xl font-extrabold">{confirmationTitle}</h1>
        <InlineNotice
          tone={confirmationState === "failed" ? "error" : "info"}
          message={confirmationMessage}
        />
        {email && confirmationState !== "failed" && (
          <p className="break-all font-semibold">{email}</p>
        )}
        <form onSubmit={resendConfirmation} className="flex flex-col gap-3">
          {confirmationState === "failed" && (
            <label htmlFor="resend-email" className="font-semibold">
              Email address
            </label>
          )}
          {confirmationState === "failed" && (
            <input
              id="resend-email"
              className={fieldClass}
              type="email"
              autoComplete="email"
              required
              disabled={pending}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          )}
          <button
            className={buttonClass}
            disabled={pending || resendCooldown > 0}
          >
            {pending
              ? "Sending…"
              : resendCooldown > 0
                ? `Resend available in ${resendCooldown}s`
                : "Resend confirmation email"}
          </button>
        </form>
        {resendError && (
          <InlineNotice
            tone="error"
            title="Couldn't send the email"
            message={resendError}
          />
        )}
        {resendNotice && (
          <InlineNotice
            tone="success"
            title="Request sent"
            message={resendNotice}
          />
        )}
        <p className="text-sm text-muted">
          Check your spam folder if the message is not in your inbox. You can use
          any email provider.
        </p>
        <a
          href="https://mail.google.com/"
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-line p-3 text-center font-bold"
        >
          Open Gmail
        </a>
        <button
          onClick={() => {
            setMode("sign-in");
            setConfirmationState("pending");
            setFormError("");
            setResendError("");
            setResendNotice("");
          }}
          className="text-brand"
        >
          Back to sign in
        </button>
      </main>
    );
  }

  const isSignUp = mode === "sign-up";
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <div className="text-5xl font-black">𝕏</div>
      <h1 className="text-3xl font-extrabold">
        {isSignUp ? "Create your account" : "Sign in to X"}
      </h1>
      <form
        className="flex flex-col gap-3"
        onSubmit={isSignUp ? submitSignUp : submitSignIn}
        noValidate
      >
        {isSignUp && (
          <input
            className={fieldClass}
            required
            maxLength={50}
            disabled={pending}
            autoComplete="name"
            placeholder="Display name"
            aria-label="Display name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        )}
        <input
          className={fieldClass}
          required
          disabled={pending}
          type="email"
          autoComplete="email"
          placeholder="Email address"
          aria-label="Email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <input
          className={fieldClass}
          required
          minLength={8}
          disabled={pending}
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          placeholder="Password"
          aria-label="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {isSignUp && (
          <input
            className={fieldClass}
            required
            minLength={8}
            disabled={pending}
            type="password"
            autoComplete="new-password"
            placeholder="Confirm password"
            aria-label="Confirm password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
        )}
        {formError && (
          <InlineNotice
            tone="error"
            title={isSignUp ? "Couldn't create your account" : "Couldn't sign in"}
            message={formError}
          />
        )}
        <button className={buttonClass} disabled={pending}>
          {pending ? "Please wait…" : isSignUp ? "Sign up" : "Sign in"}
        </button>
      </form>
      <p className="text-center text-sm text-muted">
        Forgot password? Password recovery is not available yet.
      </p>
      <button
        disabled={pending}
        onClick={() => {
          setMode(isSignUp ? "sign-in" : "sign-up");
          setFormError("");
          setPassword("");
          setConfirmPassword("");
        }}
        className="text-brand"
      >
        {isSignUp ? "I have an account" : "Create account"}
      </button>
    </main>
  );
}
