import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import AuthSwitchLink from "@/components/AuthSwitchLink";
import SignupForm from "@/components/SignupForm";

export const metadata: Metadata = {
  title: "Sign Up - NeoConvert",
};

export default function SignupPage() {
  return (
    <AuthShell title="Create new account">
      <div className="mt-8 flex w-full justify-center">
        <SignupForm />
      </div>

      <div className="mt-8 space-y-1 text-center text-sm text-neutral-500">
        <p>
          Already member?{" "}
          <AuthSwitchLink href="/login">Log in</AuthSwitchLink>
        </p>
        <p>
          By creating an account, you agree to NeoConvert{" "}
          <Link href="/terms" className="text-brand underline">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-brand underline">
            Privacy Policy
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
