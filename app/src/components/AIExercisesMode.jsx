import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Sparkles, RefreshCw, Play, Pause, ChevronRight, Music, Loader2, Zap, BookOpen, Settings, Key } from 'lucide-react';

const EXERCISE_TYPES = [
  { id: 'rythme', label: 'Rythme', icon: '🥁', desc: 'Tempo, métronome, patterns rythmiques' },
  { id: 'accords', label: 'Accords', icon: '🎶', desc: 'Enchaînements, renversements, cadences' },
  { id: 'lecture', label: 'Lecture', icon: '📖', desc: 'Déchiffrage, notes, clés' },
  { id: 'improvisation', label: 'Improvisation', icon: '🎸', desc: 'Gammes, motifs, créativité' },
  { id: 'independance', label: 'Indépendance', icon: '✋', desc: 'Mains séparées puis ensemble' },
  { id: 'vitesse', label: 'Vitesse', icon: '⚡', desc: 'Rapidité, agilité, doigté' },
  { id: 'memoire', label: 'Mémoire', icon: '🧠', desc: 'Mémorisation, oreille, répétition' },
];

const DIFFICULTIES = [
  { id: 'debutant', label: 'Débutant', color: '#4ade80' },
  { id: 'intermediaire', label: 'Intermédiaire', color: '#fbbf24' },
  { id: 'avance', label: 'Avancé', color: '#f87171' },
];

const FALLBACK_EXERCISES = {
  rythme: [
    { t: 'Noires et croches', d: 'Jouez ♩ ♩ ♩ ♩ puis ♪ ♪ ♪ ♪ ♪ ♪ ♪ ♪ à 60 BPM', bpm: 60, dur: '2 min' },
    { t: 'Syncope', d: 'Jouez ♩ ♪ ♪ ♩ ♪ ♪ ♩ en accentuant le 2ème temps', bpm: 70, dur: '3 min' },
    { t: 'Triolet', d: 'Jouez des triolets de croches sur chaque temps : ♪♪♪ ♪♪♪ ♪♪♪ ♪♪♪', bpm: 50, dur: '3 min' },
  ],
  accords: [
    { t: 'Cadence parfaite', d: 'Enchaînez I - IV - V - I en Do majeur (Do-Fa-Sol-Do)', bpm: 60, dur: '2 min' },
    { t: 'Accords de 7ème', d: 'Jouez G7 - C - G7 - C (Sol7-Do) en positions fondamentales', bpm: 50, dur: '3 min' },
    { t: 'Renversements', d: 'Pratiquez Do-Mi-Sol, Mi-Sol-Do, Sol-Do-Mi en montant et descendant', bpm: 60, dur: '3 min' },
  ],
  lecture: [
    { t: 'Notes en clé de Sol', d: 'Lisez et jouez : Mi - Sol - Si - Ré - Fa - Mi - Ré - Do', bpm: 50, dur: '2 min' },
    { t: 'Notes en clé de Fa', d: 'Lisez et jouez : Do - Mi - Sol - Si - La - Sol - Fa - Mi', bpm: 50, dur: '2 min' },
    { t: 'Lecture à vue', d: 'Jouez la séquence sans vous arrêter : Do-Mi-Fa-Sol-Fa-Mi-Ré-Do', bpm: 40, dur: '3 min' },
  ],
  improvisation: [
    { t: 'Pentatonique', d: 'Improvisation sur Do-Ré-Mi-Sol-La avec rythme libre', bpm: 70, dur: '3 min' },
    { t: 'Appel-réponse', d: 'Jouez 2 mesures, puis répondez avec une variation', bpm: 60, dur: '4 min' },
    { t: 'Blues', d: 'Improvisation sur la gamme blues de Do : Do-Mib-Fa-Solb-Sol-Sib', bpm: 80, dur: '3 min' },
  ],
  independance: [
    { t: 'Mains séparées', d: 'Main gauche : Do-Sol-Do-Sol. Main droite : Mi-Fa-Sol-La', bpm: 50, dur: '3 min' },
    { t: 'Rythme croisé', d: 'MG : ♩ ♩ ♩ ♩. MD : ♪ ♪ ♪ ♪ ♪ ♪ ♪ ♪', bpm: 60, dur: '3 min' },
    { t: 'Polyrythmie', d: 'MG : 3 temps. MD : 2 temps. Jouez ensemble lentement', bpm: 40, dur: '4 min' },
  ],
  vitesse: [
    { t: 'Gamme ascendante', d: 'Gamme de Do majeur : monter et descendre en doubles-croches', bpm: 60, dur: '2 min' },
    { t: 'Arpèges rapides', d: 'Do-Mi-Sol-Do (arpège) sur 4 octaves aller-retour', bpm: 70, dur: '3 min' },
    { t: 'Trilles', d: 'Trille Do-Ré (doigts 1-2) puis Mi-Fa (3-4) 8 secondes chaque', bpm: 80, dur: '3 min' },
  ],
  memoire: [
    { t: 'Séquence courte', d: 'Mémorisez Do-Mi-Fa-Sol-La-Sol-Fa-Mi-Do. Jouez sans regarder.', bpm: 50, dur: '3 min' },
    { t: 'Pattern répété', d: 'Motif : Do-Ré-Mi-Fa | Mi-Fa-Sol-La | 3 fois de suite', bpm: 60, dur: '3 min' },
    { t: 'Dictée musicale', d: 'Jouez l\'intervalle Do-Mi (tierce), puis Do-Fa (quarte). Reproduisez.', bpm: 40, dur: '4 min' },
  ],
};

