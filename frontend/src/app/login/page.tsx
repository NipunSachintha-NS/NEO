import type { Metadata } from "next";
import AuthShell from "@/components/AuthShell";
import AuthSwitchLink from "@/components/AuthSwitchLink";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Login - NeoConvert",
};

export default function LoginPage() {
  return (
    <AuthShell title="Log in to your account">
      <div className="mt-14 flex w-full justify-center">
        <LoginForm />
      </div>

      <p className="mt-16 text-sm text-neutral-500">
        Don&apos;t have an account?{" "}
        <AuthSwitchLink href="/signup">Create an account</AuthSwitchLink>
      </p>
    </AuthShell>
  );
}
