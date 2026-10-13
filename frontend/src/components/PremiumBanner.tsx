import Link from "next/link";

export default function PremiumBanner() {
  return (
    <section className="w-full bg-[#808080] px-4 py-12 text-center sm:px-8">
      <div className="mx-auto flex max-w-4xl flex-col items-center">
        <svg
          viewBox="0 0 24 24"
          className="h-7 w-7 text-black"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8Z" />
        </svg>

        <h2 className="mt-2 text-2xl font-semibold text-black">
          Get More with Premium
        </h2>

        <p className="mt-8 text-xs leading-5 text-black">
          Speed up your workflow with powerful features like batch processing,
          OCR for scanned files, and seamless e-signatures for your important
          documents.
        </p>

        <Link
          href="/premium"
          className="mt-6 rounded-full border-2 border-[#c8e600]/60 bg-black px-12 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand hover:text-black"
        >
          Unlock Premium
        </Link>
      </div>
    </section>
  );
}
