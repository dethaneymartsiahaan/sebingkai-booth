
import { useState } from "react";

const FAQ_ITEMS = [
  {
    q: "Apakah dia harus buka juga di saat yang sama?",
    a: "Iya, untuk mode Duo kalian berdua masuk ke room yang sama lewat link undangan, lalu hitung mundur berjalan serempak di kedua layar.",
  },
  {
    q: "Perlu install aplikasi atau daftar akun?",
    a: "Tidak perlu. Sebingkai berjalan langsung di browser HP maupun laptop tanpa instalasi dan tanpa bikin akun.",
  },
  {
    q: "Bagaimana kalau internetnya kurang stabil?",
    a: "Setiap perangkat mengambil foto langsung dari kamera lokal beresolusi penuh, bukan tangkapan layar video call. Sinkronisasi jam memakai sampel ping dengan RTT terkecil.",
  },
  {
    q: "Bisa lebih dari dua orang?",
    a: "Saat ini tersedia mode Solo dan prototipe Duo. Mode Squad untuk 3 sampai 4 orang masuk di tahap pengembangan berikutnya.",
  },
  {
    q: "Apakah foto kami disimpan?",
    a: "Tidak. Pada versi ini seluruh pemrosesan dan penyusunan strip terjadi lokal di browser kamu, tanpa diunggah ke server mana pun.",
  },
  {
    q: "Kameranya tidak mau menyala, kenapa?",
    a: "Biasanya karena izin kamera belum dibuka di browser atau kamera sedang dipakai aplikasi lain. Sebingkai menyediakan panduan langkah per browser (Chrome, Safari, Firefox) jika izin ditolak.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="mx-auto mt-10 max-w-3xl space-y-3">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.q}
            className="overflow-hidden rounded-2xl border border-border-subtle bg-surface"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-navy transition hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-navy sm:text-base"
            >
              <span>{item.q}</span>
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-canvas text-base font-extrabold text-navy"
              >
                {isOpen ? "−" : "+"}
              </span>
            </button>
            {isOpen && (
              <div className="border-t border-border-subtle px-5 py-4 text-sm leading-relaxed text-ink-muted">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
