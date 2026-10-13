import type { ReactNode } from "react";

const highlight = "font-medium text-[#e6f000]";

type Product = {
  title: string;
  description: ReactNode;
};

const PRODUCTS: Product[] = [
  {
    title: "NeoConvert Desktop",
    description: (
      <>
        Download the <span className={highlight}>NeoConvert Desktop App</span>{" "}
        and tackle your PDF tasks offline — faster and smoother. Whether
        you&apos;re on Mac or Windows, get a light, powerful PDF companion that
        keeps you productive even without internet.
      </>
    ),
  },
  {
    title: "NeoConvert Mobile",
    description: (
      <>
        Stay productive wherever you are with the{" "}
        <span className={highlight}>NeoConvert Mobile App</span>. Turn your
        phone into a full-featured PDF scanner and editor. Annotate, sign, and
        share your documents on the go — from anywhere.
      </>
    ),
  },
  {
    title: "NeoConvert Tools",
    description: (
      <>
        Need to work with images too?{" "}
        <span className={highlight}>NeoConvertIMG</span> gives you quick tools
        to compress, resize, crop, and convert images in bulk — all for free and
        with zero hassle.
      </>
    ),
  },
];

function LogoMark() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-brand bg-black">
      <span className="h-4 w-4 rounded-full border-[3px] border-brand" />
    </div>
  );
}

export default function ExploreTools() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-8">
      <h2 className="text-center text-2xl font-semibold text-white">
        Explore More Tools
      </h2>

      <ul className="mt-14 grid grid-cols-1 justify-items-center gap-10 md:grid-cols-3">
        {PRODUCTS.map((p) => (
          <li
            key={p.title}
            className="flex min-h-80 w-full max-w-[16rem] flex-col items-center rounded-lg border border-[#c8e600]/70 bg-gradient-to-b from-[#1ea01e] via-[#2f7a2f]/70 to-[#111] px-4 py-5 text-center shadow-[0_2px_0_0_#c8e600]"
          >
            <h3 className="text-xs font-semibold text-white">{p.title}</h3>
            <div className="mt-6">
              <LogoMark />
            </div>
            <p className="mt-6 text-[9px] leading-4 text-white">
              {p.description}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
