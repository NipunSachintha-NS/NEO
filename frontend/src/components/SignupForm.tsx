"use client";

import { useState, type FormEvent } from "react";
import { authenticate } from "@/lib/auth";

const inputClass =
  "mt-1 w-full rounded-md bg-white px-2.5 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-brand";
const labelClass = "block text-sm text-neutral-500";

export default function SignupForm() {
  const [name, setName] = useState("");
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
      await authenticate("signup", { name, email, password });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-lg">
      <div className="space-y-4">
        <label className={labelClass}>
          Name
          <input
            type="text"
            name="name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Email
          <input
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Password
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            className={inputClass}
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-5 text-center text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="mt-10 flex justify-center">
        <button
          type="submit"
          disabled={submitting}
          className="w-72 rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#4f8f5a] to-[#1c1c1c] py-2.5 text-lg text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Signing up..." : "Sign Up"}
        </button>
      </div>
    </form>
  );
}
