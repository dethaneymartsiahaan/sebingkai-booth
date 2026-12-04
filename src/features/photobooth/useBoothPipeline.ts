import { useEffect, useRef, useState, type RefObject } from "react";
import type { FaceDetector, ImageSegmenter } from "@mediapipe/tasks-vision";
import { applyColorLook, drawSticker, lookById, type FacePoints } from "@/lib/booth/looks";
import { FEED_H, FEED_W } from "@/lib/booth/stage";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const SEGMENTER_MODEL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";
const FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";

export type EngineStatus = "idle" | "loading" | "ready" | "failed";

interface Engines {
  segmenter: ImageSegmenter | null;
  detector: FaceDetector | null;
  segState: EngineStatus;
  detState: EngineStatus;
}

async function withDelegates<T>(make: (delegate: "GPU" | "CPU") => Promise<T>): Promise<T> {
  try {
    return await make("GPU");
  } catch {
    return await make("CPU");
  }
}

export interface BoothPipeline {
  /** Own feed: camera with filter on the left half, cut-out mask on the right half. */
  feedCanvas: HTMLCanvasElement | null;
  /** The same feed as a video track for the others in the booth. */
  videoTrack: MediaStreamTrack | null;
  /** Whether the person cut-out for scene backgrounds is available. */
  maskStatus: EngineStatus;
}

/**
 * Turns the raw camera into the booth feed: crops it, bakes in the chosen
 * filter or face sticker, and adds the cut-out mask used for scene backgrounds.
 */
