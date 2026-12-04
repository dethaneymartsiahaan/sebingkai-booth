"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type FacingMode = "user" | "environment";

export type CameraStatus =
  | "idle"
  | "requesting"
  | "ready"
  | "denied"
  | "not-found"
  | "in-use"
  | "unsupported"
  | "error";

export interface UseCameraReturn {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  errorMessage: string | null;
  facingMode: FacingMode;
  hasMultipleCameras: boolean;
  startCamera: (mode?: FacingMode) => Promise<void>;
  stopCamera: () => void;
  toggleFacingMode: () => Promise<void>;
}

function classifyCameraError(err: unknown): {
  status: CameraStatus;
  message: string;
} {
  if (!(err instanceof Error)) {
    return {
      status: "error",
      message: "Kamera gagal dinyalakan. Coba muat ulang halaman.",
    };
  }

  switch (err.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return {
        status: "denied",
        message: "Izin kamera masih diblokir di browser kamu.",
      };
    case "NotFoundError":
    case "DevicesNotFoundError":
      return {
        status: "not-found",
        message: "Kamera tidak terdeteksi di perangkat ini.",
      };
    case "NotReadableError":
    case "TrackStartError":
      return {
        status: "in-use",
        message:
          "Kamera sedang dipakai aplikasi lain (misalnya Zoom atau WhatsApp). Tutup dulu lalu coba lagi.",
      };
    case "OverconstrainedError":
      return {
        status: "error",
        message: "Kamera tidak mendukung mode yang dipilih. Coba ganti kamera lain.",
      };
    default:
      return {
        status: "error",
        message: "Kamera belum bisa diakses. Pastikan halaman dibuka lewat HTTPS atau localhost.",
      };
  }
}

export function useCamera(initialFacing: FacingMode = "user"): UseCameraReturn {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const [status, setStatus] = useState<CameraStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<FacingMode>(initialFacing);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const stopCamera = useCallback(() => {
    requestIdRef.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (requestedMode?: FacingMode) => {
      const mode = requestedMode ?? facingMode;

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setStatus("unsupported");
        setErrorMessage(
          "Browser ini belum mendukung akses kamera. Pakai Chrome, Safari, Firefox, atau Edge versi terbaru."
        );
        return;
      }

      stopCamera();
      const currentRequestId = ++requestIdRef.current;
      setStatus("requesting");
      setErrorMessage(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        // Prevent leaked active camera tracks if unmounted or superseded
        if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        setFacingMode(mode);

        if (videoRef.current) {
          const videoEl = videoRef.current;
          videoEl.srcObject = stream;
          if (videoEl.readyState < 2) {
            await new Promise<void>((resolve) => {
              const onReady = () => {
                videoEl.removeEventListener("loadeddata", onReady);
                clearTimeout(timer);
                resolve();
              };
              const timer = setTimeout(onReady, 3000);
              videoEl.addEventListener("loadeddata", onReady, { once: true });
            });
          }
          await videoEl.play().catch(() => {
            // Safari may settle autoplay via playsinline + muted once metadata loads
          });
        }

        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === "videoinput");
          setHasMultipleCameras(videoInputs.length > 1);
        } catch {
          setHasMultipleCameras(false);
        }

        setStatus("ready");
      } catch (err) {
        const classified = classifyCameraError(err);
        setStatus(classified.status);
        setErrorMessage(classified.message);
      }
    },
    [facingMode, stopCamera]
  );

  const toggleFacingMode = useCallback(async () => {
    const next: FacingMode = facingMode === "user" ? "environment" : "user";
    await startCamera(next);
  }, [facingMode, startCamera]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopCamera();
    };
  }, [stopCamera]);

  return {
    videoRef,
    status,
    errorMessage,
    facingMode,
    hasMultipleCameras,
    startCamera,
    stopCamera,
    toggleFacingMode,
  };
}
