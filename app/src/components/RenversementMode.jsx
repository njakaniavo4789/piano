import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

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

const randomRootOctave = () => {
  const roots = [0,2,4,5,7,9,11];
  const rootIdx = roots[Math.floor(Math.random()*roots.length)];
  return rootIdx + (Math.floor(Math.random()*2)+3+1)*12;
};

const generateNewChord = (mode) => {
  let type = mode;
  if (type === 'both') type = Math.random()<0.5 ? 'maj' : 'min';
  const rootSemi = randomRootOctave();
  const notesSemi = (type==='maj'?MAJOR_INTERVALS:MINOR_INTERVALS).map(i=>rootSemi+i);
  const inversion = Math.floor(Math.random()*2) + 1;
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

class PianoEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.activeNodes = new Map();
    this.sustainedNotes = new Set();
    this.sustainPedal = false;
  }
  async init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') await this.ctx.resume(); return; }
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    await this.ctx.resume();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.65;
    this.masterGain.connect(this.ctx.destination);
  }
  freq(note) {
    const semitones = {'DO':0,'DO#':1,'RE':2,'RE#':3,'MI':4,'FA':5,'FA#':6,'SOL':7,'SOL#':8,'LA':9,'LA#':10,'SI':11};
    const m = note.match(/^([A-Z]+#?)(\d+)$/);
    if (!m) return 440;
    const s = semitones[m[1]]; if (s === undefined) return 440;
    const oct = parseInt(m[2]);
    return 440 * Math.pow(2, (s + (oct + 1) * 12 - 69) / 12);
  }
  playNote(note) {
    if (!this.ctx) return;
    const freq = this.freq(note);
    if (!freq || freq < 18 || freq > 9500) return;
    const ctx = this.ctx, now = ctx.currentTime;
    if (this.activeNodes.has(note)) {
      const old = this.activeNodes.get(note);
      try { old.envelope.gain.cancelScheduledValues(now); old.envelope.gain.exponentialRampToValueAtTime(0.0001, now+0.04); old.oscs.forEach(o=>{try{o.stop(now+0.06)}catch(e){}}); } catch(e){}
      this.activeNodes.delete(note);
    }
    const velocity = 0.7;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.linearRampToValueAtTime(velocity, now+0.004);
    envelope.gain.exponentialRampToValueAtTime(0.25, now+0.4);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now+1.8);
    envelope.connect(this.masterGain);
    const oscs = [];
    [{n:1,g:1,type:'sawtooth'},{n:2,g:0.5,type:'triangle'},{n:3,g:0.25,type:'sine'},{n:4,g:0.12,type:'sine'}].forEach(p=>{
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = p.type; osc.frequency.value = freq * p.n;
      g.gain.value = velocity * p.g;
      osc.connect(g); g.connect(envelope);
      osc.start(now); osc.stop(now+2);
      oscs.push(osc);
    });
    this.activeNodes.set(note, {envelope, oscs});
  }
  releaseNote(note) {
    if (!this.ctx) return;
    if (this.sustainPedal) { this.sustainedNotes.add(note); return; }
    this._applyRelease(note);
  }
  _applyRelease(note) {
    const node = this.activeNodes.get(note);
    if (!node) return;
    const now = this.ctx.currentTime;
    try {
      node.envelope.gain.cancelScheduledValues(now);
      node.envelope.gain.setValueAtTime(node.envelope.gain.value, now);
      node.envelope.gain.exponentialRampToValueAtTime(0.0001, now+0.3);
      node.oscs.forEach(o=>{try{o.stop(now+0.35)}catch(e){}});
    } catch(e){}
    this.activeNodes.delete(note);
  }
  setSustain(on) {
    this.sustainPedal = on;
    if (!on) { this.sustainedNotes.forEach(n=>this._applyRelease(n)); this.sustainedNotes.clear(); }
  }
  releaseAll() {
    this.activeNodes.forEach((_, n) => this._applyRelease(n));
    this.sustainedNotes.clear();
  }
}

const KEY_MAP = {'a':'DO4','q':'DO4','z':'DO#4','w':'DO#4','s':'RE4','e':'RE#4','d':'MI4','f':'FA4','t':'FA#4','g':'SOL4','y':'SOL#4','h':'LA4','u':'LA#4','j':'SI4','k':'DO5'};

