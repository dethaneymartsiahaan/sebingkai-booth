import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Save, RotateCcw, Check, ArrowUpRight, Layers, Sparkles, Shuffle, Palette } from 'lucide-react';
import { LovableMark } from '@lovable.dev/cloud-auth-js/react';
import { lovable } from '@/integrations/lovable';
import { Button } from '@/components/ui/button';
import { TemplateCanvasPreview } from '@/components/templates/TemplateCanvasPreview';
import { newTemplateDesign, templateDesignSchema } from '@/lib/communityTemplates';
import { addSessionTemplate } from '@/lib/sessionTemplates';
import type { BoothTemplate } from '@/lib/templatesData';
import type { PeopleCount } from '@/lib/boothLayout';

const layouts = [{ id: 'strip3', name: 'Strip · 3' }, { id: 'strip4', name: 'Strip · 4' }, { id: 'polaroid', name: 'Polaroid' }, { id: 'grid2x2', name: 'Kotak 2×2' }] as const;
const patterns = [
  { id: 'solid', name: 'Polos' }, { id: 'stripes', name: 'Garis' }, { id: 'stars', name: 'Bintang' },
  { id: 'hearts', name: 'Hati' }, { id: 'flowers', name: 'Bunga' }, { id: 'bolts', name: 'Petir' },
  { id: 'lace', name: 'Renda' }, { id: 'checker', name: 'Catur' }, { id: 'dots', name: 'Polkadot' },
  { id: 'waves', name: 'Ombak' }, { id: 'confetti', name: 'Konfeti' }, { id: 'chrome', name: 'Krom' }, { id: 'grid', name: 'Grid' },
] as const;
const filters = [{ css: 'none', name: 'Asli' }, { css: 'sepia(0.18) contrast(1.04)', name: 'Hangat' }, { css: 'grayscale(1) contrast(1.18)', name: 'Monokrom' }, { css: 'saturate(1.2) brightness(1.03)', name: 'Pop' }];
const colors = [{ key: 'frameBg', name: 'Bingkai' }, { key: 'accentColor', name: 'Motif' }, { key: 'frameBorder', name: 'Tepi' }, { key: 'frameText', name: 'Tulisan' }, { key: 'badgeBg', name: 'Label' }, { key: 'badgeText', name: 'Teks label' }] as const;
const palettes = [
  { name: 'Strawberry Pop', colors: { frameBg: '#ffe4f1', frameBorder: '#291528', frameText: '#351b2a', badgeBg: '#ff5c93', badgeText: '#ffffff', accentColor: '#ff477e' } },
  { name: 'Lemon Soda', colors: { frameBg: '#fff3ad', frameBorder: '#242015', frameText: '#242015', badgeBg: '#2f5bff', badgeText: '#ffffff', accentColor: '#f4b400' } },
  { name: 'Mint Day', colors: { frameBg: '#dff8ea', frameBorder: '#14372a', frameText: '#14372a', badgeBg: '#ffcf56', badgeText: '#1f2937', accentColor: '#38b48b' } },
  { name: 'Midnight Y2K', colors: { frameBg: '#17132d', frameBorder: '#f4edff', frameText: '#f4edff', badgeBg: '#b197fc', badgeText: '#17132d', accentColor: '#8f7cff' } },
  { name: 'Cherry Cola', colors: { frameBg: '#7f1d1d', frameBorder: '#fff3df', frameText: '#fff3df', badgeBg: '#ffd43b', badgeText: '#121215', accentColor: '#ff6b6b' } },
  { name: 'Cloud Blue', colors: { frameBg: '#e3f2ff', frameBorder: '#142b4a', frameText: '#142b4a', badgeBg: '#2f5bff', badgeText: '#ffffff', accentColor: '#69dbff' } },
] as const;
const inputClass = 'mt-2 w-full rounded-xl border border-ink/25 bg-surface px-3 py-2.5 text-sm text-ink';

