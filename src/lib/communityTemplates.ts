import { z } from 'zod';
import { BOOTH_TEMPLATES, type BoothTemplate } from './templatesData';

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const templateDesignSchema = z.object({
  name: z.string().trim().min(1).max(32),
  category: z.literal('Karya Pengguna'),
  layout: z.enum(['strip3', 'strip4', 'polaroid', 'grid2x2']),
  frameBg: color, frameBorder: color, frameText: color,
  badgeBg: color, badgeText: color, accentColor: color,
  pattern: z.enum(['solid','stripes','stars','lace','checker','dots','chrome','grid','hearts','bolts','flowers','waves','confetti']),
  filterCss: z.enum(['none','sepia(0.18) contrast(1.04)','grayscale(1) contrast(1.18)','saturate(1.2) brightness(1.03)']),
  defaultCaption: z.string().max(40),
  tagline: z.string().max(120),
});
export function mergeTemplates(rows: { id: string; template: unknown }[]): BoothTemplate[] {
  const custom: BoothTemplate[] = [];
  for (const row of rows) {
    const parsed = templateDesignSchema.safeParse(row.template);
    if (parsed.success) custom.push({ ...parsed.data, id: row.id });
  }
  return [...BOOTH_TEMPLATES, ...custom];
}
export function newTemplateDesign(): BoothTemplate {
  const base = BOOTH_TEMPLATES.find(t => t.id === 'pink-exe');
  if (!base) throw new Error('Template dasar tidak tersedia.');
  return { ...base, id: 'draft', name: 'Kenangan Kita', category: 'Karya Pengguna', filterCss: 'none', defaultCaption: 'Beda kota, tetap sebingkai.', tagline: 'Dibuat di Sebingkai Studio' };
}
