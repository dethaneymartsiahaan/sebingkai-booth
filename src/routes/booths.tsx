import { templatesQuery } from "@/lib/templatesQuery";
import { createFileRoute } from "@tanstack/react-router";
import { BoothsWizard } from "@/components/booths/BoothsWizard";

import { normalizeRoomCode } from "@/lib/booth/roomLogic";

type BoothSearch = { mode?: "solo" | "duo" | "squad"; template?: string; code?: string };

export const Route = createFileRoute("/booths")({
  validateSearch: (s: Record<string, unknown>): BoothSearch => {
    const out: BoothSearch = {};
    if (s["mode"] === "solo" || s["mode"] === "duo" || s["mode"] === "squad") out.mode = s["mode"];
    if (typeof s["template"] === "string") out.template = s["template"];
    const code = typeof s["code"] === "string" ? normalizeRoomCode(s["code"]) : null;
    if (code) out.code = code;
    return out;
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(templatesQuery),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Booths — Pilih Bilik & Jepret | Sebingkai" },
      { name: "description", content: "Pilih mode Solo, Duo, atau Squad, tentukan bingkai, lalu jepret dari browser." },
      { property: "og:title", content: "Booths — Pilih Bilik & Jepret | Sebingkai" },
      { property: "og:description", content: "Pilih mode Solo, Duo, atau Squad, tentukan bingkai, lalu jepret." },
    ],
  }),
  component: BoothsPage,
});

function BoothsPage() {
  const search = Route.useSearch();
  return <BoothsWizard initialMode={search.mode ?? null} initialTemplateId={search.template ?? null} initialCode={search.code ?? null} />;
}
