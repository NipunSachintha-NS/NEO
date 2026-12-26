"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import MergeResult from "./MergeResult";

type Item = { id: string; file: File; preview?: string };
type Output = { url: string; name: string };
export type ConversionResult = { file: File; blob: Blob };

type Props = {
  title: string;
  selectLabel: string;
  hint: string;
  accept: string;
  isValid: (file: File) => boolean;
  invalidMessage: string;
  addLabel: string;
  actionLabel: string;
  // Convert each file to its own output...
  convert?: (file: File) => Promise<Blob>;
  outputExt?: string;
  // Overrides outputExt when the output name depends on what was produced.
  outputName?: (file: File, blob: Blob) => string;
  // ...or combine all files, in the order shown, into a single output.
  convertAll?: (files: File[]) => Promise<Blob>;
  combinedName?: string;
  panelHint?: string;
  // Extra controls (options) shown in the right panel above the action button.
  panelContent?: ReactNode;
  // A function can describe what was produced, e.g. how much smaller the files got.
  resultTitle: string | ((results: ConversionResult[]) => string);
  resultButtonLabel: string;
  errorMessage: (err: unknown) => string;
};

export default function FileConverter({
  title,
  selectLabel,
  hint,
  accept,
  isValid,
  invalidMessage,
  addLabel,
  actionLabel,
  convert,
  outputExt = "",
  outputName,
  convertAll,
  combinedName = "combined.pdf",
  panelHint,
  panelContent,
  resultTitle,
  resultButtonLabel,
  errorMessage,
}: Props) {
  const [items, setItems] = useState<Item[]>([]);
  const [outputs, setOutputs] = useState<Output[] | null>(null);
  const [resultHeading, setResultHeading] = useState("");
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<Item[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Release thumbnail object URLs when leaving the page.
  useEffect(
    () => () => itemsRef.current.forEach((i) => i.preview && URL.revokeObjectURL(i.preview)),
    [],
  );

  function handleAdd(e: ChangeEvent<HTMLInputElement>) {
    const all = Array.from(e.target.files ?? []);
    const picked = all.filter(isValid);
    setError(picked.length < all.length ? invalidMessage : null);
    setItems((prev) => [
      ...prev,
      ...picked.map((file) => ({
        id: crypto.randomUUID(),
        file,
        // Some systems report an empty type, so fall back to the extension.
        preview:
          file.type.startsWith("image/") || /\.(jpe?g|png|gif|webp)$/i.test(file.name)
            ? URL.createObjectURL(file)
            : undefined,
      })),
    ]);
    e.target.value = "";
  }

  function removeItem(id: string) {
    const removed = items.find((i) => i.id === id);
    if (removed?.preview) URL.revokeObjectURL(removed.preview);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  function moveItem(from: number, to: number) {
    if (from === to) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  function clearOutputs() {
    outputs?.forEach((o) => URL.revokeObjectURL(o.url));
    setOutputs(null);
  }

  function handleDelete() {
    clearOutputs();
    items.forEach((i) => i.preview && URL.revokeObjectURL(i.preview));
    setItems([]);
  }

  async function handleConvert() {
    if (items.length === 0 || converting) return;
    setConverting(true);
    setError(null);
    const results: Output[] = [];
    const produced: ConversionResult[] = [];
    try {
      if (convertAll) {
        const blob = await convertAll(items.map((i) => i.file));
        results.push({ url: URL.createObjectURL(blob), name: combinedName });
      } else if (convert) {
        for (const { file } of items) {
          const blob = await convert(file);
          produced.push({ file, blob });
          results.push({
            url: URL.createObjectURL(blob),
            name: outputName
              ? outputName(file, blob)
              : file.name.replace(/\.[^.]+$/, "") + outputExt,
          });
        }
      }
      setResultHeading(typeof resultTitle === "function" ? resultTitle(produced) : resultTitle);
      setOutputs(results);
    } catch (err) {
      console.error("Conversion failed:", err);
      results.forEach((o) => URL.revokeObjectURL(o.url));
      setError(errorMessage(err));
    } finally {
      setConverting(false);
    }
  }

  if (outputs) {
    return (
      <MergeResult
        title={resultHeading}
        buttonLabel={resultButtonLabel}
        downloads={outputs}
        onBack={clearOutputs}
        onDelete={handleDelete}
      />
    );
  }

  return (
    <main className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-black lg:flex-row">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        onChange={handleAdd}
        className="hidden"
      />

      {/* Left: file workspace */}
      <section className="relative flex-1 p-6 sm:p-[60px]">
        {items.length === 0 ? (
          <div className="flex h-full min-h-80 flex-col items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#4f8f5a] to-[#1c1c1c] px-10 py-2.5 text-lg text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90"
            >
              {selectLabel}
            </button>
            <p className="text-sm text-neutral-500">{hint}</p>
          </div>
        ) : (
          <div className="flex items-start gap-6">
            <ul className="flex flex-1 flex-wrap justify-center gap-5 pt-8">
              {items.map((item, i) => (
                <li
                  key={item.id}
                  draggable={!!convertAll}
                  onDragStart={() => setDragIndex(i)}
                  onDragOver={(e) => convertAll && e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null) moveItem(dragIndex, i);
                    setDragIndex(null);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  className={`relative flex h-[420px] w-[344px] max-w-full flex-col items-center justify-between rounded-2xl bg-neutral-500 px-4 pb-4 pt-24 ${
                    convertAll ? "cursor-grab active:cursor-grabbing" : ""
                  } ${dragIndex === i ? "opacity-50" : ""}`}
                >
                  <button
                    type="button"
                    aria-label={`Remove ${item.file.name}`}
                    onClick={() => removeItem(item.id)}
                    className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/80 text-black transition-opacity hover:opacity-80"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                  {item.preview ? (
                    // Blob URLs can't go through next/image.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.preview}
                      alt=""
                      draggable={false}
                      className="h-56 w-44 bg-white object-contain shadow-md"
                    />
                  ) : (
                    <div className="h-56 w-44 bg-white shadow-md" aria-hidden="true" />
                  )}
                  <span className="max-w-full truncate text-lg text-black" title={item.file.name}>
                    {item.file.name}
                  </span>
                </li>
              ))}
            </ul>

            <div className="relative pt-16">
              <button
                type="button"
                aria-label={addLabel}
                onClick={() => inputRef.current?.click()}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black transition-opacity hover:opacity-80"
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
              <span className="absolute -left-2 top-14 flex h-6 w-6 items-center justify-center rounded-full border border-neutral-400 bg-white">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-neutral-700 text-[10px] font-semibold text-white">
                  {items.length}
                </span>
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Right: tool panel */}
      <aside className="flex w-full flex-col border-l border-white/60 bg-neutral-500 lg:w-[404px]">
        <h1 className="border-b border-white/60 py-3 text-center text-4xl font-semibold text-white">
          {title}
        </h1>
        {panelHint && (
          <p className="px-6 pt-8 text-lg leading-8 text-white">{panelHint}</p>
        )}
        {panelContent && (
          <div className="space-y-6 overflow-y-auto px-6 pt-6">{panelContent}</div>
        )}

        <div className="mt-auto p-1.5 pt-10">
          {error && (
            <p role="alert" className="px-4 pb-3 text-sm text-red-300">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={handleConvert}
            disabled={items.length === 0 || converting}
            className="flex w-full items-center justify-center gap-6 rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#6aa57a] to-[#1c1c1c] py-6 text-2xl text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {converting ? "Converting..." : actionLabel}
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </button>
        </div>
      </aside>
    </main>
  );
}
