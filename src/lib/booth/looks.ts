export type LookId = "none" | "bw" | "y2k" | "hangat" | "kacamata" | "puppy" | "mahkota";

export interface BoothLook {
  id: LookId;
  label: string;
  kind: "none" | "color" | "sticker";
  /** CSS background for the round thumbnail */
  swatch: string;
  emoji?: string;
}

export const BOOTH_LOOKS: BoothLook[] = [
  { id: "none", label: "Tanpa Filter", kind: "none", swatch: "transparent" },
  { id: "bw", label: "Hitam Putih", kind: "color", swatch: "linear-gradient(135deg,#f2f2f2,#8a8a8a 55%,#1c1c1c)" },
  { id: "y2k", label: "Cyber Y2K", kind: "color", swatch: "repeating-linear-gradient(90deg,#2b5fd9 0 3px,#9cc4ff 3px 6px)" },
  { id: "hangat", label: "Hangat 35mm", kind: "color", swatch: "linear-gradient(135deg,#ffe2b8,#ff9d5c 60%,#b4532a)" },
  { id: "kacamata", label: "Cool", kind: "sticker", swatch: "#e9eef7", emoji: "🕶️" },
  { id: "puppy", label: "Puppy", kind: "sticker", swatch: "#f6e6d4", emoji: "🐶" },
  { id: "mahkota", label: "Mahkota Hati", kind: "sticker", swatch: "#ffe0ea", emoji: "💗" },
];

/** Looks that can still be applied after the photos are taken. */
export const RESULT_LOOKS: BoothLook[] = BOOTH_LOOKS.filter((l) => l.kind !== "sticker");

export function lookById(id: string): BoothLook {
  return BOOTH_LOOKS.find((l) => l.id === id) ?? BOOTH_LOOKS[0]!;
}

export interface Pt {
  x: number;
  y: number;
}
export interface FacePoints {
  eyeA: Pt;
  eyeB: Pt;
  nose: Pt;
}

/** Recolours a rectangle that is already painted. Uses blend modes so it works in every browser. */
export function applyColorLook(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, w: number, h: number) {
  if (id !== "bw" && id !== "y2k" && id !== "hangat") return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (id === "bw" || id === "y2k") {
    ctx.globalCompositeOperation = "saturation";
    ctx.fillStyle = "#808080";
    ctx.fillRect(x, y, w, h);
  }
  if (id === "bw") {
    ctx.globalCompositeOperation = "overlay";
    ctx.fillStyle = "rgba(128,128,128,0.35)";
    ctx.fillRect(x, y, w, h);
  }
  if (id === "y2k") {
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "#7fb0ff";
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = "rgba(24,52,150,0.4)";
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    const step = Math.max(3, Math.round(w / 160));
    for (let lx = x; lx < x + w; lx += step * 2) ctx.fillRect(lx, y, step * 0.6, h);
  }
  if (id === "hangat") {
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle = "rgba(255,160,80,0.55)";
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = "rgba(90,40,10,0.18)";
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.38);
  ctx.bezierCurveTo(x - s * 0.7, y - s * 0.1, x - s * 0.55, y - s * 0.72, x, y - s * 0.28);
  ctx.bezierCurveTo(x + s * 0.55, y - s * 0.72, x + s * 0.7, y - s * 0.1, x, y + s * 0.38);
  ctx.fill();
}

/** Draws a face sticker anchored on the eyes and nose. */
export function drawSticker(ctx: CanvasRenderingContext2D, id: string, face: FacePoints) {
  const [a, b] = face.eyeA.x <= face.eyeB.x ? [face.eyeA, face.eyeB] : [face.eyeB, face.eyeA];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  if (d < 6) return;
  const ang = Math.atan2(dy, dx);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  // nose in the rotated, eye-centred space
  const nx = (face.nose.x - mx) * Math.cos(-ang) - (face.nose.y - my) * Math.sin(-ang);
  const ny = (face.nose.x - mx) * Math.sin(-ang) + (face.nose.y - my) * Math.cos(-ang);

  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(ang);
  ctx.lineCap = "round";

  if (id === "kacamata") {
    ctx.strokeStyle = "#0b0b0d";
    ctx.lineWidth = d * 0.09;
    ctx.beginPath();
    ctx.moveTo(-d * 0.95, -d * 0.02);
    ctx.lineTo(-d * 1.3, -d * 0.1);
    ctx.moveTo(d * 0.95, -d * 0.02);
    ctx.lineTo(d * 1.3, -d * 0.1);
    ctx.moveTo(-d * 0.12, -d * 0.06);
    ctx.lineTo(d * 0.12, -d * 0.06);
    ctx.stroke();
    for (const sx of [-1, 1]) {
      ctx.fillStyle = "#0b0b0d";
      ctx.beginPath();
      ctx.roundRect(sx * d * 0.52 - d * 0.44, -d * 0.3, d * 0.88, d * 0.62, d * 0.2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.ellipse(sx * d * 0.52 - d * 0.16, -d * 0.12, d * 0.16, d * 0.06, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (id === "puppy") {
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(sx * d * 0.98, -d * 1.3);
      ctx.rotate(sx * 0.5);
      ctx.fillStyle = "#c26a1e";
      ctx.beginPath();
      ctx.ellipse(0, 0, d * 0.4, d * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f0a257";
      ctx.beginPath();
      ctx.ellipse(0, d * 0.08, d * 0.2, d * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "#17120f";
    ctx.beginPath();
    ctx.ellipse(nx, ny, d * 0.21, d * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.ellipse(nx - d * 0.07, ny - d * 0.05, d * 0.05, d * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (id === "mahkota") {
    const colors = ["#ff2d6f", "#ff8fb3", "#ff4f8b"];
    for (let i = -3; i <= 3; i++) {
      const t = i / 3;
      const hx = i * d * 0.44;
      const hy = -d * 1.25 - (1 - t * t) * d * 0.4;
      ctx.fillStyle = colors[(i + 3) % colors.length] ?? "#ff4f8b";
      heart(ctx, hx, hy, d * (0.42 - Math.abs(i) * 0.04));
    }
  }
  ctx.restore();
}
