import { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Search, Play, Loader2, Bookmark, BookmarkCheck, ExternalLink, List, Music } from 'lucide-react';

const PIPED = [
  'https://pipedapi.kavin.rocks',
  'https://pipedapi.syncpundit.io',
  'https://pipedapi.adminforge.de',
  'https://pipedapi.r4fo.com',
  'https://piped-api.lunar.icu',
];
const INVIDIOUS = [
  'https://inv.nadeko.net',
  'https://yewtu.be',
  'https://invidious.snopyta.org',
  'https://invidious.private.coffee',
  'https://invidious.esmailelbob.xyz',
  'https://invidious.jing.rocks',
  'https://invidious-us.nerdpol.team',
  'https://inv.tux.pizza',
];

const CURATED = [
  { id: 'Q3WANsY0uGc', t: 'Apprendre le piano débutant', a: 'Apprendre le piano', c: 'apprendrelepiano' },
  { id: '2GLAVZ7sYNM', t: 'Gamme de Do majeur', a: 'Piano Tutorial Easy', c: 'PianoTutorialEasy' },
  { id: 'jq62RC8wTWE', t: 'Les accords de base', a: 'Hoffman Academy', c: 'HoffmanAcademy' },
  { id: 'z3RBf_HlwXk', t: 'Exercices doigtés piano', a: 'Pianote', c: 'PianoteOfficial' },
  { id: 'vEET1S5c0ME', t: 'Lire les notes facilement', a: 'Simply Piano', c: 'SimplyPiano' },
  { id: 'UJY0bCg2OqY', t: 'Improvisation piano débutant', a: 'Bill Hilton', c: 'BillHilton' },
  { id: 'wbEB0WpRZ-w', t: 'Accords de 7ème expliqués', a: 'HDpiano', c: 'HDpiano' },
  { id: 'TrQlxN3j9cM', t: 'Rythme et tempo au piano', a: 'PianoTV', c: 'PianoTVnet' },
  { id: 'tNw7ECqY_J8', t: 'Clair de Lune facile', a: 'Apprendre le piano', c: 'apprendrelepiano' },
  { id: 'V2dTRUFNk18', t: 'Exercices Hanon expliqués', a: 'Piano Tutorial Easy', c: 'PianoTutorialEasy' },
  { id: 'm2M4AfeAJsA', t: 'Posture et position des mains', a: 'Hoffman Academy', c: 'HoffmanAcademy' },
  { id: '5Y4FjQf3wdc', t: 'Arpèges au piano', a: 'Pianote', c: 'PianoteOfficial' },
];

const CHANNELS = [
  { n: 'Apprendre le piano', c: 'apprendrelepiano' },
  { n: 'Piano Tutorial Easy', c: 'PianoTutorialEasy' },
  { n: 'Hoffman Academy', c: 'HoffmanAcademy' },
  { n: 'Pianote', c: 'PianoteOfficial' },
  { n: 'Simply Piano', c: 'SimplyPiano' },
  { n: 'Bill Hilton', c: 'BillHilton' },
  { n: 'HDpiano', c: 'HDpiano' },
  { n: 'PianoTV', c: 'PianoTVnet' },
];

const STORAGE = 'piano_channels_v3';
const load = () => { try { return JSON.parse(localStorage.getItem(STORAGE) || '[]'); } catch { return []; } };

