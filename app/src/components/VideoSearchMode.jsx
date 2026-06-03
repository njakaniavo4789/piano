import { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Search, Play, User, Eye, Loader2, Globe, ChevronRight, Bookmark, BookmarkCheck, Trash2 } from 'lucide-react';

const SEARCH_API = async (q) => {
  const apis = [
    fetch(`https://pipedapi.kavin.rocks/search?q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(5000) })
      .then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(d => (d.items || []).map(v => ({
        videoId: (v.url || '').replace('/watch?v=', ''), title: v.title,
        author: v.uploader, lengthSeconds: v.duration, viewCount: v.views,
        thumbnail: v.thumbnail,
      })).filter(v => v.videoId)),
    ...['https://inv.nadeko.net', 'https://yewtu.be', 'https://invidious.snopyta.org', 'https://invidious.private.coffee'].map(inst =>
      fetch(`${inst}/api/v1/search?q=${encodeURIComponent(q)}&type=video&fields=videoId,title,author,lengthSeconds,viewCount`, { signal: AbortSignal.timeout(4000) })
        .then(r => { if (!r.ok) throw Error(); return r.json(); })
        .then(d => d.map(v => ({ ...v })))
    ),
  ];
  return Promise.any(apis.map(p => p.catch(() => { throw Error(); })));
};

const STORAGE_KEY = 'piano_channels';
const loadCh = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; } };

const CHAINE_SUGGESTIONS = [
  { nom: 'Apprendre le piano', url: 'https://www.youtube.com/@apprendrelepiano' },
  { nom: 'Piano Tutorial Easy', url: 'https://www.youtube.com/@PianoTutorialEasy' },
  { nom: 'Hoffman Academy', url: 'https://www.youtube.com/@HoffmanAcademy' },
  { nom: 'Pianote', url: 'https://www.youtube.com/@PianoteOfficial' },
  { nom: 'Simply Piano', url: 'https://www.youtube.com/@SimplyPiano' },
  { nom: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton' },
  { nom: 'HDpiano', url: 'https://www.youtube.com/@HDpiano' },
  { nom: 'PianoTV', url: 'https://www.youtube.com/@PianoTVnet' },
];

const VideoSearchMode = ({ onBack }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState(null);
  const [searched, setSearched] = useState(false);
  const [sourceOk, setSourceOk] = useState('');
  const [saved, setSaved] = useState(loadCh);
  const [tab, setTab] = useState('search');
  const [saving, setSaving] = useState(false);

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); }, [saved]);

  const doSearch = useCallback(async () => {
    const q = query.trim();
    if (!q) return;
    setSearching(true); setError(''); setResults([]); setSearched(true); setPlaying(null); setSourceOk('');
    try {
      const items = await SEARCH_API(q);
      setResults(items.slice(0, 24));
      setSourceOk('YouTube');
    } catch {
      try {
        const items = await SEARCH_API(q + ' piano');
        setResults(items.slice(0, 24));
        setSourceOk('YouTube');
      } catch {
        setError('Recherche indisponible. Utilisez les liens directs ci-dessous.');
      }
    }
    setSearching(false);
  }, [query]);

  const isSaved = (name) => saved.some(c => c.n === name);
  const toggleSave = (name) => {
    if (isSaved(name)) { setSaved(prev => prev.filter(c => c.n !== name)); return; }
    setSaved(prev => [...prev, { n: name, t: Date.now() }]);
  };

  const fmtDur = (s) => { if (!s && s !== 0) return ''; return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const fmtViews = (n) => { if (!n && n !== 0) return ''; const num = Number(n); if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`; if (num >= 1000) return `${(num / 1000).toFixed(1)}k`; return String(num); };

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white">
      <div className="fixed inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-900/50 to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[600px] bg-red-500/5 rounded-full blur-[150px]" />
      </div>

      <div className="relative z-10 h-screen flex flex-col">
        <div className="flex items-center justify-between px-6 sm:px-10 py-4">
          <motion.button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white" whileHover={{ x: -4 }}>
            <ArrowLeft className="w-5 h-5" /><span className="text-sm">Retour</span>
          </motion.button>
          <div className="flex items-center gap-1.5 bg-white/5 rounded-xl border border-white/10 p-1">
            <button onClick={() => setTab('search')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${tab === 'search' ? 'bg-red-500/25 text-red-200' : 'text-zinc-400 hover:text-white'}`}>🔍 Recherche</button>
            <button onClick={() => setTab('youtube')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${tab === 'youtube' ? 'bg-red-500/25 text-red-200' : 'text-zinc-400 hover:text-white'}`}>
              <Play className="w-3.5 h-3.5 inline mr-1 fill-current" />YouTube
            </button>
            <button onClick={() => setTab('chains')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${tab === 'chains' ? 'bg-amber-500/25 text-amber-200' : 'text-zinc-400 hover:text-white'}`}>
              <Bookmark className="w-3.5 h-3.5 inline mr-1" />Chaînes ({saved.length})
            </button>
          </div>
        </div>

        <div className="flex-1 px-6 sm:px-10 pb-6 min-h-0 flex flex-col">
          {tab === 'search' && (
            <>
              <div className="text-center pt-2 pb-3">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-red-200 to-rose-400 text-transparent bg-clip-text">Recherche vidéo</h1>
                <p className="text-zinc-500 text-xs mt-1">Cliquez sur une vidéo pour la lire</p>
              </div>
              <div className="flex gap-2 mb-3 max-w-xl mx-auto w-full">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && doSearch()}
                    placeholder="exercice doigté, gamme, morceau..."
                    className="w-full bg-zinc-800/60 border border-white/10 rounded-xl pl-9 pr-3 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500/40"
                  />
                </div>
                <button onClick={doSearch} disabled={searching || !query.trim()}
                  className="px-4 py-3 bg-red-500/20 border border-red-500/30 rounded-xl text-xs text-red-300 hover:bg-red-500/30 font-semibold min-w-[80px] disabled:opacity-40"
                >{searching ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Chercher'}</button>
              </div>

              <div className="flex-1 overflow-y-auto min-h-0">
                {error && !searching && (
                  <div className="max-w-xl mx-auto">
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-xs text-red-300 mb-3">{error}</div>
                    <div className="flex flex-wrap gap-2">
                      <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-zinc-300 hover:bg-white/10 hover:border-red-500/30 transition-all"
                        ><Play className="w-4 h-4 text-red-400 fill-current" /> YouTube</a>
                      <a href={`https://www.dailymotion.com/search/${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-zinc-300 hover:bg-white/10 transition-all"
                      ><Globe className="w-4 h-4" /> Dailymotion</a>
                    </div>
                  </div>
                )}

                {searching ? (
                  <div className="flex items-center justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-red-400" /></div>
                ) : results.length > 0 ? (
                  <div className="max-w-6xl mx-auto">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-xs text-zinc-600 font-mono">{results.length} résultats</span>
                      {sourceOk && <span className="text-[10px] text-zinc-700 bg-white/5 px-2 py-0.5 rounded">{sourceOk}</span>}
                      <div className="h-px flex-1 bg-white/5" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 pb-4">
                      {results.map((v, i) => {
                        const playingNow = playing === v.videoId;
                        const savedCh = isSaved(v.author);
                        return (
                          <motion.div key={v.videoId + i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                            <div className={`bg-white/[0.03] border rounded-xl overflow-hidden transition-all ${playingNow ? 'border-red-500/40 ring-1 ring-red-500/20' : 'border-white/10 hover:border-red-500/25'}`}>
                              {playingNow ? (
                                <div className="aspect-video bg-black">
                                  <iframe src={`https://www.youtube.com/embed/${playing}?autoplay=1&rel=0`} className="w-full h-full" allow="autoplay; encrypted-media" allowFullScreen />
                                </div>
                              ) : (
                                <button onClick={() => setPlaying(v.videoId)} className="w-full text-left">
                                  <div className="relative aspect-video bg-zinc-800 overflow-hidden">
                                    <img src={v.thumbnail || `https://img.youtube.com/vi/${v.videoId}/mqdefault.jpg`} alt={v.title}
                                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" loading="lazy"
                                      onError={e => { e.target.src = `https://img.youtube.com/vi/${v.videoId}/mqdefault.jpg`; }}
                                    />
                                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                                      <div className="w-10 h-10 rounded-full bg-red-500/80 flex items-center justify-center"><Play className="w-4 h-5 text-white ml-0.5" /></div>
                                    </div>
                                    {v.lengthSeconds > 0 && <span className="absolute bottom-1.5 right-1.5 bg-black/80 text-[10px] text-white px-1.5 py-0.5 rounded font-mono">{fmtDur(v.lengthSeconds)}</span>}
                                  </div>
                                </button>
                              )}
                              <div className="p-2.5">
                                <button onClick={() => setPlaying(playingNow ? null : v.videoId)} className="text-left w-full">
                                  <h3 className="text-[11px] font-semibold text-zinc-200 line-clamp-2 hover:text-red-300 transition-colors">{v.title}</h3>
                                </button>
                                <div className="flex items-center justify-between mt-1.5">
                                  <div className="flex items-center gap-2 text-[10px] text-zinc-600 min-w-0">
                                    {v.author && <span className="truncate">{v.author}</span>}
                                    {fmtViews(v.viewCount) && <span className="flex-shrink-0">{fmtViews(v.viewCount)} vues</span>}
                                  </div>
                                </div>
                                {v.author && (
                                  <button onClick={() => toggleSave(v.author)}
                                    className={`mt-1.5 w-full flex items-center justify-center gap-1 py-1 rounded-lg text-[10px] font-semibold transition-all ${savedCh ? 'bg-amber-500/15 text-amber-300' : 'bg-white/5 text-zinc-400 hover:text-amber-300 hover:bg-amber-500/10'}`}
                                  >{savedCh ? <><BookmarkCheck className="w-3 h-3" /> Enregistrée</> : <><Bookmark className="w-3 h-3" /> Chaîne</>}</button>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                ) : searched && !searching ? null : (
                  <div className="flex flex-col items-center justify-center py-16 text-zinc-600 text-sm">
                    <Search className="w-8 h-8 mb-2 text-zinc-700" />
                    Cherchez des exercices vidéo piano
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'youtube' && (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="text-center pt-2 pb-3">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-red-200 to-rose-400 text-transparent bg-clip-text">YouTube</h2>
                <p className="text-zinc-500 text-xs">Chaînes recommandées pour apprendre le piano</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 overflow-y-auto pb-4">
                {CHAINE_SUGGESTIONS.map((ch, i) => (
                  <motion.a key={i} href={ch.url} target="_blank" rel="noopener noreferrer" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                    className="bg-white/[0.03] border border-white/10 rounded-xl p-4 hover:bg-white/[0.06] hover:border-red-500/25 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                        <Play className="w-5 h-5 text-red-400 fill-current" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-semibold text-zinc-200 group-hover:text-red-300 transition-colors truncate block">{ch.nom}</span>
                        <span className="text-[10px] text-zinc-600">Chaîne YouTube</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-red-400 transition-colors flex-shrink-0" />
                    </div>
                  </motion.a>
                ))}
              </div>
            </div>
          )}

          {tab === 'chains' && (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="text-center pt-2 pb-3">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-amber-200 to-orange-400 text-transparent bg-clip-text">Mes chaînes</h2>
                <p className="text-zinc-500 text-xs">Cliquez pour chercher les vidéos de cette chaîne</p>
              </div>
              <div className="flex-1 overflow-y-auto">
                {saved.length === 0 ? (
                  <div className="text-center py-16 text-zinc-600 text-sm">
                    <Bookmark className="w-8 h-8 mx-auto mb-2 text-zinc-700" />
                    Aucune chaîne enregistrée
                    <p className="text-xs text-zinc-700 mt-1">Dans l'onglet Recherche, cliquez sur « Chaîne » sous une vidéo</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-w-2xl mx-auto pb-4">
                    {[...saved].sort((a, b) => b.t - a.t).map((ch, i) => (
                      <motion.div key={ch.n} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                        className="flex items-center gap-3 bg-white/[0.03] border border-white/10 rounded-xl p-3.5 hover:bg-white/[0.06] hover:border-amber-500/25 transition-all group"
                      >
                        <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-amber-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <button onClick={() => { setQuery(ch.n); setTab('search'); setTimeout(() => doSearch(), 0); }}
                            className="text-sm font-semibold text-zinc-200 hover:text-amber-300 transition-colors truncate block text-left"
                          >{ch.n}</button>
                          <span className="text-[10px] text-zinc-600">Ajoutée le {new Date(ch.t).toLocaleDateString('fr-FR')}</span>
                        </div>
                        <button onClick={() => setSaved(prev => prev.filter(c => c.n !== ch.n))}
                          className="p-2 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-red-400 transition-colors"
                        ><Trash2 className="w-3.5 h-3.5" /></button>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoSearchMode;
