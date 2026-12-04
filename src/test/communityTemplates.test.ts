import { describe, expect, it } from 'vitest';
import { mergeTemplates, newTemplateDesign, templateDesignSchema } from '@/lib/communityTemplates';
import { BOOTH_TEMPLATES } from '@/lib/templatesData';
import { planBoothLayout } from '@/lib/boothLayout';
describe('Studio templates', () => {
  it('includes a saved creative design in the usable template library', () => {
    const design = { ...newTemplateDesign(), name: 'Bingkai Dethan', pattern: 'stars' as const, frameBg: '#182838', layout: 'polaroid' as const };
    const library = mergeTemplates([{ id: 'saved-design', template: design }]);
    expect(library).toHaveLength(BOOTH_TEMPLATES.length + 1);
    expect(library.find(t => t.id === 'saved-design')).toMatchObject({ name: 'Bingkai Dethan', pattern: 'stars', frameBg: '#182838', layout: 'polaroid', category: 'Karya Pengguna' });
    expect(planBoothLayout('polaroid', 4).slots.map(s => s.person)).toEqual([0,1,2,3]);
  });
  it('saves the new Studio motifs as usable Karya Pengguna templates', () => {
    for (const pattern of ['hearts', 'bolts', 'flowers', 'waves', 'confetti'] as const) {
      const saved = mergeTemplates([{ id: `saved-${pattern}`, template: { ...newTemplateDesign(), pattern } }]);
      expect(saved.find(t => t.id === `saved-${pattern}`)).toMatchObject({ pattern, category: 'Karya Pengguna' });
    }
  });
  it('rejects unsafe color or filter values before saving and reading', () => {
    expect(templateDesignSchema.safeParse({ ...newTemplateDesign(), frameBg: 'url(https://example.com)' }).success).toBe(false);
    expect(mergeTemplates([{ id: 'unsafe', template: { ...newTemplateDesign(), filterCss: 'url(https://example.com)' } }])).toEqual(BOOTH_TEMPLATES);
  });
});
