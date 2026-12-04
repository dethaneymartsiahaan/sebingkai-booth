import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { sampleUrl } from "@/lib/boothSamples";

type DemoPhase = "live" | "countdown" | "flash" | "result";
type DemoMode = "solo" | "duo" | "squad";

const CITY_SCENARIOS = [
  {
    id: "plg-bdg",
    label: "Palembang × Bandung",
    distance: "842 km terpisah",
    leftName: "Dethan",
    leftCity: "Palembang",
    rightName: "Nadia",
    rightCity: "Bandung",
    caption: "Palembang — Bandung · 04.12.26",
  },
  {
    id: "jkt-sby",
    label: "Jakarta × Surabaya",
    distance: "782 km terpisah",
    leftName: "Rani",
    leftCity: "Jakarta",
    rightName: "Bagas",
    rightCity: "Surabaya",
    caption: "Malam minggu beda kota · 04.12.26",
  },
  {
    id: "yog-mks",
    label: "Yogyakarta × Makassar",
    distance: "1.425 km terpisah",
    leftName: "Alya",
    leftCity: "Yogyakarta",
    rightName: "Raka",
    rightCity: "Makassar",
    caption: "WIB × WITA · Tetap sebingkai",
  },
];

const MODES = [
  { id: "solo", label: "Solo", dot: "bg-ochre" },
  { id: "duo", label: "Duo", dot: "bg-pink-pop" },
  { id: "squad", label: "Squad", dot: "bg-mint-pop" },
] as const;

