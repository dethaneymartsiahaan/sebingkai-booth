/** Three horizontal bands of a face photo: eyes, mouth, background/bottom. */
export const SLOT_BANDS = ["Mata", "Mulut", "Latar"] as const;
export const MAX_SLOT_PHOTOS = 4;

/**
 * Picks which captured photo each band comes from. With two or more photos,
 * the result never uses one photo for all three bands, so every spin is mixed.
 */
export function spinReels(photoCount: number, rng: () => number = Math.random): number[] {
  if (photoCount < 1) return [];
  const pick = () => Math.min(photoCount - 1, Math.floor(rng() * photoCount));
  const reels = [pick(), pick(), pick()];
  if (photoCount >= 2 && reels[0] === reels[1] && reels[1] === reels[2]) {
    reels[2] = ((reels[2] ?? 0) + 1) % photoCount;
  }
  return reels;
}
