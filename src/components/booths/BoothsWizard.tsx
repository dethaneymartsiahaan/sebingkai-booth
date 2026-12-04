
import { useCallback, useEffect, useMemo, useState } from "react";
import { useBlocker } from "@tanstack/react-router";
import { Check, LockKeyhole, Star, User } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { shouldConfirmBoothExit } from "@/lib/booth/exitGuard";
import { type BoothTemplate } from "@/lib/templatesData";
import { useSuspenseQuery } from "@tanstack/react-query";
import { templatesQuery } from "@/lib/templatesQuery";
import { newTemplateDesign, templateDesignSchema } from "@/lib/communityTemplates";
import {
  peopleForMode,
  planBoothLayout,
  type BoothMode,
  type PeopleCount,
} from "@/lib/boothLayout";
import { useBoothRoom } from "@/features/photobooth/useBoothRoom";
import { BoothSession } from "@/components/booths/BoothSession";
import {
  ROOM_CODE_LENGTH,
  joinVerdict,
  normalizeRoomCode,
  posesNeeded,
  type PeerStage,
} from "@/lib/booth/roomLogic";
import { sampleUrl } from "@/lib/boothSamples";

type WizardStep = 1 | 2 | 3;


function PeopleIcon({ count }: { count: 1 | 2 | 4 }) {
  return (
    <span className={count === 4 ? "grid grid-cols-2 gap-0.5" : "flex items-center justify-center gap-0.5"} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <User key={index} size={count === 4 ? 15 : 21} strokeWidth={2.4} />
      ))}
    </span>
  );
}

