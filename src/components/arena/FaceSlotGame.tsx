import { useEffect, useRef, useState } from "react";
import { MAX_SLOT_PHOTOS, SLOT_BANDS, spinReels } from "@/lib/game/faceSlot";
import { useCamera } from "@/features/photobooth/useCamera";

const SIZE = 480;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function FaceSlotGame() {
  const { videoRef, status, errorMessage, startCamera, stopCamera } = useCamera("user");
  const [photos, setPhotos] = useState<string[]>([]);
  const [reels, setReels] = useState<number[]>([]);
  const [spinning, setSpinning] = useState<boolean[]>([false, false, false]);
  const [spins, setSpins] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => { timers.current.forEach(clearInterval); stopCamera(); }, [stopCamera]);

  const addPhoto = (url: string) =>
    setPhotos((p) => [...p, url].slice(-MAX_SLOT_PHOTOS));

  const snap = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = SIZE; c.height = SIZE;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const s = Math.min(v.videoWidth, v.videoHeight);
    ctx.translate(SIZE, 0); ctx.scale(-1, 1);
    ctx.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, SIZE, SIZE);
    addPhoto(c.toDataURL("image/jpeg", 0.9));
  };

  const upload = async (files: FileList | null) => {
    for (const f of Array.from(files ?? []).slice(0, MAX_SLOT_PHOTOS)) {
      const img = await loadImage(URL.createObjectURL(f));
      const c = document.createElement("canvas");
      c.width = SIZE; c.height = SIZE;
      const s = Math.min(img.width, img.height);
      c.getContext("2d")?.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, SIZE, SIZE);
      addPhoto(c.toDataURL("image/jpeg", 0.9));
    }
  };

  const spin = () => {
    if (photos.length < 2 || spinning.some(Boolean)) return;
    const final = spinReels(photos.length);
    setSpinning([true, true, true]);
    final.forEach((target, i) => {
      const id = window.setInterval(() => {
        setReels((r) => { const n = [...r]; n[i] = Math.floor(Math.random() * photos.length); return n; });
      }, 80);
      timers.current.push(id);
      window.setTimeout(() => {
        clearInterval(id);
        setReels((r) => { const n = [...r]; n[i] = target; return n; });
        setSpinning((s) => { const n = [...s]; n[i] = false; return n; });
        if (i === 2) setSpins((x) => x + 1);
      }, 900 + i * 600);
    });
  };

  // Draw composed face whenever reels change.
  useEffect(() => {
    const c = canvasRef.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || reels.length !== 3) return;
    let alive = true;
    Promise.all(reels.map((r) => loadImage(photos[r] ?? photos[0] ?? ""))).then((imgs) => {
      if (!alive) return;
      const band = SIZE / 3;
      imgs.forEach((img, i) => ctx.drawImage(img, 0, i * band, SIZE, band, 0, i * band, SIZE, band));
    }).catch(() => undefined);
    return () => { alive = false; };
  }, [reels, photos]);

  const download = () => {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement("a");
    a.download = `mugshot-mixer-${Date.now()}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  };

  const busy = spinning.some(Boolean);
  const ready = reels.length === 3 && !busy;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-3xl border border-ink/15 bg-surface p-5 shadow-brutal-sm">
        <h2 className="font-display text-xl font-semibold text-ink">1. Kumpulkan wajah</h2>
        <p className="mt-1 text-sm text-ink-soft">Jepret 2–{MAX_SLOT_PHOTOS} ekspresi berbeda (atau ajak teman), atau unggah foto.</p>
        <div className="relative mt-4 aspect-square overflow-hidden rounded-2xl bg-ink/10">
          <video ref={videoRef} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
          {status !== "ready" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
              {errorMessage && <p className="text-sm text-ink">{errorMessage}</p>}
              <button type="button" onClick={() => void startCamera()} className="rounded-full bg-vermilion px-5 py-2 text-sm font-semibold text-on-accent">
                {status === "requesting" ? "Menyalakan…" : "Nyalakan kamera"}
              </button>
            </div>
          )}
          {/* band guides */}
          <div className="pointer-events-none absolute inset-x-0 top-1/3 border-t border-dashed border-paper/70" />
          <div className="pointer-events-none absolute inset-x-0 top-2/3 border-t border-dashed border-paper/70" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={status !== "ready"} onClick={snap} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-paper disabled:opacity-40">Jepret</button>
          <label className="cursor-pointer rounded-full border border-ink/20 px-5 py-2 text-sm font-medium text-ink hover:bg-ochre">
            Unggah foto
            <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => void upload(e.target.files)} />
          </label>
          {photos.length > 0 && (
            <button type="button" onClick={() => { setPhotos([]); setReels([]); }} className="rounded-full px-4 py-2 text-sm text-ink-soft hover:text-ink">Kosongkan</button>
          )}
        </div>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
          {Array.from({ length: MAX_SLOT_PHOTOS }).map((_, i) => (
            <div key={i} className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-ink/15 bg-paper">
              {photos[i] && <img src={photos[i]} alt={`Wajah ${i + 1}`} className="h-full w-full object-cover" />}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-ink/15 bg-surface p-5 shadow-brutal-sm">
        <h2 className="font-display text-xl font-semibold text-ink">2. Tarik tuasnya</h2>
        <div className="mt-4 flex gap-3">
          <div className="relative aspect-square flex-1 overflow-hidden rounded-2xl border-4 border-ink bg-paper">
            <canvas ref={canvasRef} width={SIZE} height={SIZE} className="h-full w-full" />
            {reels.length !== 3 && (
              <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-ink-soft">
                {photos.length < 2 ? "Butuh minimal 2 foto dulu." : "Siap! Tarik tuasnya."}
              </p>
            )}
            {SLOT_BANDS.map((b, i) => (
              <span key={b} className={`absolute left-2 rounded-full bg-ink/70 px-2 py-0.5 text-xs text-paper ${spinning[i] ? "animate-pulse" : ""}`} style={{ top: `calc(${(i * 100) / 3}% + 6px)` }}>{b}</span>
            ))}
          </div>
          <button
            type="button"
            onClick={spin}
            disabled={photos.length < 2 || busy}
            aria-label="Putar slot"
            className="group flex w-14 flex-col items-center disabled:opacity-40"
          >
            <span className={`h-12 w-12 rounded-full bg-vermilion shadow-brutal-sm transition ${busy ? "translate-y-24" : "group-hover:translate-y-2"}`} />
            <span className="-mt-1 h-28 w-2 rounded-full bg-ink" />
          </button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={spin} disabled={photos.length < 2 || busy} className="rounded-full bg-vermilion px-5 py-2 text-sm font-semibold text-on-accent disabled:opacity-40">
            {busy ? "Berputar…" : "Putar!"}
          </button>
          <button type="button" onClick={download} disabled={!ready} className="rounded-full border border-ink/20 px-5 py-2 text-sm font-medium text-ink hover:bg-ochre disabled:opacity-40">Unduh wajah</button>
          {spins > 0 && <span className="text-sm text-ink-soft">Putaran ke-{spins}</span>}
        </div>
      </section>
    </div>
  );
}
