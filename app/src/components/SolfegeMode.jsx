import { useState, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Upload, Search, ExternalLink, FileText, Globe, BookOpen, Music, ChevronRight, Maximize2, Minimize2 } from 'lucide-react';

const QUICK_LINKS = [
  { title: 'Exercices solfège débutant PDF', url: 'https://www.google.com/search?q=exercices+solf%C3%A8ge+d%C3%A9butant+piano+filetype%3Apdf', desc: 'Fiches et exercices pour débutants' },
  { title: 'Méthode de solfège PDF', url: 'https://www.google.com/search?q=m%C3%A9thode+de+solf%C3%A8ge+piano+filetype%3Apdf', desc: 'Méthodes complètes en PDF' },
  { title: 'Lecture de notes PDF', url: 'https://www.google.com/search?q=lecture+de+notes+piano+solf%C3%A8ge+filetype%3Apdf', desc: 'Exercices de lecture de notes' },
  { title: 'Dictées musicales PDF', url: 'https://www.google.com/search?q=dict%C3%A9es+musicales+solf%C3%A8ge+filetype%3Apdf', desc: "Dictées pour l'entraînement auditif" },
  { title: 'IMSLP — Partitions gratuites', url: 'https://imslp.org/', desc: 'Bibliothèque de partitions du domaine public' },
  { title: 'MuseScore — Solfège', url: 'https://musescore.com/search?q=solf%C3%A8ge', desc: 'Partitions collaboratives en ligne' },
];

