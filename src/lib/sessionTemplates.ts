import { templateDesignSchema } from './communityTemplates';
import type { BoothTemplate } from './templatesData';

/** User-made templates live only in this browser tab; closing the tab clears them. */
const KEY = 'sebingkai-session-templates';

export function readSessionTemplates(): BoothTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const rows: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(rows)) return [];
    const out: BoothTemplate[] = [];
    for (const r of rows) {
      const p = templateDesignSchema.safeParse(r);
      const id = (r as { id?: unknown })?.id;
      if (p.success && typeof id === 'string') out.push({ ...p.data, id });
    }
    return out;
  } catch { return []; }
}

function write(list: BoothTemplate[]) { sessionStorage.setItem(KEY, JSON.stringify(list)); }

export function addSessionTemplate(design: BoothTemplate): string {
  const id = `karya-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  write([{ ...design, id }, ...readSessionTemplates()]);
  return id;
}

export function deleteSessionTemplate(id: string) {
  write(readSessionTemplates().filter(t => t.id !== id));
}
