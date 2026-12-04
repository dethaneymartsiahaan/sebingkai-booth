// AI-generated photobooth sample photos used by template previews (Studio, Gallery, Booths).
const files = import.meta.glob<string>("../assets/booth-samples/*.jpg", { eager: true, import: "default" });

const byKey: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) {
  const m = path.match(/sample_p(\d)_(\d)\.jpg/);
  if (m) byKey[`${m[1]}_${m[2]}`] = url;
}

/** Sample photo URL for a person/pose cell; wraps when a person has fewer poses. */
export function sampleUrl(person: number, pose: number): string {
  const p = person % 4;
  const poses = p === 0 ? 4 : 2;
  return byKey[`${p}_${pose % poses}`] ?? byKey["0_0"]!;
}