const SolfegeMode = ({ onBack }) => {
  const [pdfUrl, setPdfUrl] = useState(null);
  const [fileName, setFileName] = useState('');
  const [tab, setTab] = useState('import');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const inputRef = useRef(null);
  const embedRef = useRef(null);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      embedRef.current?.requestFullscreen();
      setFullscreen(true);
    } else {
      document.exitFullscreen();
      setFullscreen(false);
    }
  };

  const loadPDF = (file) => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setFileName(file.name);
    setPdfUrl(URL.createObjectURL(file));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') loadPDF(file);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) loadPDF(file);
  };

  const handleSearch = () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchResults([]);
    setShowSuggestions(false);
    setTimeout(() => {
      const results = [
        {
          title: `Google — "${searchQuery}" PDF`,
          desc: 'Recherche Google de fichiers PDF de solfège et partitions',
          url: `https://www.google.com/search?q=${encodeURIComponent(searchQuery + ' solfège piano filetype:pdf')}`,
          source: 'Google',
          icon: Globe,
          color: 'text-blue-400',
        },
        {
          title: `Google — "${searchQuery}" méthode`,
          desc: 'Recherche Google de méthodes et exercices de solfège',
          url: `https://www.google.com/search?q=${encodeURIComponent(searchQuery + ' méthode solfège piano exercice PDF')}`,
          source: 'Google',
          icon: Globe,
          color: 'text-blue-400',
        },
        {
          title: 'IMSLP — Recherche de partitions',
          desc: 'Bibliothèque internationale de partitions musicales (domaine public)',
          url: `https://imslp.org/index.php?title=Special:Search&search=${encodeURIComponent(searchQuery)}`,
          source: 'IMSLP',
          icon: BookOpen,
          color: 'text-amber-400',
        },
        {
          title: 'MuseScore — Partitions',
          desc: 'Rechercher sur MuseScore — des milliers de partitions et exercices',
          url: `https://musescore.com/search?q=${encodeURIComponent(searchQuery)}`,
          source: 'MuseScore',
          icon: Music,
          color: 'text-emerald-400',
        },
      ];
      setSearchResults(results);
      setSearching(false);
    }, 400);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white overflow-hidden">
      <div className="fixed inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-900/50 to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-violet-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[300px] bg-purple-500/3 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 h-screen flex flex-col">
        <div className="flex items-center justify-between px-6 sm:px-10 py-5">
          <motion.button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors group" whileHover={{ x: -4 }}>
            <ArrowLeft className="w-5 h-5 group-hover:text-violet-400 transition-colors" />
            <span className="text-sm">Retour</span>
          </motion.button>

          <div className="flex items-center gap-2 bg-white/5 rounded-xl border border-white/10 p-1 backdrop-blur-sm">
            <button onClick={() => setTab('import')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${tab === 'import' ? 'bg-violet-500/25 text-violet-200 shadow-lg shadow-violet-500/10' : 'text-zinc-400 hover:text-white'}`}
            >
              <span className="mr-1.5">📄</span>Import
            </button>
            <button onClick={() => setTab('search')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${tab === 'search' ? 'bg-violet-500/25 text-violet-200 shadow-lg shadow-violet-500/10' : 'text-zinc-400 hover:text-white'}`}
            >
              <span className="mr-1.5">🔍</span>Recherche
            </button>
          </div>
        </div>

        <div className={`flex-1 ${pdfUrl && tab === 'import' ? 'px-0' : 'px-6 sm:px-10'} pb-0 min-h-0`}>
          <AnimatePresence mode="wait">
            {tab === 'import' ? (
              <motion.div key="import" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}
                className={`h-full flex flex-col ${pdfUrl ? '' : ''}`}
              >
                {!pdfUrl ? (
                  <div className="flex-1 flex items-center justify-center">
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-lg">
                      <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-violet-500/10 border border-violet-500/20 mb-6">
                          <FileText className="w-7 h-7 text-violet-400" />
                        </div>
                        <h1 className="text-4xl font-bold bg-gradient-to-r from-violet-200 via-purple-300 to-pink-300 text-transparent bg-clip-text mb-3">
                          Solfège
                        </h1>
                        <p className="text-zinc-400 text-sm">Importez votre partition PDF pour la lire</p>
                      </div>

                      <div onDragOver={(e) => e.preventDefault()} onDrop={handleDrop}
                        className="relative border-2 border-dashed border-white/10 rounded-2xl py-16 px-8 text-center hover:border-violet-500/30 hover:bg-violet-500/5 transition-all cursor-pointer bg-white/[0.03] group"
                        onClick={() => inputRef.current?.click()}
                      >
                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-violet-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="relative">
                          <div className="w-14 h-14 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                            <Upload className="w-6 h-6 text-violet-400" />
                          </div>
                          <p className="text-zinc-300 text-sm font-medium mb-1">Cliquez pour parcourir</p>
                          <p className="text-zinc-600 text-xs">ou glissez-déposez un PDF ici</p>
                        </div>
                        <input ref={inputRef} type="file" accept="application/pdf" className="hidden" onChange={handleFileSelect} />
                      </div>
                    </motion.div>
                  </div>
                ) : (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col h-full">
                    <div className="flex items-center justify-between px-6 sm:px-10 py-3">
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <FileText className="w-3.5 h-3.5 text-violet-400" />
                        <span className="text-zinc-400 font-medium">{fileName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <motion.button onClick={toggleFullscreen} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-400 hover:text-white hover:bg-white/10 transition-colors" whileTap={{ scale: 0.95 }}>
                          {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                          <span>{fullscreen ? 'Quitter' : 'Plein écran'}</span>
                        </motion.button>
                        <button onClick={() => { URL.revokeObjectURL(pdfUrl); setPdfUrl(null); setFileName(''); }}
                          className="text-xs text-zinc-600 hover:text-violet-400 transition-colors"
                        >Changer</button>
                      </div>
                    </div>
                    <div className="flex-1 bg-black/40 min-h-0" ref={embedRef}>
                      <embed src={pdfUrl} type="application/pdf" className="w-full h-full" />
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ) : (
              <motion.div key="search" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}
                className="h-full flex flex-col max-w-3xl mx-auto"
              >
                <div className="text-center pt-8 pb-6">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-violet-500/10 border border-violet-500/20 mb-4">
                    <Search className="w-5 h-5 text-violet-400" />
                  </div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-violet-200 to-purple-400 text-transparent bg-clip-text mb-1">
                    Recherche de solfèges
                  </h1>
                  <p className="text-zinc-500 text-xs">Trouvez des partitions et exercices en PDF</p>
                </div>

                <div className="relative mb-6">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input type="text" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setShowSuggestions(true); }} onFocus={() => setShowSuggestions(true)} onKeyDown={(e) => { if (e.key === 'Enter') { setShowSuggestions(false); handleSearch(); } }} onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                        placeholder="Rechercher un solfège, une méthode, un exercice..."
                        className="w-full bg-zinc-800/60 border border-white/10 rounded-xl pl-10 pr-4 py-3.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-violet-500/40 focus:ring-1 focus:ring-violet-500/10 transition-all"
                      />
                    </div>
                    {!searchQuery.trim() ? null : (
                      <button onClick={() => { setShowSuggestions(false); handleSearch(); }} disabled={searching}
                        className="px-5 py-3.5 bg-violet-500/20 border border-violet-500/30 rounded-xl text-xs text-violet-300 hover:bg-violet-500/30 hover:border-violet-500/50 transition-all font-semibold min-w-[90px]"
                      >{searching ? (
                        <span className="flex items-center justify-center gap-1.5"><span className="w-3 h-3 border-2 border-violet-300 border-t-transparent rounded-full animate-spin" />Recherche</span>
                      ) : 'Chercher'}</button>
                    )}
                  </div>
                  <AnimatePresence>
                    {showSuggestions && !searchQuery.trim() && (
                      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                        className="absolute top-full left-0 right-0 mt-2 bg-zinc-800/95 border border-white/10 rounded-xl overflow-hidden z-20 backdrop-blur-xl"
                      >
                        <div className="p-3 border-b border-white/5">
                          <span className="text-[10px] uppercase tracking-widest text-zinc-600 font-semibold">Recherches rapides</span>
                        </div>
                        <div className="p-1.5">
                          {QUICK_LINKS.map((link, i) => (
                            <a key={i} href={link.url} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors group"
                            >
                              <ChevronRight className="w-3 h-3 text-zinc-600 group-hover:text-violet-400 transition-colors" />
                              <div className="flex-1 min-w-0">
                                <span className="text-sm text-zinc-300 group-hover:text-white transition-colors">{link.title}</span>
                                <p className="text-xs text-zinc-600 truncate">{link.desc}</p>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-zinc-600 group-hover:text-violet-400 transition-colors flex-shrink-0" />
                            </a>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex-1 overflow-y-auto min-h-0">
                  {searching ? (
                    <div className="flex items-center justify-center py-20">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
                        <span className="text-zinc-500 text-sm">Recherche en cours...</span>
                      </div>
                    </div>
                  ) : searchResults.length > 0 ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2 pb-4">
                      <div className="flex items-center gap-2 mb-4">
                        <span className="text-xs text-zinc-600 font-mono">{searchResults.length} résultat{searchResults.length > 1 ? 's' : ''}</span>
                        <div className="h-px flex-1 bg-white/5" />
                      </div>
                      {searchResults.map((r, i) => {
                        const Icon = r.icon;
                        return (
                          <motion.a key={i} href={r.url} target="_blank" rel="noopener noreferrer" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                            className="block bg-white/[0.03] border border-white/10 rounded-xl p-4 hover:bg-white/[0.06] hover:border-violet-500/25 transition-all group"
                          >
                            <div className="flex items-start gap-4">
                              <div className={`w-9 h-9 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:scale-105 transition-transform ${r.color}`}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-0.5">
                                  <span className="text-sm font-semibold text-white truncate group-hover:text-violet-300 transition-colors">{r.title}</span>
                                  <span className="text-[10px] uppercase tracking-wider text-zinc-600 bg-white/5 px-1.5 py-0.5 rounded flex-shrink-0">{r.source}</span>
                                </div>
                                <p className="text-xs text-zinc-500 line-clamp-2">{r.desc}</p>
                              </div>
                              <ExternalLink className="w-4 h-4 text-zinc-600 group-hover:text-violet-400 transition-colors flex-shrink-0 mt-1.5" />
                            </div>
                          </motion.a>
                        );
                      })}
                    </motion.div>
                  ) : searchQuery && !searching ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <Search className="w-8 h-8 text-zinc-700 mb-3" />
                      <p className="text-zinc-500 text-sm">Aucun résultat pour "{searchQuery}"</p>
                      <p className="text-zinc-600 text-xs mt-1">Essayez : "exercices piano", "lecture notes", "méthode solfège"</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xs text-zinc-600 font-semibold uppercase tracking-widest">Recherches suggérées</span>
                        <div className="h-px flex-1 bg-white/5" />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {QUICK_LINKS.map((link, i) => (
                          <a key={i} href={link.url} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-3 bg-white/[0.03] border border-white/10 rounded-xl p-3.5 hover:bg-white/[0.06] hover:border-violet-500/25 transition-all group"
                          >
                            <div className="w-8 h-8 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                              <ExternalLink className="w-3.5 h-3.5 text-violet-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-sm text-zinc-300 group-hover:text-white transition-colors truncate block">{link.title}</span>
                              <span className="text-xs text-zinc-600">{link.desc}</span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-violet-400 transition-colors flex-shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default SolfegeMode;
