import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Plus, Minus, RotateCcw, Eye, EyeOff, Timer as TimerIcon, CheckCircle2, XCircle, BarChart3, Lightbulb, Zap } from 'lucide-react';
import Piano from './Piano';
import { PIANO_NOTES, getChordNotes, toFrenchChordName } from '../utils/musicTheory';
import useSmartTraining from '../hooks/useSmartTraining';

const CHORD_TYPES = ['major', 'minor'];
const CHORD_LABELS = { major: 'Majeur', minor: 'Mineur', both: 'Les Deux' };

const buildChord = (rootName, type) => {
  const root = PIANO_NOTES.find(n => n.name === rootName && n.octave === 3) || PIANO_NOTES.find(n => n.name === rootName && n.octave === 4) || PIANO_NOTES.find(n => n.name === rootName);
  if (!root) return null;
  const notes = getChordNotes(root.name, root.octave, type);
  return { id: `${rootName}-${type}`, root, notes, effectiveType: type, rootName, type };
};

const TRAINING_MODES = [
  { key: 'visual', label: 'Visuel', icon: Lightbulb, desc: 'Voir le nom → jouer' },
  { key: 'memory', label: 'Mémoire', icon: EyeOff, desc: 'Aperçu → cacher → jouer' },
  { key: 'speed', label: 'Vitesse', icon: Zap, desc: 'Temps limité' },
];

