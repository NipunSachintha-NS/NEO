import Link from "next/link";

export default function Hero() {
  return (
    <section className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-8 lg:min-h-[560px] lg:grid-cols-2 lg:py-0">
      <div className="flex flex-col items-center text-center">
        <h1 className="text-2xl font-semibold text-white sm:text-3xl">
          All-in-One PDF Toolkit — Fast, Free &amp; Simple
        </h1>
        <p className="mt-6 max-w-xl text-sm leading-6 text-white/90">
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
      </div>

      {/* Right column reserved for the hero image */}
      <div className="hidden lg:block" />
    </section>
  );
}
