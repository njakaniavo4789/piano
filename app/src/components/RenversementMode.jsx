import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Timer as TimerIcon, Plus, Minus } from 'lucide-react';
import { toFrenchChordName } from '../utils/musicTheory';
import Piano from './Piano';

const WHITE_NOTES = ['LA0','SI0','DO1','RE1','MI1','FA1','SOL1','LA1','SI1','DO2','RE2','MI2','FA2','SOL2','LA2','SI2','DO3','RE3','MI3','FA3','SOL3','LA3','SI3','DO4','RE4','MI4','FA4','SOL4','LA4','SI4','DO5','RE5','MI5','FA5','SOL5','LA5','SI5','DO6'];
const BLACK_AFTER = ['LA','DO','RE','FA','SOL'];
const BLACK_NOTES = ['LA#0','DO#1','RE#1','FA#1','SOL#1','LA#1','DO#2','RE#2','FA#2','SOL#2','LA#2','DO#3','RE#3','FA#3','SOL#3','LA#3','DO#4','RE#4','FA#4','SOL#4','LA#4','DO#5','RE#5','FA#5','SOL#5','LA#5'];

const NOTES = ['DO','DO#','RE','RE#','MI','FA','FA#','SOL','SOL#','LA','LA#','SI'];
const NOTE_TO_SEMI = {'DO':0,'DO#':1,'RE':2,'RE#':3,'MI':4,'FA':5,'FA#':6,'SOL':7,'SOL#':8,'LA':9,'LA#':10,'SI':11};
const MAJOR_INTERVALS = [0,4,7];
const MINOR_INTERVALS = [0,3,7];

const PROGRESSIONS = [
  [{ root: 'DO', type: 'maj' }, { root: 'SOL', type: 'maj' }, { root: 'LA', type: 'min' }, { root: 'FA', type: 'maj' }],
  [{ root: 'LA', type: 'min' }, { root: 'FA', type: 'maj' }, { root: 'DO', type: 'maj' }, { root: 'SOL', type: 'maj' }],
  [{ root: 'DO', type: 'maj' }, { root: 'FA', type: 'maj' }, { root: 'SOL', type: 'maj' }, { root: 'DO', type: 'maj' }],
  [{ root: 'RE', type: 'min' }, { root: 'SOL', type: 'maj' }, { root: 'DO', type: 'maj' }, { root: 'FA', type: 'maj' }],
  [{ root: 'DO', type: 'maj' }, { root: 'MI', type: 'min' }, { root: 'FA', type: 'maj' }, { root: 'SOL', type: 'maj' }],
  [{ root: 'FA', type: 'maj' }, { root: 'SOL', type: 'maj' }, { root: 'LA', type: 'min' }, { root: 'LA#', type: 'maj' }, { root: 'DO', type: 'maj' }],
  [{ root: 'DO', type: 'maj' }, { root: 'LA', type: 'min' }, { root: 'RE', type: 'min' }, { root: 'SOL', type: 'maj' }],
];

const semitoneToNote = (semi) => {
  const oct = Math.floor(semi/12)-1;
  return NOTES[((semi%12)+12)%12] + oct;
};

const semitoneToFrench = (semi) => {
  const oct = Math.floor(semi/12)-1;
  return FRENCH_NOTE_NAMES[NOTES[((semi%12)+12)%12]] + oct;
};

const randomRootOctave = () => {
  const roots = [0,2,4,5,7,9,11];
  const rootIdx = roots[Math.floor(Math.random()*roots.length)];
  return rootIdx + (Math.floor(Math.random()*2)+3+1)*12;
};

const generateNewChord = (mode, invMode) => {
  let type = mode;
  if (type === 'both') type = Math.random()<0.5 ? 'maj' : 'min';
  const rootSemi = randomRootOctave();
  const notesSemi = (type==='maj'?MAJOR_INTERVALS:MINOR_INTERVALS).map(i=>rootSemi+i);
  let inversion;
  if (invMode === 'first') inversion = 1;
  else if (invMode === 'second') inversion = 2;
  else inversion = Math.floor(Math.random()*2) + 1;
  let finalNotes = [...notesSemi];
  for (let i=0; i<inversion; i++) { const lowest=finalNotes.shift(); finalNotes.push(lowest+12); }
  return { root: rootSemi, type, inversion, notes: finalNotes.map(s=>semitoneToNote(s)) };
};

