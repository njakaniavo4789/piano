import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Play, Square, RefreshCw } from 'lucide-react';
import Piano from './Piano';
import Metronome3D from './Metronome3D';
import { FRENCH_NOTE_NAMES, NOTE_NAMES } from '../utils/musicTheory';

class RhythAudio {
  constructor() { this.ctx = null; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return true; }
    try { this.ctx = new AudioContext(); this.mg = this.ctx.createGain(); this.mg.gain.value = 0.25; this.mg.connect(this.ctx.destination); return true; }
    catch (e) { return false; }
  }
  playTick(downbeat) {
    if (!this.init()) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
    o.connect(g); g.connect(this.mg);
    o.frequency.value = downbeat ? 880 : 440; o.type = 'square';
    g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    o.start(now); o.stop(now + 0.04);
  }
}

const KEYS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const CHORD_TYPES = ['major', 'minor', 'dim', 'aug', 'dominant7'];
const CHORD_INTERVALS = {
  major: [0, 4, 7], minor: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8], dominant7: [0, 4, 7, 10],
};

const EXERCISES = [
  { id: 1, label: 'Exercice 1', beats: [
    { action: 'bass', note: 'C3', chord: null }, { action: 'chord', note: null, chord: null },
    { action: 'chord', note: null, chord: null }, { action: 'silence', note: null, chord: null },
  ]},
  { id: 2, label: 'Exercice 2', beats: [
    { action: 'chord', note: null, chord: null }, { action: 'bass', note: 'C3', chord: null },
    { action: 'bass', note: 'C3', chord: null }, { action: 'chord', note: null, chord: null },
  ]},
  { id: 3, label: 'Exercice 3', beats: [
    { action: 'bass', note: 'G3', chord: null }, { action: 'chord', note: null, chord: null },
    { action: 'silence', note: null, chord: null }, { action: 'chord', note: null, chord: null },
  ]},
  { id: 4, label: 'Exercice 4', beats: [
    { action: 'bass', note: 'F3', chord: null }, { action: 'silence', note: null, chord: null },
    { action: 'chord', note: null, chord: null }, { action: 'chord', note: null, chord: null },
  ]},
];

const DIFFICULTIES = [
  { id: 'beginner', label: 'Débutant', tempo: 60 },
  { id: 'intermediate', label: 'Intermédiaire', tempo: 90 },
  { id: 'advanced', label: 'Avancé', tempo: 120 },
];

