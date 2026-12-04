/**
 * Drawing for the live booth stage and the captured cells.
 * Every person's feed is one picture, twice as wide as it is useful: the left
 * half is their camera (filter and stickers baked in), the right half is a
 * black/white cut-out mask, so a plain video call can carry transparency.
 */
export const FEED_W = 640;
export const FEED_H = 480;

export type FeedSource = HTMLCanvasElement | HTMLVideoElement;

export interface PersonFeed {
  id: string;
  source: FeedSource | null;
  /** mirror on the live stage only (own camera) */
  mirror: boolean;
}

function sourceSize(s: FeedSource): [number, number] {
  return s instanceof HTMLVideoElement ? [s.videoWidth, s.videoHeight] : [s.width, s.height];
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/** Reusable scratch space that turns one feed into a transparent cut-out. */
export class Cutter {
  private color = makeCanvas(FEED_W, FEED_H);
  private mask = makeCanvas(160, 120);

  cut(source: FeedSource): HTMLCanvasElement | null {
    const [sw, sh] = sourceSize(source);
    if (sw < 2 || sh < 2) return null;
    const half = sw / 2;
    const mctx = this.mask.getContext("2d", { willReadFrequently: true });
    const cctx = this.color.getContext("2d");
    if (!mctx || !cctx) return null;

    mctx.globalCompositeOperation = "source-over";
    mctx.drawImage(source, half, 0, half, sh, 0, 0, 160, 120);
    const img = mctx.getImageData(0, 0, 160, 120);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      // video compression blurs the mask, so re-sharpen around the middle
      const v = ((d[i] ?? 0) - 70) * 2.2;
      d[i + 3] = v < 0 ? 0 : v > 255 ? 255 : v;
      d[i] = 0;
      d[i + 1] = 0;
      d[i + 2] = 0;
    }
    mctx.putImageData(img, 0, 0);

    cctx.globalCompositeOperation = "source-over";
    cctx.clearRect(0, 0, FEED_W, FEED_H);
    cctx.drawImage(source, 0, 0, half, sh, 0, 0, FEED_W, FEED_H);
    cctx.globalCompositeOperation = "destination-in";
    cctx.imageSmoothingEnabled = true;
    cctx.drawImage(this.mask, 0, 0, FEED_W, FEED_H);
    return this.color;
  }
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  iw: number,
  ih: number,
  x: number,
  y: number,
  w: number,
  h: number,
  srcX = 0,
) {
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(img, srcX + (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
}

function withMirror(ctx: CanvasRenderingContext2D, mirror: boolean, x: number, w: number, draw: (x: number) => void) {
  if (!mirror) return draw(x);
  ctx.save();
  ctx.translate(x + w, 0);
  ctx.scale(-1, 1);
  draw(0);
  ctx.restore();
}

function placeholder(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, withFill: boolean) {
  ctx.save();
  if (withFill) {
    ctx.fillStyle = "#1b1f2a";
    ctx.fillRect(x, y, w, h);
  }
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = `600 ${Math.round(Math.min(w, h) * 0.06)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Menyambungkan…", x + w / 2, y + h / 2);
  ctx.restore();
}

/** Paints the live view: everyone together over the shared scene, or side-by-side tiles. */
export function drawStage(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  feeds: PersonFeed[],
  bg: HTMLImageElement | null,
  cutters: Map<string, Cutter>,
) {
  const n = Math.max(1, feeds.length);
  ctx.globalCompositeOperation = "source-over";

  if (bg && bg.complete && bg.naturalWidth > 0) {
    drawCover(ctx, bg, bg.naturalWidth, bg.naturalHeight, 0, 0, W, H);
    const scale = n === 1 ? 1 : n === 2 ? 0.94 : n === 3 ? 0.8 : 0.68;
    const h = H * scale;
    const w = (h * FEED_W) / FEED_H;
    feeds.forEach((feed, i) => {
      const x = (W * (i + 0.5)) / n - w / 2;
      const y = H - h;
      let cutter = cutters.get(feed.id);
      if (!cutter) cutters.set(feed.id, (cutter = new Cutter()));
      const cut = feed.source ? cutter.cut(feed.source) : null;
      if (!cut) return placeholder(ctx, x, y, w, h, false);
      withMirror(ctx, feed.mirror, x, w, (dx) => ctx.drawImage(cut, dx, y, w, h));
    });
    return;
  }

  ctx.fillStyle = "#11131a";
  ctx.fillRect(0, 0, W, H);
  const cols = n === 4 ? 2 : n;
  const rows = n === 4 ? 2 : 1;
  const tw = W / cols;
  const th = H / rows;
  feeds.forEach((feed, i) => {
    const x = (i % cols) * tw;
    const y = Math.floor(i / cols) * th;
    const src = feed.source;
    const size = src ? sourceSize(src) : [0, 0];
    const sw = size[0] ?? 0;
    const sh = size[1] ?? 0;
    if (!src || sw < 2 || sh < 2) return placeholder(ctx, x, y, tw, th, true);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, tw, th);
    ctx.clip();
    withMirror(ctx, feed.mirror, x, tw, (dx) => drawCover(ctx, src, sw / 2, sh, dx, y, tw, th));
    ctx.restore();
  });
}

/** One person's picture for one snap: never mirrored, scene included when one is chosen. */
export function renderCell(feed: PersonFeed, bg: HTMLImageElement | null, cutter: Cutter): HTMLCanvasElement {
  const W = 1200;
  const H = 900;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const src = feed.source;
  const size = src ? sourceSize(src) : [0, 0];
  const sw = size[0] ?? 0;
  const sh = size[1] ?? 0;
  if (!src || sw < 2 || sh < 2) {
    placeholder(ctx, 0, 0, W, H, true);
    return canvas;
  }
  if (bg && bg.complete && bg.naturalWidth > 0) {
    drawCover(ctx, bg, bg.naturalWidth, bg.naturalHeight, 0, 0, W, H);
    const cut = cutter.cut(src);
    if (cut) ctx.drawImage(cut, 0, 0, W, H);
  } else {
    drawCover(ctx, src, sw / 2, sh, 0, 0, W, H);
  }
  return canvas;
}
