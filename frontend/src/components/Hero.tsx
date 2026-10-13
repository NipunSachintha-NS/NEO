import Link from "next/link";

export default function Hero() {
  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col items-center justify-center px-4 py-16 text-center sm:px-8 lg:min-h-140 lg:py-0">
      <h1 className="max-w-3xl text-2xl font-semibold text-white sm:text-3xl">
        All-in-One PDF Toolkit — Fast, Free &amp; Simple
      </h1>
      <p className="mt-6 max-w-2xl text-sm leading-6 text-white/90">
        Handle all your PDF tasks in one place — no hassle, no cost. Merge,
        split, compress, convert, rotate, unlock, and add watermarks
        effortlessly. Designed for speed. Built for you.
      </p>
      <Link
        href="/signup"
        className="mt-12 rounded-full border-2 border-white/80 px-14 py-3 text-xs font-medium tracking-wide text-brand transition-colors hover:bg-brand hover:text-black"
      >
        GET STARTED
      </Link>
    </section>
  );
}