const RenversementMode = ({ onBack }) => {
  const [mode, setMode] = useState('maj');
  const [currentChord, setCurrentChord] = useState(() => generateNewChord('maj'));
  const [pressedKeys, setPressedKeys] = useState(new Set());
  const [sustainOn, setSustainOn] = useState(false);
  const [octavesVisible, setOctavesVisible] = useState(false);
  const [noteLive, setNoteLive] = useState('—');
  const [autoState, setAutoState] = useState('idle');
  const [tempo, setTempo] = useState(7);
  const [keyboardWidth, setKeyboardWidth] = useState(0);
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
  const pianoRef = useRef(new PianoEngine());
  const autoRef = useRef(null);
  const containerRef = useRef(null);
  const successTimerRef = useRef(null);
  const quizRevealRef = useRef(null);

  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        const vp = containerRef.current.querySelector('.keys-viewport');
        if (vp) setKeyboardWidth(vp.clientWidth);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  useEffect(() => {
    pianoRef.current.init();
    return () => {
      if (autoRef.current) clearInterval(autoRef.current);
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      pianoRef.current.releaseAll();
    };
  }, []);

  useEffect(() => {
    if (autoState === 'running') {
      autoRef.current = setInterval(() => setCurrentChord(generateNewChord(mode)), tempo * 1000);
    } else {
      if (autoRef.current) { clearInterval(autoRef.current); autoRef.current = null; }
    }
    return () => { if (autoRef.current) clearInterval(autoRef.current); };
  }, [autoState, tempo, mode]);

  const pressKey = useCallback((note) => {
    pianoRef.current.playNote(note);
    setPressedKeys(prev => new Set(prev).add(note));
    setNoteLive(note);
    checkChord(note);
  }, []);

  const releaseKey = useCallback((note) => {
    pianoRef.current.releaseNote(note);
    setPressedKeys(prev => { const n = new Set(prev); n.delete(note); return n; });
  }, []);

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
              setTimeout(() => pianoRef.current.playNote(n), i * 200);
            });
          }, 400);
        } else {
          setProgressionComplete(true);
          setProgressionDone(true);
          setShowNotes(true);
          setTimeout(() => {
            currentChord.notes.forEach((n, i) => {
              setTimeout(() => pianoRef.current.playNote(n), i * 200);
            });
          }, 200);
        }
      } else {
        successTimerRef.current = setTimeout(() => {
          setCurrentChord(generateNewChord(mode));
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
    if (currentChord.notes.length > 0 && pressedKeys.size > 0) {
      pressedKeys.forEach(k => pianoRef.current.releaseNote(k));
    }
    setPressedKeys(new Set());
    setCurrentChord(newChord);
  }, [currentChord, pressedKeys]);

  const newChord = useCallback(() => {
    handleChordChange(generateNewChord(mode));
  }, [mode, handleChordChange]);

  const startAuto = () => {
    pianoRef.current.init().then(() => {
      handleChordChange(generateNewChord(mode));
      setAutoState('running');
    });
  };

  const pauseAuto = () => setAutoState('paused');

  const stopAuto = () => {
    setAutoState('idle');
    handleChordChange(generateNewChord(mode));
  };

  const toggleSustain = () => {
    const newVal = !sustainOn;
    setSustainOn(newVal);
    pianoRef.current.setSustain(newVal);
  };

  const changeMode = (newMode) => {
    setMode(newMode);
    const chord = generateNewChord(newMode);
    handleChordChange(chord);
  };

  const startQuiz = async () => {
    await pianoRef.current.init();
    if (progressionActive) { stopProgression(); }
    setQuizActive(true);
    setQuizAnswered(false);
    setQuizCorrect(null);
    setShowNotes(false);
    const chord = generateNewChord(mode);
    handleChordChange(chord);
    setTimeout(() => {
      chord.notes.forEach((n, i) => {
        setTimeout(() => pianoRef.current.playNote(n), i * 200);
      });
    }, 300);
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
      setTimeout(() => {
        currentChord.notes.forEach((n, i) => {
          setTimeout(() => pianoRef.current.playNote(n), i * 200);
        });
      }, 200);
    }, 2000);
  };

  const nextQuizChord = () => {
    if (quizRevealRef.current) clearTimeout(quizRevealRef.current);
    setQuizAnswered(false);
    setQuizCorrect(null);
    setShowNotes(false);
    const chord = generateNewChord(mode);
    handleChordChange(chord);
    setTimeout(() => {
      chord.notes.forEach((n, i) => {
        setTimeout(() => pianoRef.current.playNote(n), i * 200);
      });
    }, 300);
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

  const playChordNotes = (notes) => {
    notes.forEach((n, i) => setTimeout(() => pianoRef.current.playNote(n), i * 200));
  };

  const startMinMove = async () => {
    await pianoRef.current.init();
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

  const startProgression = async () => {
    await pianoRef.current.init();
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
    setTimeout(() => {
      first.notes.forEach((n, i) => {
        setTimeout(() => pianoRef.current.playNote(n), i * 200);
      });
    }, 300);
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
    setTimeout(() => {
      first.notes.forEach((n, i) => {
        setTimeout(() => pianoRef.current.playNote(n), i * 200);
      });
    }, 300);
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
      setTimeout(() => {
        nextChord.notes.forEach((n, i) => {
          setTimeout(() => pianoRef.current.playNote(n), i * 200);
        });
      }, 400);
    } else {
      setProgressionComplete(true);
      setProgressionDone(true);
      setShowNotes(true);
      setTimeout(() => {
        currentChord.notes.forEach((n, i) => {
          setTimeout(() => pianoRef.current.playNote(n), i * 200);
        });
      }, 200);
    }
  };

  const ww = keyboardWidth > 0 ? Math.floor((keyboardWidth - 6) / WHITE_NOTES.length) : 32;

  const getKeyFromPoint = (x, y) => {
    const container = containerRef.current;
    if (!container) return null;
    const viewport = container.querySelector('.keys-viewport');
    if (!viewport) return null;
    const vpRect = viewport.getBoundingClientRect();
    const relX = x - vpRect.left;
    const relY = y - vpRect.top;
    const totalWidth = ww * WHITE_NOTES.length;
    const scale = totalWidth > 0 ? vpRect.width / totalWidth : 1;
    const scaledX = relX / scale;
    const scaledY = relY / scale;
    const blacks = container.querySelectorAll('.black-key');
    for (const k of blacks) {
      const left = parseFloat(k.style.left);
      const bw = parseFloat(k.style.width);
      if (scaledX >= left - bw/2 - 5 && scaledX <= left + bw/2 + 5 && scaledY >= 0 && scaledY <= 78) return k;
    }
    const whiteIdx = Math.floor(scaledX / ww);
    if (whiteIdx >= 0 && whiteIdx < WHITE_NOTES.length) {
      const el = container.querySelector(`.white-key[data-index="${whiteIdx}"]`);
      if (el) return el;
    }
    return null;
  };

  const invNames = ['1er RENVERSEMENT', '2nd RENVERSEMENT'];
  const rootName = currentChord ? semitoneToNote(currentChord.root).replace(/\d+/, '') : '';

  return (
    <div className="min-h-screen flex flex-col items-center" style={{ background: 'radial-gradient(ellipse at 50% 20%, #1a1a2e 0%, #0a0a0f 100%)' }}>
      <div style={{ position: 'fixed', top: '-80px', left: '50%', transform: 'translateX(-50%)', width: '700px', height: '450px', background: 'radial-gradient(ellipse, rgba(255,220,100,0.07) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />

      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full z-10 flex items-center justify-center gap-3 flex-wrap px-4 py-2.5"
        style={{ background: 'rgba(15,15,25,0.92)', backdropFilter: 'blur(16px)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}
      >
        <button onClick={onBack} className="flex items-center gap-1.5 text-[#888] hover:text-white transition-colors text-xs font-semibold">
          <ArrowLeft className="w-4 h-4" /> Retour
        </button>
        <span style={{ fontFamily: "'Arial Black', sans-serif", fontWeight: 900, fontSize: '0.85rem', letterSpacing: '1.5px', background: 'linear-gradient(180deg, #e5e5e5, #888)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginRight: '8px' }}>
          YAMAHA PSR-E453
        </span>
        <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
          {[
            { key: 'maj', label: 'MAJ' },
            { key: 'min', label: 'MIN' },
            { key: 'both', label: 'DEUX' },
          ].map(opt => (
            <button key={opt.key} onClick={() => changeMode(opt.key)}
              className="px-3 py-1.5 text-[0.65rem] font-bold tracking-wider cursor-pointer transition-all"
              style={{
                background: mode === opt.key ? '#3a6a8a' : 'rgba(255,255,255,0.03)',
                color: mode === opt.key ? 'white' : '#888',
                border: 'none',
                borderRight: '1px solid rgba(255,255,255,0.05)',
                boxShadow: mode === opt.key ? 'inset 0 0 12px rgba(58,160,200,0.15)' : 'none',
              }}
            >{opt.label}</button>
          ))}
        </div>
        {autoState === 'idle' && (
          <button onClick={startAuto} className="px-3.5 py-1.5 rounded-full text-xs font-bold border-none cursor-pointer transition-all hover:opacity-80" style={{ background: '#3a5060', color: '#e0e0e0', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
            ▶ DÉMARRER
          </button>
        )}
        {autoState === 'paused' && (
          <button onClick={startAuto} className="px-3.5 py-1.5 rounded-full text-xs font-bold border-none cursor-pointer transition-all hover:opacity-80" style={{ background: '#8a6a30', color: '#e0e0e0', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
            ▶ REPRENDRE
          </button>
        )}
        {autoState === 'running' && (
          <button onClick={pauseAuto} className="px-3.5 py-1.5 rounded-full text-xs font-bold border-none cursor-pointer transition-all hover:opacity-80" style={{ background: '#2a7a4a', color: '#e0e0e0', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
            ⏸ PAUSE
          </button>
        )}
        {autoState !== 'idle' && (
          <button onClick={stopAuto} className="px-3.5 py-1.5 rounded-full text-xs font-bold border-none cursor-pointer transition-all hover:opacity-80" style={{ background: '#8a3030', color: '#e0e0e0', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
            ⏹ STOP
          </button>
        )}
        <button onClick={newChord} className="px-3.5 py-1.5 rounded-full text-xs font-bold border-none cursor-pointer transition-all hover:opacity-80" style={{ background: '#3a5060', color: '#e0e0e0', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
          🔄 NOUVEAU
        </button>
        {minMoveActive ? (
          <button onClick={stopMinMove} className="px-3.5 py-1.5 rounded-full text-xs font-bold border-none cursor-pointer transition-all hover:opacity-80" style={{ background: '#8a3030', color: '#e0e0e0', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
            🛑 QUITTER DÉPL.
          </button>
        ) : (
          <button onClick={startMinMove} className="px-3.5 py-1.5 rounded-full text-xs font-bold border-none cursor-pointer transition-all hover:opacity-80" style={{ background: '#7a5a3a', color: '#e0e0e0', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
            📐 DÉPL. MINIMAL
          </button>
        )}
        {quizActive ? (
          <button onClick={stopQuiz} className="px-3.5 py-1.5 rounded-full text-xs font-bold border-none cursor-pointer transition-all hover:opacity-80" style={{ background: '#8a3030', color: '#e0e0e0', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
            🛑 QUITTER QUIZ
          </button>
        ) : (
          <button onClick={startQuiz} className="px-3.5 py-1.5 rounded-full text-xs font-bold border-none cursor-pointer transition-all hover:opacity-80" style={{ background: '#3a7a3a', color: '#e0e0e0', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
            🎧 QUIZ OREILLE
          </button>
        )}
        {progressionActive ? (
          <button onClick={stopProgression} className="px-3.5 py-1.5 rounded-full text-xs font-bold border-none cursor-pointer transition-all hover:opacity-80" style={{ background: '#8a3030', color: '#e0e0e0', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
            🛑 QUITTER PROG.
          </button>
        ) : (
          <button onClick={startProgression} className="px-3.5 py-1.5 rounded-full text-xs font-bold border-none cursor-pointer transition-all hover:opacity-80" style={{ background: '#5a3a7a', color: '#e0e0e0', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
            🎹 PROGRESSION
          </button>
        )}
        <div className="flex items-center gap-1.5 text-[#aaa] text-[0.68rem]">
          <span>⏱️</span>
          <input type="range" min="3" max="15" value={tempo} onChange={e => setTempo(parseInt(e.target.value))} style={{ width: '60px', accentColor: '#3aac7a' }} />
          <span id="tempoLabel">{tempo}s</span>
        </div>
      </motion.nav>

      <div className="flex w-full max-w-[1200px] flex-1 z-[1] p-4 gap-2.5">
        <div className="flex-1 flex flex-col items-center gap-3 min-w-0" ref={containerRef}>
          <div className="w-full max-w-[900px] rounded-xl p-4 px-6 flex items-center justify-center gap-4 flex-wrap" style={{ background: 'rgba(20,20,35,0.8)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 6px 18px rgba(0,0,0,0.5)' }}>
            {progressionActive && progressionData ? (
              <div className="text-center w-full">
                <span className="text-xs text-zinc-500 uppercase tracking-widest mb-2 block">
                  {progressionComplete ? '🎉 Progression terminée !' : '🎹 Joue le renversement le plus proche'}
                </span>
                <div className="flex items-center justify-center gap-1 sm:gap-2 mb-3 flex-wrap">
                  {progressionData.map((chord, idx) => (
                    <div key={idx} className={`flex items-center gap-1 px-2 py-1 rounded-lg transition-all text-xs sm:text-sm ${
                      idx === progressionIndex && !progressionComplete ? 'ring-1 ring-[#5dcea0] bg-[#1a2a1a]' :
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
                    <div className="text-2xl sm:text-3xl font-bold mb-2" style={{ background: 'linear-gradient(135deg, #f5c542, #f5a542)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                      🎉 Progression réussie !
                    </div>
                    <div className="flex gap-2 justify-center">
                      <button onClick={resetProgression} className="px-5 py-2 rounded-full text-sm font-bold cursor-pointer transition-all hover:opacity-80" style={{ background: '#3a6a8a', color: 'white', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
                        🔄 Recommencer
                      </button>
                      <button onClick={startProgression} className="px-5 py-2 rounded-full text-sm font-bold cursor-pointer transition-all hover:opacity-80" style={{ background: '#5a3a7a', color: 'white', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
                        🎲 Nouvelle progression
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <>
                    {progressionIndex > 0 && !progressionDone ? (
                      <div className="flex items-center justify-center gap-3 sm:gap-5 mb-2 flex-wrap">
                        <div className="text-right">
                          <span className="text-[10px] text-zinc-600 block mb-0.5">Précédent</span>
                          <span className="text-lg sm:text-xl font-bold" style={{ color: '#8ab4f8' }}>
                            {progressionData[progressionIndex-1].root}{progressionData[progressionIndex-1].type === 'maj' ? ' Maj' : ' Min'}
                          </span>
                          <div className="flex gap-1 justify-center mt-1">
                            {progressionData[progressionIndex-1].notes.map(n => (
                              <span key={n} className="text-[9px] font-mono" style={{ background: '#1a2a3a', color: '#8ab4f8', border: '1px solid #2a4a6a', borderRadius: '6px', padding: '1px 6px' }}>{n}</span>
                            ))}
                          </div>
                          <div className="text-[10px] text-zinc-500 mt-0.5">{invNames[progressionData[progressionIndex-1].inversion - 1]}</div>
                        </div>
                        <span className="text-2xl sm:text-3xl font-bold text-zinc-600">→</span>
                        <div className="text-left">
                          <span className="text-[10px] text-zinc-600 block mb-0.5">Trouve le meilleur renversement</span>
                          <span className={`text-xl sm:text-2xl md:text-3xl font-bold ${progressionDone ? '' : ''}`}
                            style={{ background: 'linear-gradient(135deg, #5dcea0, #3aac7a)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                            {progressionData[progressionIndex].root}{progressionData[progressionIndex].type === 'maj' ? ' Maj' : ' Min'}
                          </span>
                          {!showNotes && (
                            <div className="mt-1">
                              <button onClick={() => setShowNotes(true)} className="flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-semibold cursor-pointer transition-all hover:opacity-80 mx-auto" style={{ background: 'rgba(255,255,255,0.06)', color: '#aaa', border: '1px solid rgba(255,255,255,0.08)' }}>
                                👁️ Voir l'accord
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <span className={`text-2xl sm:text-3xl md:text-4xl font-bold`}
                        style={{
                          background: progressionDone ? 'linear-gradient(135deg, #4ade80, #22c55e)' : 'linear-gradient(135deg, #5dcea0, #3aac7a)',
                          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                        }}
                      >
                        {currentChord ? (progressionData[0].root + (currentChord.type === 'maj' ? ' Maj' : ' Min')) : ''}
                      </span>
                    )}
                    <div className="mt-2 flex items-center justify-center gap-2">
                      {showNotes ? (
                        <>
                          {currentChord && (
                            <span className="text-xs font-semibold tracking-wider" style={{ background: '#2a2a3a', color: '#ddd', border: '1px solid #5a5a7a', borderRadius: '999px', padding: '3px 12px' }}>
                              {invNames[currentChord.inversion - 1]}
                            </span>
                          )}
                          <div className="flex gap-1.5 items-center">
                            {currentChord.notes.map(n => (
                              <span key={n} className="text-[10px] sm:text-xs font-mono font-bold" style={{ background: '#1a2a1a', color: '#5dcea0', border: '1px solid #2a5a3a', borderRadius: '8px', padding: '2px 8px', textShadow: '0 0 5px rgba(93,206,160,0.5)' }}>
                                {n}
                              </span>
                            ))}
                          </div>
                          <button onClick={() => setShowNotes(false)} className="text-[#666] hover:text-white transition-colors text-xs p-1" title="Cacher les notes">🙈</button>
                        </>
                      ) : (
                        progressionIndex > 0 && !progressionDone ? null : (
                          <button onClick={() => setShowNotes(true)} className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all hover:opacity-80" style={{ background: 'rgba(255,255,255,0.06)', color: '#aaa', border: '1px solid rgba(255,255,255,0.08)' }}>
                            👁️ Montrer l'accord
                          </button>
                        )
                      )}
                    </div>
                    {progFeedback && (
                      <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-xs text-yellow-400 mt-1">{progFeedback}</motion.p>
                    )}
                    {progWrongCount >= 2 && !showNotes && progressionIndex > 0 && !progressionDone && (
                      <button onClick={() => setShowNotes(true)} className="mt-1 px-3 py-1 rounded-full text-[10px] font-semibold cursor-pointer transition-all hover:opacity-80" style={{ background: 'rgba(255,200,50,0.15)', color: '#f5c542', border: '1px solid rgba(255,200,50,0.2)' }}>
                        💡 Voir le renversement optimal
                      </button>
                    )}
                    {!progressionComplete && !progressionDone && (
                      <button onClick={skipProgression} className="mt-2 px-4 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-all hover:opacity-80" style={{ background: 'rgba(255,255,255,0.05)', color: '#888', border: '1px solid rgba(255,255,255,0.08)' }}>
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
              <div className="text-center w-full">
                <span className="text-xs text-zinc-500 uppercase tracking-widest mb-2 block">
                  {minMoveAnswered ? 'Résultat' : '📐 Quel est le renversement le plus proche ?'}
                </span>
                <div className="flex items-center justify-center gap-3 sm:gap-6 flex-wrap mb-2">
                  <div className="text-right">
                    <span className="text-xs text-zinc-600 block mb-0.5">Source</span>
                    <span className="text-xl sm:text-2xl font-bold" style={{ color: '#8ab4f8' }}>
                      {minMoveData.sourceRoot}{minMoveData.type === 'maj' ? ' Maj' : ' Min'}
                    </span>
                    <div className="flex gap-1 justify-center mt-1">
                      {minMoveData.sourceNotes.map(n => (
                        <span key={n} className="text-[9px] sm:text-[10px] font-mono" style={{ background: '#1a2a3a', color: '#8ab4f8', border: '1px solid #2a4a6a', borderRadius: '6px', padding: '1px 6px' }}>{n}</span>
                      ))}
                    </div>
                  </div>
                  <span className="text-2xl sm:text-3xl font-bold text-zinc-600">→</span>
                  <div className="text-left">
                    <span className="text-xs text-zinc-600 block mb-0.5">Cible</span>
                    <span className={`text-xl sm:text-2xl font-bold ${minMoveAnswered ? '' : 'blur-sm select-none'} transition-all duration-300`}
                      style={{ color: minMoveAnswered ? '#f5c542' : '#f5c542', filter: minMoveAnswered ? 'none' : 'blur(4px)' }}>
                      {minMoveData.targetRoot}{minMoveData.type === 'maj' ? ' Maj' : ' Min'}
                    </span>
                    {minMoveAnswered && (
                      <div className="flex gap-1 justify-center mt-1">
                        {(minMoveData.correctInv === 1 ? minMoveData.inv1Notes : minMoveData.inv2Notes).map(n => (
                          <span key={n} className="text-[9px] sm:text-[10px] font-mono" style={{ background: '#2a3a1a', color: '#5dcea0', border: '1px solid #2a5a3a', borderRadius: '6px', padding: '1px 6px' }}>{n}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                {!minMoveAnswered ? (
                  <div className="mt-3 flex gap-2 justify-center">
                    {[
                      { val: 1, label: '🔄 1er renversement' },
                      { val: 2, label: '🔁 2nd renversement' },
                    ].map(opt => (
                      <button key={opt.val} onClick={() => answerMinMove(opt.val)}
                        className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all hover:scale-105 hover:opacity-90"
                        style={{ background: 'rgba(255,255,255,0.06)', color: '#ccc', border: '1px solid rgba(255,255,255,0.08)' }}
                      >{opt.label}</button>
                    ))}
                  </div>
                ) : (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-2">
                    <div className={`text-base sm:text-lg font-bold mb-2 ${minMoveCorrect ? 'text-green-400' : 'text-red-400'}`}>
                      {minMoveCorrect ? '✅ Correct !' : `❌ Le plus proche est le ${minMoveData.correctInv === 1 ? '1er' : '2nd'} renversement`}
                    </div>
                    <div className="flex justify-center gap-4 text-xs font-mono text-zinc-500">
                      <span>1er renv.: {minMoveData.dist1} demi-tons</span>
                      <span>2nd renv.: {minMoveData.dist2} demi-tons</span>
                    </div>
                    <button onClick={nextMinMove} className="mt-3 px-5 py-2 rounded-full text-sm font-bold cursor-pointer transition-all hover:opacity-80" style={{ background: '#3a6a8a', color: 'white', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
                      Suivant →
                    </button>
                  </motion.div>
                )}
              </div>
            ) : (
              <div className="text-center">
                <span className="text-xs text-zinc-500 uppercase tracking-widest mb-2 block">
                  {quizActive ? (quizAnswered && quizCorrect !== null ? 'Résultat' : quizAnswered ? '🎧 Écoute...' : '🎧 Devine le renversement') : 'Trouve le renversement'}
                  {quizActive && !quizAnswered && (
                    <span className="ml-2 text-[10px] font-mono" style={{ color: '#3aac7a' }}>{quizScore.correct}/{quizScore.total}</span>
                  )}
                </span>
                <span className={`text-3xl sm:text-4xl md:text-5xl font-bold transition-all duration-300 ${quizActive && !quizAnswered ? 'blur-sm select-none' : ''}`}
                  style={{
                    background: quizAnswered && quizCorrect !== null
                      ? (quizCorrect ? 'linear-gradient(135deg, #4ade80, #22c55e)' : 'linear-gradient(135deg, #f87171, #ef4444)')
                      : 'linear-gradient(135deg, #5dcea0, #3aac7a)',
                    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                  }}
                >
                  {rootName}{currentChord.type === 'maj' ? ' Maj' : ' Min'}
                </span>
                {quizActive && quizAnswered && quizCorrect !== null && (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="mt-2">
                    <span className={`text-lg font-bold ${quizCorrect ? 'text-green-400' : 'text-red-400'}`}>
                      {quizCorrect ? '✅ Correct !' : `❌ Non, c'était ${invNames[currentChord.inversion - 1]}`}
                    </span>
                  </motion.div>
                )}
                <div className="mt-2 flex items-center justify-center gap-2">
                  {showNotes ? (
                    <>
                      <span className="text-xs font-semibold tracking-wider" style={{ background: '#2a2a3a', color: '#ddd', border: '1px solid #5a5a7a', borderRadius: '999px', padding: '3px 12px' }}>
                        {invNames[currentChord.inversion - 1]}
                      </span>
                      <div className="flex gap-1.5 items-center">
                        {currentChord.notes.map(n => (
                          <span key={n} className="text-[10px] sm:text-xs font-mono font-bold" style={{ background: '#1a2a1a', color: '#5dcea0', border: '1px solid #2a5a3a', borderRadius: '8px', padding: '2px 8px', textShadow: '0 0 5px rgba(93,206,160,0.5)' }}>
                            {n}
                          </span>
                        ))}
                      </div>
                      <button onClick={() => setShowNotes(false)} className="text-[#666] hover:text-white transition-colors text-xs p-1" title="Cacher les notes">
                        🙈
                      </button>
                    </>
                  ) : (
                    <button onClick={() => setShowNotes(true)} className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all hover:opacity-80" style={{ background: 'rgba(255,255,255,0.06)', color: '#aaa', border: '1px solid rgba(255,255,255,0.08)' }}>
                      👁️ Montrer l'accord
                    </button>
                  )}
                </div>
                {quizActive && quizAnswered && quizCorrect !== null && (
                  <button onClick={nextQuizChord} className="mt-3 px-5 py-2 rounded-full text-sm font-bold cursor-pointer transition-all hover:opacity-80" style={{ background: '#3a6a8a', color: 'white', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
                    Suivant →
                  </button>
                )}
                {quizActive && !quizAnswered && (
                  <div className="mt-3 flex gap-2 justify-center">
                    {[
                      { val: 0, label: '🎵 Fondamentale' },
                      { val: 1, label: '🔄 1er renv.' },
                      { val: 2, label: '🔁 2nd renv.' },
                    ].map(opt => (
                      <button key={opt.val} onClick={() => answerQuiz(opt.val)}
                        className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all hover:scale-105 hover:opacity-90"
                        style={{ background: 'rgba(255,255,255,0.06)', color: '#ccc', border: '1px solid rgba(255,255,255,0.08)' }}
                      >{opt.label}</button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {!minMoveActive && !progressionActive && (
              <span style={{ fontSize: '0.6rem', color: '#3aac7a', fontFamily: 'monospace', minHeight: '16px', opacity: noteLive !== '—' ? 1 : 0, transition: 'opacity 0.2s' }}>{noteLive}</span>
            )}
          </div>

          <div className="w-full max-w-[900px]" style={{ perspective: '1000px' }}>
            <div className="rounded-[20px_20px_10px_10px] p-4 pb-3.5 relative" style={{
              background: 'linear-gradient(160deg, #2d2d2d 0%, #1c1c1c 35%, #111 65%, #0d0d0d 100%)',
              transform: 'rotateX(2deg)', transformOrigin: 'bottom center',
              boxShadow: '0 0 0 1px rgba(255,255,255,0.06), 0 0 0 2px #000, 0 -1px 6px rgba(255,255,255,0.03) inset, 0 3px 0 #000, 10px 24px 70px rgba(0,0,0,0.9), -4px 10px 35px rgba(0,0,0,0.7), 0 50px 90px rgba(0,0,0,0.8)',
            }}>
              <div className="flex justify-between items-center h-[58px] mb-2.5 rounded-xl px-4" style={{ background: 'linear-gradient(145deg, #262626, #191919)', boxShadow: '0 4px 10px rgba(0,0,0,0.6) inset, 0 -1px 0 rgba(255,255,255,0.04) inset' }}>
                <div>
                  <div style={{ fontFamily: "'Arial Black', sans-serif", fontWeight: 900, fontSize: '1rem', letterSpacing: '2px', background: 'linear-gradient(180deg, #e5e5e5 0%, #888 55%, #aaa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>YAMAHA</div>
                  <div style={{ fontSize: '0.5rem', color: '#4a4a4a', letterSpacing: '2px' }}>PSR-E453</div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap justify-center flex-1 px-2.5">
                  <button className="btn" style={{ background: 'linear-gradient(145deg, #2e2e2e, #1c1c1c)', border: 'none', borderRadius: '5px', color: '#6e6e6e', fontSize: '0.46rem', padding: '4px 8px', cursor: 'pointer', boxShadow: '2px 2px 5px rgba(0,0,0,0.7), -1px -1px 2px rgba(60,60,60,0.1), 0 1px 0 rgba(255,255,255,0.03) inset' }}>▲</button>
                  <button className="btn" style={{ background: 'linear-gradient(145deg, #2e2e2e, #1c1c1c)', border: 'none', borderRadius: '5px', color: '#6e6e6e', fontSize: '0.46rem', padding: '4px 8px', cursor: 'pointer', boxShadow: '2px 2px 5px rgba(0,0,0,0.7), -1px -1px 2px rgba(60,60,60,0.1), 0 1px 0 rgba(255,255,255,0.03) inset' }}>▼</button>
                  <div style={{ width: '30px', height: '30px', background: 'radial-gradient(circle at 37% 37%, #444, #111)', borderRadius: '50%', position: 'relative', boxShadow: '5px 5px 10px rgba(0,0,0,0.9), -2px -2px 6px rgba(60,60,60,0.15)' }}>
                    <div style={{ position: 'absolute', top: '5px', left: '50%', width: '2px', height: '8px', background: 'linear-gradient(180deg, #bbb, #555)', transform: 'translateX(-50%) rotate(30deg)', borderRadius: '2px' }} />
                  </div>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <div className="w-[140px] h-[38px] rounded-[5px] p-1 px-2 relative overflow-hidden" style={{ background: '#0c1c15', boxShadow: '0 0 0 1px #050f0a, 0 0 0 2px #1c1c1c, 2px 2px 6px rgba(0,0,0,0.8) inset' }}>
                    <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.15) 3px, rgba(0,0,0,0.15) 4px)', pointerEvents: 'none', zIndex: 2 }} />
                    <div className="flex justify-between text-[0.4rem] text-[#3a8060] tracking-wider mb-0.5 font-mono relative z-[3]"><span>GRAND PIANO</span><span>♩=120</span></div>
                    <div className="flex justify-between items-center relative z-[3]">
                      <span style={{ fontFamily: "'Courier New', monospace", fontSize: '0.6rem', color: '#5dcea0', textShadow: '0 0 6px rgba(93,206,160,0.7)' }}>♪ GrandPno</span>
                      <span style={{ fontFamily: "'Courier New', monospace", fontSize: '0.55rem', color: '#3aac7a' }}>001</span>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.36rem', color: '#2e2e2e', letterSpacing: '1px' }}>LCD</div>
                </div>
              </div>

              <div className="flex gap-2 mb-2.5">
                <div className="w-[90px] h-10 rounded-lg p-1.5 grid grid-cols-10 grid-rows-3" style={{ background: 'linear-gradient(145deg, #181818, #0c0c0c)', boxShadow: '3px 3px 8px rgba(0,0,0,0.7) inset' }}>
                  {Array.from({ length: 30 }).map((_, i) => <div key={i} style={{ width: '2px', height: '2px', background: '#000', borderRadius: '50%', justifySelf: 'center', alignSelf: 'center' }} />)}
                </div>
                <div className="flex-1 flex items-center justify-center gap-2 rounded-lg px-2.5" style={{ background: 'linear-gradient(145deg, #212121, #151515)', boxShadow: '3px 3px 8px rgba(0,0,0,0.6) inset' }}>
                  <button onClick={toggleSustain} className={`btn text-[0.46rem] px-2 py-1 cursor-pointer transition-all ${sustainOn ? 'text-[#3aac7a]' : ''}`} style={{ background: 'linear-gradient(145deg, #2e2e2e, #1c1c1c)', border: 'none', borderRadius: '5px', color: sustainOn ? '#3aac7a' : '#6e6e6e', boxShadow: sustainOn ? '0 0 8px rgba(58,172,122,0.4)' : '2px 2px 5px rgba(0,0,0,0.7), -1px -1px 2px rgba(60,60,60,0.1)' }}>
                    SUSTAIN
                  </button>
                  <button onClick={() => setOctavesVisible(!octavesVisible)} className="btn text-[0.46rem] px-2 py-1 cursor-pointer" style={{ background: 'linear-gradient(145deg, #2e2e2e, #1c1c1c)', border: 'none', borderRadius: '5px', color: '#6e6e6e', boxShadow: '2px 2px 5px rgba(0,0,0,0.7), -1px -1px 2px rgba(60,60,60,0.1)' }}>
                    {octavesVisible ? '🎹 OCT. ON' : '🎹 OCTAVES'}
                  </button>
                </div>
                <div className="w-[90px] h-10 rounded-lg p-1.5 grid grid-cols-10 grid-rows-3" style={{ background: 'linear-gradient(145deg, #181818, #0c0c0c)', boxShadow: '3px 3px 8px rgba(0,0,0,0.7) inset' }}>
                  {Array.from({ length: 30 }).map((_, i) => <div key={i} style={{ width: '2px', height: '2px', background: '#000', borderRadius: '50%', justifySelf: 'center', alignSelf: 'center' }} />)}
                </div>
              </div>

              <div className="rounded-[4px_4px_12px_12px] p-2 pt-2 pb-1.5" style={{ background: 'linear-gradient(145deg, #0e0e0e, #080808)', boxShadow: '4px 4px 10px rgba(0,0,0,0.8) inset, 0 5px 15px rgba(0,0,0,0.8)' }}>
                <div className="relative h-[130px] overflow-hidden rounded-[2px_2px_8px_8px]">
                  <div className={`relative h-full whitespace-nowrap text-[0] ${octavesVisible ? 'show-octaves' : ''}`} style={{ width: ww * WHITE_NOTES.length + 'px' }}>
                    {WHITE_NOTES.map((note, idx) => (
                      <div key={note}
                        data-note={note}
                        data-index={idx}
                        onMouseDown={() => pressKey(note)}
                        onMouseEnter={(e) => { if (e.buttons > 0) pressKey(note); }}
                        onMouseUp={() => releaseKey(note)}
                        onMouseLeave={() => releaseKey(note)}
                        className="white-key"
                        style={{
                          display: 'inline-block', height: 'calc(100% - 4px)', verticalAlign: 'top',
                          position: 'relative', cursor: 'pointer', zIndex: 1,
                          borderRadius: '0 0 6px 6px', border: 'none', width: ww + 'px',
                          marginRight: '1px', userSelect: 'none',
                          background: pressedKeys.has(note) ? 'linear-gradient(180deg, #a0d8ef 0%, #88c8e4 38%, #70b8da 100%)' :
                            currentChord.notes.includes(note) ? 'linear-gradient(180deg, #ffe0a0 0%, #ffcc60 30%, #f0b830 70%, #d0a020 100%)' :
                            'linear-gradient(180deg, #fafafa 0%, #f0f0f0 15%, #e8e8e6 55%, #dededc 85%, #d0d0ce 100%)',
                          boxShadow: pressedKeys.has(note) ? '0 3px 0 #4888b8, 0 5px 4px rgba(0,0,0,0.3), 0 0 18px rgba(100,180,224,0.4)' :
                            currentChord.notes.includes(note) ? '0 0 14px rgba(255,200,50,0.5), 0 6px 0 #b89820' :
                            '1px 0 0 rgba(0,0,0,0.1), -1px 0 0 rgba(255,255,255,0.4), 0 6px 0 #b8b8b6, 0 8px 5px rgba(0,0,0,0.25)',
                          transform: pressedKeys.has(note) ? 'translateY(3px)' : 'none',
                          transition: 'background 0.05s, transform 0.05s, box-shadow 0.05s',
                        }}
                      >
                        {note.startsWith('DO') && <span style={{ position: 'absolute', bottom: '2px', left: '50%', transform: 'translateX(-50%)', fontSize: '7px', fontWeight: 'bold', color: 'rgba(0,0,0,0.6)', background: 'rgba(255,215,0,0.7)', padding: '0px 4px', borderRadius: '8px', pointerEvents: 'none', display: octavesVisible ? 'block' : 'none' }}>DO{note.replace('DO','')}</span>}
                        {currentChord.notes.includes(note) && (
                          <span style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: '9px', fontWeight: 'bold', color: '#fff', background: 'rgba(200,150,20,0.85)', padding: '2px 6px', borderRadius: '10px', pointerEvents: 'none', whiteSpace: 'nowrap', textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}>{note}</span>
                        )}
                      </div>
                    ))}
                    {(() => {
                      let bi = 0;
                      const blacks = [];
                      for (let i = 0; i < WHITE_NOTES.length; i++) {
                        const base = WHITE_NOTES[i].replace(/[0-9]/g, '');
                        if (BLACK_AFTER.includes(base) && bi < BLACK_NOTES.length) {
                          blacks.push({ note: BLACK_NOTES[bi], idx: i });
                          bi++;
                        }
                      }
                      return blacks.map(({ note, idx }) => (
                        <div key={note}
                          data-note={note}
                          onMouseDown={() => pressKey(note)}
                          onMouseEnter={(e) => { if (e.buttons > 0) pressKey(note); }}
                          onMouseUp={() => releaseKey(note)}
                          onMouseLeave={() => releaseKey(note)}
                          className="black-key"
                          style={{
                            position: 'absolute', top: 0, height: '78px', border: 'none', cursor: 'pointer',
                            zIndex: 2, borderRadius: '0 0 5px 5px', userSelect: 'none',
                            transform: pressedKeys.has(note) ? 'translateX(-50%) translateY(4px)' : 'translateX(-50%)',
                            width: Math.max(Math.floor(ww * 0.58), 9) + 'px',
                            left: ((idx + 1) * ww) + 'px',
                            background: pressedKeys.has(note) ? 'linear-gradient(155deg, #7060b0 0%, #503888 38%, #341e62 100%)' :
                              currentChord.notes.includes(note) ? 'linear-gradient(155deg, #c0a030 0%, #a08020 40%, #705010 80%, #403000 100%)' :
                              'linear-gradient(155deg, #3a3a3a 0%, #222 30%, #111 65%, #080808 100%)',
                            boxShadow: pressedKeys.has(note) ? '2px 0 0 rgba(0,0,0,0.8), 0 3px 0 #1a0a3a, 0 5px 5px rgba(0,0,0,0.5), 0 0 20px rgba(100,60,165,0.5)' :
                              currentChord.notes.includes(note) ? '0 0 16px rgba(255,200,50,0.6), 0 7px 0 #403000' :
                              '2px 0 0 rgba(0,0,0,0.8), 0 7px 0 #000, 0 10px 6px rgba(0,0,0,0.6)',
                            transition: 'background 0.05s, transform 0.05s, box-shadow 0.05s',
                          }}
                        >
                          {currentChord.notes.includes(note) && (
                            <span style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: '8px', fontWeight: 'bold', color: '#fff', background: 'rgba(180,130,20,0.9)', padding: '2px 6px', borderRadius: '10px', pointerEvents: 'none', whiteSpace: 'nowrap', textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}>{note}</span>
                          )}
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-between px-[60px] -mt-1">
              <div style={{ width: '40px', height: '10px', background: 'linear-gradient(145deg, #141414, #060606)', borderRadius: '0 0 7px 7px', boxShadow: '3px 5px 10px rgba(0,0,0,0.9)' }} />
              <div style={{ width: '40px', height: '10px', background: 'linear-gradient(145deg, #141414, #060606)', borderRadius: '0 0 7px 7px', boxShadow: '3px 5px 10px rgba(0,0,0,0.9)' }} />
            </div>
            <div style={{ width: '85%', height: '22px', margin: '12px auto 0', background: 'radial-gradient(ellipse, rgba(0,0,0,0.5) 0%, transparent 70%)', borderRadius: '50%' }} />
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-[100] px-5 py-1.5 flex items-center justify-center gap-3 flex-wrap text-[0.5rem]"
        style={{ background: 'rgba(15,15,25,0.85)', backdropFilter: 'blur(12px)', borderTop: '1px solid rgba(255,255,255,0.06)', color: '#444', letterSpacing: '0.4px' }}
      >
        <span>Note jouée :</span>
        <span style={{ fontSize: '0.6rem', color: '#3aac7a', fontFamily: 'monospace', minWidth: '50px', textAlign: 'center' }}>{noteLive}</span>
        <span style={{ marginLeft: '12px' }}>A→J = DO4→SI4 | E=DO#4 R=RÉ#4 T=FA#4 Y=SOL#4 U=LA#4 | Espace = Sustain</span>
      </div>

      <style>{`
        .btn:active { box-shadow: 2px 2px 4px rgba(0,0,0,0.8) inset !important; transform: scale(0.95) !important; }
        .white-key:active { transform: translateY(3px) !important; }
        .keys-viewport { overflow-x: auto; scrollbar-width: thin; scrollbar-color: #3aac7a transparent; }
        .keys-viewport::-webkit-scrollbar { height: 4px; }
        .keys-viewport::-webkit-scrollbar-track { background: transparent; }
        .keys-viewport::-webkit-scrollbar-thumb { background: #3aac7a; border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default RenversementMode;
