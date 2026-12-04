import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowUpRight, Plus, MoreVertical, Trash2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { deleteSessionTemplate } from '@/lib/sessionTemplates';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { templatesQuery } from '@/lib/templatesQuery';
import type { BoothTemplate } from '@/lib/templatesData';
import type { PeopleCount } from '@/lib/boothLayout';
import { TemplateCanvasPreview } from './TemplateCanvasPreview';
const categories = ['Semua', 'Karya Pengguna', 'Y2K & Krom', 'Klasik & Retro', 'Lucu & Gemas', 'Instagram Story'] as const;
export function TemplateGallery() {
  const { data: templates } = useSuspenseQuery(templatesQuery);
  const [category, setCategory] = useState<string>('Semua');
  const [preview, setPreview] = useState<BoothTemplate | null>(null);
  const [people, setPeople] = useState<PeopleCount>(2);
  const [caption, setCaption] = useState('');
  const visible = category === 'Semua' ? templates : templates.filter(t => t.category === category);
  const queryClient = useQueryClient();
  function remove(t: BoothTemplate) { deleteSessionTemplate(t.id); void queryClient.invalidateQueries({ queryKey: ['templates'] }); }
  function open(t: BoothTemplate) { setPreview(t); setCaption(t.defaultCaption); }
  return <main className="min-h-[calc(100vh-72px)] bg-grid-paper py-10 sm:py-16"><div className="mx-auto max-w-7xl px-4 sm:px-8">
    <header className="border-b border-ink/25 pb-8"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:flex sm:flex-wrap sm:justify-between"><h1 className="min-w-0 text-3xl font-bold text-ink sm:text-5xl">Template pilihan.</h1><Button asChild className="bg-vermilion text-on-accent"><Link to="/studio"><Plus />Buat template</Link></Button></div>
      <div className="mt-6 flex flex-wrap gap-2">{categories.map(c => <Button variant="outline" key={c} aria-pressed={category === c} onClick={() => setCategory(c)} className={category === c ? 'border-ink/25 bg-ink text-paper' : 'border-ink/25 bg-surface text-ink'}>{c === 'Semua' ? `Semua (${templates.length})` : c}</Button>)}</div></header>
    {visible.length === 0 ? <div className="py-20 text-center"><h2 className="text-xl text-ink">Belum ada karya pengguna.</h2><Button variant="link" className="mt-4 text-vermilion" asChild><Link to="/studio">Buat bingkai pertama <ArrowUpRight /></Link></Button></div> : <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">{visible.map(t => <article key={t.id} className="flex min-w-0 flex-col rounded-md border border-ink/25 bg-surface p-4"><div className="mb-3 flex min-h-8 items-center justify-between gap-2 text-xs font-semibold text-ink-soft"><span className="min-w-0 truncate">{t.category}</span>{t.category === 'Karya Pengguna' && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Opsi ${t.name}`} className="h-8 w-8 shrink-0 text-ink"><MoreVertical /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => remove(t)} className="text-destructive"><Trash2 /> Hapus template</DropdownMenuItem></DropdownMenuContent></DropdownMenu>}</div><Button variant="ghost" aria-label={`Pratinjau ${t.name}`} onClick={() => open(t)} className="h-[290px] w-full bg-paper-warm p-4 [&_img]:max-h-[258px]"><TemplateCanvasPreview template={t} /></Button><h2 className="mt-4 break-words text-xl font-bold text-ink">{t.name}</h2><p className="mt-2 text-xs text-ink-soft">{t.tagline}</p><div className="mt-auto grid grid-cols-2 gap-2 pt-5"><Button variant="outline" className="border-ink/25 bg-paper text-ink" onClick={() => open(t)}>Pratinjau</Button><Button className="bg-vermilion text-on-accent" asChild><Link to="/booths" search={{ mode: 'duo', template: t.id }}>Pakai <ArrowUpRight /></Link></Button></div></article>)}</div>}
  </div><Dialog open={preview !== null} onOpenChange={isOpen => { if (!isOpen) setPreview(null); }}><DialogContent className="max-h-[92vh] w-[calc(100%-32px)] max-w-3xl overflow-y-auto border-ink/25 bg-surface text-ink"><DialogTitle>{preview?.name}</DialogTitle><DialogDescription className="text-ink-soft">{preview?.tagline}</DialogDescription>{preview && <div className="grid gap-6 md:grid-cols-2"><div className="bg-paper-warm p-5"><TemplateCanvasPreview template={{ ...preview, defaultCaption: caption }} people={people} /></div><div className="space-y-5"><div className="flex flex-wrap gap-2">{([1, 2, 3, 4] as const).map(n => <Button variant="outline" key={n} onClick={() => setPeople(n)} aria-pressed={people === n} className={people === n ? 'bg-ink text-paper' : 'border-ink/25 bg-paper text-ink'}>{n} orang</Button>)}</div><label htmlFor="preview-caption" className="block text-sm font-medium text-ink">Catatan di bingkai<input id="preview-caption" maxLength={40} value={caption} onChange={e => setCaption(e.target.value)} className="mt-2 w-full rounded-md border border-ink/25 bg-paper px-3 py-2 text-ink" /></label><Button className="w-full bg-vermilion text-on-accent" asChild><Link to="/booths" search={{ mode: people === 1 ? 'solo' : people === 2 ? 'duo' : 'squad', template: preview.id }}>Pakai template <ArrowUpRight /></Link></Button></div></div>}</DialogContent></Dialog></main>;
}
