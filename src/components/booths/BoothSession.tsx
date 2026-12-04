import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Ban,
  Camera,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import type { BoothTemplate } from "@/lib/templatesData";
import { planBoothLayout, type BoothMode, type PeopleCount } from "@/lib/boothLayout";
import { renderTemplateFrame } from "@/lib/canvas/templateRenderer";
import { downloadStripCanvas, exportCanvasToBlob } from "@/lib/canvas/stripRenderer";
import type { CapturedPhoto } from "@/lib/canvas/types";
import { sfx } from "@/lib/sfx";
import { useCamera } from "@/features/photobooth/useCamera";
import { CameraPermissionHelp } from "@/features/photobooth/CameraPermissionHelp";
import { useBoothPipeline } from "@/features/photobooth/useBoothPipeline";
import type { BoothRoom } from "@/features/photobooth/useBoothRoom";
import { BOOTH_BACKGROUNDS, backgroundById } from "@/lib/booth/backgrounds";
import { BOOTH_LOOKS, RESULT_LOOKS, applyColorLook, lookById, type BoothLook } from "@/lib/booth/looks";
import { Cutter, drawStage, renderCell, type PersonFeed } from "@/lib/booth/stage";
import {
  ROOM_STATUS_LABEL,
  capacityFor,
  photosForPlan,
  roomStatus,
  shotsForRoom,
  sortPeers,
  type PeerStage,
  type RoomStatus,
} from "@/lib/booth/roomLogic";

const STAGE_W = 1280;
const STAGE_H = 800;
const STATUS_ORDER: RoomStatus[] = ["waiting", "choosing", "getting-ready", "ready"];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Curtain({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const a = setTimeout(() => setOpen(true), 500);
    const b = setTimeout(onDone, 2200);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [onDone]);
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 flex overflow-hidden">
      <div className="booth-curtain-half h-full w-1/2" style={{ transform: open ? "translateX(-102%)" : "none" }} />
      <div className="booth-curtain-half h-full w-1/2" style={{ transform: open ? "translateX(102%)" : "none" }} />
    </div>
  );
}

function RemoteVideo({ stream, onElement }: { stream: MediaStream; onElement: (el: HTMLVideoElement | null) => void }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    void el.play().catch(() => { });
    onElement(el);
    return () => onElement(null);
  }, [stream, onElement]);
  return <video ref={ref} autoPlay playsInline />;
}

function LookThumb({ look }: { look: BoothLook }) {
  if (look.kind === "none") return <Ban size={20} aria-hidden="true" />;
  if (look.emoji) return <span className="text-xl leading-none">{look.emoji}</span>;
  return null;
}

function PickerTray({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      role="group"
      aria-label={title}
      className="absolute bottom-full left-1/2 z-20 mb-3 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-ink/25 bg-surface px-4 pb-3 pt-4 shadow-brutal-lg"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={`Tutup ${title}`}
        className="absolute -right-2 -top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-ink/25 bg-surface text-ink hover:bg-paper-warm"
      >
        <X size={13} aria-hidden="true" />
      </button>
      <div className="flex items-start gap-3 overflow-x-auto">{children}</div>
    </div>
  );
}

function PickerItem({
  label,
  selected,
  onClick,
  style,
  children,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={label}
      className="flex w-14 shrink-0 cursor-pointer flex-col items-center gap-1"
    >
      <span
        style={style}
        className={`flex items-center justify-center overflow-hidden rounded-full border bg-paper bg-cover bg-center text-ink transition-all ${selected ? "h-12 w-12 border-vermilion ring-3 ring-vermilion/40" : "h-10 w-10 border-ink/25 hover:border-ink"
          }`}
      >
        {children}
      </span>
      <span className={`text-center text-[10px] font-bold leading-tight ${selected ? "text-ink" : "text-transparent"}`}>
        {label}
      </span>
    </button>
  );
}

