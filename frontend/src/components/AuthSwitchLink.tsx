"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

type Props = { href: "/login" | "/signup"; children: string };

const linkClass = "text-brand underline";

function LinkWithNext({ href, children }: Props) {
  const next = useSearchParams().get("next");
  return (
    <Link href={next ? `${href}?next=${encodeURIComponent(next)}` : href} className={linkClass}>
      {children}
    </Link>
  );
}

/** Links between login and signup, keeping the page the user was heading to. */
export default function AuthSwitchLink(props: Props) {
  return (
    <Suspense fallback={<Link href={props.href} className={linkClass}>{props.children}</Link>}>
      <LinkWithNext {...props} />
    </Suspense>
  );
}
