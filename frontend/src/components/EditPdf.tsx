"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { loadPdf } from "@/lib/loadPdf";
import { exportEditedPdf, type Item, type NewItem, type Tool } from "@/lib/pdfEdit";
import MergeResult from "./MergeResult";
import PdfPageView from "./PdfPageView";

type Pdf = Awaited<ReturnType<typeof loadPdf>>;
type PageSize = { w: number; h: number };
type Output = { url: string; name: string };

const COLORS = ["#000000", "#e11d48", "#2563eb", "#16a34a", "#f59e0b"];

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

const TOOLS: { tool: Tool; label: string; icon: ReactNode }[] = [
  { tool: "select", label: "Select", icon: <Icon><path d="m5 3 14 7-6 2-2 6Z" /></Icon> },
  { tool: "text", label: "Text", icon: <Icon><path d="M5 6V4h14v2M12 4v16M9 20h6" /></Icon> },
  { tool: "draw", label: "Draw", icon: <Icon><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></Icon> },
  { tool: "highlight", label: "Highlight", icon: <Icon><path d="m9 11-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" /></Icon> },
  { tool: "whiteout", label: "White-out", icon: <Icon><rect x="3" y="8" width="18" height="10" rx="2" /><path d="M8 8v10" /></Icon> },
  { tool: "image", label: "Image", icon: <Icon><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></Icon> },
];

