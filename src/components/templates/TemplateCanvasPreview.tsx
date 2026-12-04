import { useEffect, useState } from 'react';
import { sampleUrl } from '@/lib/boothSamples';
import type { BoothTemplate } from '@/lib/templatesData';
import { planBoothLayout, type PeopleCount } from '@/lib/boothLayout';
import { renderTemplateFrame } from '@/lib/canvas/templateRenderer';

export function TemplateCanvasPreview({ template, people = 2 }: { template: BoothTemplate; people?: PeopleCount }) {
  const [result, setResult] = useState<{ key: string; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify([template, people]);
  const plan = planBoothLayout(template.layout, people);
  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    const photos = plan.slots.map((slot, i) => ({ id: String(i), dataUrl: sampleUrl(slot.person, slot.pose), width: 560, height: 560, capturedAt: 0 }));
    renderTemplateFrame(photos, template, planBoothLayout(template.layout, people), { caption: template.defaultCaption, showBrandMark: true }).then(canvas => {
      if (!cancelled) setResult({ key, url: canvas.toDataURL() });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [key, template, people]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="flex min-h-48 w-full items-center justify-center">
    {result?.key === key ? <img src={result.url} alt={`Template ${template.name}, ${people} orang`} className="max-h-[520px] max-w-full object-contain" /> : <span className="text-sm text-ink-soft" role="status">{failed ? 'Pratinjau gagal dimuat.' : 'Menyiapkan bingkai…'}</span>}
  </div>;
}
