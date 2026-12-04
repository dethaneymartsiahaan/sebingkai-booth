import logoAsset from "@/assets/sebingkai_logo.png";
import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="border-t border-ink/25 bg-darkroom py-12 text-ink-light">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:px-8 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-2.5">
            <img src={logoAsset} alt="" width={36} height={36} className="h-9 w-9 object-contain" />
            <span className="font-display text-2xl font-bold text-paper">
              sebingkai
            </span>
          </div>
          <p className="mt-2.5 font-mono text-xs text-ink-muted-dark">
            Beda kota, tetap sebingkai. Photobooth berbasis browser
            tanpa instalasi &amp; tanpa watermark.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 font-mono text-xs font-bold uppercase text-ink-muted-dark">
          <Link to="/booths" className="hover:text-accent-on-dark">
            Booths
          </Link>
          <Link to="/studio" className="hover:text-accent-on-dark">
            Studio
          </Link>
          <Link to="/template" className="hover:text-accent-on-dark">
            Template
          </Link>
          <Link to="/" hash="faq" className="hover:text-accent-on-dark">
            FAQ
          </Link>
          <span className="text-ink-muted-dark/60">&copy; 2026 Sebingkai</span>
        </div>
      </div>
    </footer>
  );
}
