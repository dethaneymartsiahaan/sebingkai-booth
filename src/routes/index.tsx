import { createFileRoute, Link } from "@tanstack/react-router";
import { InteractiveHero } from "@/components/landing/InteractiveHero";
import { FaqAndSupportSection } from "@/components/landing/FaqAndSupportSection";

const TICKER_ITEMS = [
  "BEDA KOTA, TETAP SEBINGKAI",
  "BOOTHS · STUDIO · TEMPLATE",
  "TANPA INSTAL APLIKASI",
  "TANPA WATERMARK",
  "12+ TEMPLATE TREN SIAP PAKAI",
  "KREASIKAN TEMPLATE FOTOMU",
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Sebingkai — Beda kota, tetap sebingkai." },
      { name: "description", content: "Photobooth browser untuk pasangan LDR & sahabat beda kota. Tanpa aplikasi, tanpa watermark." },
      { property: "og:title", content: "Sebingkai — Beda kota, tetap sebingkai." },
      { property: "og:description", content: "Photobooth browser untuk pasangan LDR & sahabat beda kota." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <main className="flex-1 bg-paper text-ink">
      <InteractiveHero />

      {/* Tanpa aplikasi Marquee Ticker */}
      <div
        aria-hidden="true"
        className="overflow-hidden border-b border-ink/25 bg-ink py-2.5 text-ochre"
      >
        <div className="flex w-max animate-ticker whitespace-nowrap font-mono text-xs font-extrabold tracking-widest uppercase">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
            <span key={i} className="mx-5 inline-flex items-center gap-5">
              <span>{item}</span>
              <span className="text-vermilion">&#9670;</span>
            </span>
          ))}
        </div>
      </div>

      <FaqAndSupportSection />

      {/* Final CTA Banner */}
      <section className="bg-vermilion py-16 text-paper sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="border border-ink/25 bg-darkroom p-8 text-paper shadow-brutal-lg sm:p-14">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-8">
                <h2 className="font-display text-4xl font-bold leading-[1.04] tracking-tight text-paper sm:text-6xl">
                  Siap abadikan momen berdua{" "}
                  <span className="italic font-semibold text-ochre">
                    hari ini?
                  </span>
                </h2>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted-dark sm:text-lg">
                  Masuk ke bilik foto sekarang, pilih template favoritmu, atau
                  kreasikan bingkai sendiri di Studio.
                </p>
              </div>

              <div className="flex flex-col gap-3.5 sm:flex-row lg:col-span-4 lg:flex-col">
                <Link
                  to="/booths"
                  className="flex items-center justify-between border border-paper bg-vermilion px-6 py-4 font-mono text-sm font-extrabold uppercase tracking-wider text-paper shadow-brutal-light transition-transform hover:-translate-y-0.5"
                >
                  <span>Buka Booths</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
                <Link
                  to="/template"
                  className="flex items-center justify-between border border-paper bg-ochre px-6 py-4 font-mono text-sm font-extrabold uppercase tracking-wider text-ink transition-transform hover:-translate-y-0.5"
                >
                  <span>Pilih Template</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