export function InteractiveHero() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [mode, setMode] = useState<DemoMode>("duo");
  const [phase, setPhase] = useState<DemoPhase>("live");
  const [count, setCount] = useState<number>(3);
  const [poseIndex, setPoseIndex] = useState<number>(0);
  const [flashKey, setFlashKey] = useState<number>(0);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const scenario = CITY_SCENARIOS[scenarioIdx] ?? CITY_SCENARIOS[0]!;
  const participants = [
    { name: scenario.leftName, city: scenario.leftCity },
    { name: scenario.rightName, city: scenario.rightCity },
    { name: "Sinta", city: scenario.leftCity },
    { name: "Bimo", city: scenario.rightCity },
  ].slice(0, mode === "solo" ? 1 : mode === "duo" ? 2 : 4);

  const clearAllTimers = useCallback(() => {
    for (const timer of timersRef.current) clearTimeout(timer);
    timersRef.current = [];
  }, []);

  const triggerSyncShoot = useCallback(() => {
    clearAllTimers();
    setPhase("countdown");
    setCount(3);
    setPoseIndex(0);

    const schedule = (fn: () => void, ms: number) => {
      const id = setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    schedule(() => setCount(2), 650);
    schedule(() => setCount(1), 1300);
    schedule(() => {
      setPhase("flash");
      setPoseIndex(0);
      setFlashKey((key) => key + 1);
    }, 1950);
    schedule(() => {
      setPoseIndex(1);
      setFlashKey((key) => key + 1);
    }, 2600);
    schedule(() => {
      setPoseIndex(2);
      setFlashKey((key) => key + 1);
    }, 3250);
    schedule(() => setPhase("result"), 3850);
  }, [clearAllTimers]);

  useEffect(() => () => clearAllTimers(), [clearAllTimers]);

  const resetSimulation = () => {
    clearAllTimers();
    setPhase("live");
    setPoseIndex(0);
  };
  const handleScenarioChange = (idx: number) => {
    setScenarioIdx(idx);
    resetSimulation();
  };
  const handleModeChange = (nextMode: DemoMode) => {
    setMode(nextMode);
    resetSimulation();
  };

  const resultCaption = mode === "solo"
    ? `Solo di ${scenario.leftCity} · 04.12.26`
    : mode === "squad"
      ? `Squad ${scenario.leftCity} × ${scenario.rightCity}`
      : scenario.caption;

  return (
    <section className="relative border-b border-ink/25 bg-grid-paper">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:py-16">
        <div className="flex flex-col justify-between lg:col-span-6">
          <div>
            <h1 className="font-display text-5xl font-bold leading-[0.98] tracking-tight text-ink sm:text-6xl xl:text-[68px]">
              Beda kota,{" "}
              <span className="relative inline-block italic font-bold text-vermilion">
                tetap sebingkai.
                <svg aria-hidden="true" viewBox="0 0 260 14" className="absolute -bottom-2 left-0 w-full text-ink" fill="none">
                  <path d="M2 10 C65 3, 195 3, 258 10" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              Bilik foto virtual untuk kamu yang terpisah jarak maupun yang sedang kumpul bareng. Jepret sepuasnya, hias strip fotomu di Studio, dan mainkan wajahmu di Arena langsung dari browser, dan 100% privat di perangkatmu.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/booths" className="inline-flex items-center gap-3 border border-ink/25 bg-vermilion px-6 py-3.5 font-mono text-sm font-extrabold uppercase tracking-wider text-paper shadow-brutal transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5">
                <span>Buka Booths</span><span aria-hidden="true">&rarr;</span>
              </Link>
              <Link to="/studio" className="inline-flex items-center gap-2 border border-ink/25 bg-sky-pop px-5 py-3.5 font-mono text-sm font-extrabold uppercase tracking-wider text-ink shadow-brutal-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5">
                <span>Jelajahi Studio</span>
              </Link>
              <Link to="/template" className="inline-flex items-center gap-2 border border-ink/25 bg-surface px-5 py-3.5 font-mono text-sm font-extrabold uppercase tracking-wider text-ink shadow-brutal-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5">
                <span>Lihat Template</span>
              </Link>
            </div>
          </div>

          <dl className="mt-10 grid grid-cols-3 border border-ink/25 bg-surface shadow-brutal-sm sm:mt-12">
            <div className="min-w-0 border-r border-ink/25 p-3 sm:p-4">
              <dt className="font-mono text-[10px] font-bold uppercase text-ink-soft sm:text-[11px]">Bilik Foto</dt>
              <dd className="mt-1 break-words font-display text-lg font-bold text-ink sm:text-2xl">Solo, Duo, Squad</dd>
            </div>
            <div className="min-w-0 border-r border-ink/25 p-3 sm:p-4">
              <dt className="font-mono text-[10px] font-bold uppercase text-ink-soft sm:text-[11px]">Galeri Gaya</dt>
              <dd className="mt-1 break-words font-display text-lg font-bold text-ink sm:text-2xl">Strip Template</dd>
            </div>
            <div className="min-w-0 p-3 sm:p-4">
              <dt className="font-mono text-[10px] font-bold uppercase text-ink-soft sm:text-[11px]">Biaya &amp; Akun</dt>
              <dd className="mt-1 break-words font-display text-lg font-bold text-vermilion sm:text-2xl">100% Gratis</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-6">
          <div className="border border-ink/25 bg-darkroom text-ink-light shadow-brutal-lg">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/25 bg-darkroom-elevated px-4 py-3">
              <div role="group" aria-label="Pilih jenis bilik simulasi" className="flex flex-wrap items-center gap-1.5">
                {MODES.map((item) => {
                  const active = mode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleModeChange(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition ${active ? "border-paper bg-paper text-ink" : "border-paper/20 bg-darkroom text-ink-light hover:border-paper/60"}`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${item.dot}`} aria-hidden="true" />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div role="group" aria-label="Pilih simulasi pasangan kota" className="flex flex-wrap gap-1.5">
                {CITY_SCENARIOS.map((item, idx) => {
                  const active = idx === scenarioIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleScenarioChange(idx)}
                      className={`px-2.5 py-1 font-mono text-[10px] font-bold transition-colors ${active ? "bg-ochre text-ink" : "border border-paper/20 bg-darkroom text-ink-muted-dark hover:text-ink-light"}`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-b border-paper/15 px-4 py-2 font-mono text-[11px] text-ink-muted-dark">
              <span>{mode === "solo" ? "KAMERA PRIBADI" : scenario.leftCity.toUpperCase()}</span>
              <span className="border border-pink-pop/60 bg-pink-pop/15 px-2 py-0.5 text-accent-on-dark">
                {mode === "solo" ? "SATU WAJAH · BANYAK GAYA" : mode === "squad" ? "4 ORANG · 2 KOTA" : `♥ ${scenario.distance}`}
              </span>
              {mode !== "solo" && <span>{scenario.rightCity.toUpperCase()}</span>}
            </div>

            <div className="relative p-4 sm:p-6">
              {phase !== "result" ? (
                <div className="relative">
                  <div className={`grid gap-3 sm:gap-4 ${mode === "solo" ? "mx-auto max-w-sm grid-cols-1" : "grid-cols-2"}`}>
                    {participants.map((participant, index) => (
                      <div key={participant.name} className="overflow-hidden border border-paper/80 bg-ink">
                        <div className="flex items-center justify-between border-b border-paper/30 bg-ink px-2.5 py-1.5 font-mono text-[11px]">
                          <span className="font-bold text-ochre">{participant.name}</span>
                          <span className="text-ink-muted-dark">{participant.city}</span>
                        </div>
                        <div className="relative aspect-[4/3] w-full">
                          <img src={sampleUrl(index, poseIndex)} alt={`Simulasi ${participant.name} berpose`} className="absolute inset-0 h-full w-full object-cover" />
                          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-darkroom/25 to-transparent" />
                          {phase === "live" && (
                            <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-surface/95 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-ink">
                              <span className="h-1.5 w-1.5 animate-ping rounded-full bg-vermilion" /> LIVE
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {phase === "countdown" && (
                    <div aria-live="polite" className="absolute inset-0 flex flex-col items-center justify-center bg-darkroom/65">
                      <span className="border border-ochre bg-darkroom px-3 py-1 font-mono text-xs font-bold uppercase text-ochre">Hitung Mundur Serempak</span>
                      <div className="mt-3 flex h-24 w-24 items-center justify-center border border-paper bg-vermilion font-display text-6xl font-bold text-paper shadow-brutal">{count}</div>
                    </div>
                  )}
                  {phase === "flash" && <div key={flashKey} aria-hidden="true" className="pointer-events-none absolute inset-0 animate-shutter bg-paper" />}
                </div>
              ) : (
                <div className="animate-strip-eject flex flex-col items-center">
                  <div className={`w-full border border-paper bg-surface p-3.5 text-ink shadow-brutal-light ${mode === "solo" ? "max-w-[250px]" : "max-w-[380px]"}`}>
                    <div className="space-y-2.5">
                      {[0, 1, 2].map((pose) => (
                        <div key={pose} className={`grid gap-1.5 border border-ink/25 bg-ink p-1 ${mode === "solo" ? "grid-cols-1" : "grid-cols-2"}`}>
                          {participants.map((participant, index) => (
                            <div key={participant.name} className="relative aspect-[4/3] w-full overflow-hidden">
                              <img src={sampleUrl(index, pose)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink/25 pt-2.5">
                      <span className="font-mono text-[11px] font-bold text-ink">{resultCaption}</span>
                      <span className="bg-ochre px-2 py-0.5 font-mono text-[10px] font-black uppercase text-ink">sebingkai</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-paper/15 pt-4">
                <span className="font-mono text-xs text-ink-muted-dark">
                  {phase === "result" ? "Strip selesai dicetak!" : `Mode ${mode === "solo" ? "Solo" : mode === "duo" ? "Duo" : "Squad"} · klik untuk mencoba`}
                </span>
                {phase === "result" ? (
                  <div className="flex items-center gap-2.5">
                    <button type="button" onClick={triggerSyncShoot} className="border border-paper bg-ochre px-4 py-2 font-mono text-xs font-extrabold uppercase text-ink">&#8635; Ulangi</button>
                    <Link to="/booths" className="border border-paper bg-vermilion px-4 py-2 font-mono text-xs font-extrabold uppercase text-paper">Buka Bilik Asli &rarr;</Link>
                  </div>
                ) : (
                  <button type="button" onClick={triggerSyncShoot} disabled={phase !== "live"} className="inline-flex items-center gap-2 border border-paper bg-vermilion px-5 py-2.5 font-mono text-xs font-extrabold uppercase text-paper disabled:opacity-50">
                    <span className="h-2.5 w-2.5 rounded-full bg-ochre" />
                    <span>{phase === "live" ? `Simulasi Jepret ${mode === "solo" ? "Sendiri" : mode === "duo" ? "Berdua" : "Squad"}` : "Memotret..."}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