export function useBoothPipeline(opts: {
  videoRef: RefObject<HTMLVideoElement | null>;
  cameraReady: boolean;
  lookId: string;
  needMask: boolean;
  zoom: number;
}): BoothPipeline {
  const { videoRef, cameraReady } = opts;
  const live = useRef({ lookId: opts.lookId, needMask: opts.needMask, zoom: opts.zoom });
  live.current = { lookId: opts.lookId, needMask: opts.needMask, zoom: opts.zoom };

  const [feedCanvas, setFeedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [videoTrack, setVideoTrack] = useState<MediaStreamTrack | null>(null);
  const [maskStatus, setMaskStatus] = useState<EngineStatus>("idle");
  const engines = useRef<Engines>({ segmenter: null, detector: null, segState: "idle", detState: "idle" });

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = FEED_W * 2;
    canvas.height = FEED_H;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#11131a";
      ctx.fillRect(0, 0, FEED_W, FEED_H);
      ctx.fillStyle = "#fff";
      ctx.fillRect(FEED_W, 0, FEED_W, FEED_H);
    }
    setFeedCanvas(canvas);
    let track: MediaStreamTrack | null = null;
    try {
      track = canvas.captureStream(24).getVideoTracks()[0] ?? null;
    } catch {
      track = null;
    }
    setVideoTrack(track);
    const held = engines.current;
    return () => {
      track?.stop();
      held.segmenter?.close();
      held.detector?.close();
      held.segmenter = null;
      held.detector = null;
      held.segState = "idle";
      held.detState = "idle";
    };
  }, []);

  useEffect(() => {
    if (!feedCanvas || !cameraReady) return;
    const ctx = feedCanvas.getContext("2d");
    if (!ctx) return;
    const maskCanvas = document.createElement("canvas");
    let maskImage: ImageData | null = null;
    let raf = 0;
    let last = 0;
    let stopped = false;
    let lastFace: FacePoints | null = null;
    let lastFaceAt = 0;
    const e = engines.current;

    const loadSegmenter = async () => {
      e.segState = "loading";
      setMaskStatus("loading");
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const files = await vision.FilesetResolver.forVisionTasks(WASM_URL);
        e.segmenter = await withDelegates((delegate) =>
          vision.ImageSegmenter.createFromOptions(files, {
            baseOptions: { modelAssetPath: SEGMENTER_MODEL, delegate },
            runningMode: "VIDEO",
            outputConfidenceMasks: true,
            outputCategoryMask: false,
          }),
        );
        e.segState = "ready";
        setMaskStatus("ready");
      } catch (err) {
        console.error("Cut-out engine failed to load", err);
        e.segState = "failed";
        setMaskStatus("failed");
      }
    };
    const loadDetector = async () => {
      e.detState = "loading";
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const files = await vision.FilesetResolver.forVisionTasks(WASM_URL);
        e.detector = await withDelegates((delegate) =>
          vision.FaceDetector.createFromOptions(files, {
            baseOptions: { modelAssetPath: FACE_MODEL, delegate },
            runningMode: "VIDEO",
          }),
        );
        e.detState = "ready";
      } catch (err) {
        console.error("Face sticker engine failed to load", err);
        e.detState = "failed";
      }
    };

    const frame = (now: number) => {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      if (now - last < 38) return;
      last = now;
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth < 2) return;
      const { lookId, needMask, zoom } = live.current;
      const look = lookById(lookId);
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      // centred crop to the feed shape, tighter when zoomed in
      const scale = Math.max(FEED_W / vw, FEED_H / vh) * Math.max(1, zoom);
      const sw = FEED_W / scale;
      const sh = FEED_H / scale;
      const sx = (vw - sw) / 2;
      const sy = (vh - sh) / 2;

      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, FEED_W, FEED_H);

      if (look.kind === "sticker") {
        if (e.detState === "idle") void loadDetector();
        if (e.detector) {
          try {
            const found = e.detector.detectForVideo(video, now).detections[0];
            const k = found?.keypoints;
            const p0 = k?.[0];
            const p1 = k?.[1];
            const p2 = k?.[2];
            if (p0 && p1 && p2) {
              const map = (p: { x: number; y: number }) => ({
                x: ((p.x * vw - sx) / sw) * FEED_W,
                y: ((p.y * vh - sy) / sh) * FEED_H,
              });
              lastFace = { eyeA: map(p0), eyeB: map(p1), nose: map(p2) };
              lastFaceAt = now;
            }
          } catch {
            // a dropped detection just keeps the previous sticker position
          }
        }
        if (lastFace && now - lastFaceAt < 500) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, FEED_W, FEED_H);
          ctx.clip();
          drawSticker(ctx, look.id, lastFace);
          ctx.restore();
        }
      } else if (look.kind === "color") {
        applyColorLook(ctx, look.id, 0, 0, FEED_W, FEED_H);
      }

      // right half: who is "person" (white) and what is background (black)
      let painted = false;
      if (needMask) {
        if (e.segState === "idle") void loadSegmenter();
        if (e.segmenter) {
          try {
            const res = e.segmenter.segmentForVideo(video, now);
            const masks = res.confidenceMasks;
            const m = masks?.[masks.length - 1];
            if (m) {
              const mw = m.width;
              const mh = m.height;
              const values = m.getAsFloat32Array();
              if (!maskImage || maskImage.width !== mw || maskImage.height !== mh) {
                maskCanvas.width = mw;
                maskCanvas.height = mh;
                maskImage = new ImageData(mw, mh);
              }
              const d = maskImage.data;
              for (let i = 0; i < values.length; i++) {
                const v = ((values[i] ?? 0) - 0.3) * 2.5 * 255;
                const c = v < 0 ? 0 : v > 255 ? 255 : v;
                const o = i * 4;
                d[o] = c;
                d[o + 1] = c;
                d[o + 2] = c;
                d[o + 3] = 255;
              }
              maskCanvas.getContext("2d")?.putImageData(maskImage, 0, 0);
              ctx.imageSmoothingEnabled = true;
              ctx.drawImage(
                maskCanvas,
                (sx / vw) * mw,
                (sy / vh) * mh,
                (sw / vw) * mw,
                (sh / vh) * mh,
                FEED_W,
                0,
                FEED_W,
                FEED_H,
              );
              painted = true;
            }
            res.close();
          } catch {
            painted = false;
          }
        }
      }
      if (!painted) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(FEED_W, 0, FEED_W, FEED_H);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
    };
  }, [feedCanvas, cameraReady, videoRef]);

  return { feedCanvas, videoTrack, maskStatus };
}
