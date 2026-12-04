
import { useState } from "react";

const FAQ_ITEMS = [
  {
    q: "Apakah pasangan harus membuka tautan di saat yang bersamaan?",
    a: "Benar. Untuk mode Duo atau Squad, kalian masuk ke bilik yang sama lewat kode atau tautan undangan. Begitu siap, hitung mundur 3-2-1 berjalan serempak di layar masing-masing.",
  },
  {
    q: "Perlu instal aplikasi atau membuat akun terlebih dahulu?",
    a: "Berfoto tidak memerlukan aplikasi atau akun. Untuk menyimpan karya dari Studio ke halaman Template, masuk dengan Google atau Lovable.",
  },
  {
    q: "Apakah foto kami disimpan di server Sebingkai?",
    a: "Tidak. Seluruh pemrosesan foto, filter, dan penyusunan strip berlangsung langsung di browser perangkatmu tanpa diunggah ke server mana pun.",
  },
  {
    q: "Apakah hasil unduhan memiliki watermark?",
    a: "Tidak ada watermark yang menutupi wajahmu. Tanda kecil 'sebingkai' di margin bawah juga bisa kamu matikan bebas sebelum mengunduh.",
  },
  {
    q: "Bagaimana cara membuat template di Studio?",
    a: "Buka Studio, tentukan bentuk bingkai, warna, motif, filter, dan catatan. Setelah disimpan, karyamu muncul di halaman Template pada bagian Karya Pengguna dan bisa dipakai untuk sesi foto selama tab browser masih terbuka. Kalau tab ditutup, karyanya hilang. Hapus kapan saja lewat tombol titik tiga di kartunya.",
  },
];

export function FaqAndSupportSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(false);

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    const subject = encodeURIComponent("Feedback & Ide untuk Sebingkai");
    const body = encodeURIComponent(feedbackText.trim());
    window.open(
      `mailto:halo.sebingkai@gmail.com?subject=${subject}&body=${body}`,
      "_blank"
    );
    setFeedbackSent(true);
    setFeedbackText("");
  };

  return (
    <section id="faq" className="border-b border-ink/25 bg-grid-paper py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        {/* Top Support, Feedback & Gmail Contact Header (Inspired by reference) */}
        <div className="text-center">
          <h2 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            Hubungi tim Sebingkai:{" "}
            <span className="italic font-bold text-vermilion">
              pertanyaan &amp; ide
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft sm:text-base">
            Ada pertanyaan seputar penggunaan bilik foto, saran template baru,
            atau kendala teknis? Kirim pesan langsung ke Gmail kami atau bagikan
            masukanmu di bawah ini.
          </p>
        </div>

        {/* Two Tanpa aplikasi Cards: General (Gmail) & Feedback */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Card 1: General -> Gmail */}
          <div className="flex flex-col justify-between border border-ink/25 bg-surface p-6 shadow-brutal sm:p-8">
            <div>
              <span className="inline-flex h-12 w-12 items-center justify-center border border-ink/25 bg-ochre font-mono text-lg font-black text-ink">
                &#9993;
              </span>
              <span className="mt-4 block font-mono text-[11px] font-bold uppercase tracking-widest text-ink-soft">
                PERTANYAAN UMUM · GMAIL
              </span>
              <h3 className="mt-1 font-display text-2xl font-bold text-ink">
                Kirim Pertanyaan via Gmail
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Punya pertanyaan, ide kolaborasi kampus, atau butuh bantuan
                cepat? Klik tombol di bawah untuk langsung menulis email ke
                alamat Gmail resmi kami.
              </p>
            </div>

            <div className="mt-6">
              <a
                href="mailto:halo.sebingkai@gmail.com?subject=Pertanyaan%20Seputar%20Sebingkai"
                className="inline-flex items-center gap-2 border border-ink/25 bg-paper px-5 py-3 font-mono text-xs font-extrabold text-ink shadow-brutal-sm transition-colors hover:bg-ochre"
              >
                <span>halo.sebingkai@gmail.com</span>
                <span aria-hidden="true">&#8599;</span>
              </a>
            </div>
          </div>

          {/* Card 2: Feedback */}
          <div className="flex flex-col justify-between border border-ink/25 bg-surface p-6 shadow-brutal sm:p-8">
            <div>
              <span className="inline-flex h-12 w-12 items-center justify-center border border-ink/25 bg-mint-pop font-mono text-lg font-black text-ink">
                &#9998;
              </span>
              <span className="mt-4 block font-mono text-[11px] font-bold uppercase tracking-widest text-ink-soft">
                PUNYA IDE ATAU MENEMUKAN BUG?
              </span>
              <h3 className="mt-1 font-display text-2xl font-bold text-ink">
                Kirim Feedback &amp; Saran
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Ingin mengusulkan tema bingkai baru, pilihan motif tambahan,
                atau melaporkan kendala? Tulis masukanmu untuk pengembangan
                Sebingkai berikutnya.
              </p>
            </div>

            <div className="mt-6">
              {!feedbackOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    setFeedbackOpen(true);
                    setFeedbackSent(false);
                  }}
                  className="inline-flex items-center gap-2 border border-ink/25 bg-vermilion px-5 py-3 font-mono text-xs font-extrabold uppercase text-paper shadow-brutal-sm transition-colors hover:bg-ink cursor-pointer"
                >
                  <span>Bagikan Feedback</span>
                  <span aria-hidden="true">&#8599;</span>
                </button>
              ) : (
                <form onSubmit={handleFeedbackSubmit} className="space-y-3">
                  <textarea
                    rows={3}
                    required
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Tulis saran template, fitur baru, atau kendala..."
                    className="w-full border border-ink/25 bg-paper p-3 font-mono text-xs text-ink focus:outline-none focus:ring-2 focus:ring-vermilion"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="border border-ink/25 bg-vermilion px-4 py-2 font-mono text-xs font-extrabold uppercase text-paper cursor-pointer"
                    >
                      Kirim ke Gmail &rarr;
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeedbackOpen(false)}
                      className="border border-ink/25 bg-paper px-3 py-2 font-mono text-xs font-bold text-ink cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              )}
              {feedbackSent && (
                <p className="mt-2 font-mono text-xs font-bold text-ink">
                  &#10003; Draft email feedback terbuka di Gmail kamu!
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Accordion: Pertanyaan & Jawaban FAQ */}
        <div className="mt-14">
          <h3 className="mb-5 font-display text-2xl font-bold text-ink sm:text-3xl">
            Pertanyaan yang Sering Diajukan (FAQ)
          </h3>

          <div className="divide-y-3 divide-ink border border-ink/25 bg-surface shadow-brutal">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-paper sm:px-6 sm:py-5 cursor-pointer"
                  >
                    <div className="flex items-baseline gap-3.5">
                      <span className="font-mono text-xs font-extrabold text-vermilion">
                        0{idx + 1}
                      </span>
                      <span className="font-display text-lg font-bold text-ink sm:text-xl">
                        {item.q}
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center border border-ink/25 font-mono text-sm font-black ${
                        isOpen ? "bg-ochre text-ink" : "bg-paper text-ink"
                      }`}
                    >
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-ink/25 bg-paper/70 px-5 py-4 pl-12 text-sm leading-relaxed text-ink-soft sm:px-6 sm:pl-14 sm:text-base">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