export function StudioExperience() {
  const [design, setDesign] = useState<BoothTemplate>(newTemplateDesign);
  const [people, setPeople] = useState<PeopleCount>(2);
  const [busy, setBusy] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [message, setMessage] = useState('');
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('sebingkai-studio-draft');
      if (stored) {
        const parsed = templateDesignSchema.safeParse(JSON.parse(stored));
        if (parsed.success) setDesign({ ...parsed.data, id: 'draft' });
      }
    } catch { /* An invalid temporary draft is ignored. */ }
  }, []);

  const queryClient = useQueryClient();
  const update = (patch: Partial<BoothTemplate>) => {
    setDesign(prev => ({ ...prev, ...patch }));
    setSavedId(null);
    setMessage('');
  };
  const randomize = () => {
    const palette = palettes[Math.floor(Math.random() * palettes.length)] ?? palettes[0];
    const pattern = patterns[Math.floor(Math.random() * patterns.length)] ?? patterns[0];
    const layout = layouts[Math.floor(Math.random() * layouts.length)] ?? layouts[0];
    const filter = filters[Math.floor(Math.random() * filters.length)] ?? filters[0]!;
    update({ ...palette.colors, pattern: pattern.id, layout: layout.id, filterCss: filter.css });
  };

  async function publish() {
    const parsed = templateDesignSchema.safeParse(design);
    if (!parsed.success) { setMessage('Isi nama template dan gunakan warna yang valid.'); return; }
    setBusy(true); setMessage('');
    try {
      const id = addSessionTemplate({ ...parsed.data, id: 'draft' });
      await queryClient.invalidateQueries({ queryKey: ['templates'] });
      sessionStorage.removeItem('sebingkai-studio-draft');
      setSavedId(id); setNeedsLogin(false); setMessage('Tersimpan di Karya Pengguna selama tab ini terbuka.');
    } catch { setMessage('Template belum tersimpan. Periksa koneksi dan coba lagi.'); }
    finally { setBusy(false); }
  }

  async function signIn(provider: 'google' | 'lovable') {
    setBusy(true); setMessage('');
    try {
      sessionStorage.setItem('sebingkai-studio-draft', JSON.stringify(design));
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin + '/studio' });
      if (result.error) setMessage('Belum berhasil masuk. Coba lagi.');
      else if (!result.redirected) { setNeedsLogin(false); setMessage('Sudah masuk. Simpan template kamu sekarang.'); }
    } catch { setMessage('Belum berhasil masuk. Coba lagi.'); }
    finally { setBusy(false); }
  }

  return <main className="studio-editor min-h-[calc(100vh-72px)] bg-grid-paper py-8 sm:py-12">
    <div className="mx-auto max-w-6xl px-4 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/25 pb-7">
        <div>
          <h1 className="text-4xl font-bold text-ink sm:text-5xl">Bingkai kreasimu.</h1>
          <p className="mt-3 max-w-xl text-sm text-ink-soft sm:text-base">Pilih palet, utak-atik motif, dan lihat bingkaimu berubah seketika.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={randomize} className="border-ink/25 bg-ochre text-ink"><Shuffle />Acak gaya</Button>
          <Button variant="ghost" className="text-ink" asChild><Link to="/template">Lihat Template <ArrowUpRight /></Link></Button>
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <form onSubmit={e => { e.preventDefault(); void publish(); }} className="min-w-0 space-y-7">
          <section>
            <h2 className="flex items-center gap-2 text-lg text-ink"><Layers size={18} /> Bentuk & nama</h2>
            <div className="mt-4 grid grid-cols-2 gap-2">{layouts.map(item => <Button key={item.id} variant="outline" aria-pressed={design.layout === item.id} onClick={() => update({ layout: item.id })} type="button" className={design.layout === item.id ? 'border-ink/25 bg-ink text-paper' : 'border-ink/25 bg-surface text-ink'}>{item.name}</Button>)}</div>
            <label className="mt-4 block text-sm font-medium text-ink" htmlFor="template-name">Nama template<input id="template-name" required maxLength={32} className={inputClass} value={design.name} onChange={e => update({ name: e.target.value })} /></label>
            <label className="mt-4 block text-sm font-medium text-ink" htmlFor="template-caption">Catatan di bingkai<input id="template-caption" maxLength={40} className={inputClass} value={design.defaultCaption} onChange={e => update({ defaultCaption: e.target.value })} /></label>
          </section>

          <section className="border-t border-ink/25 pt-6">
            <h2 className="flex items-center gap-2 text-lg text-ink"><Palette size={18} /> Palet instan</h2>
            <p className="mt-1 text-xs text-ink-soft">Satu klik untuk mengganti seluruh kombinasi warna.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">{palettes.map(palette => {
              const active = design.frameBg === palette.colors.frameBg && design.accentColor === palette.colors.accentColor;
              return <button key={palette.name} type="button" aria-pressed={active} onClick={() => update({ ...palette.colors })} className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 ${active ? 'border-ink bg-ochre shadow-brutal-sm' : 'border-ink/20 bg-surface'}`}>
                <span className="flex overflow-hidden rounded-full border border-ink/20" aria-hidden="true">{[palette.colors.frameBg, palette.colors.accentColor, palette.colors.badgeBg].map(color => <span key={color} className="h-7 w-5" style={{ backgroundColor: color }} />)}</span>
                <span className="text-sm font-semibold text-ink">{palette.name}</span>
                {active && <Check size={16} className="ml-auto text-ink" aria-hidden="true" />}
              </button>;
            })}</div>
            <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">{colors.map(color => <label key={color.key} className="flex items-center gap-2 text-xs font-medium text-ink"><input type="color" aria-label={`Warna ${color.name.toLowerCase()}`} value={design[color.key]} onChange={e => update({ [color.key]: e.target.value })} className="h-9 w-9 shrink-0 cursor-pointer rounded-full border border-ink/25 bg-surface" />{color.name}</label>)}</div>
          </section>

          <section className="border-t border-ink/25 pt-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg text-ink"><Sparkles size={18} /> Motif & filter</h2>
              <span className="text-xs text-ink-soft">13 pilihan motif</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">{patterns.map(pattern => <button key={pattern.id} type="button" aria-pressed={design.pattern === pattern.id} onClick={() => update({ pattern: pattern.id })} className={`rounded-xl border px-2 py-3 text-xs font-semibold transition hover:-translate-y-0.5 ${design.pattern === pattern.id ? 'border-ink bg-ink text-paper shadow-brutal-sm' : 'border-ink/20 bg-surface text-ink hover:bg-ochre'}`}>{pattern.name}</button>)}</div>
            <div className="mt-5 grid grid-cols-4 gap-2" aria-label="Filter foto">{filters.map(filter => <Button key={filter.css} type="button" variant="outline" aria-pressed={design.filterCss === filter.css} onClick={() => update({ filterCss: filter.css })} className={`px-2 text-xs ${design.filterCss === filter.css ? 'border-ink/25 bg-ink text-paper' : 'border-ink/25 bg-surface text-ink'}`}>{filter.name}</Button>)}</div>
          </section>

          <div className="border-t border-ink/25 pt-6">
            <div className="flex gap-2"><Button type="submit" disabled={busy || savedId !== null} className="flex-1 bg-vermilion text-on-accent">{savedId ? <Check /> : <Save />}{busy ? 'Menyimpan…' : savedId ? 'Tersimpan di Template' : 'Simpan ke Template'}</Button><Button type="button" variant="outline" size="icon" title="Mulai ulang desain" aria-label="Mulai ulang desain" className="border-ink/25 bg-surface text-ink" onClick={() => { setDesign(newTemplateDesign()); setSavedId(null); setMessage(''); }}><RotateCcw /></Button></div>
            <p className="mt-3 text-xs text-ink-soft">Karya tersimpan di bagian Karya Pengguna dan dapat dipakai semua pengunjung untuk sesi foto.</p>
            {needsLogin && <div className="mt-4 space-y-2 border-t border-ink/25 pt-4"><h3 className="text-base text-ink">Masuk untuk menyimpan karya</h3><Button type="button" disabled={busy} onClick={() => signIn('google')} className="google-signin w-full"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" /><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" /><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" /><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" /></svg>Lanjutkan dengan Google</Button><Button type="button" variant="outline" disabled={busy} onClick={() => signIn('lovable')} className="w-full border-ink/25 bg-surface text-ink"><LovableMark />Lanjutkan dengan Lovable</Button></div>}
            {message && <p role="status" className="mt-3 text-sm text-ink">{message}</p>}
            {savedId && <Button variant="link" className="mt-2 text-vermilion" asChild><Link to="/template">Buka Karya Pengguna <ArrowUpRight /></Link></Button>}
          </div>
        </form>

        <section className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:flex-wrap sm:justify-between"><div className="min-w-0"><h2 className="text-lg text-ink">Pratinjau langsung</h2><p className="text-xs text-ink-soft">Coba susunan untuk sendiri sampai berempat.</p></div><div className="flex shrink-0 gap-1" aria-label="Jumlah orang">{([1, 2, 3, 4] as const).map(n => <Button key={n} size="sm" variant="ghost" aria-label={`${n} orang`} aria-pressed={people === n} className={people === n ? 'bg-ink text-paper' : 'text-ink'} onClick={() => setPeople(n)}>{n}P</Button>)}</div></div>
          <div className="mt-4 flex min-h-[440px] items-center justify-center overflow-hidden rounded-3xl border border-ink/15 bg-paper-warm p-6 shadow-brutal-sm sm:p-8"><div key={`${design.layout}-${design.pattern}-${people}`} className="animate-strip-eject"><TemplateCanvasPreview template={design} people={people} /></div></div>
          <div className="mt-4 flex items-center justify-between gap-3 text-xs text-ink-soft"><span>{patterns.find(p => p.id === design.pattern)?.name} / {layouts.find(l => l.id === design.layout)?.name}</span><span>{people} orang</span></div>
        </section>
      </div>
    </div>
  </main>;
}