export function BoothSession({
  mode,
  template,
  templates,
  onSelectTemplate,
  room,
  roomCode,
  bgId,
  onBgChange,
  onStageChange,
}: {
  mode: BoothMode;
  template: BoothTemplate;
  templates: BoothTemplate[];
  onSelectTemplate: (id: string) => void;
  room: BoothRoom;
  roomCode: string;
  bgId: string;
  onBgChange: (id: string) => void;
  onStageChange: (stage: PeerStage) => void;
}) {
  const { videoRef, status: cameraStatus, errorMessage, startCamera, toggleFacingMode } = useCamera("user");
  const [curtain, setCurtain] = useState(true);
  const [phase, setPhase] = useState<"camera" | "shooting" | "result">("camera");
  const [lookId, setLookId] = useState("none");
  const [zoom, setZoom] = useState(1);
  const [tray, setTray] = useState<"filters" | "background" | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [shotLabel, setShotLabel] = useState("");
  const [flashKey, setFlashKey] = useState(0);
  const [copied, setCopied] = useState<"code" | "link" | null>(null);

  // result
  const [cells, setCells] = useState<string[][]>([]);
  const [shootId, setShootId] = useState(0);
  const [resultPeople, setResultPeople] = useState<PeopleCount>(1);
  const [resultLook, setResultLook] = useState("none");
  const [caption, setCaption] = useState(template.defaultCaption);
  const [showBrandMark, setShowBrandMark] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [holdUp, setHoldUp] = useState<number | null>(null);
  const renderedRef = useRef<HTMLCanvasElement | null>(null);

  const background = backgroundById(bgId);
  const pipeline = useBoothPipeline({
    videoRef,
    cameraReady: cameraStatus === "ready",
    lookId,
    needMask: background.src !== null,
    zoom,
  });

  const closeCurtain = useCallback(() => setCurtain(false), []);

  useEffect(() => {
    void startCamera("user");
    // start once when the booth opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => setCaption(template.defaultCaption), [template]);

  // my camera feed goes to everyone else in the booth
  const { setLocalVideoTrack } = room;
  useEffect(() => {
    setLocalVideoTrack(pipeline.videoTrack);
    return () => setLocalVideoTrack(null);
  }, [pipeline.videoTrack, setLocalVideoTrack]);

  const myStage: PeerStage =
    phase === "result" ? "result" : cameraStatus === "ready" && !curtain ? "ready" : "preparing";
  useEffect(() => onStageChange(myStage), [myStage, onStageChange]);

  // everyone in the booth, in the same order on every device
  const people = useMemo(
    () => sortPeers([{ id: room.selfId, joinedAt: room.joinedAt }, ...room.peers.map((p) => ({ id: p.id, joinedAt: p.joinedAt }))]),
    [room.selfId, room.joinedAt, room.peers],
  );
  const livePeople = Math.min(4, Math.max(1, people.length)) as PeopleCount;
  const status = roomStatus(room.peers.map((p) => p.stage));
  const canCapture = cameraStatus === "ready" && phase === "camera" && (mode === "solo" || (status === "ready" && room.peers.every((p) => p.id in room.remoteStreams)));
  const roomFull = people.length >= capacityFor(mode);

  // background image element
  const bgImages = useRef(new Map<string, HTMLImageElement>());
  const bgImage = useMemo(() => {
    if (!background.src || typeof Image === "undefined") return null;
    let img = bgImages.current.get(background.id);
    if (!img) {
      img = new Image();
      img.src = background.src;
      bgImages.current.set(background.id, img);
    }
    return img;
  }, [background]);

  // live stage painting
  const stageRef = useRef<HTMLCanvasElement | null>(null);
  const remoteEls = useRef(new Map<string, HTMLVideoElement>());
  const cutters = useRef(new Map<string, Cutter>());
  const liveRef = useRef({ people, bgImage, feedCanvas: pipeline.feedCanvas, selfId: room.selfId });
  liveRef.current = { people, bgImage, feedCanvas: pipeline.feedCanvas, selfId: room.selfId };

  const buildFeeds = useCallback((): PersonFeed[] => {
    const l = liveRef.current;
    return l.people.map((p) =>
      p.id === l.selfId
        ? { id: p.id, source: l.feedCanvas, mirror: true }
        : { id: p.id, source: remoteEls.current.get(p.id) ?? null, mirror: false },
    );
  }, []);

  useEffect(() => {
    if (phase === "result") return;
    let raf = 0;
    const paint = () => {
      raf = requestAnimationFrame(paint);
      const ctx = stageRef.current?.getContext("2d");
      if (ctx) drawStage(ctx, STAGE_W, STAGE_H, buildFeeds(), liveRef.current.bgImage, cutters.current);
    };
    raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
  }, [phase, buildFeeds, cameraStatus]);

  // snapping
  const shootingRef = useRef(false);
  const runSequence = useCallback(
    async (shots: number) => {
      if (shootingRef.current) return;
      shootingRef.current = true;
      setTray(null);
      setPhase("shooting");
      const count = Math.min(4, Math.max(1, liveRef.current.people.length)) as PeopleCount;
      const taken: string[][] = liveRef.current.people.map(() => []);
      const cellCutter = new Cutter();
      for (let s = 0; s < shots; s++) {
        setShotLabel(`Pose ${s + 1} dari ${shots}`);
        for (let c = 3; c >= 1; c--) {
          setCountdown(c);
          sfx.tick();
          await wait(800);
        }
        setCountdown(null);
        setFlashKey((k) => k + 1);
        sfx.shutter();
        await wait(90);
        buildFeeds().forEach((feed, i) => {
          const cell = renderCell(feed, liveRef.current.bgImage, cellCutter);
          taken[i]?.push(cell.toDataURL("image/jpeg", 0.92));
        });
        if (s < shots - 1) await wait(700);
      }
      await wait(350);
      setCells(taken);
      setResultPeople(count);
      setResultLook("none");
      setShootId((n) => n + 1);
      setPhase("result");
      shootingRef.current = false;
    },
    [buildFeeds],
  );

  const myPoses = useMemo(
    () => planBoothLayout(template.layout, livePeople).slots.reduce((m, s) => Math.max(m, s.pose + 1), 1),
    [template.layout, livePeople],
  );

  const handleCapture = () => {
    if (!canCapture) return;
    const shots = shotsForRoom([myPoses, ...room.peers.map((p) => p.poses)]);
    room.send({ t: "shoot", shots });
    void runSequence(shots);
  };

  const backToCamera = useCallback(() => {
    setHoldUp(null);
    setCells([]);
    setPreviewUrl(null);
    setPhase("camera");
  }, []);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const { subscribe } = room;
  useEffect(
    () =>
      subscribe((event) => {
        if (event.t === "shoot" && phaseRef.current === "camera") void runSequence(event.shots);
        if (event.t === "retake" && phaseRef.current === "result") setHoldUp(5);
      }),
    [subscribe, runSequence],
  );

  // "Hold up!" countdown for the friend who did not press retake
  useEffect(() => {
    if (holdUp === null) return;
    if (holdUp <= 0) {
      backToCamera();
      return;
    }
    const t = setTimeout(() => setHoldUp((v) => (v === null ? null : v - 1)), 1000);
    return () => clearTimeout(t);
  }, [holdUp, backToCamera]);

  const handleRetake = () => {
    if (mode !== "solo") room.send({ t: "retake" });
    backToCamera();
  };

  // result: recolour the snaps, then lay them into the chosen frame
  const resultPlan = useMemo(() => planBoothLayout(template.layout, resultPeople), [template.layout, resultPeople]);
  useEffect(() => {
    if (phase !== "result" || cells.length === 0) return;
    let cancelled = false;
    (async () => {
      const ordered = photosForPlan(resultPlan, cells);
      const photos: CapturedPhoto[] = await Promise.all(
        ordered.map(async (dataUrl, i) => {
          let url = dataUrl;
          if (resultLook !== "none") {
            const img = new Image();
            img.src = dataUrl;
            await img.decode();
            const c = document.createElement("canvas");
            c.width = img.naturalWidth;
            c.height = img.naturalHeight;
            const cx = c.getContext("2d");
            if (cx) {
              cx.drawImage(img, 0, 0);
              applyColorLook(cx, resultLook, 0, 0, c.width, c.height);
              url = c.toDataURL("image/jpeg", 0.92);
            }
          }
          return { id: `cell-${i}`, dataUrl: url, width: 1200, height: 900, capturedAt: shootId };
        }),
      );
      const canvas = await renderTemplateFrame(photos, template, resultPlan, { showBrandMark, caption });
      if (cancelled) return;
      renderedRef.current = canvas;
      setPreviewUrl(canvas.toDataURL("image/png"));
    })().catch(() => { });
    return () => {
      cancelled = true;
    };
  }, [phase, cells, resultPlan, resultLook, template, showBrandMark, caption, shootId]);

  // printer sound once per shoot, when the strip starts sliding out
  const printedShoot = useRef(-1);
  useEffect(() => {
    if (phase === "result" && previewUrl && printedShoot.current !== shootId) {
      printedShoot.current = shootId;
      sfx.print(2.8);
    }
  }, [phase, previewUrl, shootId]);

  const handleSave = async () => {
    if (renderedRef.current) await downloadStripCanvas(renderedRef.current, template.layout, "png");
  };

  const handleShare = async () => {
    const canvas = renderedRef.current;
    if (!canvas) return;
    setShareNote(null);
    try {
      const blob = await exportCanvasToBlob(canvas, "png");
      const file = new File([blob], "sebingkai.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Sebingkai" });
        return;
      }
      await downloadStripCanvas(canvas, template.layout, "png");
      setShareNote("Perangkat ini belum bisa berbagi langsung, jadi strip disimpan ke unduhan.");
    } catch {
      // sharing was cancelled
    }
  };

  const inviteLink = () => `${window.location.origin}/booths?code=${roomCode}`;
  const copyCode = () => {
    void navigator.clipboard?.writeText(roomCode).catch(() => { });
    setCopied("code");
    setTimeout(() => setCopied(null), 2000);
  };
  const shareLink = async () => {
    const url = inviteLink();
    try {
      if (navigator.share) {
        await navigator.share({ title: "Sebingkai", text: "Foto bareng yuk di bilik Sebingkai!", url });
        return;
      }
    } catch {
      return;
    }
    void navigator.clipboard?.writeText(url).catch(() => { });
    setCopied("link");
    setTimeout(() => setCopied(null), 2000);
  };

  const cameraBlocked =
    cameraStatus === "denied" || cameraStatus === "not-found" || cameraStatus === "in-use" || cameraStatus === "unsupported";
  const registerRemote = useCallback(
    (id: string) => (el: HTMLVideoElement | null) => {
      if (el) remoteEls.current.set(id, el);
      else remoteEls.current.delete(id);
    },
    [],
  );
  const remoteRegistrars = useMemo(
    () => Object.fromEntries(Object.keys(room.remoteStreams).map((id) => [id, registerRemote(id)])),
    [room.remoteStreams, registerRemote],
  );

  return (
    <div>
      {curtain && <Curtain onDone={closeCurtain} />}
      {flashKey > 0 && <div key={flashKey} aria-hidden="true" className="booth-flash pointer-events-none fixed inset-0 z-[60] bg-white" />}

      {/* raw camera and friends' feeds: needed for processing and sound, never shown directly */}
      <div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 h-px w-px overflow-hidden opacity-0">
        <video ref={videoRef} autoPlay playsInline muted />
        {Object.entries(room.remoteStreams).map(([id, stream]) => {
          const onElement = remoteRegistrars[id];
          return onElement ? <RemoteVideo key={id} stream={stream} onElement={onElement} /> : null;
        })}
      </div>

      {phase !== "result" ? (
        <div className="mx-auto max-w-3xl">
          <div className="relative overflow-hidden rounded-2xl border border-ink/25 bg-darkroom shadow-brutal-lg">
            {cameraBlocked ? (
              <div className="bg-surface p-6">
                <CameraPermissionHelp status={cameraStatus} errorMessage={errorMessage} onRetry={() => startCamera("user")} />
              </div>
            ) : (
              <div className="relative aspect-[16/10] w-full">
                <canvas
                  ref={stageRef}
                  width={STAGE_W}
                  height={STAGE_H}
                  role="img"
                  aria-label="Tampilan kamera bilik"
                  className="h-full w-full"
                />

                {mode !== "solo" && phase === "camera" && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div
                      role="status"
                      className="flex items-center gap-2.5 rounded-full bg-darkroom/85 px-4 py-2 text-xs font-semibold text-paper"
                    >
                      <span className="flex items-center gap-1" aria-hidden="true">
                        {STATUS_ORDER.map((s, i) => (
                          <span
                            key={s}
                            className={`h-2 w-2 rounded-full ${i <= STATUS_ORDER.indexOf(status) ? "bg-pink-pop" : "bg-paper/30"
                              } ${s === status && status !== "ready" ? "animate-pulse" : ""}`}
                          />
                        ))}
                      </span>
                      <span>{ROOM_STATUS_LABEL[status]}</span>
                    </div>
                  </div>
                )}

                {background.src && pipeline.maskStatus !== "ready" && (
                  <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-darkroom/85 px-3 py-1 text-[11px] font-semibold text-paper">
                    {pipeline.maskStatus === "failed" ? "Background belum bisa dipakai di perangkat ini" : "Menyiapkan background…"}
                  </div>
                )}

                {countdown !== null && (
                  <div aria-live="polite" className="absolute inset-0 flex flex-col items-center justify-center bg-darkroom/40">
                    <span className="rounded-full bg-darkroom px-3 py-1 text-xs font-bold uppercase text-paper">{shotLabel}</span>
                    <div className="mt-3 flex h-24 w-24 items-center justify-center rounded-full bg-vermilion font-display text-6xl font-bold text-paper">
                      {countdown}
                    </div>
                  </div>
                )}

                {phase === "camera" && (
                  <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-darkroom/85 p-1">
                    {[1, 2].map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setZoom(z)}
                        aria-pressed={zoom === z}
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-bold ${zoom === z ? "bg-surface text-ink" : "text-paper"
                          }`}
                      >
                        {z}x
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {mode !== "solo" && !roomFull && (
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 rounded-2xl border border-ink/25 bg-surface p-4 shadow-brutal sm:flex sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-vermilion" />
                  <span className="font-display text-base font-bold text-ink">Undang pasangan, teman, atau keluarga</span>
                </div>
                <p className="mt-1 text-[11px] font-bold text-ink-soft">Privat &amp; aman · Hanya lewat undangan</p>
              </div>
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  onClick={copyCode}
                  className="inline-flex min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-ink/25 bg-paper px-2 py-2 text-[11px] font-extrabold text-ink hover:bg-paper-warm sm:px-3.5 sm:text-xs"
                >
                  {copied === "code" ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  <span>Kode bilik: {roomCode}</span>
                </button>
                <button
                  type="button"
                  onClick={shareLink}
                  className="inline-flex min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-ink/25 bg-vermilion px-2 py-2 text-[11px] font-extrabold text-paper sm:px-4 sm:text-xs"
                >
                  <Share2 size={14} aria-hidden="true" />
                  <span>{copied === "link" ? "Link tersalin!" : "Bagikan link undangan"}</span>
                </button>
              </div>
            </div>
          )}

          <div className="relative mt-6 flex flex-col items-center gap-4">
            {tray === "filters" && (
              <PickerTray title="Filters" onClose={() => setTray(null)}>
                {BOOTH_LOOKS.map((look) => (
                  <PickerItem
                    key={look.id}
                    label={look.label}
                    selected={lookId === look.id}
                    onClick={() => setLookId(look.id)}
                    style={{ background: look.swatch }}
                  >
                    <LookThumb look={look} />
                  </PickerItem>
                ))}
              </PickerTray>
            )}
            {tray === "background" && (
              <PickerTray title="Background" onClose={() => setTray(null)}>
                {BOOTH_BACKGROUNDS.map((bg) => (
                  <PickerItem
                    key={bg.id}
                    label={bg.label}
                    selected={bgId === bg.id}
                    onClick={() => onBgChange(bg.id)}
                    {...(bg.src ? { style: { backgroundImage: `url(${bg.src})` } } : {})}
                  >
                    {!bg.src && <Ban size={20} aria-hidden="true" />}
                  </PickerItem>
                ))}
              </PickerTray>
            )}

            <div className="flex items-center gap-5">
              {(
                [
                  { id: "filters", label: "Filters", icon: <Sparkles size={18} aria-hidden="true" /> },
                  { id: "background", label: "Background", icon: <ImageIcon size={18} aria-hidden="true" /> },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  disabled={phase !== "camera"}
                  onClick={() => setTray((t) => (t === b.id ? null : b.id))}
                  aria-expanded={tray === b.id}
                  className={`flex cursor-pointer flex-col items-center gap-1 text-[11px] font-bold disabled:opacity-40 ${tray === b.id ? "text-vermilion" : "text-ink"
                    }`}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/25 bg-surface shadow-brutal-sm">
                    {b.icon}
                  </span>
                  <span>{b.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {mode !== "solo" ? (
                <button
                  type="button"
                  onClick={() => void room.setMic(!room.micOn)}
                  aria-label={room.micOn ? "Bisukan mikrofon" : "Nyalakan mikrofon"}
                  aria-pressed={room.micOn}
                  className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border border-ink/25 shadow-brutal-sm ${room.micOn ? "bg-mint-pop text-ink" : "bg-surface text-ink"
                    }`}
                >
                  {room.micOn ? <Mic size={18} aria-hidden="true" /> : <MicOff size={18} aria-hidden="true" />}
                </button>
              ) : (
                <span className="h-12 w-12" aria-hidden="true" />
              )}

              <button
                type="button"
                onClick={handleCapture}
                disabled={!canCapture}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-ink/25 bg-ink px-5 py-3.5 text-xs font-extrabold uppercase tracking-wider text-paper shadow-brutal disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2.5 sm:px-8 sm:text-sm"
              >
                <Camera size={18} aria-hidden="true" />
                <span>{phase === "shooting" ? "Memotret…" : "Capture"}</span>
              </button>

              <button
                type="button"
                onClick={() => void toggleFacingMode()}
                disabled={phase !== "camera"}
                aria-label="Putar kamera depan atau belakang"
                className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border border-ink/25 bg-surface text-ink shadow-brutal-sm disabled:opacity-40"
              >
                <RefreshCw size={18} aria-hidden="true" />
              </button>
            </div>
            {room.micError && <p className="text-xs font-bold text-vermilion">{room.micError}</p>}
          </div>
        </div>
      ) : (
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-8 md:grid-cols-12">
          <div className="flex flex-col items-center md:col-span-5">
            <div className="relative z-10 h-6 w-[85%] max-w-xs rounded-full border border-ink/25 bg-surface shadow-brutal">
              <div className="absolute inset-x-4 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-ink" />
            </div>
            <div className="-mt-3 w-[70%] max-w-[260px] overflow-hidden pb-2">
              {previewUrl ? (
                <img
                  key={shootId}
                  src={previewUrl}
                  alt="Hasil photostrip Sebingkai"
                  className="booth-print w-full shadow-brutal"
                />
              ) : (
                <div className="aspect-[1/3] w-full animate-pulse bg-paper-warm" />
              )}
            </div>
          </div>

          <div className="space-y-6 md:col-span-7">
            <h2 className="font-display text-3xl font-bold text-ink">Fotonya sudah jadi!</h2>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink-soft">Filters</h3>
              <div className="mt-2 flex flex-wrap gap-3">
                {RESULT_LOOKS.map((look) => (
                  <PickerItem
                    key={look.id}
                    label={look.label}
                    selected={resultLook === look.id}
                    onClick={() => setResultLook(look.id)}
                    style={{ background: look.swatch }}
                  >
                    <LookThumb look={look} />
                  </PickerItem>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink-soft">Gaya Strip</h3>
              <div className="mt-2 flex gap-2.5 overflow-x-auto pb-2">
                {templates.map((t) => {
                  const selected = t.id === template.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTemplate(t.id)}
                      aria-pressed={selected}
                      className={`flex w-20 shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-xl border p-2 ${selected ? "border-vermilion bg-surface ring-3 ring-vermilion/40" : "border-ink/25 bg-surface"
                        }`}
                    >
                      <span
                        className="flex h-16 w-10 flex-col gap-0.5 rounded-sm border-2 p-0.5"
                        style={{ backgroundColor: t.frameBg, borderColor: t.frameBorder }}
                      >
                        {[0, 1, 2].map((i) => (
                          <span key={i} className="flex-1 rounded-[1px]" style={{ backgroundColor: t.accentColor }} />
                        ))}
                      </span>
                      <span className="w-full truncate text-center text-[10px] font-bold text-ink">{t.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div>
                <label htmlFor="result-caption" className="block text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Catatan Bingkai
                </label>
                <input
                  id="result-caption"
                  type="text"
                  maxLength={42}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-ink/25 bg-paper px-3.5 py-2 text-sm text-ink"
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 pb-2 text-xs font-bold text-ink">
                <input
                  type="checkbox"
                  checked={showBrandMark}
                  onChange={(e) => setShowBrandMark(e.target.checked)}
                  className="h-4 w-4 accent-vermilion"
                />
                <span>Tanda &ldquo;sebingkai&rdquo;</span>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-ink/25 pt-5 sm:flex sm:flex-wrap sm:gap-3">
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-ink/25 bg-surface px-2 py-3 text-xs font-extrabold uppercase text-ink sm:gap-2 sm:px-5"
              >
                <RotateCcw size={15} aria-hidden="true" /> Retake
              </button>
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={!previewUrl}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-ink/25 bg-ink px-2 py-3 text-xs font-extrabold uppercase text-paper disabled:opacity-50 sm:gap-2 sm:px-5"
              >
                <Download size={15} aria-hidden="true" /> Save
              </button>
              <button
                type="button"
                onClick={() => void handleShare()}
                disabled={!previewUrl}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-ink/25 bg-vermilion px-2 py-3 text-xs font-extrabold uppercase text-paper disabled:opacity-50 sm:gap-2 sm:px-5"
              >
                <Share2 size={15} aria-hidden="true" /> Share
              </button>
            </div>
            {shareNote && <p className="text-xs font-semibold text-ink-soft">{shareNote}</p>}
          </div>
        </div>
      )}

      {holdUp !== null && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 sm:items-center">
          <div
            role="alertdialog"
            aria-labelledby="holdup-title"
            aria-describedby="holdup-text"
            className="w-full max-w-sm rounded-t-3xl bg-surface p-6 text-center shadow-brutal-lg sm:rounded-3xl"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-pink-pop/25 text-vermilion">
              <Camera size={22} aria-hidden="true" />
            </span>
            <h2 id="holdup-title" className="mt-3 font-display text-2xl font-bold text-ink">
              Tunggu Dulu!
            </h2>
            <p id="holdup-text" className="mt-1 text-sm text-ink-soft">
              Temanmu ingin foto ulang. Simpan strip-mu sebelum hilang.
            </p>
            <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-paper-warm">
              <div className="h-full bg-vermilion transition-all duration-1000 ease-linear" style={{ width: `${(holdUp / 5) * 100}%` }} />
            </div>
            <p className="mt-2 text-xs text-ink-soft">
              Foto ulang otomatis dalam <span className="font-bold text-vermilion">{holdUp}d</span>
            </p>
            <button
              type="button"
              onClick={() => void handleSave()}
              className="mt-4 w-full cursor-pointer rounded-xl bg-ink py-3 text-sm font-extrabold text-paper"
            >
              Simpan
            </button>
            <button
              type="button"
              onClick={backToCamera}
              className="mt-2 w-full cursor-pointer rounded-xl border border-ink/25 bg-surface py-3 text-sm font-extrabold text-ink"
            >
              Foto Ulang Sekarang
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
