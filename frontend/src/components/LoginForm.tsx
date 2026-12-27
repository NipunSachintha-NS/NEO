"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authenticate } from "@/lib/auth";

const inputClass =
  "w-full rounded-md bg-white px-2.5 py-2 text-sm text-black placeholder:text-neutral-500 outline-none focus:ring-2 focus:ring-brand";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await authenticate("login", { email, password });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-lg">
      <div className="space-y-6">
        <input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className={inputClass}
        />
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className={inputClass}
        />
      </div>

      <div className="mt-5 text-right">
        <Link href="/forgot-password" className="text-sm text-brand underline">
          Forgot your password?
        </Link>
      </div>

      {error && (
        <p role="alert" className="mt-5 text-center text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="mt-14 flex justify-center">
        <button
          type="submit"
          disabled={submitting}
          className="w-72 rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#4f8f5a] to-[#1c1c1c] py-2.5 text-lg text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Signing in..." : "Sign In"}
        </button>
      </div>
    </form>
  );
}