const YouTubeMode = ({ onBack }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(CURATED);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState(null);
  const [saved, setSaved] = useState(load);
  const [tab, setTab] = useState('home');

  useEffect(() => { localStorage.setItem(STORAGE, JSON.stringify(saved)); }, [saved]);

  const isSaved = (n) => saved.some(s => s.n === n);
  const toggle = (n) => setSaved(p => isSaved(n) ? p.filter(s => s.n !== n) : [...p, { n, t: Date.now() }]);

  const searchAll = useCallback(async (q) => {
    const make = [];
    for (const base of PIPED) {
      make.push(
        fetch(`${base}/search?q=${encodeURIComponent(q)}&filter=videos`, { signal: AbortSignal.timeout(4000) })
          .then(r => { if (!r.ok) throw Error(); return r.json(); })
          .then(d => (d.items || []).filter(x => x.type === 'stream' || !x.url?.includes('/channel')).map(x => ({
            id: (x.url || '').replace('/watch?v=', '') || x.videoId,
            t: x.title, a: x.uploader, c: (x.uploaderUrl || '').replace('/channel/', '') || x.uploader,
          })).filter(x => x.id))
      );
    }
    for (const base of INVIDIOUS) {
      make.push(
        fetch(`${base}/api/v1/search?q=${encodeURIComponent(q)}&type=video&fields=videoId,title,author`, { signal: AbortSignal.timeout(3000) })
          .then(r => { if (!r.ok) throw Error(); return r.json(); })
          .then(d => (d || []).map(x => ({ id: x.videoId, t: x.title, a: x.author, c: x.author })).filter(x => x.id))
      );
    }
    const result = await Promise.any(make.map(p => p.catch(() => { throw Error(); })));
    return result;
  }, []);

  const doSearch = useCallback(async () => {
    const q = query.trim();
    if (!q) return;
    setSearching(true); setError(''); setPlaying(null);
    try {
      const items = await searchAll(q);
      if (items.length > 0) { setResults(items); setSearching(false); return; }
    } catch {}
    try {
      const items = await searchAll(q + ' piano');
      if (items.length > 0) { setResults(items); setSearching(false); return; }
    } catch {}
    setResults([]);
    setError('Aucun résultat - ');
    setSearching(false);
  }, [query, searchAll]);

  const home = () => { setResults(CURATED); setError(''); setPlaying(null); setQuery(''); };
  const byChannel = (name) => {
    const v = CURATED.filter(x => x.a === name);
    if (v.length > 0) { setResults(v); setError(''); setTab('home'); return; }
    setQuery(name); setTab('home');
    setSearching(true); setError(''); setResults([]); setPlaying(null);
    searchAll(name).then(items => {
      if (items.length > 0) setResults(items);
      else setError('Aucun résultat');
      setSearching(false);
    }).catch(() => { setError('Aucun résultat'); setSearching(false); });
  };

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">
      <div className="h-screen flex flex-col">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/5">
          <button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            {tab !== 'home' && <button onClick={() => { setTab('home'); home(); }} className="text-xs text-zinc-500 hover:text-white px-2 py-1">Accueil</button>}
            <button onClick={() => setTab(tab === 'chains' ? 'home' : 'chains')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${tab === 'chains' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-white/5 text-zinc-400 border border-white/10 hover:border-amber-500/30'}`}
            ><Bookmark className="w-3.5 h-3.5" />{saved.length > 0 ? ` ${saved.length}` : ''}</button>
          </div>
        </div>

        {tab === 'chains' ? (
          <div className="flex-1 px-4 sm:px-6 py-4 overflow-y-auto">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><Music className="w-4 h-4 text-amber-400" /> Mes chaînes</h2>
              <div className="mb-6">
                <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Recommandées</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CHANNELS.map((ch, i) => (
                    <div key={i} className="flex items-center gap-3 bg-white/[0.03] border border-white/10 rounded-xl p-3 hover:bg-white/[0.06] transition-all">
                      <button onClick={() => byChannel(ch.n)} className="flex-1 min-w-0 text-left">
                        <span className="text-sm font-semibold text-zinc-200 hover:text-red-300 transition-colors truncate block">{ch.n}</span>
                        <span className="text-[10px] text-zinc-600">YouTube</span>
                      </button>
                      <button onClick={() => toggle(ch.n)} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors flex-shrink-0">
                        <Bookmark className={`w-3.5 h-3.5 ${isSaved(ch.n) ? 'text-amber-400 fill-amber-400' : 'text-zinc-500'}`} />
                      </button>
                      <a href={`https://www.youtube.com/@${ch.c}`} target="_blank" rel="noopener noreferrer"
                        className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-red-400 transition-colors flex-shrink-0"
                      ><ExternalLink className="w-3 h-3" /></a>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Enregistrées ({saved.length})</h3>
                {saved.length === 0 ? (
                  <p className="text-zinc-600 text-sm">Cliquez « Chaîne » sous une vidéo pour enregistrer.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[...saved].sort((a, b) => b.t - a.t).map(ch => (
                      <div key={ch.n} className="flex items-center gap-3 bg-white/[0.03] border border-white/10 rounded-xl p-3 hover:bg-white/[0.06] transition-all">
                        <button onClick={() => byChannel(ch.n)} className="flex-1 min-w-0 text-left">
                          <span className="text-sm font-semibold text-zinc-200 hover:text-amber-300 transition-colors truncate block">{ch.n}</span>
                          <span className="text-[10px] text-zinc-600">Ajoutée le {new Date(ch.t).toLocaleDateString('fr-FR')}</span>
                        </button>
                        <button onClick={() => toggle(ch.n)} className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-red-400 transition-colors flex-shrink-0">
                          <BookmarkCheck className="w-3.5 h-3.5 text-amber-400" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-4 sm:px-6 pt-4 pb-3">
              <div className="flex gap-2 max-w-2xl mx-auto">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input value={query} onChange={e => setQuery(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') doSearch(); }}
                    placeholder="Rechercher sur YouTube..."
                    className="w-full bg-zinc-800 border border-white/10 rounded-full pl-10 pr-4 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500/40"
                  />
                </div>
                <button onClick={doSearch} disabled={searching || !query.trim()}
                  className="px-5 py-3 bg-red-500/20 border border-red-500/30 rounded-full text-xs text-red-300 hover:bg-red-500/30 font-semibold disabled:opacity-40"
                >{searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'OK'}</button>
              </div>
              {error && !searching && (
                <div className="max-w-2xl mx-auto mt-3">
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5 text-xs text-red-300 mb-2">{error}
                    <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer"
                      className="text-red-200 underline ml-1 hover:text-white"
                    >Chercher sur YouTube.com</a>
                  </div>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-4">
              {searching ? (
                <div className="flex items-center justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-red-400" /></div>
              ) : (
                <div className="max-w-6xl mx-auto">
                  {results.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {results.map((v, i) => {
                        const p = playing === v.id;
                        const s = isSaved(v.a);
                        return (
                          <motion.div key={v.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                            <div className={`bg-zinc-900/50 border rounded-xl overflow-hidden transition-all ${p ? 'border-red-500/40 ring-1 ring-red-500/20' : 'border-white/10 hover:border-red-500/25'}`}>
                              {p ? (
                                <div className="aspect-video bg-black">
                                  <iframe src={`https://www.youtube.com/embed/${playing}?autoplay=1&rel=0`} className="w-full h-full" allow="autoplay; encrypted-media" allowFullScreen />
                                </div>
                              ) : (
                                <button onClick={() => setPlaying(v.id)} className="w-full text-left">
                                  <div className="relative aspect-video bg-zinc-800 overflow-hidden">
                                    <img src={`https://img.youtube.com/vi/${v.id}/mqdefault.jpg`} alt={v.t}
                                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" loading="lazy"
                                    />
                                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                                      <div className="w-10 h-10 rounded-full bg-red-500/80 flex items-center justify-center"><Play className="w-4 h-5 text-white ml-0.5" /></div>
                                    </div>
                                  </div>
                                </button>
                              )}
                              <div className="p-2.5">
                                <button onClick={() => setPlaying(p ? null : v.id)} className="text-left w-full">
                                  <h3 className="text-[11px] font-semibold text-zinc-200 line-clamp-2 hover:text-red-300 transition-colors">{v.t || 'Sans titre'}</h3>
                                </button>
                                {v.a && (
                                  <div className="mt-1.5 flex items-center justify-between">
                                    <span className="text-[10px] text-zinc-600 truncate">{v.a}</span>
                                    <button onClick={() => toggle(v.a)}
                                      className={`flex items-center gap-1 py-0.5 px-1.5 rounded text-[10px] font-semibold transition-all ${s ? 'text-amber-300' : 'text-zinc-500 hover:text-amber-300'}`}
                                    >{s ? <BookmarkCheck className="w-2.5 h-2.5" /> : <Bookmark className="w-2.5 h-2.5" />}</button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                  {results.length === 0 && !error && !searching && (
                    <div className="flex flex-col items-center justify-center py-20 text-zinc-600 text-sm">
                      <Play className="w-8 h-8 text-zinc-700 mb-3" />
                      Aucune vidéo trouvée
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default YouTubeMode;
