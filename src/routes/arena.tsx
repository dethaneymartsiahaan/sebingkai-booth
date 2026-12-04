import { createFileRoute } from "@tanstack/react-router";
import { FaceSlotGame } from "@/components/arena/FaceSlotGame";
import { FaceRunnerGame } from "@/components/arena/FaceRunnerGame";

const TITLE = "Arena Sebingkai | Mugshot Mixer & Grin Runner";
const DESC =
  "Campur mata, hidung, dan mulut dari fotomu di Mugshot Mixer, lalu lari pakai wajahmu sendiri di Grin Runner.";

const GAMES = [
  {
    id: "mixer",
    index: "01",
    name: "Mugshot Mixer",
    blurb:
      "Mata dari satu foto, hidung dari foto lain, mulut dari yang lain lagi. Tarik tuasnya, lihat wajah apa yang keluar.",
  },
  {
    id: "runner",
    index: "02",
    name: "Grin Runner",
    blurb:
      "Wajahmu jadi kotak pelari. Lompati duri, tumpukan film, dan drone kamera — makin jauh, makin ngebut.",
  },
] as const;

export const Route = createFileRoute("/arena")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ArenaPage,
});

function ArenaPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="bg-grid-paper rounded-[28px] border border-ink/15 px-5 py-8 shadow-brutal-sm sm:px-9 sm:py-11">
        <div className="grid items-end gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <h1 className="max-w-2xl font-display text-4xl font-semibold leading-[1.03] text-ink sm:text-6xl">
            Dua arena,
            <br className="hidden sm:block" /> satu wajah.
          </h1>
          <p className="max-w-xl text-ink-soft lg:justify-self-end">
            Satu foto bisa jadi apa saja. Racik wajah paling absurd di Mixer, lalu uji refleksmu di Runner. Semuanya langsung dimainkan di halaman ini.
          </p>
        </div>
      </header>

      {GAMES.map((g) => (
        <section key={g.id} id={g.id} className="mt-16 scroll-mt-28 sm:mt-24">
          <div className="flex flex-col gap-3 border-b border-ink/15 pb-5">
            <div className="flex items-center gap-4 sm:gap-6">
              <span
                aria-hidden
                className="shrink-0 rounded-2xl border border-ink/15 bg-ink px-3 py-1.5 font-mono text-lg font-semibold text-paper sm:text-2xl"
              >
                {g.index}
              </span>
              <h2 className="min-w-0 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
                {g.name}
              </h2>
            </div>
            <p className="max-w-xl text-sm text-ink-soft sm:text-base">{g.blurb}</p>
          </div>
          <div className="mt-6 sm:mt-8">
            {g.id === "mixer" ? <FaceSlotGame /> : <FaceRunnerGame />}
          </div>
        </section>
      ))}
    </main>
  );
}