const computeProgression = (prog) => {
  const oct = 4;
  const chords = prog.map(c => {
    const rootSemi = NOTE_TO_SEMI[c.root] + (oct + 1) * 12;
    const ints = c.type === 'maj' ? MAJOR_INTERVALS : MINOR_INTERVALS;
    return { ...c, rootSemi, baseNotes: ints.map(i => rootSemi + i) };
  });
  const firstBase = chords[0].baseNotes;
  let firstNotes = [...firstBase];
  for (let i=0; i<1; i++) { const l=firstNotes.shift(); firstNotes.push(l+12); }
  const res = [{ ...chords[0], inversion: 1, notes: firstNotes.map(s => semitoneToNote(s)) }];
  for (let i=1; i<chords.length; i++) {
    const prevNotes = res[i-1].notes.map(n => { const m = n.match(/^([A-Z]+#?)(\d+)$/); return NOTE_TO_SEMI[m[1]] + parseInt(m[2]) * 12; });
    const base = chords[i].baseNotes;
    const i1 = [...base]; for (let j=0; j<1; j++) { const l=i1.shift(); i1.push(l+12); }
    const i2 = [...base]; for (let j=0; j<2; j++) { const l=i2.shift(); i2.push(l+12); }
    const d1 = prevNotes.reduce((s, n, idx) => s + Math.abs(n - i1[idx]), 0);
    const d2 = prevNotes.reduce((s, n, idx) => s + Math.abs(n - i2[idx]), 0);
    const bestInv = d1 <= d2 ? 1 : 2;
    const bestNotes = bestInv === 1 ? i1 : i2;
    res.push({ ...chords[i], inversion: bestInv, notes: bestNotes.map(n => semitoneToNote(n)) });
  }
  return res;
};

const ROOTS = ['DO','DO#','RE','RE#','MI','FA','FA#','SOL','SOL#','LA','LA#','SI'];

const generateRandomProgression = (length, mode) => {
  const prog = [];
  const len = length || (4 + Math.floor(Math.random() * 3));
  let usedRoots = [];
  for (let i = 0; i < len; i++) {
    let r = ROOTS[Math.floor(Math.random() * ROOTS.length)];
    let t = mode;
    if (t === 'both' || !t) t = Math.random() < 0.5 ? 'maj' : 'min';
    if (i === 0) {
      prog.push({ root: r, type: t });
      usedRoots.push(r);
    } else {
      let attempts = 0;
      while (usedRoots.filter(x => x === r).length > 2 && attempts < 20) {
        r = ROOTS[Math.floor(Math.random() * ROOTS.length)];
        attempts++;
      }
      if (Math.random() < 0.25 && i < len - 1) {
        t = t === 'maj' ? 'min' : 'maj';
      }
      prog.push({ root: r, type: t });
      usedRoots.push(r);
    }
  }
  return computeProgression(prog);
};

const FRENCH_TO_ENGLISH = { 'DO':'C','DO#':'C#','RE':'D','RE#':'D#','MI':'E','FA':'F','FA#':'F#','SOL':'G','SOL#':'G#','LA':'A','LA#':'A#','SI':'B' };
const ENGLISH_TO_FRENCH = Object.fromEntries(Object.entries(FRENCH_TO_ENGLISH).map(([k,v]) => [v,k]));

const toEnglishNote = (frenchNote) => {
  const m = frenchNote.match(/^([A-Z#]+)(\d+)$/);
  if (!m) return frenchNote;
  return (FRENCH_TO_ENGLISH[m[1]] || m[1]) + m[2];
};

const toFrenchNote = (englishNote) => {
  const m = englishNote.match(/^([A-G]#?)(\d+)$/);
  if (!m) return englishNote;
  return (ENGLISH_TO_FRENCH[m[1]] || m[1]) + m[2];
};

const displayNote = (note) => {
  const m = note.match(/^([A-Z#àâéèêëîïôöùûü]+)(\d+)$/i);
  return m ? m[1] : note;
};

const RenversementMode = ({
  volume, reverb, compression, brightness, ambience, preset,
  onVolumeChange, onReverbChange, onCompressionChange, onBrightnessChange, onAmbienceChange, onPresetChange,
  playNote: playNoteProp, stopNote: stopNoteProp, sustainActive, getVelocity, onBack,
}) => {
  const [mode, setMode] = useState('maj');
  const [invMode, setInvMode] = useState('both');
  const [currentChord, setCurrentChord] = useState(() => generateNewChord('maj', 'both'));
  const [pressedKeys, setPressedKeys] = useState(new Set());
  const [noteLive, setNoteLive] = useState('—');
  const [autoState, setAutoState] = useState('idle');
  const [tempo, setTempo] = useState(7);
  const [showNotes, setShowNotes] = useState(true);
  const [quizActive, setQuizActive] = useState(false);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [quizCorrect, setQuizCorrect] = useState(null);
  const [quizScore, setQuizScore] = useState({ correct: 0, total: 0 });
  const [minMoveActive, setMinMoveActive] = useState(false);
  const [minMoveData, setMinMoveData] = useState(null);
  const [minMoveAnswered, setMinMoveAnswered] = useState(false);
  const [minMoveCorrect, setMinMoveCorrect] = useState(null);
  const [progressionActive, setProgressionActive] = useState(false);
  const [progressionData, setProgressionData] = useState(null);
  const [progressionIndex, setProgressionIndex] = useState(0);
  const [progressionDone, setProgressionDone] = useState(false);
  const [progressionComplete, setProgressionComplete] = useState(false);
  const [progFeedback, setProgFeedback] = useState(null);
  const [progWrongCount, setProgWrongCount] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [showTimerMenu, setShowTimerMenu] = useState(false);
  const timerMenuRef = useRef(null);
  const autoRef = useRef(null);
  const successTimerRef = useRef(null);
  const quizRevealRef = useRef(null);
  const targetNotes = currentChord && showNotes ? currentChord.notes.map(toEnglishNote) : [];

  useEffect(() => {
    const handleClick = (e) => {
      if (timerMenuRef.current && !timerMenuRef.current.contains(e.target)) setShowTimerMenu(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      if (autoRef.current) clearInterval(autoRef.current);
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (autoState !== 'running' || timerSeconds === 0) { setTimeLeft(0); return; }
    setTimeLeft(timerSeconds);
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { setAutoState('idle'); setTimeLeft(0); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [autoState, timerSeconds]);

  useEffect(() => {
    if (autoState === 'running') {
      autoRef.current = setInterval(() => setCurrentChord(generateNewChord(mode, invMode)), tempo * 1000);
    } else {
      if (autoRef.current) { clearInterval(autoRef.current); autoRef.current = null; }
    }
    return () => { if (autoRef.current) clearInterval(autoRef.current); };
  }, [autoState, tempo, mode]);

  const handlePlayNote = useCallback((noteName, velocity) => {
    playNoteProp(noteName, velocity);
    const frenchNote = toFrenchNote(noteName);
    setPressedKeys(prev => new Set([...prev, frenchNote]));
    setNoteLive(frenchNote);
    checkChord(frenchNote);
  }, [playNoteProp, currentChord, pressedKeys, progressionActive, progressionData, progressionIndex]);

  const handleStopNote = useCallback((noteName) => {
    stopNoteProp(noteName);
    const frenchNote = toFrenchNote(noteName);
    setPressedKeys(prev => { const n = new Set(prev); n.delete(frenchNote); return n; });
  }, [stopNoteProp]);

  const checkChord = (playedNote) => {
    const currentPressed = new Set(pressedKeys);
    currentPressed.add(playedNote);
    const goalSet = new Set(currentChord.notes);
    if (currentPressed.size === goalSet.size && [...goalSet].every(n => currentPressed.has(n))) {
      setProgFeedback(null);
      setProgWrongCount(0);
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      if (progressionActive && progressionData) {
        if (progressionIndex < progressionData.length - 1) {
          const nextIdx = progressionIndex + 1;
          setProgressionIndex(nextIdx);
          setProgWrongCount(0);
          setProgFeedback(null);
          const nextChord = progressionData[nextIdx];
          handleChordChange({ root: nextChord.rootSemi, type: nextChord.type, inversion: nextChord.inversion, notes: nextChord.notes });
          setTimeout(() => {
            nextChord.notes.forEach((n, i) => {
              setTimeout(() => playNoteProp(toEnglishNote(n)), i * 200);
            });
          }, 400);
        } else {
          setProgressionComplete(true);
          setProgressionDone(true);
          setShowNotes(true);
          setTimeout(() => {
            currentChord.notes.forEach((n, i) => {
              setTimeout(() => playNoteProp(toEnglishNote(n)), i * 200);
            });
          }, 200);
        }
      } else {
        successTimerRef.current = setTimeout(() => {
          setCurrentChord(generateNewChord(mode, invMode));
        }, 1200);
      }
    } else if (progressionActive && progressionData && currentPressed.size === 3 && progressionIndex > 0) {
      const target = progressionData[progressionIndex];
      const baseSemi = target.baseNotes;
      if (!baseSemi) return;
      const i1 = [...baseSemi]; for (let j=0; j<1; j++) { const l=i1.shift(); i1.push(l+12); }
      const i2 = [...baseSemi]; for (let j=0; j<2; j++) { const l=i2.shift(); i2.push(l+12); }
      const i1Set = new Set(i1.map(s => semitoneToNote(s)));
      const i2Set = new Set(i2.map(s => semitoneToNote(s)));
      const playedSet = new Set([...currentPressed].filter(k => k !== playedNote).concat(playedNote));
      if ([...playedSet].every(n => i1Set.has(n)) || [...playedSet].every(n => i2Set.has(n))) {
        const optimal = progressionData[progressionIndex].inversion;
        const optimalName = invNames[optimal - 1];
        setProgFeedback(`Presque ! Le ${optimalName} crée un mouvement plus doux depuis l'accord précédent`);
        setProgWrongCount(prev => prev + 1);
      } else if ([...playedSet].every(n => currentChord.notes.includes(n))) {
        setProgFeedback('Bon accord, mais pas le bon renversement');
        setProgWrongCount(prev => prev + 1);
      }
    }
  };

  const handleChordChange = useCallback((newChord) => {
    setPressedKeys(new Set());
    setCurrentChord(newChord);
  }, []);

  const newChord = useCallback(() => {
    handleChordChange(generateNewChord(mode, invMode));
  }, [mode, invMode, handleChordChange]);

  const startAuto = () => {
    handleChordChange(generateNewChord(mode, invMode));
    setAutoState('running');
  };

  const pauseAuto = () => setAutoState('paused');

  const stopAuto = () => {
    setAutoState('idle');
    handleChordChange(generateNewChord(mode, invMode));
  };

  const changeMode = (newMode) => {
    setMode(newMode);
    const chord = generateNewChord(newMode, invMode);
    handleChordChange(chord);
  };

  const playChordNotes = (notes) => {
    notes.forEach((n, i) => setTimeout(() => playNoteProp(toEnglishNote(n)), i * 200));
  };

  const startQuiz = () => {
    if (progressionActive) { stopProgression(); }
    setQuizActive(true);
    setQuizAnswered(false);
    setQuizCorrect(null);
    setShowNotes(false);
    const chord = generateNewChord(mode, invMode);
    handleChordChange(chord);
    setTimeout(() => playChordNotes(chord.notes), 300);
  };

  const stopQuiz = () => {
    setQuizActive(false);
    setQuizAnswered(false);
    setQuizCorrect(null);
    setShowNotes(true);
  };

  const answerQuiz = (answer) => {
    if (quizAnswered) return;
    setQuizAnswered(true);
    const correct = answer === currentChord.inversion;
    if (quizRevealRef.current) clearTimeout(quizRevealRef.current);
    quizRevealRef.current = setTimeout(() => {
      setQuizCorrect(correct);
      setQuizScore(prev => ({ correct: prev.correct + (correct ? 1 : 0), total: prev.total + 1 }));
      setShowNotes(true);
      setTimeout(() => playChordNotes(currentChord.notes), 200);
    }, 2000);
  };

  const nextQuizChord = () => {
    if (quizRevealRef.current) clearTimeout(quizRevealRef.current);
    setQuizAnswered(false);
    setQuizCorrect(null);
    setShowNotes(false);
    const chord = generateNewChord(mode, invMode);
    handleChordChange(chord);
    setTimeout(() => playChordNotes(chord.notes), 300);
  };

  const generateMinMove = (md) => {
    let t = md;
    if (t === 'both') t = Math.random()<0.5 ? 'maj' : 'min';
    const ints = t === 'maj' ? MAJOR_INTERVALS : MINOR_INTERVALS;
    const roots = [0,2,4,5,7,9,11];
    let r1 = roots[Math.floor(Math.random()*roots.length)] + (Math.floor(Math.random()*2)+3+1)*12;
    let r2 = roots[Math.floor(Math.random()*roots.length)] + (Math.floor(Math.random()*2)+3+1)*12;
    while (r2 % 12 === r1 % 12) {
      r2 = roots[Math.floor(Math.random()*roots.length)] + (Math.floor(Math.random()*2)+3+1)*12;
    }
    const srcInv = Math.floor(Math.random()*2) + 1;
    const baseSrc = ints.map(i => r1 + i);
    let srcNotes = [...baseSrc];
    for (let i=0; i<srcInv; i++) { const l=srcNotes.shift(); srcNotes.push(l+12); }
    const baseTgt = ints.map(i => r2 + i);
    const i1n = [...baseTgt]; for (let i=0; i<1; i++) { const l=i1n.shift(); i1n.push(l+12); }
    const i2n = [...baseTgt]; for (let i=0; i<2; i++) { const l=i2n.shift(); i2n.push(l+12); }
    const d1 = srcNotes.reduce((s, n, i) => s + Math.abs(n - i1n[i]), 0);
    const d2 = srcNotes.reduce((s, n, i) => s + Math.abs(n - i2n[i]), 0);
    return {
      sourceRoot: semitoneToNote(r1).replace(/\d+/,''),
      targetRoot: semitoneToNote(r2).replace(/\d+/,''),
      type: t, sourceNotes: srcNotes.map(s => semitoneToNote(s)),
      inv1Notes: i1n.map(s => semitoneToNote(s)),
      inv2Notes: i2n.map(s => semitoneToNote(s)),
      correctInv: d1 <= d2 ? 1 : 2, dist1: d1, dist2: d2, sourceInv: srcInv,
      targetBase: baseTgt.map(s => semitoneToNote(s)),
      srcBase: baseSrc.map(s => semitoneToNote(s)),
    };
  };

  const startMinMove = () => {
    if (progressionActive) { stopProgression(); }
    setMinMoveActive(true);
    setMinMoveAnswered(false);
    setMinMoveCorrect(null);
    setShowNotes(true);
    const data = generateMinMove(mode);
    setMinMoveData(data);
    setTimeout(() => playChordNotes(data.sourceNotes), 300);
  };

  const stopMinMove = () => {
    setMinMoveActive(false);
    setMinMoveData(null);
    setMinMoveAnswered(false);
    setMinMoveCorrect(null);
  };

  const answerMinMove = (answer) => {
    if (minMoveAnswered || !minMoveData) return;
    setMinMoveAnswered(true);
    const correct = answer === minMoveData.correctInv;
    setMinMoveCorrect(correct);
    const bestNotes = minMoveData.correctInv === 1 ? minMoveData.inv1Notes : minMoveData.inv2Notes;
    setTimeout(() => playChordNotes(bestNotes), 300);
  };

  const nextMinMove = () => {
    setMinMoveAnswered(false);
    setMinMoveCorrect(null);
    const data = generateMinMove(mode);
    setMinMoveData(data);
    setTimeout(() => playChordNotes(data.sourceNotes), 300);
  };

  const startProgression = () => {
    if (autoState !== 'idle') { stopAuto(); }
    if (quizActive) { stopQuiz(); }
    if (minMoveActive) { stopMinMove(); }
    const len = 4 + Math.floor(Math.random() * 3);
    const computed = generateRandomProgression(len, mode);
    setProgressionData(computed);
    setProgressionIndex(0);
    setProgressionActive(true);
    setProgressionDone(false);
    setProgressionComplete(false);
    setShowNotes(false);
    const first = computed[0];
    handleChordChange({ root: first.rootSemi, type: first.type, inversion: first.inversion, notes: first.notes });
    setTimeout(() => playChordNotes(first.notes), 300);
  };

  const stopProgression = () => {
    setProgressionActive(false);
    setProgressionData(null);
    setProgressionIndex(0);
    setProgressionDone(false);
    setProgressionComplete(false);
    setProgFeedback(null);
    setProgWrongCount(0);
  };

  const resetProgression = () => {
    if (!progressionData) return;
    setProgressionIndex(0);
    setProgressionComplete(false);
    setProgressionDone(false);
    setShowNotes(false);
    setProgFeedback(null);
    setProgWrongCount(0);
    const first = progressionData[0];
    handleChordChange({ root: first.rootSemi, type: first.type, inversion: first.inversion, notes: first.notes });
    setTimeout(() => playChordNotes(first.notes), 300);
  };

  const skipProgression = () => {
    if (!progressionData || progressionComplete) return;
    setProgFeedback(null);
    setProgWrongCount(0);
    setShowNotes(true);
    if (progressionIndex < progressionData.length - 1) {
      const nextIdx = progressionIndex + 1;
      setProgressionIndex(nextIdx);
      const nextChord = progressionData[nextIdx];
      handleChordChange({ root: nextChord.rootSemi, type: nextChord.type, inversion: nextChord.inversion, notes: nextChord.notes });
      setTimeout(() => playChordNotes(nextChord.notes), 400);
    } else {
      setProgressionComplete(true);
      setProgressionDone(true);
      setShowNotes(true);
      setTimeout(() => playChordNotes(currentChord.notes), 200);
    }
  };

  const toFrenchName = (root, type) => toFrenchChordName(FRENCH_TO_ENGLISH[root] || root, type === 'maj' ? 'major' : 'minor');
  const invNames = ['1er renversement', '2ème renversement'];
  const rootName = currentChord ? semitoneToNote(currentChord.root).replace(/\d+/, '') : '';
  const chordName = rootName ? `${toFrenchName(rootName, currentChord.type)} - ${invNames[currentChord.inversion - 1]}` : '';

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white">
      <div className="fixed inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-900/50 to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-emerald-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <div className="flex items-center justify-between px-4 sm:px-8 py-4 flex-wrap gap-2">
          <motion.button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors" whileHover={{ x: -3 }}>
            <ArrowLeft className="w-5 h-5" /><span className="text-sm">Retour</span>
          </motion.button>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <div className="flex rounded-lg overflow-hidden border border-white/10">
              {[
                { key: 'maj', label: 'MAJ' },
                { key: 'min', label: 'MIN' },
                { key: 'both', label: 'DEUX' },
                ].map(opt => (
                <button key={opt.key} onClick={() => changeMode(opt.key)}
                  className={`px-2 py-1.5 text-[10px] sm:text-xs font-bold tracking-wider cursor-pointer transition-all ${
                    mode === opt.key ? 'bg-emerald-600/30 text-emerald-300' : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                  style={{ borderRight: '1px solid rgba(255,255,255,0.05)' }}
                >{opt.label}</button>
              ))}
            </div>
            <div className="flex rounded-lg overflow-hidden border border-white/10">
              {[
                { key: 'first', label: '1er' },
                { key: 'second', label: '2ème' },
                { key: 'both', label: 'DEUX' },
              ].map(invOpt => (
                <button key={invOpt.key} onClick={() => setInvMode(invOpt.key)}
                  className={`px-2 py-1.5 text-[10px] sm:text-xs font-bold tracking-wider cursor-pointer transition-all ${
                    invMode === invOpt.key ? 'bg-emerald-600/30 text-emerald-300' : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                  style={{ borderRight: '1px solid rgba(255,255,255,0.05)' }}
                >{invOpt.label}</button>
              ))}
            </div>
            {autoState === 'idle' && (
              <button onClick={startAuto} className="px-2 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold border border-emerald-600/30 text-emerald-300 bg-emerald-600/20 hover:bg-emerald-600/30 transition-all">▶ Démarrer</button>
            )}
            {autoState === 'paused' && (
              <button onClick={startAuto} className="px-2 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold border border-amber-600/30 text-amber-300 bg-amber-600/20 hover:bg-amber-600/30 transition-all">▶ Reprendre</button>
            )}
            {autoState === 'running' && (
              <button onClick={pauseAuto} className="px-2 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold border border-emerald-600/30 text-emerald-300 bg-emerald-600/20">⏸</button>
            )}
            {autoState !== 'idle' && (
              <button onClick={stopAuto} className="px-2 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold border border-red-600/30 text-red-300 bg-red-600/20">⏹</button>
            )}
            <button onClick={newChord} className="px-2 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold bg-white/5 border border-white/10 text-zinc-300 hover:text-white transition-colors">🔄 Nouveau</button>
            <button onClick={minMoveActive ? stopMinMove : startMinMove}
              className={`px-2 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold border transition-colors ${
                minMoveActive ? 'border-red-600/30 text-red-300 bg-red-600/20' : 'border-white/10 text-zinc-300 bg-white/5 hover:text-white'
              }`}>{minMoveActive ? '🛑 Quitter' : '📐 Dépl.'}</button>
            <button onClick={quizActive ? stopQuiz : startQuiz}
              className={`px-2 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold border transition-colors ${
                quizActive ? 'border-red-600/30 text-red-300 bg-red-600/20' : 'border-white/10 text-zinc-300 bg-white/5 hover:text-white'
              }`}>{quizActive ? '🛑 Quitter' : '🎧 Quiz'}</button>
            <button onClick={progressionActive ? stopProgression : startProgression}
              className={`px-2 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold border transition-colors ${
                progressionActive ? 'border-red-600/30 text-red-300 bg-red-600/20' : 'border-white/10 text-zinc-300 bg-white/5 hover:text-white'
              }`}>{progressionActive ? '🛑 Quitter' : '🎹 Prog.'}</button>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider hidden sm:inline">Speed</span>
              <div className="flex items-center gap-1 bg-white/5 rounded-lg px-2 py-1.5 border border-white/10">
                <motion.button onClick={() => setTempo(p => Math.max(3, p - 1))} className="p-0.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white" whileTap={{ scale: 0.9 }}><Minus className="w-3 h-3" /></motion.button>
                <span className="text-xs font-mono min-w-[40px] text-center text-emerald-400">{tempo}s</span>
                <motion.button onClick={() => setTempo(p => Math.min(15, p + 1))} className="p-0.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white" whileTap={{ scale: 0.9 }}><Plus className="w-3 h-3" /></motion.button>
              </div>
            </div>
            <div className="relative" ref={timerMenuRef}>
              <motion.button onClick={() => setShowTimerMenu(!showTimerMenu)}
                className={`px-2 py-1.5 rounded-lg border transition-colors text-[10px] sm:text-xs ${timerSeconds > 0 ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300' : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'}`}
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
                        className="w-16 bg-zinc-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white text-center focus:outline-none focus:border-emerald-500/50"
                        onChange={(e) => { const m = parseInt(e.target.value) || 0; setTimerSeconds(m * 60 + timerSeconds % 60); setTimeLeft(0); }} />
                      <span className="text-zinc-500 text-xs">min</span>
                      <input type="number" min="0" max="59" placeholder="sec"
                        className="w-16 bg-zinc-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white text-center focus:outline-none focus:border-emerald-500/50"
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
          </div>
        </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4 pb-8">
        {progressionActive && progressionData ? (
          <div className="text-center w-full max-w-[900px]">
            <div className="text-xs text-zinc-500 uppercase tracking-widest mb-2">
              {progressionComplete ? '🎉 Progression terminée !' : '🎹 Joue le renversement le plus proche'}
            </div>
            <div className="flex items-center justify-center gap-1 sm:gap-2 mb-3 flex-wrap">
              {progressionData.map((chord, idx) => (
                <div key={idx} className={`flex items-center gap-1 px-2 py-1 rounded-lg transition-all text-xs sm:text-sm ${
                  idx === progressionIndex && !progressionComplete ? 'ring-1 ring-emerald-500/50 bg-emerald-500/10' :
                  idx < progressionIndex || progressionComplete ? 'text-green-400' : 'text-zinc-600'
                }`}>
                  {idx < progressionIndex || progressionComplete ? '✅ ' : ''}
                  {chord.root}{chord.type === 'maj' ? '' : 'm'}
                  {idx < progressionData.length - 1 && <span className="text-zinc-700 ml-1">→</span>}
                </div>
              ))}
            </div>
            {progressionComplete ? (
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                <div className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-amber-200 to-yellow-400 text-transparent bg-clip-text mb-2">
                  🎉 Progression réussie !
                </div>
                <div className="flex gap-2 justify-center">
                  <button onClick={resetProgression} className="px-5 py-2 rounded-full text-sm font-semibold bg-emerald-600/20 text-emerald-300 border border-emerald-600/30 hover:bg-emerald-600/30 transition-all">
                    🔄 Recommencer
                  </button>
                  <button onClick={startProgression} className="px-5 py-2 rounded-full text-sm font-semibold bg-violet-600/20 text-violet-300 border border-violet-600/30 hover:bg-violet-600/30 transition-all">
                    🎲 Nouvelle progression
                  </button>
                </div>
              </motion.div>
            ) : (
              <>
                {progressionIndex > 0 && !progressionDone ? (
                  <div className="flex items-center justify-center gap-3 sm:gap-5 mb-2 flex-wrap">
                    <div className="text-right">
                      <div className="text-[10px] text-zinc-600 mb-0.5">Précédent</div>
                      <div className="text-lg sm:text-xl font-bold text-blue-300">
                        {toFrenchName(progressionData[progressionIndex-1].root, progressionData[progressionIndex-1].type)}
                      </div>
                      <div className="flex gap-1 justify-center mt-1">
                        {progressionData[progressionIndex-1].notes.map(n => (
                          <span key={n} className="text-xs text-zinc-400 font-mono bg-white/5 px-2 py-1 rounded-md border border-white/10">{displayNote(n)}</span>
                        ))}
                      </div>
                      <div className="text-[10px] text-zinc-500 mt-0.5">{invNames[progressionData[progressionIndex-1].inversion - 1]}</div>
                    </div>
                    <span className="text-2xl sm:text-3xl font-bold text-zinc-600">→</span>
                    <div className="text-left">
                      <div className="text-[10px] text-zinc-600 mb-0.5">Trouve le meilleur renversement</div>
                      <div className="text-xl sm:text-2xl md:text-3xl font-bold bg-gradient-to-r from-emerald-200 to-green-400 text-transparent bg-clip-text">
                        {toFrenchName(progressionData[progressionIndex].root, progressionData[progressionIndex].type)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-2xl sm:text-3xl md:text-4xl font-bold bg-gradient-to-r from-emerald-200 to-green-400 text-transparent bg-clip-text">
                    {currentChord ? toFrenchName(progressionData[0].root, currentChord.type) : ''}
                  </div>
                )}
                <div className="mt-2 flex items-center justify-center gap-2">
                  {showNotes ? (
                    <>
                      <div className="flex gap-1.5 items-center">
                        {currentChord.notes.map(n => (
                          <span key={n} className="text-xs sm:text-sm text-zinc-400 font-mono bg-white/5 px-2 sm:px-3 py-1 rounded-md border border-white/10">{displayNote(n)}</span>
                        ))}
                      </div>
                      <button onClick={() => setShowNotes(false)} className="text-zinc-600 hover:text-white transition-colors text-xs p-1" title="Cacher les notes">🙈</button>
                    </>
                  ) : (
                    progressionIndex > 0 && !progressionDone ? null : (
                      <button onClick={() => setShowNotes(true)} className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition-colors">
                        👁️ Montrer l'accord
                      </button>
                    )
                  )}
                </div>
                {progFeedback && (
                  <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-xs text-yellow-400 mt-1">{progFeedback}</motion.p>
                )}
                {progWrongCount >= 2 && !showNotes && progressionIndex > 0 && !progressionDone && (
                  <button onClick={() => setShowNotes(true)} className="mt-1 px-3 py-1 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    💡 Voir le renversement optimal
                  </button>
                )}
                {!progressionComplete && !progressionDone && (
                  <button onClick={skipProgression} className="mt-2 px-4 py-1.5 rounded-full text-[11px] font-semibold bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition-colors">
                    Suivant →
                  </button>
                )}
                {progressionDone && !progressionComplete && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-green-400 mt-1">✅ {invNames[currentChord.inversion - 1]} — Joue l'accord suivant →</motion.p>
                )}
                {!progressionDone && progressionIndex === 0 && (
                  <p className="text-xs text-zinc-600 mt-2">Joue les notes sur le piano pour valider</p>
                )}
                {!progressionDone && progressionIndex > 0 && (
                  <p className="text-xs text-zinc-600 mt-2">Trouve le renversement qui crée le mouvement le plus doux</p>
                )}
              </>
            )}
          </div>
        ) : minMoveActive && minMoveData ? (
          <div className="text-center w-full max-w-[900px]">
            <div className="text-xs text-zinc-500 uppercase tracking-widest mb-2">
              {minMoveAnswered ? 'Résultat' : '📐 Quel est le renversement le plus proche ?'}
            </div>
            <div className="flex items-center justify-center gap-3 sm:gap-6 flex-wrap mb-2">
              <div className="text-right">
                <div className="text-xs text-zinc-600 mb-0.5">Source</div>
                <div className="text-xl sm:text-2xl font-bold text-blue-300">
                  {toFrenchName(minMoveData.sourceRoot, minMoveData.type)}
                </div>
                <div className="flex gap-1 justify-center mt-1">
                  {minMoveData.sourceNotes.map(n => (
                    <span key={n} className="text-xs text-zinc-400 font-mono bg-white/5 px-2 py-1 rounded-md border border-white/10">{displayNote(n)}</span>
                  ))}
                </div>
              </div>
              <span className="text-2xl sm:text-3xl font-bold text-zinc-600">→</span>
              <div className="text-left">
                <div className="text-xs text-zinc-600 mb-0.5">Cible</div>
                <div className={`text-xl sm:text-2xl font-bold transition-all duration-300 bg-gradient-to-r from-emerald-200 to-green-400 text-transparent bg-clip-text ${minMoveAnswered ? '' : 'blur-sm select-none'}`}>
                  {toFrenchName(minMoveData.targetRoot, minMoveData.type)}
                </div>
                {minMoveAnswered && (
                  <div className="flex gap-1 justify-center mt-1">
                    {(minMoveData.correctInv === 1 ? minMoveData.inv1Notes : minMoveData.inv2Notes).map(n => (
                      <span key={n} className="text-xs text-zinc-400 font-mono bg-white/5 px-2 py-1 rounded-md border border-white/10">{displayNote(n)}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {!minMoveAnswered ? (
              <div className="mt-3 flex gap-2 justify-center">
                {[
                  { val: 1, label: '🔄 1er renversement' },
                  { val: 2, label: '🔁 2ème renversement' },
                ].map(opt => (
                  <button key={opt.val} onClick={() => answerMinMove(opt.val)}
                    className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all hover:scale-105 bg-white/5 border border-white/10 text-zinc-300 hover:text-white"
                  >{opt.label}</button>
                ))}
              </div>
            ) : (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-2">
                <div className={`text-base sm:text-lg font-bold mb-2 ${minMoveCorrect ? 'text-green-400' : 'text-red-400'}`}>
                  {minMoveCorrect ? '✅ Correct !' : `❌ Le plus proche est le ${minMoveData.correctInv === 1 ? '1er' : '2ème'} renversement`}
                </div>
                <div className="flex justify-center gap-4 text-xs font-mono text-zinc-500">
                  <span>1er renv.: {minMoveData.dist1} demi-tons</span>
                  <span>2ème renv.: {minMoveData.dist2} demi-tons</span>
                </div>
                <button onClick={nextMinMove} className="mt-3 px-5 py-2 rounded-full text-sm font-semibold bg-emerald-600/20 text-emerald-300 border border-emerald-600/30 hover:bg-emerald-600/30 transition-all">
                  Suivant →
                </button>
              </motion.div>
            )}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={chordName}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center"
            >
              <div className="text-xs sm:text-sm text-zinc-500 uppercase tracking-widest mb-3">
                {quizActive && !quizAnswered ? '🎧 Devine le renversement' : quizActive && quizAnswered && quizCorrect !== null ? 'Résultat' : 'Trouve le renversement sur le piano'}
                {quizActive && !quizAnswered && (
                  <span className="ml-2 text-[10px] font-mono text-emerald-500">{quizScore.correct}/{quizScore.total}</span>
                )}
              </div>
              <span className={`text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold inline-block bg-gradient-to-r from-emerald-200 to-green-400 text-transparent bg-clip-text transition-all duration-300 ${
                quizActive && !quizAnswered ? 'blur-sm select-none' : ''
              }`}>
                {chordName}
              </span>
              {showNotes ? (
                <div className="flex items-center justify-center gap-2 mt-4">
                  <div className="flex gap-1.5 items-center">
                    {currentChord.notes.map(n => (
                      <span key={n} className="text-xs sm:text-sm text-zinc-400 font-mono bg-white/5 px-2 sm:px-3 py-1 rounded-md border border-white/10">{displayNote(n)}</span>
                    ))}
                  </div>
                  <button onClick={() => setShowNotes(false)} className="text-zinc-600 hover:text-white transition-colors text-xs p-1" title="Cacher les notes">🙈</button>
                </div>
              ) : (
                <div className="flex justify-center gap-3 mt-4">
                  <button onClick={() => setShowNotes(true)} className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition-colors">
                    👁️ Montrer l'accord
                  </button>
                </div>
              )}
              {quizActive && quizAnswered && quizCorrect !== null && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="mt-4">
                  <span className={`text-lg font-bold ${quizCorrect ? 'text-green-400' : 'text-red-400'}`}>
                    {quizCorrect ? '✅ Correct !' : `❌ Non, c'était ${invNames[currentChord.inversion - 1]}`}
                  </span>
                  <button onClick={nextQuizChord} className="ml-4 px-4 py-1.5 rounded-full text-xs font-semibold bg-emerald-600/20 text-emerald-300 border border-emerald-600/30 hover:bg-emerald-600/30 transition-all">
                    Suivant →
                  </button>
                </motion.div>
              )}
              {quizActive && !quizAnswered && (
                <div className="mt-6 flex gap-2 justify-center">
                  {[
                    { val: 0, label: '🎵 Fondamentale' },
                    { val: 1, label: '🔄 1er renv.' },
                    { val: 2, label: '🔁 2ème renv.' },
                  ].map(opt => (
                    <button key={opt.val} onClick={() => answerQuiz(opt.val)}
                      className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all hover:scale-105 bg-white/5 border border-white/10 text-zinc-300 hover:text-white"
                    >{opt.label}</button>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}

        <div className="w-full max-w-[1200px]">
          <Piano
            volume={volume} reverb={reverb} compression={compression} brightness={brightness} ambience={ambience} preset={preset}
            onVolumeChange={onVolumeChange} onReverbChange={onReverbChange} onCompressionChange={onCompressionChange}
            onBrightnessChange={onBrightnessChange} onAmbienceChange={onAmbienceChange} onPresetChange={onPresetChange}
            targetNotes={targetNotes} playNote={handlePlayNote} stopNote={handleStopNote} sustainActive={sustainActive} getVelocity={getVelocity}
          />
        </div>

        <div className="h-8 flex items-center justify-center gap-3">
          {progressionActive && progressionData && !progressionComplete && !progressionDone && (
            <span className="text-[10px] text-zinc-500 font-mono">{noteLive}</span>
          )}
          {!progressionActive && !minMoveActive && (
            <span className="text-[10px] font-mono text-emerald-600/70">{noteLive}</span>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};

export default RenversementMode;
