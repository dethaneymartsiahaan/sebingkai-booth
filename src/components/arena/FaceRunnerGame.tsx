import { useCallback, useEffect, useRef, useState } from "react";
import { useCamera } from "@/features/photobooth/useCamera";
import {
  GRAVITY, GROUND_Y, JUMP_VELOCITY, MAX_JUMPS, PLAYER_SIZE, PLAYER_X,
  collides, makeObstacle, scoreFor, speedAt, type Obstacle,
} from "@/lib/game/faceRunner";
import { sfx, startMusic, stopMusic, setMuted } from "@/lib/sfx";

const W = 900;
const H = 320;
const FACE = 240;
type Phase = "ready" | "playing" | "over";
interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string }

function cssVar(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

export function FaceRunnerGame() {
  const { videoRef, status, errorMessage, startCamera, stopCamera } = useCamera("user");
  const [face, setFace] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [mute, setMute] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const faceImg = useRef<HTMLImageElement | null>(null);
  const phaseRef = useRef<Phase>("ready");
  const g = useRef({
    y: GROUND_Y - PLAYER_SIZE, vy: 0, jumps: 0, rot: 0, squash: 0,
    distance: 0, cleared: 0, obstacles: [] as Obstacle[], nextGap: 500,
    particles: [] as Particle[], shake: 0, t: 0,
  });

  useEffect(() => {
    try { setBest(Number(localStorage.getItem("sebingkai-lari-best") ?? 0) || 0); } catch { /* ignore */ }
    try { const m = localStorage.getItem("sebingkai-lari-mute") === "1"; setMute(m); setMuted(m); } catch { /* ignore */ }
    return () => { stopCamera(); stopMusic(); };
  }, [stopCamera]);

  const toggleMute = () => {
    const m = !mute; setMute(m); setMuted(m);
    try { localStorage.setItem("sebingkai-lari-mute", m ? "1" : "0"); } catch { /* ignore */ }
    if (!m && phaseRef.current === "playing") startMusic();
  };

  useEffect(() => {
    if (!face) { faceImg.current = null; return; }
    const img = new Image();
    img.onload = () => { faceImg.current = img; };
    img.src = face;
  }, [face]);

  const cropTo = (src: CanvasImageSource, sw: number, sh: number, mirror: boolean) => {
    const c = document.createElement("canvas");
    c.width = FACE; c.height = FACE;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const s = Math.min(sw, sh) * 0.8;
    if (mirror) { ctx.translate(FACE, 0); ctx.scale(-1, 1); }
    ctx.drawImage(src, (sw - s) / 2, (sh - s) / 2.4, s, s, 0, 0, FACE, FACE);
    setFace(c.toDataURL("image/jpeg", 0.9));
    stopCamera();
  };

  const snap = () => {
    const v = videoRef.current;
    if (v?.videoWidth) cropTo(v, v.videoWidth, v.videoHeight, true);
  };

  const upload = (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => cropTo(img, img.naturalWidth, img.naturalHeight, false);
    img.src = URL.createObjectURL(f);
  };

  const burst = (x: number, y: number, n: number, colors: string[]) => {
    for (let i = 0; i < n; i++) {
      g.current.particles.push({
        x, y, vx: (Math.random() - 0.5) * 420, vy: -Math.random() * 360,
        life: 0.6 + Math.random() * 0.5, color: colors[i % colors.length] ?? "#fff",
      });
    }
  };

  const reset = () => {
    Object.assign(g.current, {
      y: GROUND_Y - PLAYER_SIZE, vy: 0, jumps: 0, rot: 0, squash: 0,
      distance: 0, cleared: 0, obstacles: [], nextGap: 500, particles: [], shake: 0,
    });
    setScore(0);
  };

  const action = useCallback(() => {
    const s = g.current;
    if (phaseRef.current === "ready" || phaseRef.current === "over") {
      reset();
      phaseRef.current = "playing";
      setPhase("playing");
      sfx.start();
      startMusic();
      return;
    }
    if (s.jumps < MAX_JUMPS) {
      s.vy = JUMP_VELOCITY * (s.jumps === 0 ? 1 : 0.85);
      s.jumps += 1;
      if (s.jumps === 1) sfx.jump(); else sfx.doubleJump();
      burst(PLAYER_X + PLAYER_SIZE / 2, s.y + PLAYER_SIZE, 10, [cssVar("--accent-vermilion", "#2f5bff"), "#ff5c93", "#ffd447"]);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON") return;
        e.preventDefault();
        action();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [action]);

  // Main loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.scale(dpr, dpr);
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const s = g.current;
      s.t += dt;
      const accent = cssVar("--accent-vermilion", "#2f5bff");
      const ink = cssVar("--ink-primary", "#0f1720");
      const sky = cssVar("--accent-sky", "#dce6ff");
      const paper = cssVar("--bg-paper", "#f6f7f9");
      const pink = "#ff5c93";
      const gold = "#ffd447";
      const playing = phaseRef.current === "playing";
      const speed = playing ? speedAt(s.distance) : 120;

      if (playing) {
        s.distance += speed * dt;
        s.vy += GRAVITY * dt;
        s.y += s.vy * dt;
        if (s.y >= GROUND_Y - PLAYER_SIZE) {
          if (s.jumps > 0) { s.squash = 1; sfx.land(); burst(PLAYER_X + PLAYER_SIZE / 2, GROUND_Y, 6, [ink, accent]); }
          s.y = GROUND_Y - PLAYER_SIZE; s.vy = 0; s.jumps = 0;
          s.rot = Math.round(s.rot / (Math.PI / 2)) * (Math.PI / 2);
        } else {
          s.rot += dt * 9;
        }
        s.squash = Math.max(0, s.squash - dt * 6);
        s.nextGap -= speed * dt;
        if (s.nextGap <= 0) {
          s.obstacles.push(makeObstacle(W + 20));
          s.nextGap = 260 + Math.random() * 380 + speed * 0.25;
        }
        const me = { x: PLAYER_X, y: s.y, w: PLAYER_SIZE, h: PLAYER_SIZE };
        for (const o of s.obstacles) {
          o.x -= speed * dt;
          if (!o.passed && o.x + o.w < PLAYER_X) {
            o.passed = true; s.cleared += 1;
            if (s.cleared % 10 === 0) sfx.milestone(); else sfx.point();
            burst(PLAYER_X, s.y, 4, [gold]);
          }
          if (collides(me, o, o.kind === "spike" ? 10 : 6)) {
            phaseRef.current = "over";
            setPhase("over");
            stopMusic();
            sfx.crash();
            s.shake = 14;
            burst(PLAYER_X + PLAYER_SIZE / 2, s.y + PLAYER_SIZE / 2, 40, [accent, pink, gold, ink]);
            const final = scoreFor(s.distance, s.cleared);
            setBest((b) => {
              const nb = Math.max(b, final);
              try { localStorage.setItem("sebingkai-lari-best", String(nb)); } catch { /* ignore */ }
              return nb;
            });
          }
        }
        s.obstacles = s.obstacles.filter((o) => o.x > -80);
        setScore(scoreFor(s.distance, s.cleared));
      } else {
        s.distance += speed * dt * 0.3;
      }
      s.shake = Math.max(0, s.shake - dt * 40);

      // ---- draw
      ctx.save();
      if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, sky); bg.addColorStop(1, paper);
      ctx.fillStyle = bg; ctx.fillRect(-20, -20, W + 40, H + 40);

      // sun / flash
      ctx.fillStyle = gold; ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.arc(760, 80, 46 + Math.sin(s.t * 2) * 3, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;

      // parallax photo-strip skyline
      const layers = [{ f: 0.15, c: accent, a: 0.12, h: 120 }, { f: 0.35, c: ink, a: 0.1, h: 80 }];
      for (const L of layers) {
        ctx.globalAlpha = L.a; ctx.fillStyle = L.c;
        const off = (s.distance * L.f) % 140;
        for (let i = -1; i < 9; i++) {
          const x = i * 140 - off;
          const hh = L.h + ((i * 37) % 50);
          ctx.beginPath(); ctx.roundRect(x, GROUND_Y - hh, 70, hh, 10); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // ground
      ctx.fillStyle = ink; ctx.fillRect(0, GROUND_Y, W, 3);
      ctx.fillStyle = ink; ctx.globalAlpha = 0.35;
      const goff = s.distance % 40;
      for (let x = -goff; x < W; x += 40) ctx.fillRect(x, GROUND_Y + 14, 18, 3);
      ctx.globalAlpha = 1;

      // obstacles
      for (const o of s.obstacles) {
        if (o.kind === "spike") {
          ctx.fillStyle = pink;
          const n = Math.max(1, Math.round(o.w / 22));
          const sw = o.w / n;
          for (let i = 0; i < n; i++) {
            ctx.beginPath();
            ctx.moveTo(o.x + i * sw, GROUND_Y); ctx.lineTo(o.x + i * sw + sw / 2, o.y); ctx.lineTo(o.x + (i + 1) * sw, GROUND_Y);
            ctx.closePath(); ctx.fill();
          }
        } else if (o.kind === "block") {
          ctx.fillStyle = ink;
          ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, 6); ctx.fill();
          ctx.fillStyle = paper;
          for (let yy = o.y + 6; yy < o.y + o.h - 10; yy += 16) ctx.fillRect(o.x + 7, yy, o.w - 14, 10);
        } else {
          const bob = Math.sin(s.t * 8 + o.x * 0.02) * 4;
          ctx.fillStyle = accent;
          ctx.beginPath(); ctx.roundRect(o.x, o.y + bob, o.w, o.h, 8); ctx.fill();
          ctx.fillStyle = gold;
          ctx.beginPath(); ctx.arc(o.x + o.w / 2, o.y + bob + o.h / 2, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = ink; ctx.fillRect(o.x - 6, o.y + bob - 4, o.w + 12, 3);
        }
      }

      // trail
      if (playing && s.jumps > 0) {
        ctx.fillStyle = accent;
        for (let i = 1; i <= 4; i++) {
          ctx.globalAlpha = 0.12 * (5 - i);
          ctx.fillRect(PLAYER_X - i * 14, s.y + 8 + i * 2, PLAYER_SIZE - 16, PLAYER_SIZE - 16);
        }
        ctx.globalAlpha = 1;
      }

      // player
      const over = phaseRef.current === "over";
      const sq = s.squash * 0.25;
      ctx.save();
      ctx.translate(PLAYER_X + PLAYER_SIZE / 2, s.y + PLAYER_SIZE / 2 + (sq * PLAYER_SIZE) / 2);
      ctx.rotate(over ? 0.4 : s.rot);
      ctx.scale(1 + sq, 1 - sq);
      const half = PLAYER_SIZE / 2;
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.roundRect(-half - 3, -half - 3, PLAYER_SIZE + 6, PLAYER_SIZE + 6, 10); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.roundRect(-half, -half, PLAYER_SIZE, PLAYER_SIZE, 8); ctx.clip();
      if (faceImg.current) {
        if (over) ctx.filter = "grayscale(1) contrast(1.2)";
        ctx.drawImage(faceImg.current, -half, -half, PLAYER_SIZE, PLAYER_SIZE);
        ctx.filter = "none";
      } else {
        ctx.fillStyle = gold; ctx.fillRect(-half, -half, PLAYER_SIZE, PLAYER_SIZE);
        ctx.fillStyle = ink;
        ctx.fillRect(-12, -8, 6, 8); ctx.fillRect(6, -8, 6, 8);
        ctx.fillRect(-10, 8, 20, 4);
      }
      ctx.restore();
      if (over) {
        ctx.strokeStyle = pink; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(14, 14); ctx.moveTo(14, -14); ctx.lineTo(-14, 14); ctx.stroke();
      }
      ctx.restore();

      // particles
      for (const p of s.particles) {
        p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 5, 5);
      }
      ctx.globalAlpha = 1;
      s.particles = s.particles.filter((p) => p.life > 0);
      ctx.restore();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <section className="rounded-3xl border border-ink/15 bg-surface p-5 shadow-brutal-sm">
        <h2 className="font-display text-xl font-semibold text-ink">1. Pasang wajahmu</h2>
        <p className="mt-1 text-sm text-ink-soft">Wajahmu jadi kotak pelari. Pasang ekspresi paling heboh!</p>
        <div className="relative mx-auto mt-4 aspect-square w-full max-w-[260px] overflow-hidden rounded-2xl bg-ink/10">
          {face && status !== "ready" ? (
            <img src={face} alt="Wajah pemain" className="h-full w-full object-cover" />
          ) : (
            <video ref={videoRef} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
          )}
          {!face && status !== "ready" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
              {errorMessage && <p className="text-sm text-ink">{errorMessage}</p>}
              <button type="button" onClick={() => void startCamera()} className="rounded-full bg-vermilion px-5 py-2 text-sm font-semibold text-on-accent">
                {status === "requesting" ? "Menyalakan…" : "Nyalakan kamera"}
              </button>
            </div>
          )}
          {status === "ready" && <div className="pointer-events-none absolute inset-[12%] rounded-2xl border-2 border-dashed border-paper/80" />}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {status === "ready" ? (
            <button type="button" onClick={snap} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-paper">Jepret wajah</button>
          ) : face ? (
            <button type="button" onClick={() => void startCamera()} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-paper">Foto ulang</button>
          ) : null}
          <label className="cursor-pointer rounded-full border border-ink/20 px-5 py-2 text-sm font-medium text-ink hover:bg-ochre">
            Unggah foto
            <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files)} />
          </label>
        </div>
        <ul className="mt-5 space-y-1.5 text-sm text-ink-soft">
          <li><b className="text-ink">Spasi / ketuk</b> — lompat</li>
          <li><b className="text-ink">Tekan lagi di udara</b> — lompat ganda</li>
          <li>Hindari duri pink, tumpukan film, dan drone kamera.</li>
        </ul>
      </section>

      <section className="min-w-0 rounded-3xl border border-ink/15 bg-surface p-4 shadow-brutal-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-xl font-semibold text-ink">2. Mulai lari</h2>
          <div className="flex flex-wrap gap-1.5 font-mono text-xs sm:gap-2 sm:text-sm">
            <span className="rounded-full bg-ink px-3 py-1 text-paper" data-testid="runner-score">{String(score).padStart(5, "0")}</span>
            <button type="button" onClick={toggleMute} aria-label={mute ? "Nyalakan suara" : "Matikan suara"} className="rounded-full border border-ink/20 px-3 py-1 text-ink">{mute ? "🔇" : "🔊"}</button>
            <span className="rounded-full bg-ochre px-3 py-1 text-ink">TOP {String(best).padStart(5, "0")}</span>
          </div>
        </div>
        <div className="relative mt-4 overflow-hidden rounded-2xl border-2 border-ink">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => { e.preventDefault(); action(); }}
            aria-label="Arena Grin Runner. Tekan spasi atau ketuk untuk lompat."
            className="block aspect-[900/320] w-full cursor-pointer touch-none select-none"
          />
          {phase !== "playing" && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 bg-paper/40 p-2 text-center backdrop-blur-[2px] sm:gap-2">
              <p className="font-display text-xl font-semibold text-ink sm:text-4xl">
                {phase === "over" ? "Wajahmu tersandung!" : face ? "Siap lari?" : "Main tanpa wajah?"}
              </p>
              {phase === "over" && <p className="text-ink-soft">Skor {score}{score >= best && score > 0 ? " · rekor baru!" : ""}</p>}
              <button
                type="button"
                onClick={action}
                className="pointer-events-auto mt-1 rounded-full bg-vermilion px-5 py-1.5 text-sm font-semibold text-on-accent transition hover:-translate-y-0.5 sm:mt-2 sm:px-6 sm:py-2.5 sm:text-base"
              >
                {phase === "over" ? "Main lagi" : "Mulai"}
              </button>
              <p className="hidden text-xs text-ink-soft sm:block">atau tekan Spasi</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
