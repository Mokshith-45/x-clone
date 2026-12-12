"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
const field = "w-full rounded border border-line bg-bg p-3";
export default function Login() {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [signup, setSignup] = useState(false);
  const enter = () => {
    localStorage.setItem("x.session", "demo");
    router.push("/home");
  };
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <div className="text-5xl font-black">𝕏</div>
      <h1 className="text-3xl font-extrabold">
        {signup ? "Create your account" : "Sign in to X"}
      </h1>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          enter();
        }}
      >
        {signup && (
          <input
            className={field}
            required
            placeholder="Display name"
            aria-label="Display name"
          />
        )}
        <input
          className={field}
          required
          minLength={3}
          placeholder="Email or username"
          aria-label="Email or username"
        />
        <input
          className={field}
          required
          minLength={6}
          type="password"
          placeholder="Password"
          aria-label="Password"
        />
        <button className="rounded-full bg-text p-3 font-bold text-bg">
          {signup ? "Sign up" : "Sign in"}
        </button>
      </form>
      <button
        onClick={enter}
        className="rounded-full border border-line p-3 font-bold"
      >
        Continue with Demo Account
      </button>
      <div className="flex justify-between text-brand">
        <button
          onClick={() => setNote("Password reset arrives with the backend.")}
        >
          Forgot password?
        </button>
        <button onClick={() => setSignup(!signup)}>
          {signup ? "I have an account" : "Create account"}
        </button>
      </div>
      <p role="status" className="text-muted">
        {note}
      </p>
    </main>
  );
}
