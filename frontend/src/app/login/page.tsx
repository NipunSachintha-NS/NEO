import type { Metadata } from "next";
import Link from "next/link";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Login - NeoConvert",
};

function SocialButton({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex h-10 w-10 items-center justify-center transition-transform hover:scale-110"
    >
      {children}
    </button>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-12">
      <Link
        href="/"
        aria-label="NeoConvert home"
        className="flex h-48 w-48 items-center justify-center rounded-[3.5rem] border border-brand/80 bg-black"
      >
        <svg viewBox="0 0 84 76" className="h-20 w-20" aria-hidden="true">
          <ellipse cx="34" cy="38" rx="28" ry="26" fill="none" stroke="#0dbd6a" strokeWidth="11" />
          <ellipse cx="50" cy="38" rx="28" ry="26" fill="none" stroke="#c4f76a" strokeWidth="11" opacity="0.9" />
        </svg>
      </Link>

      <h1 className="mt-12 text-3xl font-semibold text-white">Create new account</h1>

      <div className="mt-8 flex items-center gap-12">
        <SocialButton label="Continue with Google">
          <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden="true">
            <path fill="#ea4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.5l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5Z" />
            <path fill="#4285f4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7Z" />
            <path fill="#fbbc05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1Z" />
            <path fill="#34a853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48Z" />
          </svg>
        </SocialButton>
        <SocialButton label="Continue with Facebook">
          <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
            <circle cx="18" cy="18" r="18" fill="#0a8fe6" />
            <path fill="#fff" d="M20.2 36V22.2h4.2l.7-5h-4.9v-3.1c0-1.5.5-2.5 2.5-2.5h2.6V7.1c-.5-.1-2-.2-3.8-.2-3.7 0-6.3 2.3-6.3 6.5v3.8H11v5h4.2V36h5Z" />
          </svg>
        </SocialButton>
        <SocialButton label="Continue with SSO">
          <svg viewBox="0 0 48 32" className="h-7 w-10" aria-hidden="true">
            <path fill="#fff" d="M38 30H12C5.4 30 0 24.8 0 18.5c0-5.5 4-10.1 9.4-11.1C11 3 15.3 0 20.3 0c5.7 0 10.4 3.8 11.7 9 .6-.1 1.3-.2 2-.2 7.7 0 14 5.7 14 12.6C48 26.5 43.6 30 38 30Z" />
            <circle cx="24" cy="17" r="4" fill="#000" />
            <path stroke="#000" strokeWidth="3" strokeLinecap="round" d="m26.5 19.5 6 6" />
          </svg>
        </SocialButton>
      </div>

      <div className="mt-14 flex w-full justify-center">
        <LoginForm />
      </div>

      <p className="mt-16 text-sm text-neutral-500">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="text-brand underline">
          Create an account
        </Link>
      </p>
    </main>
  );
}
