import type html2canvas from "html2canvas";

type Options = NonNullable<Parameters<typeof html2canvas>[1]>;

// html2canvas finds the text baseline by measuring a hidden 1x1 <img>. Tailwind's
// CSS reset makes images display:block, which skews that measurement and shifts all
// rendered text downward, so neutralise it for the duration of the capture.
const BASELINE_FIX = 'img[width="1"][height="1"]{display:inline !important;vertical-align:baseline !important}';

export async function renderToCanvas(el: HTMLElement, options?: Options) {
  const { default: render } = await import("html2canvas");
  const fix = document.createElement("style");
  fix.textContent = BASELINE_FIX;
  document.head.appendChild(fix);
  try {
    return await render(el, options);
  } finally {
    fix.remove();
  }
}