const RythmeMode = ({
  volume, reverb, compression, brightness, ambience, preset,
  onVolumeChange, onReverbChange, onCompressionChange, onBrightnessChange, onAmbienceChange, onPresetChange,
  playNote: playNoteProp, stopNote: stopNoteProp, sustainActive, getVelocity, onBack,
}) => {
  const [tempo, setTempo] = useState(80);
  const [playing, setPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState('');
  const [score, setScore] = useState({ total: 0, correct: 0, streak: 0, points: 0 });
  const [key, setKey] = useState('C');
  const [chordType, setChordType] = useState('major');
  const [exercise, setExercise] = useState(null);
  const [beats, setBeats] = useState(EXERCISES[0].beats);
  const [difficulty, setDifficulty] = useState('beginner');
  const [editBeat, setEditBeat] = useState(null);
  const audioRef = useRef(new RhythAudio());
  const intervalRef = useRef(null);
  const lastBeatRef = useRef(0);

  useEffect(() => { return () => { if (intervalRef.current) clearInterval(intervalRef.current); }; }, []);

  const showFeedback = useCallback((msg, type) => {
    setFeedback(msg); setFeedbackType(type);
    setTimeout(() => { setFeedback(''); setFeedbackType(''); }, 1500);
  }, []);

  const playBeatSound = useCallback((beat) => { audioRef.current.playTick(beat === 0); }, []);

  const startMetro = useCallback(() => {
    audioRef.current.init();
    if (audioRef.current.ctx?.state === 'suspended') audioRef.current.ctx.resume();
    setPlaying(true); setCurrentBeat(0);
    lastBeatRef.current = Date.now();
    playBeatSound(0);
    const int = (60 / tempo) * 1000;
    let b = 0;
    intervalRef.current = setInterval(() => {
      b = (b + 1) % 4; setCurrentBeat(b); lastBeatRef.current = Date.now(); playBeatSound(b);
    }, int);
  }, [tempo, playBeatSound]);

  const stopMetro = useCallback(() => {
    setPlaying(false);
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
  }, []);

  useEffect(() => { return () => stopMetro(); }, [stopMetro]);

  const applyDifficulty = useCallback((d) => {
    setDifficulty(d.id); setTempo(d.tempo);
    if (playing) { stopMetro(); setTimeout(() => startMetro(), 50); }
  }, [playing, stopMetro, startMetro]);

  const applyExercise = useCallback((ex) => {
    setExercise(ex.id); setBeats(JSON.parse(JSON.stringify(ex.beats)));
    setEditBeat(null);
    if (playing) { stopMetro(); setTimeout(() => startMetro(), 50); }
  }, [playing, stopMetro, startMetro]);

  const changeBeatConfig = useCallback((index, field, value) => {
    setBeats(prev => { const n = [...prev]; n[index] = { ...n[index], [field]: value }; return n; });
  }, []);

  const expectedNotesForBeat = useCallback((beatIdx) => {
    const b = beats[beatIdx];
    if (!b || b.action === 'silence') return [];
    if (b.action === 'bass') return [b.note];
    if (b.action === 'chord') {
      const ri = NOTE_NAMES.indexOf(key);
      const intervals = CHORD_INTERVALS[chordType] || CHORD_INTERVALS.major;
      return intervals.map(iv => {
        const idx = (ri + iv) % 12;
        const oct = Math.floor((ri + iv) / 12);
        return `${NOTE_NAMES[idx]}${3 + oct}`;
      });
    }
    return [];
  }, [beats, key, chordType]);

  const changeTempo = (delta) => {
    const nt = Math.max(30, Math.min(250, tempo + delta));
    setTempo(nt);
    if (playing) { stopMetro(); setTimeout(() => startMetro(), 50); }
  };

  const handlePianoPlay = useCallback((noteName) => {
    playNoteProp(noteName, 0.7);
    if (!playing) return;
    const now = Date.now();
    const diff = now - lastBeatRef.current;
    const bi = (60 / tempo) * 1000;
    const beatPos = diff / bi;
    const closestBeat = Math.round(beatPos) % 4;
    const err = Math.abs(beatPos - Math.round(beatPos)) * bi;
    const tol = 150;

    if (err < tol) {
      const expected = expectedNotesForBeat(closestBeat);
      if (expected.length === 0) { showFeedback('🔇 Temps silencieux', 'info'); return; }
      const noteNameOnly = noteName.replace(/\d+$/, '');
      const isCorrect = expected.some(e => e.startsWith(noteNameOnly));
      setScore(prev => {
        const n = { ...prev, total: prev.total + 1 };
        if (isCorrect) {
          n.correct = prev.correct + 1;
          n.streak = prev.streak + 1;
          n.points = prev.points + Math.max(0, 100 - Math.floor(err / tol * 60));
          if (err < tol / 3) showFeedback('✨ Parfait !', 'success');
          else showFeedback('✅ Correct', 'info');
        } else {
          n.streak = 0;
          const expectedNames = expected.map(e => FRENCH_NOTE_NAMES[e.replace(/\d+$/, '')] || e.replace(/\d+$/, ''));
          showFeedback(`❌ Attendu: ${expectedNames.join(' ou ')}`, 'error');
        }
        return n;
      });
    } else {
      showFeedback('⏱ Hors tempo', 'error');
    }
  }, [playing, tempo, playNoteProp, showFeedback, expectedNotesForBeat]);

  const handlePianoStop = useCallback((noteName) => {
    stopNoteProp(noteName);
  }, [stopNoteProp]);

  const resetScore = useCallback(() => {
    setScore({ total: 0, correct: 0, streak: 0, points: 0 });
    setFeedback('');
  }, []);

  const handLabel = (action) => action === 'bass' ? 'MG' : action === 'chord' ? 'MD' : '—';
  const handColor = (action) => action === 'bass' ? '#4dd0e1' : action === 'chord' ? '#b388ff' : '#444';
  const handBg = (action) => action === 'bass' ? '#4dd0e1' : action === 'chord' ? '#b388ff' : '#444';
  const acc = score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white">
      <div className="fixed inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-900/50 to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-cyan-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-8 py-3 flex-wrap gap-2">
          <motion.button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors" whileHover={{ x: -3 }}>
            <ArrowLeft className="w-5 h-5" /><span className="text-sm">Retour</span>
          </motion.button>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-2 bg-white/5 rounded-lg px-3 py-1.5 border border-white/10">
              <span className="text-[10px] text-zinc-500">🐢</span>
              <input type="range" min="30" max="200" value={tempo}
                onChange={(e) => { const v = parseInt(e.target.value); setTempo(v); if (playing) { stopMetro(); setTimeout(() => startMetro(), 50); } }}
                className="w-16 h-1 accent-cyan-500" />
              <span className="text-[10px] text-zinc-500">🐇</span>
            </div>
            <span className="text-base font-mono font-bold text-cyan-400 min-w-[40px]">{tempo}</span>
            <div className="flex gap-0.5">
              {[-10, -5, -1, 1, 5, 10].map(d => (
                <button key={d} onClick={() => changeTempo(d)}
                  className="w-6 h-6 rounded text-[9px] font-bold bg-white/5 border border-white/10 text-zinc-300 hover:text-white transition-all active:scale-90"
                >{d > 0 ? '+' : ''}{d}</button>
              ))}
            </div>
            <button onClick={playing ? stopMetro : startMetro}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all bg-cyan-600/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-600/30"
            >{playing ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}{playing ? 'Stop' : 'Démarrer'}</button>
            <button onClick={resetScore}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition-all"
            ><RefreshCw className="w-3.5 h-3.5" />Reset</button>
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-3 px-4 pb-4 overflow-hidden">
          {/* Metronome + Beat grid */}
          <div className="flex items-center justify-center gap-4">
            <div className="w-[100px] flex-shrink-0">
              <Metronome3D tempo={tempo} isPlaying={playing} currentBeat={currentBeat} />
            </div>

            <div className="flex gap-2">
              {beats.map((b, i) => {
                const isActive = playing && currentBeat === i;
                return (
                  <motion.div
                    key={i}
                    animate={{
                      scale: isActive ? 1.08 : 1,
                      borderColor: isActive ? handColor(b.action) : 'rgba(255,255,255,0.08)',
                      boxShadow: isActive ? `0 0 20px ${handColor(b.action)}33` : 'none',
                    }}
                    transition={{ duration: 0.08 }}
                    className="relative flex flex-col items-center rounded-xl border px-3 py-2.5 min-w-[82px] cursor-pointer hover:bg-white/5 transition-colors"
                    style={{ background: isActive ? `${handColor(b.action)}11` : 'rgba(255,255,255,0.03)' }}
                    onClick={() => setEditBeat(editBeat === i ? null : i)}
                  >
                    <div className="text-[9px] text-zinc-600 mb-0.5">Temps {i + 1}</div>
                    <div className="text-lg mb-0.5">{b.action === 'bass' ? '🎵' : b.action === 'chord' ? '🎶' : '—'}</div>
                    <div className="text-sm font-bold" style={{ color: handColor(b.action) }}>
                      {b.action === 'bass'
                        ? (FRENCH_NOTE_NAMES[b.note?.replace(/\d+$/, '')] || b.note?.replace(/\d+$/, ''))
                        : b.action === 'chord'
                          ? `${FRENCH_NOTE_NAMES[key]}${chordType === 'major' ? '' : ` ${chordType}`}`
                          : 'Silence'}
                    </div>
                    <div className="text-[9px] mt-0.5 font-bold" style={{ color: handColor(b.action) }}>
                      {handLabel(b.action)}
                    </div>
                    {isActive && (
                      <motion.div className="absolute -top-1.5 -right-1.5 w-2.5 h-2.5 rounded-full"
                        style={{ background: handColor(b.action) }}
                        animate={{ scale: [1, 1.4, 1] }} transition={{ duration: 0.4, repeat: Infinity }}
                      />
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Beat editor */}
          <AnimatePresence>
            {editBeat !== null && (
              <motion.div
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                className="flex items-center justify-center gap-2 flex-wrap bg-white/5 rounded-xl px-3 py-2 border border-white/10"
              >
                <span className="text-[10px] text-zinc-400">Temps {editBeat + 1}:</span>
                <select value={beats[editBeat].action} onChange={(e) => changeBeatConfig(editBeat, 'action', e.target.value)}
                  className="bg-zinc-800 text-[10px] rounded-lg px-2 py-1.5 border border-white/10 text-white"
                >
                  <option value="bass">Basse (MG)</option>
                  <option value="chord">Accord (MD)</option>
                  <option value="silence">Silence</option>
                </select>
                {beats[editBeat].action === 'bass' && (
                  <select value={beats[editBeat].note?.replace(/\d+$/, '') || 'C'}
                    onChange={(e) => changeBeatConfig(editBeat, 'note', `${e.target.value}3`)}
                    className="bg-zinc-800 text-[10px] rounded-lg px-2 py-1.5 border border-white/10 text-white"
                  >
                    {KEYS.map(k => <option key={k} value={k}>{FRENCH_NOTE_NAMES[k]}</option>)}
                  </select>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Controls row */}
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 bg-white/5 rounded-lg px-2.5 py-1.5 border border-white/10">
              <span className="text-[9px] text-zinc-500">Tonalité</span>
              <select value={key} onChange={(e) => setKey(e.target.value)}
                className="bg-transparent text-[10px] text-white font-bold border-none outline-none cursor-pointer"
              >
                {KEYS.map(k => <option key={k} value={k}>{FRENCH_NOTE_NAMES[k]}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-1 bg-white/5 rounded-lg px-2.5 py-1.5 border border-white/10">
              <span className="text-[9px] text-zinc-500">Accord</span>
              <select value={chordType} onChange={(e) => setChordType(e.target.value)}
                className="bg-transparent text-[10px] text-white font-bold border-none outline-none cursor-pointer"
              >
                {CHORD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="flex gap-1">
              {DIFFICULTIES.map(d => (
                <button key={d.id} onClick={() => applyDifficulty(d)}
                  className={`px-2 py-1 rounded-lg text-[9px] font-bold border transition-all ${
                    difficulty === d.id ? 'bg-cyan-600/20 text-cyan-300 border-cyan-500/30' : 'bg-white/5 text-zinc-500 border-white/10 hover:text-white'
                  }`}
                >{d.label}</button>
              ))}
            </div>
          </div>

          {/* Exercise presets */}
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="text-[9px] text-zinc-500 uppercase tracking-wider">Exercices:</span>
            {EXERCISES.map(ex => (
              <button key={ex.id} onClick={() => applyExercise(ex)}
                className={`px-2 py-1 rounded-lg text-[9px] font-bold border transition-all ${
                  exercise === ex.id ? 'bg-cyan-600/20 text-cyan-300 border-cyan-500/30' : 'bg-white/5 text-zinc-500 border-white/10 hover:text-white'
                }`}
              >{ex.label}</button>
            ))}
          </div>

          {/* Score & Feedback */}
          <div className="flex items-center justify-center gap-4">
            <div className="text-center">
              <div className="text-base font-bold text-cyan-300">{score.points}</div>
              <div className="text-[7px] text-zinc-600 uppercase tracking-wider">Score</div>
            </div>
            <div className="text-center">
              <div className="text-base font-bold text-cyan-300">{acc}%</div>
              <div className="text-[7px] text-zinc-600 uppercase tracking-wider">Précision</div>
            </div>
            <div className="text-center">
              <div className="text-base font-bold text-cyan-300">{score.total}</div>
              <div className="text-[7px] text-zinc-600 uppercase tracking-wider">Notes</div>
            </div>
            <div className="text-center">
              <div className="text-base font-bold text-cyan-300">{score.streak}</div>
              <div className="text-[7px] text-zinc-600 uppercase tracking-wider">Série</div>
            </div>
            <AnimatePresence>
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    feedbackType === 'success' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                    feedbackType === 'error' ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
                    'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                  }`}
                >{feedback}</motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Piano */}
          <div className="w-full max-w-[1200px] mx-auto mt-auto">
            <Piano
              volume={volume} reverb={reverb} compression={compression} brightness={brightness} ambience={ambience} preset={preset}
              onVolumeChange={onVolumeChange} onReverbChange={onReverbChange} onCompressionChange={onCompressionChange}
              onBrightnessChange={onBrightnessChange} onAmbienceChange={onAmbienceChange} onPresetChange={onPresetChange}
              playNote={handlePianoPlay} stopNote={handlePianoStop} sustainActive={sustainActive} getVelocity={getVelocity}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default RythmeMode;
