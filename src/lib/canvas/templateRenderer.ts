import type { BoothTemplate } from "../templatesData";
import { PERSON_LABELS, type BoothPlan } from "../boothLayout";
import type { CapturedPhoto } from "./types";

const FONT = '"Geist", system-ui, sans-serif';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal memuat gambar."));
    img.src = src;
  });
}

function hexA(hex: string, a: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.38;
    const ang = (Math.PI / 4) * i - Math.PI / 2;
    ctx.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.32);
  ctx.bezierCurveTo(x - size * 0.65, y - size * 0.15, x - size * 0.55, y - size * 0.7, x, y - size * 0.3);
  ctx.bezierCurveTo(x + size * 0.55, y - size * 0.7, x + size * 0.65, y - size * 0.15, x, y + size * 0.32);
  ctx.fill();
}

function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI * 2 * i) / 6;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * size * 0.6, y + Math.sin(angle) * size * 0.6, size * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, size * 0.32, 0, Math.PI * 2);
  ctx.fill();
}

function drawPattern(ctx: CanvasRenderingContext2D, t: BoothTemplate, w: number, h: number) {
  ctx.save();
  const c = t.accentColor;
  switch (t.pattern) {
    case "stripes": {
      ctx.fillStyle = hexA(c, 0.28);
      for (let x = -h; x < w; x += 44) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 20, 0);
        ctx.lineTo(x + 20 + h, h);
        ctx.lineTo(x + h, h);
        ctx.fill();
      }
      break;
    }
    case "stars": {
      ctx.fillStyle = hexA(c, 0.85);
      let seed = 7;
      const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      for (let i = 0; i < Math.round((w * h) / 9000); i++) drawStar(ctx, rnd() * w, rnd() * h, 4 + rnd() * 9);
      break;
    }
    case "lace": {
      ctx.fillStyle = hexA(c, 0.9);
      const r = 11;
      for (let x = r; x < w; x += r * 2) {
        ctx.beginPath(); ctx.arc(x, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x, h, r, 0, Math.PI * 2); ctx.fill();
      }
      for (let y = r; y < h; y += r * 2) {
        ctx.beginPath(); ctx.arc(0, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(w, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = hexA(c, 0.22);
      for (let y = 30; y < h; y += 34) for (let x = 30 + ((y / 34) % 2) * 17; x < w; x += 34) {
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case "checker": {
      const s = 26;
      ctx.fillStyle = c;
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        if (((x / s) + (y / s)) % 2 === 0) ctx.fillRect(x, y, s, s);
      }
      break;
    }
    case "dots": {
      ctx.fillStyle = hexA(c, 0.45);
      for (let y = 14; y < h; y += 28) for (let x = 14 + ((y / 28) % 2) * 14; x < w; x += 28) {
        ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case "chrome": {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#f8fafc"); g.addColorStop(0.25, "#94a3b8"); g.addColorStop(0.5, "#ffffff");
      g.addColorStop(0.75, "#64748b"); g.addColorStop(1, "#e2e8f0");
      ctx.fillStyle = g; ctx.globalAlpha = 0.85; ctx.fillRect(0, 0, w, h);
      break;
    }
    case "grid": {
      ctx.strokeStyle = hexA(c, 0.35); ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      break;
    }
    case "hearts": {
      ctx.fillStyle = hexA(c, 0.72);
      for (let y = 22; y < h; y += 48) for (let x = 22 + ((y / 48) % 2) * 24; x < w; x += 48) {
        drawHeart(ctx, x, y, 13);
      }
      break;
    }
    case "bolts": {
      ctx.fillStyle = hexA(c, 0.7);
      for (let y = 20; y < h; y += 58) for (let x = 20 + ((y / 58) % 2) * 29; x < w; x += 58) {
        ctx.beginPath();
        ctx.moveTo(x + 5, y - 13); ctx.lineTo(x - 8, y + 2); ctx.lineTo(x, y + 2);
        ctx.lineTo(x - 5, y + 15); ctx.lineTo(x + 10, y - 4); ctx.lineTo(x + 1, y - 4);
        ctx.closePath(); ctx.fill();
      }
      break;
    }
    case "flowers": {
      ctx.fillStyle = hexA(c, 0.58);
      for (let y = 24; y < h; y += 56) for (let x = 24 + ((y / 56) % 2) * 28; x < w; x += 56) {
        drawFlower(ctx, x, y, 10);
      }
      break;
    }
    case "waves": {
      ctx.strokeStyle = hexA(c, 0.48); ctx.lineWidth = 4; ctx.lineCap = "round";
      for (let y = 16; y < h; y += 32) {
        ctx.beginPath();
        for (let x = -24; x < w + 24; x += 24) {
          ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 6, y - 8, x + 12, y);
          ctx.quadraticCurveTo(x + 18, y + 8, x + 24, y);
        }
        ctx.stroke();
      }
      break;
    }
    case "confetti": {
      let seed = 19;
      const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      ctx.fillStyle = hexA(c, 0.72); ctx.strokeStyle = hexA(c, 0.72); ctx.lineWidth = 4;
      for (let i = 0; i < Math.round((w * h) / 6500); i++) {
        const x = rnd() * w; const y = rnd() * h; const angle = rnd() * Math.PI;
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
        if (i % 3 === 0) { ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill(); }
        else if (i % 3 === 1) ctx.fillRect(-6, -2, 12, 4);
        else { ctx.beginPath(); ctx.moveTo(-6, 4); ctx.quadraticCurveTo(0, -8, 6, 4); ctx.stroke(); }
        ctx.restore();
      }
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, filter: string) {
  const sr = img.width / img.height;
  const dr = w / h;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (sr > dr) { sw = img.height * dr; sx = (img.width - sw) / 2; } else { sh = img.width / dr; sy = (img.height - sh) / 2; }
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.clip();
  ctx.filter = filter || "none";
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

function pill(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, bg: string, fg: string, size: number, align: "center" | "left" = "center") {
  ctx.save();
  ctx.font = `800 ${size}px ${FONT}`;
  const tw = ctx.measureText(text).width;
  const pw = tw + size * 1.2;
  const ph = size * 1.7;
  const x = align === "center" ? cx - pw / 2 : cx;
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(x, cy - ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, x + pw / 2, cy + 1);
  ctx.restore();
}

export interface TemplateRenderOptions {
  caption: string;
  showBrandMark: boolean;
}

/** Renders the captured photos into the chosen template's frame (colors, pattern, filter, badge). */
export async function renderTemplateFrame(
  photos: CapturedPhoto[],
  t: BoothTemplate,
  plan: BoothPlan,
  opts: TemplateRenderOptions,
): Promise<HTMLCanvasElement> {
  const imgs = await Promise.all(photos.map((p) => loadImage(p.dataUrl)));
  const isStrip = t.layout === "strip3" || t.layout === "strip4";
  const pad = 44;
  const gap = 16;
  const header = 86;
  const footer = t.layout === "polaroid" ? 210 : 140;
  const innerW = isStrip ? (plan.cols === 1 ? 600 : 680) : 820;
  const cellW = Math.round((innerW - gap * (plan.cols - 1)) / plan.cols);
  const cellH = Math.round(cellW / plan.cellAspect);
  const W = innerW + pad * 2;
  const H = header + plan.rows * cellH + (plan.rows - 1) * gap + footer + pad;

  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia.");

  // Frame background + pattern + border
  ctx.fillStyle = t.frameBg; ctx.fillRect(0, 0, W, H);
  drawPattern(ctx, t, W, H);
  ctx.strokeStyle = t.frameBorder; ctx.lineWidth = 10; ctx.strokeRect(5, 5, W - 10, H - 10);

  // Header: template badge
  ctx.save();
  ctx.fillStyle = t.frameText; ctx.font = `700 18px ${FONT}`; ctx.textBaseline = "middle"; ctx.textAlign = "left";
  pill(ctx, t.name.toUpperCase(), pad, header / 2 + 6, t.badgeBg, t.badgeText, 20, "left");
  ctx.textAlign = "right"; ctx.fillStyle = t.frameText;
  ctx.font = `800 18px ${FONT}`;
  ctx.fillText(plan.people > 1 ? `${plan.people} ORANG` : "SOLO", W - pad, header / 2 + 6);
  ctx.restore();

  // Cells
  plan.slots.forEach((slot, i) => {
    const col = i % plan.cols;
    const row = Math.floor(i / plan.cols);
    const x = pad + col * (cellW + gap);
    const y = header + row * (cellH + gap);
    ctx.save();
    ctx.fillStyle = t.frameBorder;
    ctx.beginPath(); ctx.roundRect(x - 4, y - 4, cellW + 8, cellH + 8, 13); ctx.fill();
    ctx.restore();
    const img = imgs[i];
    if (img) drawCover(ctx, img, x, y, cellW, cellH, t.filterCss);
    if (plan.people > 1) {
      pill(ctx, PERSON_LABELS[slot.person] ?? "", x + 10, y + cellH - 22, t.badgeBg, t.badgeText, 14, "left");
    }
  });

  // Footer: caption, date, brand
  const fy = H - pad - footer / 2 + 18;
  ctx.save();
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = t.frameText;
  const cap = opts.caption.trim();
  if (cap) {
    ctx.font = `800 ${t.layout === "polaroid" ? 38 : 30}px ${FONT}`;
    ctx.fillText(cap, W / 2, fy - 26, W - pad * 2);
  }
  ctx.font = `600 18px ${FONT}`;
  ctx.globalAlpha = 0.8;
  ctx.fillText(new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }), W / 2, fy + 12);
  ctx.restore();
  if (opts.showBrandMark) pill(ctx, "sebingkai", W / 2, fy + 52, t.badgeBg, t.badgeText, 18);

  return canvas;
}
