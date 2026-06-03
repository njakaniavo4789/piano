import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight, X, Send, Settings, Key, Zap, BookOpen } from 'lucide-react';

const KB = {
  gammes: {
    title: 'Gammes',
    slides: [
      { title: "Qu'est-ce qu'une gamme ?", icon: '🎹', content: "Une gamme est une suite de notes jouées dans un ordre précis. C'est la base de toute mélodie.", tip: '💡 Une gamme = un escalier musical.', example: 'Do → Ré → Mi → Fa → Sol → La → Si → Do' },
      { title: 'La gamme de Do majeur', icon: '🎼', content: 'Utilise uniquement les touches blanches.', tip: '🌟 Parfaite pour débuter.', example: 'Do - Ré - Mi - Fa - Sol - La - Si - Do' },
      { title: 'Position des doigts', icon: '✋', content: 'Pouce=1, Index=2, Majeur=3, Annulaire=4, Auriculaire=5', tip: '📌 Pouce passe sous le majeur pour les gammes.', example: '1-2-3-1-2-3-4-5' },
      { title: "Comment s'entraîner ?", icon: '⏱️', content: 'Régularité > durée. Commencez à 60 BPM.', tip: '🎯 5 min/jour suffisent.', example: 'Jouez la gamme 5 fois sans erreur.' },
      { title: 'Défi pratique', icon: '🏆', content: 'Jouez la gamme aller-retour.', tip: '🔥 Essayez à l\'envers !', example: 'Do→Ré→Mi→Fa→Sol→Fa→Mi→Ré→Do', action: 'Commencer le défi' },
    ],
  },
  accords: {
    title: 'Accords',
    slides: [
      { title: "Qu'est-ce qu'un accord ?", icon: '🎶', content: '3 notes ou plus jouées ensemble.', tip: '💡 3 notes minimum.', example: 'Do - Mi - Sol (Do majeur)' },
      { title: 'Accord majeur', icon: '🔊', content: 'Fondamentale + tierce majeure + quinte.', tip: '🌟 Formule : 1 - 3 - 5', example: 'Do majeur = Do - Mi - Sol' },
      { title: 'Accord mineur', icon: '🎵', content: 'Tierce abaissée d\'un demi-ton.', tip: '📌 Formule : 1 - b3 - 5', example: 'La mineur = La - Do - Mi' },
      { title: 'Accord de 7ème', icon: '🎹', content: 'Ajoutez la 7ème mineure.', tip: '🌟 1 - 3 - 5 - b7', example: 'Do7 = Do - Mi - Sol - Sib' },
      { title: 'Progression célèbre', icon: '🎸', content: 'Do - Fa - Sol : des milliers de chansons.', tip: '🔥 Essayez Do→Fa→Sol→Do', example: 'Do → Fa → Sol → Do', action: 'Essayer' },
    ],
  },
};

