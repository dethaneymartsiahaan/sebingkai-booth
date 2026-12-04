import { createFileRoute } from "@tanstack/react-router";
import { StudioExperience } from "@/components/studio/StudioExperience";

export const Route = createFileRoute("/studio")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Studio — Buat Template Fotomu | Sebingkai" },
      { name: "description", content: "Kreasikan warna, motif, filter, dan tulisan bingkai fotomu, lalu simpan ke galeri template Sebingkai." },
      { property: "og:title", content: "Studio — Buat Template Fotomu | Sebingkai" },
      { property: "og:description", content: "Kreasikan warna, motif, filter, dan tulisan bingkai fotomu, lalu simpan ke galeri template Sebingkai." },
    ],
  }),
  component: StudioExperience,
});
