import { templatesQuery } from "@/lib/templatesQuery";
import { createFileRoute } from "@tanstack/react-router";
import { TemplateGallery } from "@/components/templates/TemplateGallery";

export const Route = createFileRoute("/template")({
  loader: ({ context }) => context.queryClient.ensureQueryData(templatesQuery),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Template — Galeri Bingkai & Karya Pengguna | Sebingkai" },
      { name: "description", content: "Pilih bingkai photobooth dan karya pengguna, atau buat template sendiri di Sebingkai Studio." },
      { property: "og:title", content: "Template — Galeri Bingkai & Karya Pengguna | Sebingkai" },
      { property: "og:description", content: "Pilih bingkai photobooth dan karya pengguna, atau buat template sendiri di Sebingkai Studio." },
    ],
  }),
  component: TemplateGallery,
});