const PIANO_KB = {
  gamme: "Les gammes sont essentielles. Commencez par Do majeur (Do Ré Mi Fa Sol La Si Do). Doigté : 1-2-3-1-2-3-4-5. Pratiquez 5 min/jour.",
  gamme_mineure: "3 formes : naturelle (La Si Do Ré Mi Fa Sol La), harmonique (Sol#), mélodique (Fa#, Sol# à la montée).",
  gamme_majeur: "Construction : Ton-Ton-1/2-Ton-Ton-Ton-1/2. Do=aucune altération. Sol=Fa#. Ré=Fa#,Do#.",
  accord: "3 notes minimum. Majeur : 1-3-5. Mineur : 1-b3-5. Entraînez-vous à enchaîner Do-Fa-G7-Do.",
  accord_majeur: "Fondamentale + 4 demi-tons (tierce) + 7 demi-tons (quinte). Do=Do-Mi-Sol. Fa=Fa-La-Do. Sol=Sol-Si-Ré.",
  accord_mineur: "Fondamentale + 3 demi-tons + 7 demi-tons. La=La-Do-Mi. Ré=Ré-Fa-La. Mi=Mi-Sol-Si.",
  accord_7: "7ème de dominante : 1-3-5-b7. G7=Sol-Si-Ré-Fa. Do7=Do-Mi-Sol-Sib.",
  renversement: "1er renv.=tierce à la basse (6). 2ème=quinte à la basse (6/4). Ex: Do-Mi-Sol→Mi-Sol-Do→Sol-Do-Mi.",
  rythme: "Métronome à 60 BPM. Noire=1 temps, Blanche=2, Ronde=4, Croche=1/2.",
  tempo: "Largo 40-60, Andante 76-108, Allegro 120-168, Presto 168-200 BPM.",
  mesure: "4/4=4 temps, 3/4=3 temps (valse), 6/8=6 temps. Chiffre haut=temps, bas=note.",
  partition: "Clé de Sol (MD) : lignes=Mi-Sol-Si-Ré-Fa, interlignes=Fa-La-Do-Mi. Clé de Fa (MG) : lignes=Sol-Si-Ré-Fa-La, interlignes=La-Do-Mi-Sol.",
  clef: "Clé de Sol : 2ème ligne=Sol. Mémo lignes : « Mi Sol Si Ré Fa ». Interlignes : « Fa La Do Mi ».",
  note: "Do central (C4) = ligne supplémentaire sous la portée en clé de Sol = touche blanche au milieu du piano.",
  technique: "Mains arrondies (comme une balle), poignets souples, doigts légers, pas de tension dans les épaules.",
  doigté: "Pouce=1, Index=2, Majeur=3, Annulaire=4, Auriculaire=5. Passage du pouce pour les gammes.",
  posture: "Assis droit, pieds à plat, bras détendus. Coude légèrement au-dessus du clavier.",
  pedale: "Pédale forte (droite) = maintient les notes. Appuyez APRÈS avoir joué. Relâchez au changement d'accord.",
  sustain: "Pédale droite = lève les étouffoirs. Utilisez pour lier les accords, changez à chaque harmonie.",
  pratique: "15-30 min/jour > 2h/semaine. Routine : 5 min gammes, 5 min accords, 5 min lecture, 10 min morceau.",
  exercice: "Quotidiens : gammes, arpèges, Hanon/Czerny, morceau, lecture à vue 5 min.",
  morceau: "1) Écoutez 2) Main gauche seule 3) Main droite seule 4) Mains ensemble lentement 5) Augmentez le tempo.",
  improvisation: "1) Choisissez une gamme 2) 3-4 notes seulement 3) Rythme simple 4) Ajoutez progressivement.",
  intervalle: "Seconde (1 ton), Tierce (2), Quarte (2.5), Quinte (3.5), Sixte (4.5), Septième (5.5), Octave (6).",
  harmonie: "Degrés : I(tonique), II, III(médiante), IV(sous-dominante), V(dominante), VI, VII(sensible).",
  tonalite: "Do majeur=aucune altération. Sol majeur=Fa#. Ré=Fa#,Do#. Armure = tonalité en début de portée.",
  dechiffrage: "1) Regardez armure+mesure 2) Scannez 3) Jouez lentement sans vous arrêter 4) Regardez la partition.",
  default: "Bonne question ! Pour progresser : 15 min chaque jour > 2h une fois par semaine. Essayez d'être plus précis (gammes, accords, rythme, technique...).",
};