export default function EditPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [pdf, setPdf] = useState<Pdf | null>(null);
  const [sizes, setSizes] = useState<PageSize[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [history, setHistory] = useState<Item[][]>([]);
  const [tool, setTool] = useState<Tool>("text");
  const [color, setColor] = useState(COLORS[0]);
  const [textSize, setTextSize] = useState(16);
  const [penWidth, setPenWidth] = useState(3);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingImage, setPendingImage] = useState<{ src: string; blob: Blob; ratio: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<Output | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<Item[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Release image URLs when leaving the page.
  useEffect(
    () => () => {
      itemsRef.current.forEach((i) => i.type === "image" && URL.revokeObjectURL(i.src));
    },
    [],
  );

  function undo() {
    setHistory((h) => {
      if (h.length === 0) return h;
      setItems(h[h.length - 1]);
      setSelectedId(null);
      return h.slice(0, -1);
    });
  }

  function deleteSelected() {
    if (!selectedId) return;
    pushHistory();
    setItems((prev) => prev.filter((i) => i.id !== selectedId));
    setSelectedId(null);
  }

  // Keyboard shortcuts: Delete removes the selection, Ctrl/Cmd+Z undoes.
  const shortcut = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    shortcut.current = (e) => {
      const el = e.target as HTMLElement;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") return;
      if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
        e.preventDefault();
        deleteSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
      }
    };
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => shortcut.current(e);
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  function pushHistory() {
    setHistory((h) => [...h, itemsRef.current]);
  }

  async function openPdf(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    if (!(picked.type === "application/pdf" || picked.name.toLowerCase().endsWith(".pdf"))) {
      setError("Only PDF files are supported.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const doc = await loadPdf(picked);
      const dims: PageSize[] = [];
      for (let n = 1; n <= doc.numPages; n++) {
        const vp = (await doc.getPage(n)).getViewport({ scale: 1, rotation: 0 });
        dims.push({ w: vp.width, h: vp.height });
      }
      setFile(picked);
      setPdf(doc);
      setSizes(dims);
    } catch (err) {
      console.error("Could not open PDF:", err);
      setError("Could not open this PDF. Make sure it isn't encrypted or corrupted.");
    } finally {
      setLoading(false);
    }
  }

  async function pickImage(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    try {
      const bitmap = await createImageBitmap(picked);
      const ratio = bitmap.width / bitmap.height;
      bitmap.close();
      if (pendingImage) URL.revokeObjectURL(pendingImage.src);
      setPendingImage({ src: URL.createObjectURL(picked), blob: picked, ratio });
      setTool("image");
      setError(null);
    } catch {
      setError("Could not read that image.");
    }
  }

  function chooseTool(t: Tool) {
    setSelectedId(null);
    if (t === "image") {
      // Pick the picture first, then click on the page to place it.
      imageInput.current?.click();
      if (pendingImage) setTool("image");
      return;
    }
    setTool(t);
  }

  function addItem(page: number, item: NewItem) {
    pushHistory();
    const id = crypto.randomUUID();
    setItems((prev) => [...prev, { ...item, id, page } as Item]);
    if (item.type === "image") {
      // Placed once; switch to Select so it can be moved or resized right away.
      setPendingImage(null);
      setTool("select");
      setSelectedId(id);
    }
  }

  function patchItem(id: string, fn: (item: Item) => Item) {
    setItems((prev) => prev.map((i) => (i.id === id ? fn(i) : i)));
  }

  async function save() {
    if (!file || saving) return;
    setSaving(true);
    setError(null);
    try {
      const blob = await exportEditedPdf(file, items);
      setOutput({
        url: URL.createObjectURL(blob),
        name: file.name.replace(/\.[^.]+$/, "") + "-edited.pdf",
      });
    } catch (err) {
      console.error("Could not save PDF:", err);
      setError("Could not save the edited PDF.");
    } finally {
      setSaving(false);
    }
  }

  function closeOutput() {
    if (output) URL.revokeObjectURL(output.url);
    setOutput(null);
  }

  function discardAll() {
    closeOutput();
    items.forEach((i) => i.type === "image" && URL.revokeObjectURL(i.src));
    if (pendingImage) URL.revokeObjectURL(pendingImage.src);
    setPdf(null);
    setFile(null);
    setSizes([]);
    setItems([]);
    setHistory([]);
    setSelectedId(null);
    setPendingImage(null);
  }

  if (output) {
    return (
      <MergeResult
        title="PDF has been edited!"
        buttonLabel="Download edited PDF"
        downloads={[output]}
        onBack={closeOutput}
        onDelete={discardAll}
      />
    );
  }

  const fileChooser = (
    <input
      ref={fileInput}
      type="file"
      accept="application/pdf,.pdf"
      onChange={openPdf}
      className="hidden"
    />
  );

  if (!pdf || !file) {
    return (
      <main className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center gap-4 bg-black px-4">
        {fileChooser}
        <h1 className="text-4xl font-semibold text-white">Edit PDF</h1>
        <button
          type="button"
          disabled={loading}
          onClick={() => fileInput.current?.click()}
          className="rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#4f8f5a] to-[#1c1c1c] px-10 py-2.5 text-lg text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Opening..." : "Select a PDF file"}
        </button>
        <p className="text-sm text-neutral-500">Add text, drawings, highlights and images</p>
        {error && (
          <p role="alert" className="text-sm text-red-300">
            {error}
          </p>
        )}
      </main>
    );
  }

  const usesColor = tool === "text" || tool === "draw";

  return (
    <main className="flex flex-col bg-black lg:h-[calc(100vh-3.5rem)] lg:flex-row">
      {fileChooser}
      <input
        ref={imageInput}
        type="file"
        accept="image/*"
        onChange={pickImage}
        className="hidden"
      />

      {/* Left: pages */}
      <section className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-8">
        {sizes.map((s, i) => (
          <PdfPageView
            key={i}
            pdf={pdf}
            pageNumber={i + 1}
            width={s.w}
            height={s.h}
            items={items.filter((it) => it.page === i)}
            tool={tool}
            color={color}
            textSize={textSize}
            penWidth={penWidth}
            selectedId={selectedId}
            pendingImage={pendingImage}
            onAdd={(item) => addItem(i, item)}
            onBeginChange={pushHistory}
            onPatch={patchItem}
            onSelect={setSelectedId}
          />
        ))}
      </section>

      {/* Right: tool panel */}
      <aside className="flex w-full flex-col border-l border-white/60 bg-neutral-500 lg:w-[404px]">
        <h1 className="border-b border-white/60 py-3 text-center text-4xl font-semibold text-white">
          Edit PDF
        </h1>

        <div className="space-y-6 overflow-y-auto px-6 pt-6">
          <div className="grid grid-cols-3 gap-3">
            {TOOLS.map((t) => (
              <button
                key={t.tool}
                type="button"
                aria-pressed={tool === t.tool}
                onClick={() => chooseTool(t.tool)}
                className={`flex flex-col items-center gap-1.5 rounded-lg px-2 py-3 text-xs font-medium transition-colors ${
                  tool === t.tool
                    ? "bg-white text-black"
                    : "bg-[#1c1c1c] text-white hover:bg-black"
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          <p className="text-sm leading-6 text-white">
            {tool === "select" && "Click an item to move it. Drag the green dot to resize."}
            {tool === "text" && "Click on the page, type, then press Enter."}
            {tool === "draw" && "Click and drag on the page to draw."}
            {tool === "highlight" && "Drag over text to highlight it."}
            {tool === "whiteout" && "Drag a box to cover content. It hides it visually but doesn't remove it from the file."}
            {tool === "image" && (pendingImage ? "Click on the page to place the image." : "Choose an image to add.")}
          </p>

          {usesColor && (
            <div>
              <p className="mb-2 text-sm text-white">Colour</p>
              <div className="flex gap-3">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Colour ${c}`}
                    aria-pressed={color === c}
                    onClick={() => setColor(c)}
                    className={`h-8 w-8 rounded-full border-2 ${color === c ? "border-white" : "border-transparent"}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          )}

          {tool === "text" && (
            <label className="block text-sm text-white">
              Font size: {textSize}
              <input
                type="range"
                min={8}
                max={72}
                value={textSize}
                onChange={(e) => setTextSize(Number(e.target.value))}
                className="mt-2 w-full accent-[#22c32a]"
              />
            </label>
          )}
          {tool === "draw" && (
            <label className="block text-sm text-white">
              Pen thickness: {penWidth}
              <input
                type="range"
                min={1}
                max={12}
                value={penWidth}
                onChange={(e) => setPenWidth(Number(e.target.value))}
                className="mt-2 w-full accent-[#22c32a]"
              />
            </label>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={undo}
              disabled={history.length === 0}
              className="flex-1 rounded-lg bg-[#1c1c1c] py-2 text-sm text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
            >
              Undo
            </button>
            <button
              type="button"
              onClick={deleteSelected}
              disabled={!selectedId}
              className="flex-1 rounded-lg bg-[#1c1c1c] py-2 text-sm text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
            >
              Delete
            </button>
          </div>
        </div>

        <div className="mt-auto p-1.5 pt-10">
          {error && (
            <p role="alert" className="px-4 pb-3 text-sm text-red-300">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="flex w-full items-center justify-center gap-6 rounded-full border border-[#d4e600] bg-gradient-to-r from-[#0da01a] via-[#6aa57a] to-[#1c1c1c] py-6 text-2xl text-white shadow-[0_3px_4px_rgba(212,230,0,0.35)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save PDF"}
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