const SYS_EXERCISE = `Tu es un professeur de piano expert. GÉNÈRE UN EXERCICE de piano structuré (format texte simple) pour le type demandé et le niveau de difficulté. 

L'exercice doit contenir :
- TITRE : court et clair
- DESCRIPTION : explication pédagogique (2-3 phrases)
- INSTRUCTION : notes, doigtés, mains à utiliser
- BPM : tempo recommandé
- DURÉE : temps estimé
- CONSEIL : astuce pour progresser

Réponds UNIQUEMENT avec ces 6 sections (TITRE, DESCRIPTION, INSTRUCTION, BPM, DURÉE, CONSEIL). Sois concret et pratique.`;

const askAI = async (type, diff, apiKey, apiType) => {
  const prompt = `Génère un exercice de piano pour "${type}" niveau "${diff}".`;
  if (apiType === 'groq') {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'llama-3.1-8b-instant', messages: [{ role: 'system', content: SYS_EXERCISE }, { role: 'user', content: prompt }], max_tokens: 600 }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) throw Error('Groq ' + r.status);
    const d = await r.json();
    return d.choices?.[0]?.message?.content || '';
  }
  const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST', headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'HTTP-Referer': 'https://pianoapp.app' },
    body: JSON.stringify({ model: 'qwen/qwen-2.5-7b-instruct', messages: [{ role: 'system', content: SYS_EXERCISE }, { role: 'user', content: prompt }], max_tokens: 600 }),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw Error('OpenRouter ' + r.status);
  const d = await r.json();
  return d.choices?.[0]?.message?.content || '';
};

const parseExercise = (text) => {
  const get = (label) => {
    const re = new RegExp(`${label}[\\s:]+(.+)`, 'i');
    const m = text.match(re);
    return m ? m[1].trim() : '';
  };
  return {
    title: get('TITRE') || 'Exercice',
    description: get('DESCRIPTION') || '',
    instruction: get('INSTRUCTION') || '',
    bpm: parseInt(get('BPM')) || 60,
    duration: get('DURÉE') || '3 min',
    conseil: get('CONSEIL') || '',
  };
};

