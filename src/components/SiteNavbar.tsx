import logoAsset from "@/assets/sebingkai_logo.png";
import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";

const NAV_LINKS = [
  { to: "/booths", label: "Booths" },
  { to: "/studio", label: "Studio" },
  { to: "/template", label: "Template" },
  { to: "/arena", label: "Arena" },
] as const;

type Theme = "presisi" | "malam";

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M12 2.5l2.6 6.1 6.6.6-5 4.4 1.5 6.5L12 16.7 6.3 20.1l1.5-6.5-5-4.4 6.6-.6L12 2.5z" />
    </svg>
  );
}
function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z" />
    </svg>
  );
}

export function SiteNavbar() {
  const { pathname } = useLocation();
  const [theme, setTheme] = useState<Theme>("presisi");

  useEffect(() => {
    setTheme(document.documentElement.dataset["theme"] === "malam" ? "malam" : "presisi");
  }, []);

  const toggleTheme = () => {
    const next: Theme = theme === "malam" ? "presisi" : "malam";
    setTheme(next);
    document.documentElement.dataset["theme"] = next;
    try {
      localStorage.setItem("sebingkai-theme", next);
    } catch {
      /* storage unavailable: theme still applies for this visit */
    }
  };

  const isMalam = theme === "malam";

  return (
    <header className="sticky top-2 z-50 px-3 sm:top-3 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-3xl border border-ink/15 bg-surface/85 px-3 py-2 shadow-brutal-sm backdrop-blur-md sm:rounded-full sm:pl-5 sm:pr-2.5">
        <Link to="/" className="inline-flex shrink-0 items-center gap-2.5">
          <img src={logoAsset} alt="" width={32} height={32} className="h-8 w-8 object-contain" />
          <span className="font-display text-xl font-semibold tracking-tight text-ink">sebingkai</span>
        </Link>

        <nav aria-label="Navigasi utama" className="order-3 grid w-full grid-cols-5 items-center gap-0.5 sm:order-none sm:flex sm:w-auto sm:gap-1">
          {NAV_LINKS.map((item) => {
            const isActive = pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={isActive ? "page" : undefined}
                className={`rounded-full px-1.5 py-1.5 text-center text-[12px] font-medium transition-colors sm:px-3.5 sm:text-sm ${isActive ? "bg-ochre text-ink" : "text-ink-soft hover:bg-ochre hover:text-ink"
                  }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            to="/"
            hash="faq"
            className="rounded-full px-1.5 py-1.5 text-center text-[12px] font-medium text-ink-soft transition-colors hover:bg-ochre hover:text-ink sm:px-3.5 sm:text-sm"
          >
            FAQ
          </Link>
        </nav>

        <div className="order-2 flex shrink-0 items-center gap-2 sm:order-none">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isMalam ? "Ganti ke mode Presisi (terang)" : "Ganti ke mode Malam (gelap)"}
            title={isMalam ? "Mode Presisi" : "Mode Malam"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 bg-paper text-ink transition hover:rotate-12 hover:bg-ochre"
          >
            {isMalam ? <StarIcon /> : <MoonIcon />}
          </button>
          <Link
            to="/booths"
            className="hidden items-center rounded-full bg-vermilion px-4 py-2 text-sm font-semibold text-on-accent transition hover:-translate-y-0.5 md:inline-flex"
          >
            Mulai Jepret
          </Link>
        </div>
      </div>
    </header>
  );
}