const ChordMode = ({
  volume, reverb, compression, brightness, ambience, preset,
  onVolumeChange, onReverbChange, onCompressionChange, onBrightnessChange, onAmbienceChange, onPresetChange,
  playNote, stopNote, sustainActive, getVelocity, onBack,
}) => {
  const {
    level, setLevel, stats, getChordStats, getMasteryLabel,
    recordResult, selectNextChord, resetStats,
  } = useSmartTraining({ storageKey: 'major-minor', chordTypes: CHORD_TYPES });

  const [currentChord, setCurrentChord] = useState(() => buildChord('C', 'major'));
  const [chordType, setChordType] = useState('both');
  const [trainingMode, setTrainingMode] = useState('visual');
  const [showTypeMenu, setShowTypeMenu] = useState(false);
  const [showLevelMenu, setShowLevelMenu] = useState(false);
  const [showModeMenu, setShowModeMenu] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const typeMenuRef = useRef(null);
  const levelMenuRef = useRef(null);
  const modeMenuRef = useRef(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [speed, setSpeed] = useState(2000);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [showTimerMenu, setShowTimerMenu] = useState(false);
  const timerMenuRef = useRef(null);
  const [visible, setVisible] = useState(true);
  const [memorizePhase, setMemorizePhase] = useState(false);
  const [result, setResult] = useState(null);
  const userNotesRef = useRef(new Set());
  const chordStartRef = useRef(Date.now());
  const lastChordIdRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (typeMenuRef.current && !typeMenuRef.current.contains(e.target)) setShowTypeMenu(false);
      if (levelMenuRef.current && !levelMenuRef.current.contains(e.target)) setShowLevelMenu(false);
      if (modeMenuRef.current && !modeMenuRef.current.contains(e.target)) setShowModeMenu(false);
      if (timerMenuRef.current && !timerMenuRef.current.contains(e.target)) setShowTimerMenu(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    if (!isAutoPlaying || timerSeconds === 0) { setTimeLeft(0); return; }
    setTimeLeft(timerSeconds);
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { setIsAutoPlaying(false); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isAutoPlaying, timerSeconds]);

  const getFilteredPool = useCallback(() => {
    if (!selectNextChord(null)) return [];
    const pool = [];
    const seen = new Set();
    for (let i = 0; i < 50; i++) {
      const c = selectNextChord(null);
      if (!c || seen.has(c.id)) { if (!c) continue; else continue; }
      seen.add(c.id);
      pool.push(c);
    }
    if (chordType === 'both') return pool;
    return pool.filter(c => c.type === chordType);
  }, [selectNextChord, chordType]);

  const advanceChord = useCallback(() => {
    let selected = null;
    for (let i = 0; i < 30; i++) {
      const s = selectNextChord(lastChordIdRef.current);
      if (!s) break;
      if (chordType === 'both' || s.type === chordType) { selected = s; break; }
    }
    if (!selected) { selected = { rootName: 'C', type: 'major' }; }
    const chord = buildChord(selected.rootName, selected.type);
    if (!chord) return;
    lastChordIdRef.current = chord.id;
    setCurrentChord(chord);
    setResult(null);
    userNotesRef.current = new Set();
    chordStartRef.current = Date.now();
    if (trainingMode === 'memory') {
      setVisible(true);
      setTimeout(() => setVisible(false), 1500);
    } else {
      setVisible(true);
    }
  }, [selectNextChord, chordType, trainingMode]);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const interval = setInterval(advanceChord, speed);
    return () => clearInterval(interval);
  }, [isAutoPlaying, speed, advanceChord]);

  useEffect(() => {
    // Reset on mount or type change
    advanceChord();
  }, [chordType]);

  useEffect(() => {
    if (trainingMode === 'speed' && timeLeft === 0 && isAutoPlaying) {
      advanceChord();
    }
  }, [timeLeft, trainingMode, isAutoPlaying, advanceChord]);

  const adjustSpeed = (delta) => {
    setSpeed(prev => Math.max(1000, Math.min(5000, prev + delta)));
  };

  const handleStart = () => {
    if (timerSeconds > 0 && timeLeft === 0) setTimeLeft(timerSeconds);
    advanceChord();
    setIsAutoPlaying(true);
  };

  const handlePlayNote = useCallback((noteName, velocity) => {
    playNote(noteName, velocity);
    userNotesRef.current.add(noteName);
    if (trainingMode === 'visual' || trainingMode === 'memory') {
      const targetNotes = currentChord?.notes || [];
      const played = [...userNotesRef.current];
      if (played.length === targetNotes.length && targetNotes.every(n => played.includes(n))) {
        const responseMs = Date.now() - chordStartRef.current;
        recordResult(currentChord.id, true, responseMs);
        setResult('correct');
        setTimeout(advanceChord, 800);
      }
    }
  }, [playNote, currentChord, trainingMode, recordResult, advanceChord]);

  const handleStopNote = useCallback((noteName) => {
    stopNote(noteName);
    userNotesRef.current.delete(noteName);
  }, [stopNote]);

  const handleCheck = (skip) => {
    const responseMs = Date.now() - chordStartRef.current;
    const target = currentChord?.notes || [];
    const played = [...userNotesRef.current].sort();
    const sortedTarget = [...target].sort();
    const correct = played.length > 0 && played.length === sortedTarget.length && played.every((n, i) => n === sortedTarget[i]);
    recordResult(currentChord.id, skip ? false : correct, responseMs);
    setResult(skip ? 'skipped' : correct ? 'correct' : 'wrong');
    if (correct) {
      setTimeout(advanceChord, 800);
    } else {
      setTimeout(() => { setResult(null); advanceChord(); }, 1200);
    }
  };

  const currentStats = currentChord ? getChordStats(currentChord.id) : null;
  const mastery = currentStats ? getMasteryLabel(currentStats.mastery) : null;
  const frenchName = currentChord ? toFrenchChordName(currentChord.rootName, currentChord.type) : '';
  const targetNotes = currentChord && visible ? currentChord.notes : [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white">
      <div className="fixed inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-900/50 to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-cyan-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <div className="flex items-center justify-between px-4 sm:px-8 py-4">
          <motion.button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors" whileHover={{ x: -3 }}>
            <ArrowLeft className="w-5 h-5" /><span className="text-sm">Back</span>
          </motion.button>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="relative" ref={typeMenuRef}>
              <motion.button onClick={() => setShowTypeMenu(!showTypeMenu)}
                className="px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors text-[10px] sm:text-xs font-semibold uppercase tracking-wider" whileTap={{ scale: 0.95 }}
              >{CHORD_LABELS[chordType]}
                <span className={`ml-1 text-[8px] transition-transform duration-200 ${showTypeMenu ? 'rotate-180' : ''}`}>▼</span>
              </motion.button>
              {showTypeMenu && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  className="absolute top-full left-0 mt-1 w-full bg-zinc-800 border border-white/10 rounded-lg overflow-hidden z-20"
                >
                  {['both', 'major', 'minor'].map(k => (
                    <button key={k} onClick={() => { setChordType(k); setShowTypeMenu(false); }}
                      className={`w-full text-left px-3 py-1.5 text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition-colors ${chordType === k ? 'bg-cyan-500/30 text-cyan-300' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}
                    >{CHORD_LABELS[k]}</button>
                  ))}
                </motion.div>
              )}
            </div>

            <div className="relative" ref={levelMenuRef}>
              <motion.button onClick={() => setShowLevelMenu(!showLevelMenu)}
                className="px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors text-[10px] sm:text-xs font-semibold uppercase tracking-wider" whileTap={{ scale: 0.95 }}
              >Niv.{level}
                <span className={`ml-1 text-[8px] transition-transform duration-200 ${showLevelMenu ? 'rotate-180' : ''}`}>▼</span>
              </motion.button>
              {showLevelMenu && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  className="absolute top-full left-0 mt-1 bg-zinc-800 border border-white/10 rounded-lg overflow-hidden z-20 min-w-[140px]"
                >
                  {[{l:1,d:'Blanches'},{l:2,d:'Touches noires'},{l:3,d:'Mix rapide'},{l:4,d:'Renversements'},{l:5,d:'Sans aide'}].map(({l,d}) => (
                    <button key={l} onClick={() => { setLevel(l); setShowLevelMenu(false); }}
                      className={`w-full text-left px-3 py-1.5 text-[10px] sm:text-xs font-semibold transition-colors ${level === l ? 'bg-cyan-500/30 text-cyan-300' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}
                    >{d}</button>
                  ))}
                </motion.div>
              )}
            </div>

            <div className="relative" ref={modeMenuRef}>
              <motion.button onClick={() => setShowModeMenu(!showModeMenu)}
                className="px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors text-[10px] sm:text-xs font-semibold uppercase tracking-wider" whileTap={{ scale: 0.95 }}
              >{TRAINING_MODES.find(m => m.key === trainingMode)?.label}
                <span className={`ml-1 text-[8px] transition-transform duration-200 ${showModeMenu ? 'rotate-180' : ''}`}>▼</span>
              </motion.button>
              {showModeMenu && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  className="absolute top-full left-0 mt-1 bg-zinc-800 border border-white/10 rounded-lg overflow-hidden z-20 min-w-[160px]"
                >
                  {TRAINING_MODES.map(({key, label, icon: Icon, desc}) => (
                    <button key={key} onClick={() => { setTrainingMode(key); setShowModeMenu(false); }}
                      className={`w-full flex items-center gap-2 px-3 py-2 text-[10px] sm:text-xs transition-colors ${trainingMode === key ? 'bg-cyan-500/30 text-cyan-300' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}
                    ><Icon className="w-3 h-3" /><span>{label}</span></button>
                  ))}
                </motion.div>
              )}
            </div>

            <motion.button onClick={handleStart}
              className={`px-3 py-1.5 rounded-lg border transition-colors font-semibold text-xs ${isAutoPlaying ? 'bg-cyan-500/20 border-cyan-500/30 text-cyan-300' : 'bg-gradient-to-r from-cyan-500/30 to-blue-500/30 border-cyan-500/40 text-cyan-200 hover:text-white hover:bg-cyan-500/40'}`}
              whileTap={{ scale: 0.95 }}
            >{isAutoPlaying ? 'En cours...' : 'Démarrer'}</motion.button>

            <motion.button onClick={() => handleCheck(false)}
              className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors text-xs"
              whileTap={{ scale: 0.95 }}
            ><CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />Vérifier</motion.button>

            <motion.button onClick={() => handleCheck(true)}
              className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors text-xs"
              whileTap={{ scale: 0.95 }}
            >Suivant</motion.button>

            <motion.button onClick={() => setIsAutoPlaying(!isAutoPlaying)}
              className={`px-2 py-1.5 rounded-lg border transition-colors text-xs ${isAutoPlaying ? 'bg-white/10 border-white/20 text-white' : 'bg-white/5 border-white/10 text-zinc-500 hover:text-zinc-300'}`}
              whileTap={{ scale: 0.95 }}
            >{isAutoPlaying ? 'Pause' : 'Play'}</motion.button>

            <motion.button onClick={() => setVisible(!visible)}
              className={`px-2 py-1.5 rounded-lg border transition-colors ${visible ? 'bg-white/10 border-white/20 text-white' : 'bg-white/5 border-white/10 text-zinc-500 hover:text-zinc-300'}`}
              whileTap={{ scale: 0.95 }}
            >{visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}</motion.button>

            <div className="relative" ref={timerMenuRef}>
              <motion.button onClick={() => setShowTimerMenu(!showTimerMenu)}
                className={`px-2 py-1.5 rounded-lg border transition-colors text-xs ${timerSeconds > 0 ? 'bg-cyan-500/20 border-cyan-500/30 text-cyan-300' : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'}`}
                whileTap={{ scale: 0.95 }}
              ><TimerIcon className="w-3 h-3 inline mr-1" />
                <span>{timeLeft > 0 ? `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, '0')}` : timerSeconds > 0 ? `${Math.floor(timerSeconds / 60)}:${String(timerSeconds % 60).padStart(2, '0')}` : '∞'}</span>
              </motion.button>
              {showTimerMenu && (
                <motion.div initial={{ opacity: 0, y: -8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="absolute top-full right-0 mt-2 bg-zinc-800 border border-white/10 rounded-xl overflow-hidden z-20 min-w-[200px] shadow-2xl"
                >
                  <div className="p-3 border-b border-white/10">
                    <div className="text-xs text-zinc-400 mb-2 font-semibold">Minuteur</div>
                    <div className="flex items-center gap-2">
                      <input type="number" min="0" max="99" placeholder="min"
                        className="w-16 bg-zinc-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white text-center focus:outline-none focus:border-cyan-500/50"
                        onChange={(e) => { const m = parseInt(e.target.value) || 0; setTimerSeconds(m * 60 + timerSeconds % 60); setTimeLeft(0); }} />
                      <span className="text-zinc-500 text-xs">min</span>
                      <input type="number" min="0" max="59" placeholder="sec"
                        className="w-16 bg-zinc-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white text-center focus:outline-none focus:border-cyan-500/50"
                        onChange={(e) => { const s = Math.min(parseInt(e.target.value) || 0, 59); setTimerSeconds(Math.floor(timerSeconds / 60) * 60 + s); setTimeLeft(0); }} />
                      <span className="text-zinc-500 text-xs">sec</span>
                    </div>
                  </div>
                  <div className="p-2">
                    <button onClick={() => { setTimerSeconds(0); setShowTimerMenu(false); setTimeLeft(0); }} className="w-full text-left px-3 py-1.5 text-xs text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors">∞ Illimité</button>
                    <button onClick={() => { setTimerSeconds(60); setShowTimerMenu(false); setTimeLeft(0); }} className="w-full text-left px-3 py-1.5 text-xs text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors">1 minute</button>
                    <button onClick={() => { setTimerSeconds(300); setShowTimerMenu(false); setTimeLeft(0); }} className="w-full text-left px-3 py-1.5 text-xs text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors">5 minutes</button>
                  </div>
                </motion.div>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider hidden sm:inline">Speed</span>
              <div className="flex items-center gap-1 bg-white/5 rounded-lg px-2 py-1.5 border border-white/10">
                <motion.button onClick={() => adjustSpeed(-300)} className="p-0.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white" whileTap={{ scale: 0.9 }}><Minus className="w-3 h-3" /></motion.button>
                <span className="text-xs font-mono min-w-[40px] text-center text-cyan-400">{(speed / 1000).toFixed(1)}s</span>
                <motion.button onClick={() => adjustSpeed(300)} className="p-0.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white" whileTap={{ scale: 0.9 }}><Plus className="w-3 h-3" /></motion.button>
              </div>
            </div>

            <motion.button onClick={() => setShowStats(!showStats)}
              className={`px-2 py-1.5 rounded-lg border transition-colors ${showStats ? 'bg-cyan-500/20 border-cyan-500/30 text-cyan-300' : 'bg-white/5 border-white/10 text-zinc-500 hover:text-zinc-300'}`}
              whileTap={{ scale: 0.95 }}
            ><BarChart3 className="w-3.5 h-3.5" /></motion.button>
          </div>
        </div>

        {/* Stats panel */}
        <AnimatePresence>
          {showStats && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-b border-white/5"
            >
              <div className="px-4 sm:px-8 py-4 bg-white/[0.02]">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Statistiques</h3>
                  <button onClick={resetStats} className="text-[10px] text-zinc-600 hover:text-red-400 transition-colors">Réinitialiser</button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {getFilteredPool().slice(0, 14).map(ch => {
                    const s = getChordStats(ch.id);
                    const m = getMasteryLabel(s.mastery);
                    const isCurrent = ch.id === currentChord?.id;
                    return (
                      <div key={ch.id} className={`px-2 py-1.5 rounded-lg border text-center ${isCurrent ? 'border-cyan-500/40 bg-cyan-500/10' : 'border-white/5 bg-white/[0.02]'}`}>
                        <div className="text-xs font-bold">{toFrenchChordName(ch.rootName, ch.type)}</div>
                        <div className="w-full h-1 bg-zinc-700 rounded-full mt-1 overflow-hidden">
                          <div className={`h-full ${m.bar} rounded-full transition-all duration-500`} style={{ width: `${s.mastery}%` }} />
                        </div>
                        <div className={`text-[9px] ${m.color} mt-0.5`}>{s.attempts > 0 ? `${s.successes}/${s.attempts}` : '—'}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4 pb-8">
          <AnimatePresence mode="wait">
            {currentChord && (
              <motion.div
                key={`${currentChord.id}-${result}`}
                initial={{ scale: 0.5, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.5, opacity: 0, y: -20 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="text-center"
              >
                <div className="flex items-center justify-center gap-3 mb-2">
                  <span className="text-xs text-zinc-500 uppercase tracking-widest">Joue cet accord</span>
                  {currentStats && currentStats.attempts > 0 && (
                    <span className={`text-[10px] ${mastery?.color}`}>
                      {mastery?.text} ({currentStats.mastery}%)
                    </span>
                  )}
                </div>
                <span className="text-4xl sm:text-5xl md:text-7xl font-bold bg-gradient-to-r from-cyan-200 to-blue-400 text-transparent bg-clip-text">
                  {frenchName}
                </span>
                {visible && (
                  <div className="flex justify-center gap-3 mt-4">
                    {currentChord?.notes.map(noteName => (
                      <span key={noteName} className="text-xs sm:text-sm text-zinc-400 font-mono bg-white/5 px-2 sm:px-3 py-1 rounded-md border border-white/10">
                        {noteName}
                      </span>
                    ))}
                  </div>
                )}
                {result && (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="mt-4 flex items-center justify-center gap-2">
                    {result === 'correct' && <><CheckCircle2 className="w-6 h-6 text-emerald-400" /><span className="text-emerald-400 font-semibold text-sm">Correct !</span></>}
                    {result === 'wrong' && <><XCircle className="w-6 h-6 text-red-400" /><span className="text-red-400 font-semibold text-sm">Incorrect</span></>}
                    {result === 'skipped' && <span className="text-zinc-500 text-sm">Passé</span>}
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="w-full max-w-[1200px]">
            <Piano
              volume={volume} reverb={reverb} compression={compression} brightness={brightness} ambience={ambience} preset={preset}
              onVolumeChange={onVolumeChange} onReverbChange={onReverbChange} onCompressionChange={onCompressionChange}
              onBrightnessChange={onBrightnessChange} onAmbienceChange={onAmbienceChange} onPresetChange={onPresetChange}
              targetNotes={targetNotes} playNote={handlePlayNote} stopNote={handleStopNote} sustainActive={sustainActive} getVelocity={getVelocity}
            />
          </div>

          <div className="w-64 h-1 bg-white/10 rounded-full overflow-hidden">
            <motion.div className="h-full bg-gradient-to-r from-cyan-400 to-blue-400 rounded-full"
              animate={isAutoPlaying ? { width: "100%" } : { width: "0%" }}
              transition={isAutoPlaying ? { duration: speed / 1000, ease: "linear", repeat: Infinity } : { duration: 0.3 }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChordMode;