const matchKB = (text) => {
  const t = text.toLowerCase();
  if (t.includes('gamme') && (t.includes('mineur') || t.includes('mineure'))) return PIANO_KB.gamme_mineure;
  if (t.includes('gamme') && (t.includes('majeur') || t.includes('majeure'))) return PIANO_KB.gamme_majeur;
  if (t.includes('gamme')) return PIANO_KB.gamme;
  if (t.includes('accord') && (t.includes('7') || t.includes('sept'))) return PIANO_KB.accord_7;
  if (t.includes('accord') && (t.includes('majeur') || t.includes('majeure'))) return PIANO_KB.accord_majeur;
  if (t.includes('accord') && (t.includes('mineur') || t.includes('mineure'))) return PIANO_KB.accord_mineur;
  if (t.includes('accord')) return PIANO_KB.accord;
  if (t.includes('renversement')) return PIANO_KB.renversement;
  if (t.includes('rythme')) return PIANO_KB.rythme;
  if (t.includes('bpm') || t.includes('tempo')) return PIANO_KB.tempo;
  if (t.includes('mesure') || t.includes('4/4')) return PIANO_KB.mesure;
  if (t.includes('partition') || t.includes('portée')) return PIANO_KB.partition;
  if (t.includes('clef') || t.includes('clé')) return PIANO_KB.clef;
  if (t.includes('note') && !t.includes('reconna')) return PIANO_KB.note;
  if (t.includes('technique') || t.includes('position')) return PIANO_KB.technique;
  if (t.includes('doigté') || t.includes('doigt')) return PIANO_KB.doigté;
  if (t.includes('posture') || t.includes('assis')) return PIANO_KB.posture;
  if (t.includes('pédale')) return PIANO_KB.pedale;
  if (t.includes('sustain') || t.includes('forte')) return PIANO_KB.sustain;
  if (t.includes('pratique') || t.includes('entraînement')) return PIANO_KB.pratique;
  if (t.includes('exercice')) return PIANO_KB.exercice;
  if (t.includes('morceau') || t.includes('apprendre') || t.includes('jouer')) return PIANO_KB.morceau;
  if (t.includes('improvisation') || t.includes('impro')) return PIANO_KB.improvisation;
  if (t.includes('intervalle')) return PIANO_KB.intervalle;
  if (t.includes('harmonie')) return PIANO_KB.harmonie;
  if (t.includes('tonalité') || t.includes('armure')) return PIANO_KB.tonalite;
  if (t.includes('déchiffrage') || t.includes('lecture à vue')) return PIANO_KB.dechiffrage;
  return PIANO_KB.default;
};

const SYS_PROMPT = `Tu es MaestroAI, un professeur de piano expert et pédagogue. Réponds en français aux questions sur le piano : gammes, accords, rythme, lecture, technique, posture, théorie musicale, morceaux, improvisation. Donne des explications claires, courtes (max 150 mots) et pratiques. Inclus des exemples concrets (notes, doigtés). Si la question n'est pas liée au piano, réponds poliment que tu es spécialisé piano.`;

const askOpenRouter = async (messages, apiKey) => {
  const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'HTTP-Referer': 'https://pianoapp.app' },
    body: JSON.stringify({ model: 'qwen/qwen-2.5-7b-instruct', messages: [{ role: 'system', content: SYS_PROMPT }, ...messages], max_tokens: 600 }),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error('OpenRouter ' + r.status);
  const d = await r.json();
  return d.choices?.[0]?.message?.content || '';
};

const askHuggingFace = async (text) => {
  const prompt = `${SYS_PROMPT}\n\nQuestion: ${text}\nRéponse:`;
  const r = await fetch('https://api-inference.huggingface.co/models/Qwen/Qwen2.5-7B-Instruct', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inputs: prompt, parameters: { max_new_tokens: 400, temperature: 0.7 } }),
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error('HF ' + r.status);
  const d = await r.json();
  return d?.[0]?.generated_text?.replace(prompt, '').trim() || '';
};

const ASK_GROQ = async (messages, key) => {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'llama-3.1-8b-instant', messages: [{ role: 'system', content: SYS_PROMPT }, ...messages], max_tokens: 600 }),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error('Groq ' + r.status);
  const d = await r.json();
  return d.choices?.[0]?.message?.content || '';
};