function generateRoomCode(len = 6): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function FramePreview({ tpl, people }: { tpl: BoothTemplate; people: PeopleCount }) {
  const plan = planBoothLayout(tpl.layout, people);
  const isStrip = tpl.layout === "strip3" || tpl.layout === "strip4";
  const width = isStrip ? (plan.cols === 1 ? "w-32" : "w-40") : "w-44";
  return (
    <div
      className={`${width} rounded-md border-2 p-2`}
      style={{ backgroundColor: tpl.frameBg, borderColor: tpl.frameBorder, color: tpl.frameText }}
    >
      <div className="mb-1.5 flex items-center gap-1">
        <span
          className="truncate rounded-full px-1.5 py-px text-[8px] font-extrabold uppercase"
          style={{ backgroundColor: tpl.badgeBg, color: tpl.badgeText }}
        >
          {tpl.name}
        </span>
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${plan.cols}, minmax(0, 1fr))` }}>
        {plan.slots.map((slot, idx) => (
          <div
            key={idx}
            className="relative overflow-hidden rounded-sm border"
            style={{ aspectRatio: String(plan.cellAspect), borderColor: tpl.frameBorder }}
          >
            <img
              src={sampleUrl(slot.person, slot.pose)}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
              style={{ filter: tpl.filterCss || undefined }}
            />
          </div>
        ))}
      </div>
      <div className={`${tpl.layout === "polaroid" ? "py-3" : "pt-1.5"} text-center text-[8px] font-bold opacity-80`}>
        {tpl.defaultCaption}
      </div>
    </div>
  );
}

export function BoothsWizard({
  initialMode: initialModeParam,
  initialTemplateId,
  initialCode,
}: {
  initialMode: BoothMode | null;
  initialTemplateId: string | null;
  initialCode: string | null;
}) {

  const { data: localTemplates } = useSuspenseQuery(templatesQuery);
  // friends' own designs arrive through the booth and join the picker
  const [sharedDesigns, setSharedDesigns] = useState<BoothTemplate[]>([]);
  const templates = useMemo<BoothTemplate[]>(() => {
    const ids = new Set(localTemplates.map((t) => t.id));
    return [...localTemplates, ...sharedDesigns.filter((t) => !ids.has(t.id))];
  }, [localTemplates, sharedDesigns]);
  const myDesigns = useMemo(() => localTemplates.filter((t) => t.category === "Karya Pengguna").slice(0, 8), [localTemplates]);
  const [step, setStep] = useState<WizardStep>(
    initialModeParam ? 2 : 1
  );
  const [mode, setMode] = useState<BoothMode>(
    initialModeParam && ["solo", "duo", "squad"].includes(initialModeParam)
      ? initialModeParam
      : "duo"
  );
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [joinFeedback, setJoinFeedback] = useState<string | null>(null);
  const [pendingStep, setPendingStep] = useState<WizardStep | null>(null);

  // Step 02: Style state
  const [styleTab, setStyleTab] = useState<"strips" | "instant">(() => {
    const t = templates.find((x) => x.id === initialTemplateId);
    return t && (t.layout === "polaroid" || t.layout === "grid2x2") ? "instant" : "strips";
  });
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    initialTemplateId && templates.some((t) => t.id === initialTemplateId)
      ? initialTemplateId
      : "purple-hush"
  );

  const [squadSize, setSquadSize] = useState<3 | 4>(4);
  const people = peopleForMode(mode, squadSize);

  const selectedTemplate: BoothTemplate =
    templates.find((t) => t.id === selectedTemplateId) ??
    newTemplateDesign();


  // The booth is shared through a short code: the host gets one, a guest types one in.
  const [hostCode] = useState<string>(() => generateRoomCode(ROOM_CODE_LENGTH));
  const [guestCode, setGuestCode] = useState<string | null>(initialCode);
  const [knocking, setKnocking] = useState<boolean>(initialCode !== null);
  const [myStage, setMyStage] = useState<PeerStage>("preparing");
  const [bg, setBg] = useState<{ id: string; at: number }>({ id: "asli", at: 0 });

  const roomCode = guestCode ?? hostCode;
  const inRoom = guestCode !== null || (mode !== "solo" && step >= 2);
  const exitGuardActive = shouldConfirmBoothExit(step, guestCode !== null);
  const exitBlocker = useBlocker({
    shouldBlockFn: useCallback(() => exitGuardActive, [exitGuardActive]),
    enableBeforeUnload: exitGuardActive,
    withResolver: true,
  });
  const stageNow: PeerStage = knocking ? "knocking" : step === 3 ? myStage : "style";
  const plan = planBoothLayout(selectedTemplate.layout, people);
  const poseTotal = plan.slots.length;

  const room = useBoothRoom({
    code: inRoom ? roomCode : null,
    mode,
    stage: stageNow,
    poses: posesNeeded(plan),
    bgId: bg.id,
    bgAt: bg.at,
    designs: myDesigns,
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [step]);

  useEffect(() => {
    const out: BoothTemplate[] = [];
    for (const p of room.peers) for (const d of p.designs ?? []) {
      const parsed = templateDesignSchema.safeParse(d);
      const id = (d as { id?: unknown } | null)?.id;
      if (parsed.success && typeof id === "string" && !out.some((t) => t.id === id)) out.push({ ...parsed.data, id });
    }
    setSharedDesigns((prev) => (JSON.stringify(prev) === JSON.stringify(out) ? prev : out));
  }, [room.peers]);

  // the scene everyone stands in is whichever one was picked last, by anyone
  const sharedBgId = room.peers.reduce((best, p) => (p.bgAt > best.at ? { id: p.bgId, at: p.bgAt } : best), bg).id;
  const handleBgChange = useCallback((id: string) => setBg({ id, at: Date.now() }), []);

  // a guest waits at the door until we know the booth exists and has room
  useEffect(() => {
    if (!knocking || !room.synced) return;
    const verdict = joinVerdict(room.peers);
    const host = room.peers[0];
    if (verdict === "ok" && host) {
      setMode(host.mode);
      setJoinFeedback(null);
      setKnocking(false);
      setStep(2);
      return;
    }
    setJoinFeedback(
      verdict === "full"
        ? "Bilik ini sudah penuh."
        : "Kode bilik tidak ditemukan. Pastikan temanmu sudah membuka biliknya.",
    );
    setKnocking(false);
    setGuestCode(null);
  }, [knocking, room.synced, room.peers]);

  const leaveRoom = () => {
    setGuestCode(null);
    setKnocking(false);
  };

  const goToStep = (next: WizardStep) => {
    if (next === step) return;
    if (next < step && exitGuardActive) {
      setPendingStep(next);
      return;
    }
    if (next === 1) leaveRoom();
    setStep(next);
  };

  const cancelExit = () => {
    setPendingStep(null);
    if (exitBlocker.status === "blocked") exitBlocker.reset();
  };

  const confirmExit = () => {
    if (pendingStep !== null) {
      if (pendingStep === 1) leaveRoom();
      setStep(pendingStep);
      setPendingStep(null);
      return;
    }
    if (exitBlocker.status === "blocked") exitBlocker.proceed();
  };

  const filteredTemplates = templates.filter((t) =>
    styleTab === "strips"
      ? t.layout === "strip3" || t.layout === "strip4"
      : t.layout === "polaroid" || t.layout === "grid2x2"
  );

  const cycleTemplate = (dir: -1 | 1) => {
    const list = filteredTemplates;
    if (list.length === 0) return;
    const idx = list.findIndex((t) => t.id === selectedTemplate.id);
    const nextIdx =
      idx === -1 ? 0 : (idx + dir + list.length) % list.length;
    const nextItem = list[nextIdx];
    if (nextItem) setSelectedTemplateId(nextItem.id);
  };

  const handleJoinCode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeRoomCode(joinCodeInput);
    if (!clean) {
      setJoinFeedback(`Kode bilik terdiri dari ${ROOM_CODE_LENGTH} huruf atau angka.`);
      return;
    }
    setJoinFeedback(null);
    setGuestCode(clean);
    setKnocking(true);
  };

  const handlePasteCode = async () => {
    try {
      if (navigator.clipboard) {
        const text = await navigator.clipboard.readText();
        if (text) setJoinCodeInput(normalizeRoomCode(text) ?? text.trim().slice(0, 10).toUpperCase());
      }
    } catch {
      // ignore clipboard permission denial
    }
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-grid-paper py-6 sm:py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-8">
        {/* Top 3-Step Pill Stepper: 01 Booth — 02 Style — 03 Snap & Download */}
        <div
          role="navigation"
          aria-label="Langkah sesi photobooth"
          className="mb-7 flex items-center justify-center gap-1.5 sm:mb-10 sm:gap-4"
        >
          {[
            { num: 1 as WizardStep, label: "01 Booth", shortLabel: "01 Booth" },
            { num: 2 as WizardStep, label: "02 Style", shortLabel: "02 Style" },
            { num: 3 as WizardStep, label: "03 Snap & Download", shortLabel: "03 Hasil" },
          ].map((item, idx) => {
            const isCurrent = step === item.num;
            const isDone = step > item.num;
            return (
              <div key={item.num} className="flex items-center gap-1.5 sm:gap-4">
                <button
                  type="button"
                  onClick={() => {
                    if (!knocking) goToStep(item.num);
                  }}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`inline-flex items-center gap-1 rounded-full border border-ink/25 px-2.5 py-1.5 font-mono text-[10px] font-extrabold whitespace-nowrap transition-all cursor-pointer sm:gap-1.5 sm:px-4 sm:text-xs ${isCurrent
                      ? "bg-ink text-paper shadow-brutal-sm"
                      : isDone
                        ? "bg-surface text-ink"
                        : "bg-surface text-ink-soft hover:text-ink"
                    }`}
                >
                  {isDone && <Check size={13} aria-hidden="true" className="text-vermilion" />}
                  <span className="sm:hidden">{item.shortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
                {idx < 2 && (
                  <span
                    aria-hidden="true"
                    className="h-0.5 w-3 bg-ink sm:w-10"
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* ============================================================
            STEP 01: CHOOSE YOUR ONLINE PHOTO BOOTH + GOT A CODE?
           ============================================================ */}
        {step === 1 && (
          <div>
            <div className="text-center">
              <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
                Pilih bilik foto{" "}
                <span className="italic font-bold text-vermilion">
                  online-mu
                </span>
              </h1>
              <p className="mt-3 font-mono text-xs sm:text-sm text-ink-soft">
                Selalu gratis · Tanpa watermark · Tanpa perlu akun
              </p>
            </div>

            {/* 3 Mode Cards: Solo, Duo (Popular), Squad */}
            <div className="mt-7 grid grid-cols-1 gap-4 sm:mt-10 sm:gap-6 md:grid-cols-3">
              {/* Solo Booth */}
              <button
                type="button"
                onClick={() => {
                  leaveRoom();
                  setMode("solo");
                  setStep(2);
                }}
                className="group flex flex-col justify-between border border-ink/25 bg-surface p-6 text-left shadow-brutal transition-transform hover:-translate-x-0.5 hover:-translate-y-1 cursor-pointer"
              >
                <div>
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-ink/25 bg-ochre text-ink">
                    <PeopleIcon count={1} />
                  </span>
                  <h2 className="mt-5 font-display text-2xl font-bold text-ink">
                    Solo Booth
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    Bilik foto khusus untukmu sendiri. Pose bebas, jepret cepat,
                    dan langsung simpan.
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-extrabold uppercase text-ink group-hover:text-vermilion">
                  <span>Mulai Solo</span>
                  <span aria-hidden="true">&#8599;</span>
                </span>
              </button>

              {/* Duo Booth */}
              <button
                type="button"
                onClick={() => {
                  leaveRoom();
                  setMode("duo");
                  setStep(2);
                }}
                className="group relative flex flex-col justify-between border border-ink/25 bg-surface p-6 text-left shadow-brutal transition-transform hover:-translate-x-0.5 hover:-translate-y-1 cursor-pointer"
              >
                <span className="absolute right-4 top-4 inline-flex items-center gap-1 border border-ink/25 bg-pink-pop px-2.5 py-0.5 font-mono text-[11px] font-extrabold uppercase text-paper">
                  <Star size={12} fill="currentColor" aria-hidden="true" /> Populer
                </span>
                <div>
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-ink/25 bg-pink-pop text-paper">
                    <PeopleIcon count={2} />
                  </span>
                  <h2 className="mt-5 font-display text-2xl font-bold text-ink">
                    Duo Booth
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    Bilik foto berdua untuk pasangan LDR, sahabat beda kota, atau
                    keluarga.
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-extrabold uppercase text-vermilion">
                  <span>Mulai Duo</span>
                  <span aria-hidden="true">&#8599;</span>
                </span>
              </button>

              {/* Squad Booth */}
              <button
                type="button"
                onClick={() => {
                  leaveRoom();
                  setMode("squad");
                  setStep(2);
                }}
                className="group flex flex-col justify-between border border-ink/25 bg-surface p-6 text-left shadow-brutal transition-transform hover:-translate-x-0.5 hover:-translate-y-1 cursor-pointer"
              >
                <div>
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-ink/25 bg-sky-pop text-ink">
                    <PeopleIcon count={4} />
                  </span>
                  <h2 className="mt-5 font-display text-2xl font-bold text-ink">
                    Squad Booth
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    Bilik foto untuk 3 sampai 4 orang sekaligus dalam satu
                    lembar kenangan.
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-extrabold uppercase text-ink group-hover:text-vermilion">
                  <span>Mulai Squad</span>
                  <span aria-hidden="true">&#8599;</span>
                </span>
              </button>
            </div>

            {/* Got a Code? Join Box */}
            <form
              onSubmit={handleJoinCode}
              className="mt-8 flex flex-col justify-between gap-4 border border-ink/25 bg-surface p-5 shadow-brutal sm:flex-row sm:items-center sm:p-6"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-ink/25 bg-mint-pop text-ink">
                  <LockKeyhole size={23} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">
                    Punya Kode Bilik?
                  </h2>
                  <p className="text-xs text-ink-soft">
                    Masukkan kode undangan dari pasangan atau temanmu.
                  </p>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2.5 sm:max-w-md sm:flex-row">
                <div className="relative flex flex-1 items-center border border-ink/25 bg-paper">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) =>
                      setJoinCodeInput(e.target.value.toUpperCase())
                    }
                    placeholder="cth. K8X4P2"
                    aria-label="Kode bilik undangan"
                    className="w-full bg-transparent px-3.5 py-2.5 font-mono text-sm font-bold uppercase text-ink focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handlePasteCode}
                    className="mr-1.5 border border-ink/25 bg-surface px-2.5 py-1 font-mono text-[11px] font-bold text-ink hover:bg-ochre cursor-pointer"
                  >
                    Tempel
                  </button>
                </div>
                <button
                  type="submit"
                  className="border border-ink/25 bg-vermilion px-5 py-2.5 font-mono text-xs font-extrabold uppercase tracking-wider text-paper shadow-brutal-sm hover:bg-ink cursor-pointer"
                >
                  {knocking ? "Mencari bilik…" : <>&rarr; GABUNG</>}
                </button>
              </div>
            </form>
            {joinFeedback && (
              <p className="mt-2 text-center font-mono text-xs font-bold text-vermilion">
                {joinFeedback}
              </p>
            )}
          </div>
        )}

        {/* ============================================================
            STEP 02: PICK YOUR STYLE (CAROUSEL PREVIEW)
           ============================================================ */}
        {step === 2 && (
          <div>
            <div className="text-center">
              <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
                Pilih gaya{" "}
                <span className="italic font-bold text-vermilion">
                  bingkaimu
                </span>
              </h1>
              <p className="mt-2 font-mono text-xs sm:text-sm text-ink-soft">
                Pilih bentuk photostrip vertikal atau bingkai instan sebelum
                menyalakan kamera
              </p>

              {/* Toggle Pill: Photo Strips vs Instant Frames */}
              <div className="mt-6 inline-flex border border-ink/25 bg-surface p-1 shadow-brutal-sm">
                <button
                  type="button"
                  onClick={() => {
                    setStyleTab("strips");
                    const first = templates.find(
                      (t) => t.layout === "strip3" || t.layout === "strip4"
                    );
                    if (first) setSelectedTemplateId(first.id);
                  }}
                  className={`px-5 py-2 font-mono text-xs font-extrabold uppercase cursor-pointer ${styleTab === "strips"
                      ? "bg-ink text-paper"
                      : "text-ink hover:bg-paper"
                    }`}
                >
                  Photo Strips
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStyleTab("instant");
                    const first = templates.find(
                      (t) => t.layout === "polaroid" || t.layout === "grid2x2"
                    );
                    if (first) setSelectedTemplateId(first.id);
                  }}
                  className={`px-5 py-2 font-mono text-xs font-extrabold uppercase cursor-pointer ${styleTab === "instant"
                      ? "bg-ink text-paper"
                      : "text-ink hover:bg-paper"
                    }`}
                >
                  Instant Frames
                </button>
              </div>
            </div>

            {/* Carousel Strip Selector */}
            <div className="mt-7 flex w-full items-center justify-center gap-2 sm:mt-10 sm:gap-6">
              <button
                type="button"
                onClick={() => cycleTemplate(-1)}
                aria-label="Gaya sebelumnya"
                className="flex h-11 w-11 shrink-0 items-center justify-center border border-ink/25 bg-surface font-mono text-lg font-black text-ink shadow-brutal-sm hover:bg-ochre cursor-pointer"
              >
                &lsaquo;
              </button>

              <div className="grid min-w-0 flex-1 grid-cols-1 gap-5 sm:grid-cols-3 sm:items-center">
                {(() => {
                  const list = filteredTemplates;
                  const n = list.length;
                  const cur = Math.max(0, list.findIndex((t) => t.id === selectedTemplate.id));
                  if (n <= 3) return list;
                  return [-1, 0, 1].map((o) => list[(cur + o + n) % n]!);
                })().map((tpl) => {
                  const isSelected = tpl.id === selectedTemplate.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setSelectedTemplateId(tpl.id)}
                      className={`relative flex-col items-center border border-ink/25 bg-surface p-3 transition-all cursor-pointer sm:p-4 ${isSelected
                          ? "flex shadow-brutal-lg ring-3 ring-vermilion sm:scale-105"
                          : "hidden opacity-85 hover:opacity-100 shadow-brutal-sm sm:flex"
                        }`}
                    >
                      {tpl.isNew && (
                        <span className="absolute -right-2 -top-3 border border-ink/25 bg-vermilion px-2 py-0.5 font-mono text-[10px] font-black uppercase text-paper">
                          NEW
                        </span>
                      )}

                      <FramePreview tpl={tpl} people={people} />

                      <span className="mt-3 font-display text-base font-bold text-ink">
                        {tpl.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => cycleTemplate(1)}
                aria-label="Gaya berikutnya"
                className="flex h-11 w-11 shrink-0 items-center justify-center border border-ink/25 bg-surface font-mono text-lg font-black text-ink shadow-brutal-sm hover:bg-ochre cursor-pointer"
              >
                &rsaquo;
              </button>
            </div>

            <div className="mt-5 flex justify-center gap-1.5" aria-hidden="true">
              {filteredTemplates.map((t) => (
                <span
                  key={t.id}
                  className={`h-1.5 rounded-full transition-all ${t.id === selectedTemplate.id ? "w-6 bg-vermilion" : "w-1.5 bg-ink/25"}`}
                />
              ))}
            </div>

            {mode === "squad" && (
              <div className="mt-6 flex flex-col items-center gap-2">
                <span className="font-mono text-xs font-bold uppercase text-ink-soft">Berapa orang di squad-mu?</span>
                <div className="inline-flex rounded-full border border-ink/25 bg-surface p-1 shadow-brutal-sm">
                  {([3, 4] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSquadSize(n)}
                      aria-pressed={squadSize === n}
                      className={`rounded-full px-5 py-1.5 font-mono text-xs font-extrabold cursor-pointer ${squadSize === n ? "bg-ink text-paper" : "text-ink hover:bg-paper"
                        }`}
                    >
                      {n} Orang
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Selected Style Summary & Continue */}
            <div className="mt-7 flex flex-col items-center justify-between gap-4 border border-ink/25 bg-surface p-4 text-center shadow-brutal sm:mt-8 sm:flex-row sm:p-5 sm:text-left">
              <div>
                <span className="font-mono text-xs font-bold uppercase text-vermilion">
                  GAYA TERPILIH · MODE {mode.toUpperCase()}
                </span>
                <h2 className="font-display text-xl font-bold text-ink">
                  {selectedTemplate.name} · {poseTotal} foto
                  {people > 1 ? ` · ${people} orang` : ""}
                </h2>
                <p className="text-xs text-ink-soft">
                  {selectedTemplate.tagline}
                </p>
                {people > 1 && (
                  <p className="mt-1 text-xs font-semibold text-ink">
                    {selectedTemplate.layout === "polaroid"
                      ? "Semua orang tampil berdampingan dalam satu bingkai instan."
                      : people === 2
                        ? "Orang 1 mengisi 2 foto atas, Orang 2 mengisi 2 foto bawah."
                        : "Setiap orang mendapat giliran berpose di bingkai ini."}
                  </p>
                )}
              </div>
              <div className="flex w-full flex-col items-stretch gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="border border-ink/25 bg-paper px-4 py-2.5 font-mono text-xs font-bold uppercase text-ink hover:bg-paper-warm cursor-pointer"
                >
                  &larr; Ganti Bilik
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="border border-ink/25 bg-vermilion px-6 py-2.5 font-mono text-xs font-extrabold uppercase tracking-wider text-paper shadow-brutal-sm hover:bg-ink cursor-pointer"
                >
                  Lanjut ke Kamera &rarr;
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <BoothSession
            mode={mode}
            template={selectedTemplate}
            templates={templates}
            onSelectTemplate={setSelectedTemplateId}
            room={room}
            roomCode={roomCode}
            bgId={sharedBgId}
            onBgChange={handleBgChange}
            onStageChange={setMyStage}
          />
        )}
      </div>

      <AlertDialog
        open={pendingStep !== null || exitBlocker.status === "blocked"}
        onOpenChange={(open) => { if (!open) cancelExit(); }}
      >
        <AlertDialogContent className="w-[calc(100%-2rem)] rounded-3xl border-ink/25 bg-surface text-ink">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl text-ink">
              {pendingStep === 2 ? "Kembali ke pilihan gaya?" : "Yakin mau keluar dari bilik?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-ink-soft">
              Sesi kamera akan dihentikan dan foto yang belum disimpan bisa hilang.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel className="mt-0 border-ink/25 bg-surface text-ink">Tetap di bilik</AlertDialogCancel>
            <AlertDialogAction onClick={confirmExit} className="bg-vermilion text-on-accent">
              {pendingStep === 2 ? "Ya, kembali" : "Ya, keluar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
