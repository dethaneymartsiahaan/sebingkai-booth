
import { useState } from "react";
import type { CameraStatus } from "./useCamera";

interface CameraPermissionHelpProps {
  status: CameraStatus;
  errorMessage: string | null;
  onRetry: () => void;
}

type BrowserGuide = "chrome" | "safari" | "firefox";

const BROWSER_STEPS: Record<BrowserGuide, { label: string; steps: string[] }> = {
  chrome: {
    label: "Chrome / Edge",
    steps: [
      "Klik ikon gembok atau pengaturan situs di sebelah kiri alamat website.",
      'Cari bagian "Kamera" lalu ubah pilihannya menjadi "Izinkan".',
      'Tekan tombol "Coba nyalakan lagi" di bawah.',
    ],
  },
  safari: {
    label: "Safari (iPhone / Mac)",
    steps: [
      "Di iPhone, buka Pengaturan > Safari > Kamera, atau ketuk ikon AA / pengaturan di bilah alamat.",
      'Pilih "Izinkan" untuk situs ini.',
      "Kalau masih gelap, pastikan tidak ada aplikasi lain yang sedang memakai kamera.",
    ],
  },
  firefox: {
    label: "Firefox",
    steps: [
      "Ketuk ikon kamera yang tercoret di bilah alamat sebelah kiri.",
      'Hapus status "Diblokir sementara", lalu muat ulang halaman.',
      'Pilih "Izinkan" saat Firefox meminta izin kamera lagi.',
    ],
  },
};

export function CameraPermissionHelp({
  status,
  errorMessage,
  onRetry,
}: CameraPermissionHelpProps) {
  const [selectedBrowser, setSelectedBrowser] = useState<BrowserGuide>("chrome");
  const isDenied = status === "denied";

  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-2xl border border-navy bg-surface p-6 text-navy"
    >
      <div className="inline-flex items-center rounded-lg bg-yellow px-3 py-1 text-xs font-bold uppercase tracking-wide text-navy">
        Kamera belum aktif
      </div>

      <div>
        <h2 className="text-xl font-extrabold text-navy">
          {isDenied
            ? "Izin kamera perlu dibuka dulu"
            : "Kamera belum bisa dipakai"}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          {errorMessage ??
            "Sebingkai butuh akses kamera agar kamu bisa melihat preview dan mulai jepret."}
        </p>
      </div>

      {isDenied && (
        <div className="w-full rounded-xl border border-border-subtle bg-canvas p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
            Cara mengizinkan di browser kamu
          </p>

          <div
            role="tablist"
            aria-label="Panduan izin kamera per browser"
            className="mt-3 flex flex-wrap gap-2"
          >
            {(Object.keys(BROWSER_STEPS) as BrowserGuide[]).map((key) => {
              const active = selectedBrowser === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedBrowser(key)}
                  className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy ${
                    active
                      ? "bg-navy text-white"
                      : "border border-border-subtle bg-surface text-navy hover:bg-muted"
                  }`}
                >
                  {BROWSER_STEPS[key].label}
                </button>
              );
            })}
          </div>

          <ol
            role="tabpanel"
            aria-label={`Panduan ${BROWSER_STEPS[selectedBrowser].label}`}
            className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-navy"
          >
            {BROWSER_STEPS[selectedBrowser].steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      )}

      <button
        type="button"
        onClick={onRetry}
        className="min-h-[44px] rounded-full bg-pink-strong px-6 py-2.5 text-sm font-bold text-white transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
      >
        Coba nyalakan lagi
      </button>
    </div>
  );
}
