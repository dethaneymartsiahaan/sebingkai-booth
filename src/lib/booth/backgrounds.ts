import airport from "@/assets/booth-backgrounds/airport-lounge.jpg";
import hearts from "@/assets/booth-backgrounds/pola-hati.jpg";
import cafe from "@/assets/booth-backgrounds/kafe-hangat.jpg";
import beach from "@/assets/booth-backgrounds/pantai-senja.jpg";
import vintage from "@/assets/booth-backgrounds/bilik-vintage.jpg";

export interface BoothBackground {
  id: string;
  label: string;
  /** null = the real camera picture, nothing replaced */
  src: string | null;
}

export const BOOTH_BACKGROUNDS: BoothBackground[] = [
  { id: "asli", label: "Kamera Asli", src: null },
  { id: "lounge", label: "Lounge Bandara", src: airport },
  { id: "hati", label: "Pola Hati", src: hearts },
  { id: "kafe", label: "Kafe Hangat", src: cafe },
  { id: "pantai", label: "Pantai Senja", src: beach },
  { id: "vintage", label: "Bilik Vintage", src: vintage },
];

export function backgroundById(id: string): BoothBackground {
  return BOOTH_BACKGROUNDS.find((b) => b.id === id) ?? BOOTH_BACKGROUNDS[0]!;
}
