import type { ImageFormat, LayoutType } from "./types";

export function exportCanvasToBlob(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  quality = 0.95
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const mime = format === "png" ? "image/png" : "image/jpeg";
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Gagal mengekspor gambar dari Canvas."));
          return;
        }
        resolve(blob);
      },
      mime,
      format === "jpg" ? quality : undefined
    );
  });
}

export async function downloadStripCanvas(
  canvas: HTMLCanvasElement,
  layout: LayoutType,
  format: ImageFormat
): Promise<void> {
  const blob = await exportCanvasToBlob(canvas, format);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `sebingkai-${layout}-${stamp}.${format}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