const AIExercisesMode = ({ onBack }) => {
  const [type, setType] = useState('rythme');
  const [diff, setDiff] = useState('debutant');
  const [exercise, setExercise] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [isPractice, setIsPractice] = useState(false);
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [bpm, setBpm] = useState(60);
  const [showApiInput, setShowApiInput] = useState(false);

  const apiKey = localStorage.getItem('maestro_api_key') || '';
  const apiType = localStorage.getItem('maestro_api_type') || 'openrouter';

  const generate = async () => {
    setGenerating(true); setError(''); setExercise(null); setIsPractice(false);
    const fb = FALLBACK_EXERCISES[type];
    const idx = DIFFICULTIES.findIndex(d => d.id === diff);
    const fbIdx = Math.min(idx, fb.length - 1);

    if (!apiKey) {
      const fbEx = fb[fbIdx % fb.length];
      setExercise({
        title: fbEx.t,
        description: fbEx.d,
        instruction: fbEx.d,
        bpm: fbEx.bpm,
        duration: fbEx.dur,
        conseil: 'Pratiquez lentement d\'abord, puis augmentez progressivement le tempo.',
        source: 'base',
      });
      setBpm(fbEx.bpm);
      setGenerating(false);
      return;
    }

    try {
      const text = await askAI(type, diff, apiKey, apiType);
      const ex = parseExercise(text);
      if (!ex.title && !ex.description) throw Error('malformed');
      setExercise({ ...ex, source: 'ia' });
      setBpm(ex.bpm);
    } catch {
      const fbEx = fb[fbIdx % fb.length];
      setExercise({
        title: fbEx.t, description: fbEx.d, instruction: fbEx.d,
        bpm: fbEx.bpm, duration: fbEx.dur,
        conseil: 'Pratiquez lentement d\'abord.',
        source: 'base',
      });
      setBpm(fbEx.bpm);
    }
    setGenerating(false);
  };

  useEffect(() => { generate(); }, [type, diff]);

  const diffColor = DIFFICULTIES.find(d => d.id === diff)?.color || '#4ade80';

  return (
    <div className="min-h-screen bg-[#0b0b0d] text-white">
      <div className="h-screen flex flex-col">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/5">
          <button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="text-xs text-zinc-600 bg-white/5 px-3 py-1 rounded-full flex items-center gap-1">
            {apiKey ? <><Zap className="w-2.5 h-2.5 text-green-400" /> IA</> : <><BookOpen className="w-2.5 h-2.5" /> Base</>}
          </span>
          <button onClick={() => setShowApiInput(!showApiInput)}
            className="text-[10px] text-zinc-500 hover:text-white bg-white/5 px-2 py-1 rounded-lg transition-colors"
          ><Key className="w-3 h-3 inline mr-0.5" />Clé API</button>
        </div>

        {showApiInput && (
          <div className="max-w-xl mx-auto w-full px-4 pt-2 pb-1">
            <div className="bg-white/[0.03] border border-amber-500/20 rounded-xl p-2.5">
              <p className="text-[10px] text-amber-400/80 mb-1">Collez votre clé OpenRouter (openrouter.ai/keys) ou Groq (console.groq.com/keys)</p>
              <input type="text"
                defaultValue={apiKey}
                placeholder="sk-or-v1-..."
                onBlur={e => { if (e.target.value) { localStorage.setItem('maestro_api_key', e.target.value); } }}
                className="w-full bg-zinc-800/60 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#b388ff]/40"
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-5">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-[#b388ff] to-[#82b1ff] text-transparent bg-clip-text flex items-center justify-center gap-2">
                <Sparkles className="w-5 h-5 text-[#b388ff]" /> Exercices IA
              </h1>
              <p className="text-zinc-600 text-xs mt-1">Génération automatique d'exercices personnalisés</p>
            </div>

            <div className="flex flex-wrap justify-center gap-1.5 mb-4">
              {EXERCISE_TYPES.map(t => (
                <button key={t.id} onClick={() => setType(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${type === t.id ? 'bg-[#b388ff]/20 text-[#d0b0ff] border border-[#b388ff]/30' : 'bg-white/[0.03] text-zinc-400 border border-white/5 hover:border-white/20'}`}
                >{t.icon} {t.label}</button>
              ))}
            </div>

            <div className="flex justify-center gap-2 mb-5">
              {DIFFICULTIES.map(d => (
                <button key={d.id} onClick={() => setDiff(d.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${diff === d.id ? 'scale-105' : 'opacity-50 hover:opacity-80'}`}
                  style={{ background: `${d.color}20`, color: d.color, border: `1px solid ${d.color}40` }}
                >{d.label}</button>
              ))}
            </div>

            {generating ? (
              <div className="flex items-center justify-center py-16">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-[#b388ff] mx-auto mb-2" />
                  <p className="text-zinc-500 text-xs">Génération de l'exercice...</p>
                </div>
              </div>
            ) : exercise ? (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 sm:p-6"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">{exercise.title}</h2>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-mono text-zinc-500">{exercise.bpm} BPM</span>
                      <span className="text-[10px] text-zinc-600">•</span>
                      <span className="text-[10px] text-zinc-500">{exercise.duration}</span>
                      <span className="text-[10px] text-zinc-600">•</span>
                      <span className="text-[10px] text-zinc-500 capitalize">{diff}</span>
                      {exercise.source === 'ia' && (
                        <span className="text-[10px] text-[#b388ff] bg-[#b388ff]/10 px-1.5 py-0.5 rounded font-semibold">IA</span>
                      )}
                    </div>
                  </div>
                  <button onClick={generate}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#b388ff]/10 text-[#b388ff] border border-[#b388ff]/20 hover:bg-[#b388ff]/20 transition-all flex-shrink-0"
                  ><RefreshCw className="w-3 h-3" /> Nouveau</button>
                </div>

                <div className="space-y-3">
                  <div>
                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Description</span>
                    <p className="text-sm text-zinc-300 mt-0.5 leading-relaxed">{exercise.description}</p>
                  </div>

                  <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3.5">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Instruction</span>
                    <p className="text-sm text-zinc-200 mt-0.5 leading-relaxed whitespace-pre-line">{exercise.instruction}</p>
                  </div>

                  {exercise.conseil && (
                    <div className="bg-[#b388ff]/5 border border-[#b388ff]/10 rounded-xl p-3">
                      <span className="text-[10px] text-[#b388ff] uppercase tracking-wider font-semibold">Conseil</span>
                      <p className="text-sm text-zinc-300 mt-0.5">{exercise.conseil}</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 mt-5 pt-4 border-t border-white/5">
                  <div className="flex items-center gap-2">
                    <button onClick={() => setMetronomeOn(!metronomeOn)}
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold transition-all ${metronomeOn ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-white/5 text-zinc-400 border border-white/10'}`}
                    >{metronomeOn ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}</button>
                    <span className="text-xs text-zinc-500">{bpm} BPM</span>
                  </div>
                  <button onClick={generate}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#b388ff]/20 text-[#b388ff] border border-[#b388ff]/30 hover:bg-[#b388ff]/30 transition-all"
                  ><Sparkles className="w-3 h-3" /> Régénérer</button>
                </div>
              </motion.div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIExercisesMode;