const ChatMode = ({ onBack }) => {
  const [messages, setMessages] = useState([
    { sender: 'ai', text: '👋 Posez-moi une question sur le piano (gammes, accords, rythme, technique...). Je réponds avec le modèle Qwen (IA) si configuré, sinon avec ma base de connaissances.' }
  ]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [slideCourse, setSlideCourse] = useState(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('maestro_api_key') || '');
  const [apiType, setApiType] = useState(() => localStorage.getItem('maestro_api_type') || 'openrouter');
  const [mode, setMode] = useState(() => localStorage.getItem('maestro_mode') || 'auto');
  const chatRef = useRef(null);

  useEffect(() => { localStorage.setItem('maestro_api_key', apiKey); }, [apiKey]);
  useEffect(() => { localStorage.setItem('maestro_api_type', apiType); }, [apiType]);
  useEffect(() => { localStorage.setItem('maestro_mode', mode); }, [mode]);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (slideCourse) { document.body.style.overflow = 'hidden'; }
    else { document.body.style.overflow = ''; }
    return () => { document.body.style.overflow = ''; };
  }, [slideCourse]);

  const addMessage = (sender, text) => {
    setMessages(prev => [...prev, { sender, text }]);
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || thinking) return;
    setInput('');
    addMessage('user', text);

    const msgs = messages.filter(m => m.sender !== 'ai' || m.text).slice(-10).map(m => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }));
    msgs.push({ role: 'user', content: text });

    if (apiKey && (mode === 'auto' || mode === 'ai')) {
      setThinking(true);
      try {
        let rep = '';
        if (apiType === 'groq') rep = await ASK_GROQ(msgs, apiKey);
        else rep = await askOpenRouter(msgs, apiKey);
        if (rep) { addMessage('ai', rep); setThinking(false); return; }
      } catch { /* fallback */ }
      setThinking(false);
    }

    if (mode === 'ai' && !apiKey) {
      setThinking(true);
      try {
        const rep = await askHuggingFace(text);
        if (rep) { addMessage('ai', rep); setThinking(false); return; }
      } catch { /* fallback to KB */ }
      setThinking(false);
    }

    const rep = matchKB(text);
    addMessage('ai', rep);
  };

  const openCourse = (key) => { setSlideCourse(key); setSlideIndex(0); };
  const closeSlides = () => setSlideCourse(null);
  const changeSlide = (dir) => {
    if (!slideCourse) return;
    const slides = KB[slideCourse].slides;
    const next = slideIndex + dir;
    if (next < 0 || next >= slides.length) return;
    setSlideIndex(next);
  };

  const handleAction = () => {
    addMessage('ai', `🎉 Félicitations ! Vous avez terminé le défi "${KB[slideCourse].title}". Continuez !`);
    closeSlides();
  };

  const currentData = slideCourse ? KB[slideCourse] : null;
  const currentSlide = currentData ? currentData.slides[slideIndex] : null;
  const totalSlides = currentData ? currentData.slides.length : 0;

  const sourceLabel = apiKey ? (apiType === 'groq' ? 'Groq (IA)' : 'Qwen (OpenRouter)') : 'Base connaissances';

  return (
    <div className="min-h-screen flex items-center justify-center overflow-hidden relative"
      style={{ background: 'radial-gradient(ellipse at center, #12101e 0%, #0b0b0d 60%, #050508 100%)' }}
    >
      <div className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: 'linear-gradient(rgba(179,136,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(179,136,255,0.08) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          animation: 'gridPulse 8s ease-in-out infinite',
        }}
      />

      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-[92%] max-w-[920px] h-[87vh] flex flex-col overflow-hidden rounded-[40px] p-[30px]"
        style={{ background: 'rgba(12,10,20,0.7)', backdropFilter: 'blur(24px)', boxShadow: '0 0 80px rgba(179,136,255,0.06), 0 20px 60px rgba(0,0,0,0.6)' }}
      >
        <motion.button onClick={onBack}
          className="absolute top-6 left-6 flex items-center gap-2 text-[#666] hover:text-[#b388ff] transition-colors z-10"
          whileHover={{ x: -3 }}
        ><ArrowLeft className="w-5 h-5" /><span className="text-sm">Back</span></motion.button>

        <div className="flex justify-center items-center py-[5px] mb-[5px] z-10">
          <div className="flex items-center gap-[10px] font-semibold text-[1.4rem] tracking-widest"
            style={{
              fontFamily: "'Orbitron', sans-serif",
              background: 'linear-gradient(90deg, #b388ff, #82b1ff, #b388ff)',
              backgroundSize: '200% auto',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              animation: 'gradientShift 3s ease-in-out infinite',
            }}
          >🎵 MaestroAI</div>
        </div>

        {!apiKey ? (
          <div className="max-w-[680px] mx-auto w-full z-10 mb-2">
            <div className="bg-white/[0.03] border border-amber-500/20 rounded-2xl p-3">
              <p className="text-[10px] text-amber-400/80 mb-2 flex items-center gap-1">
                <Key className="w-3 h-3" /> Collez votre clé API pour activer l'IA (Qwen)
              </p>
              <div className="flex gap-2">
                <input type="text" value={apiKey} onChange={e => setApiKey(e.target.value)}
                  placeholder="sk-or-v1-... (openrouter.ai/keys)"
                  className="flex-1 bg-zinc-800/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#b388ff]/40"
                />
                <select value={apiType} onChange={e => setApiType(e.target.value)}
                  className="bg-zinc-800/60 border border-white/10 rounded-xl px-2 py-2 text-xs text-white focus:outline-none focus:border-[#b388ff]/40"
                >
                  <option value="openrouter">OpenRouter</option>
                  <option value="groq">Groq</option>
                </select>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 mb-2 z-10">
            <span className="text-[10px] text-zinc-500 bg-white/5 px-2 py-0.5 rounded-full flex items-center gap-1">
              <Zap className="w-2.5 h-2.5 text-green-400" />
              {sourceLabel}
            </span>
            <button onClick={() => setShowSettings(!showSettings)}
              className="text-[10px] text-zinc-500 hover:text-white bg-white/5 px-2 py-0.5 rounded-full transition-colors"
            ><Settings className="w-2.5 h-2.5 inline mr-0.5" /> Modifier</button>
          </div>
        )}

        <AnimatePresence>
          {showSettings && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden z-10"
            >
              <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 mb-3 space-y-3 max-w-[680px] mx-auto">
                <div>
                  <label className="text-[10px] text-zinc-500 uppercase tracking-wider">Nouvelle clé API</label>
                  <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)}
                    placeholder="sk-or-v1-... ou gsk_..."
                    className="w-full bg-zinc-800/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#b388ff]/40 mt-1"
                  />
                </div>
                <div className="flex gap-2">
                  <select value={apiType} onChange={e => setApiType(e.target.value)}
                    className="bg-zinc-800/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#b388ff]/40 flex-1"
                  >
                    <option value="openrouter">OpenRouter (Qwen)</option>
                    <option value="groq">Groq (Llama)</option>
                  </select>
                  <select value={mode} onChange={e => setMode(e.target.value)}
                    className="bg-zinc-800/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#b388ff]/40 flex-1"
                  >
                    <option value="auto">Auto (IA→KB)</option>
                    <option value="ai">IA seulement</option>
                    <option value="kb">Base connaissances</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 flex flex-col min-h-0 relative mb-[5px]">
          <div className="flex items-center gap-3 px-[10px] mb-[8px] flex-shrink-0">
            <div className="relative w-[100px] h-[60px] flex-shrink-0" style={{ perspective: '800px' }}>
              <div className="w-full h-full rounded-[10px] flex justify-center items-end pb-[5px]"
                style={{
                  animation: inputFocused ? 'none' : 'floatPiano 4s ease-in-out infinite',
                  background: 'rgba(179,136,255,0.03)',
                  boxShadow: '0 0 20px rgba(179,136,255,0.08), inset 0 0 20px rgba(179,136,255,0.02)',
                  backdropFilter: 'blur(5px)',
                  transformStyle: 'preserve-3d',
                }}
              >
                <div className="flex gap-[1px]">
                  {[0,1,0,1,0,0,1,0,1,1,0].map((isBlack, i) => (
                    <div key={i}
                      className={isBlack ? 'w-[8px] h-[24px] bg-[#444] rounded-[2px_2px_4px_4px] -mx-[4px] z-[2]' : 'w-[14px] h-[36px] bg-white/5 rounded-[2px_2px_4px_4px] border border-white/5'}
                      style={{ boxShadow: isBlack ? '0 1px 2px rgba(0,0,0,0.4)' : '0 2px 4px rgba(0,0,0,0.2)' }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-[6px] flex-wrap">
              {['Gammes', 'Accords'].map(topic => (
                <button key={topic} onClick={() => openCourse(topic.toLowerCase())}
                  className="px-[12px] py-[4px] rounded-[50px] text-[0.7rem] cursor-pointer transition-all hover:translate-y-[-2px]"
                  style={{ background: 'rgba(179,136,255,0.06)', color: '#999' }}
                >{topic === 'Gammes' ? '🔄' : '✋'} {topic}</button>
              ))}
            </div>
          </div>

          <div ref={chatRef} className="flex-1 w-full max-w-[680px] self-center overflow-y-auto flex flex-col gap-[8px] px-[8px] min-h-0"
            style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(179,136,255,0.3) transparent' }}
          >
            {messages.map((msg, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                style={{
                  padding: '10px 16px',
                  borderRadius: msg.sender === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  fontSize: '0.85rem',
                  maxWidth: '88%',
                  lineHeight: '1.5',
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  background: msg.sender === 'user' ? 'linear-gradient(135deg, rgba(179,136,255,0.25), rgba(130,177,255,0.15))' : 'rgba(255,255,255,0.06)',
                  color: msg.sender === 'user' ? '#f0e6ff' : '#e8e8e8',
                  boxShadow: msg.sender === 'user' ? '0 0 20px rgba(179,136,255,0.1)' : '0 1px 6px rgba(0,0,0,0.2)',
                  border: msg.sender === 'user' ? '1px solid rgba(179,136,255,0.15)' : '1px solid rgba(255,255,255,0.06)',
                }}
              >
                {msg.sender === 'ai' && (
                  <span className="text-[9px] text-[#b388ff] font-semibold tracking-widest block mb-1" style={{ opacity: 0.7 }}>MAESTRO AI</span>
                )}
                <span className="leading-relaxed">{msg.text}</span>
              </motion.div>
            ))}
            {thinking && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="self-start flex items-center gap-2 px-4 py-2.5 rounded-2xl"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
              >
                <span className="w-1.5 h-1.5 bg-[#b388ff] rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
                <span className="w-1.5 h-1.5 bg-[#b388ff] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                <span className="w-1.5 h-1.5 bg-[#b388ff] rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
              </motion.div>
            )}
          </div>

          <div className="flex-shrink-0 w-full max-w-[680px] self-center mt-[8px]">
            <div className="flex items-center rounded-[60px] px-[16px] py-[4px] pr-[4px] transition-all duration-300 focus-within:shadow-[0_0_30px_rgba(179,136,255,0.08)]"
              style={{ background: 'rgba(255,255,255,0.04)', boxShadow: '0 4px 20px rgba(0,0,0,0.2)', backdropFilter: 'blur(8px)' }}
            >
              <input type="text" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') sendMessage(); }}
                onFocus={() => setInputFocused(true)} onBlur={() => setInputFocused(false)}
                placeholder="Posez votre question piano..."
                disabled={thinking}
                className="flex-1 border-none bg-transparent outline-none text-[0.95rem] text-white py-[10px] placeholder-[#555] disabled:opacity-40"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              />
              <button onClick={sendMessage} disabled={!input.trim() || thinking}
                className="w-[40px] h-[40px] rounded-full border-none flex items-center justify-center cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-[0_0_25px_rgba(179,136,255,0.2)] text-white disabled:opacity-40 flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, rgba(179,136,255,0.4), rgba(130,177,255,0.25))' }}
              ><Send className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {slideCourse && currentSlide && (
          <motion.div key="slide-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
            style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)' }}
            onClick={(e) => { if (e.target === e.currentTarget) closeSlides(); }}
            onKeyDown={(e) => { if (e.key === 'Escape') closeSlides(); if (e.key === 'ArrowRight') changeSlide(1); if (e.key === 'ArrowLeft') changeSlide(-1); }}
            tabIndex={0}
          >
            <motion.div key={`slide-${slideIndex}`} initial={{ opacity: 0, y: 20, scale: 0.97, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -20, scale: 0.97, filter: 'blur(4px)' }}
              transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
              className="relative w-full max-w-[700px] max-h-[85vh] overflow-y-auto rounded-[32px] p-6 sm:p-8"
              style={{ background: 'rgba(20,20,20,0.85)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.06)', boxShadow: '0 40px 80px rgba(0,0,0,0.8)' }}
            >
              <div className="w-full h-[3px] rounded-full mb-5 overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg, #b388ff, #82b1ff)' }}
                  initial={{ width: 0 }} animate={{ width: `${((slideIndex + 1) / totalSlides) * 100}%` }} transition={{ duration: 0.5, ease: 'easeOut' }}
                />
              </div>
              <div className="flex justify-between items-center mb-4">
                <span className="text-[#666] text-sm font-semibold tracking-wider uppercase">{currentData.title}</span>
                <button onClick={closeSlides}
                  className="w-[40px] h-[40px] rounded-full flex items-center justify-center cursor-pointer transition-all duration-300 hover:rotate-90 hover:bg-white/10"
                  style={{ background: 'rgba(255,255,255,0.06)', color: '#aaa' }}
                ><X className="w-4 h-4" /></button>
              </div>
              <div className="text-[#666] text-xs tracking-widest uppercase mb-3">Slide {slideIndex + 1} / {totalSlides}</div>
              <h2 className="text-2xl sm:text-3xl font-bold mb-4"
                style={{ background: 'linear-gradient(135deg, #fff 60%, #b388ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
              >{currentSlide.title}</h2>
              <div className="w-full rounded-xl mb-4 flex items-center justify-center overflow-hidden" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.04)', minHeight: '100px' }}>
                <span className="text-5xl sm:text-6xl py-4">{currentSlide.icon}</span>
              </div>
              <p className="text-[#d0d0d0] text-base leading-relaxed mb-3">{currentSlide.content}</p>
              {currentSlide.tip && (
                <div className="rounded-xl p-3 mb-3 text-sm" style={{ background: 'rgba(179,136,255,0.1)', borderLeft: '3px solid #b388ff', color: '#e0e0e0' }}>{currentSlide.tip}</div>
              )}
              {currentSlide.example && (
                <div className="rounded-xl p-3 mb-3 text-sm font-mono" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', color: '#f0f0f0' }}>🎵 {currentSlide.example}</div>
              )}
              {currentSlide.action && (
                <div className="flex gap-3 mt-5">
                  <button onClick={handleAction}
                    className="px-5 py-2.5 rounded-full font-semibold text-sm cursor-pointer transition-all duration-300 hover:translate-y-[-2px]"
                    style={{ background: '#10b981', color: 'white', boxShadow: '0 8px 20px rgba(16,185,129,0.2)' }}
                  >{currentSlide.action}</button>
                </div>
              )}
              <div className="flex justify-between items-center mt-6 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span className="text-[#666] text-sm">{slideIndex + 1} / {totalSlides}</span>
                <div className="flex gap-3">
                  <button onClick={() => changeSlide(-1)} disabled={slideIndex === 0}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm cursor-pointer transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
                    style={{ background: 'rgba(255,255,255,0.06)', color: '#ccc', border: '1px solid rgba(255,255,255,0.06)' }}
                  ><ChevronLeft className="w-3.5 h-3.5" /> Précédent</button>
                  <button onClick={() => changeSlide(1)} disabled={slideIndex === totalSlides - 1}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm cursor-pointer transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
                    style={{ background: 'rgba(255,255,255,0.06)', color: '#ccc', border: '1px solid rgba(255,255,255,0.06)' }}
                  >Suivant <ChevronRight className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&family=Space+Grotesk:wght@300;400;500;600&display=swap');
        @keyframes floatPiano { 0%,100% { transform: translateY(0px) rotateX(5deg); } 50% { transform: translateY(-15px) rotateX(0deg); } }
        @keyframes pulseReflect { 0%,100% { opacity: 0.25; transform: scaleX(1); } 50% { opacity: 0.5; transform: scaleX(1.15); } }
        @keyframes gradientShift { 0%,100% { background-position: 0% center; } 50% { background-position: 100% center; } }
        @keyframes gridPulse { 0%,100% { opacity: 0.15; } 50% { opacity: 0.3; } }
      `}</style>
    </div>
  );
};

export default ChatMode;
