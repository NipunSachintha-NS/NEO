import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Login - NeoConvert",
};

export default function LoginPage() {
  return (
    <AuthShell title="Create new account">
      <div className="mt-14 flex w-full justify-center">
        <LoginForm />
      </div>

      <p className="mt-16 text-sm text-neutral-500">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="text-brand underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
