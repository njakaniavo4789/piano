import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

const WHITE_NOTES = ['DO2','RE2','MI2','FA2','SOL2','LA2','SI2','DO3','RE3','MI3','FA3','SOL3','LA3','SI3','DO4','RE4','MI4','FA4','SOL4','LA4','SI4','DO5','RE5','MI5','FA5','SOL5','LA5','SI5','DO6','RE6','MI6','FA6','SOL6','LA6','SI6','DO7'];
const BLACK_NOTES = ['DO#2','RE#2','FA#2','SOL#2','LA#2','DO#3','RE#3','FA#3','SOL#3','LA#3','DO#4','RE#4','FA#4','SOL#4','LA#4','DO#5','RE#5','FA#5','SOL#5','LA#5','DO#6','RE#6','FA#6','SOL#6','LA#6'];
const LEFT_HAND = ['DO3','RE3','MI3','FA3','SOL3','LA3','SI3'];
const RIGHT_HAND = ['DO4','RE4','MI4','FA4','SOL4','LA4','SI4'];

const NOTE_FREQ = (note) => {
  const map = { 'DO':0,'DO#':1,'RE':2,'RE#':3,'MI':4,'FA':5,'FA#':6,'SOL':7,'SOL#':8,'LA':9,'LA#':10,'SI':11 };
  const m = note.match(/^([A-Z]+#?)(\d+)$/);
  if (!m) return 440;
  return 440 * Math.pow(2, ((map[m[1]] + (parseInt(m[2])+1)*12) - 69) / 12);
};

const KEY_MAP = { 'a':'DO3','z':'DO#3','s':'RE3','e':'RE#3','d':'MI3','f':'FA3','t':'FA#3','g':'SOL3','y':'SOL#3','h':'LA3','u':'LA#3','j':'SI3','k':'DO4','l':'DO#4',';':'RE4','m':'MI4',',':'FA4','.':'FA#4','/':'SOL4' };

const STYLE_MODES = { 'staccato-left': 'Staccato G · Legato D', 'legato-left': 'Legato G · Staccato D' };
const INTENSITE_MODES = { 'fort-left': 'Fort G · Doucement D', 'doux-left': 'Doucement G · Fort D' };
const RYTHME_MODES = { 'quatre-un': '4 notes D · 1 note G', 'deux-un': '2 notes D · 1 note G' };

const ExoIndependanceMode = ({ onBack }) => {
  const [audioCtx, setAudioCtx] = useState(null);
  const [pressedKeys, setPressedKeys] = useState(new Set());
  const [sMode, setSMode] = useState('staccato-left');
  const [iMode, setIMode] = useState('fort-left');
  const [rMode, setRMode] = useState('quatre-un');
  const [bpm, setBpm] = useState(90);
  const [sRunning, setSRunning] = useState(false);
  const [iRunning, setIRunning] = useState(false);
  const [rRunning, setRRunning] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState(5);
  const [timerSeconds, setTimerSeconds] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [showOctaves, setShowOctaves] = useState(false);
  const [sustain, setSustain] = useState(false);
  const [noteDisplay, setNoteDisplay] = useState('');
  const [velocity, setVelocity] = useState(0);
  const stepRef = useRef(0);
  const sIntervalRef = useRef(null);
  const iIntervalRef = useRef(null);
  const rIntervalRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const masterGainRef = useRef(null);

  const initAudio = useCallback(async () => {
    if (!audioCtx) {
      const ctx = new AudioContext();
      const gain = ctx.createGain();
      gain.gain.value = 0.55;
      gain.connect(ctx.destination);
      setAudioCtx(ctx);
      masterGainRef.current = gain;
    }
    if (audioCtx?.state === 'suspended') await audioCtx.resume();
  }, [audioCtx]);

  const playNote = useCallback((note, dur = 0.5, vel = 0.7) => {
    if (!audioCtx || !masterGainRef.current) return;
    const f = NOTE_FREQ(note);
    const now = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    const vol = Math.max(0.05, Math.min(1, vel));
    g.gain.setValueAtTime(vol * 0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g);
    g.connect(masterGainRef.current);
    o.start(now);
    o.stop(now + dur + 0.05);
  }, [audioCtx]);

  const pressKey = useCallback((note, vel = 0.7) => {
    setPressedKeys(prev => new Set([...prev, note]));
    setVelocity(Math.round(vel * 100));
    initAudio().then(() => playNote(note, 0.4, vel));
    setNoteDisplay(note);
  }, [initAudio, playNote]);

  const releaseKey = useCallback((note) => {
    setPressedKeys(prev => {
      const next = new Set(prev);
      next.delete(note);
      return next;
    });
    setTimeout(() => {
      setPressedKeys(current => {
        if (current.size === 0) setNoteDisplay('');
        return current;
      });
    }, 400);
  }, []);

  const handleMouseDown = useCallback((e, note) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / rect.height;
    const vel = 1.0 - Math.max(0, Math.min(1, relY));
    pressKey(note, vel);
  }, [pressKey]);

  useEffect(() => {
    const handleGlobalMouseUp = () => setPressedKeys(new Set());
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === ' ') { e.preventDefault(); setSustain(s => !s); return; }
      const note = KEY_MAP[e.key.toLowerCase()];
      if (note && !pressedKeys.has(note)) pressKey(note, 0.6);
    };
    const handleKeyUp = (e) => {
      const note = KEY_MAP[e.key.toLowerCase()];
      if (note) releaseKey(note);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [pressedKeys, pressKey, releaseKey]);

  const playSStep = useCallback(() => {
    const ln = LEFT_HAND[stepRef.current % LEFT_HAND.length];
    const rn = RIGHT_HAND[stepRef.current % RIGHT_HAND.length];
    initAudio().then(() => {
      const isSL = sMode === 'staccato-left';
      const lDur = isSL ? 0.1 : 0.45;
      const rDur = isSL ? 0.45 : 0.1;
      const lDelay = isSL ? 70 : 380;
      const rDelay = isSL ? 380 : 70;
      playNote(ln, lDur, 0.7); pressKey(ln, 0.7); setTimeout(() => releaseKey(ln), lDelay);
      playNote(rn, rDur, 0.7); pressKey(rn, 0.7); setTimeout(() => releaseKey(rn), rDelay);
    });
    stepRef.current++;
  }, [sMode, initAudio, playNote, pressKey, releaseKey]);

  const playIStep = useCallback(() => {
    const ln = LEFT_HAND[stepRef.current % LEFT_HAND.length];
    const rn = RIGHT_HAND[stepRef.current % RIGHT_HAND.length];
    initAudio().then(() => {
      const isFL = iMode === 'fort-left';
      const lVel = isFL ? 0.9 : 0.15;
      const rVel = isFL ? 0.15 : 0.9;
      playNote(ln, 0.4, lVel); pressKey(ln, lVel); setTimeout(() => releaseKey(ln), 350);
      playNote(rn, 0.4, rVel); pressKey(rn, rVel); setTimeout(() => releaseKey(rn), 350);
    });
    stepRef.current++;
  }, [iMode, initAudio, playNote, pressKey, releaseKey]);

  const playRStep = useCallback(() => {
    const ln = LEFT_HAND[stepRef.current % LEFT_HAND.length];
    const rnBase = RIGHT_HAND[stepRef.current % RIGHT_HAND.length];
    const is4 = rMode === 'quatre-un';
    const count = is4 ? 4 : 2;
    const beatMs = 60000 / bpm;
    const gap = beatMs / count;
    const rnList = [];
    for (let j = 0; j < count; j++) {
      const idx = (stepRef.current * count + j) % RIGHT_HAND.length;
      rnList.push(RIGHT_HAND[idx]);
    }
    initAudio().then(() => {
      playNote(ln, 0.15, 0.8); pressKey(ln, 0.8);
      setTimeout(() => releaseKey(ln), gap - 50);
      rnList.forEach((rn, j) => {
        setTimeout(() => {
          playNote(rn, 0.12, 0.7); pressKey(rn, 0.7);
          setTimeout(() => releaseKey(rn), gap - 60);
        }, j * gap);
      });
    });
    stepRef.current++;
  }, [rMode, bpm, initAudio, playNote, pressKey, releaseKey]);

  const toggleS = () => {
    if (sRunning) { if (sIntervalRef.current) clearInterval(sIntervalRef.current); sIntervalRef.current = null; setSRunning(false); return; }
    stepRef.current = 0; playSStep();
    sIntervalRef.current = setInterval(playSStep, 60000 / bpm);
    setSRunning(true);
  };

  const toggleI = () => {
    if (iRunning) { if (iIntervalRef.current) clearInterval(iIntervalRef.current); iIntervalRef.current = null; setIRunning(false); return; }
    stepRef.current = 0; playIStep();
    iIntervalRef.current = setInterval(playIStep, 60000 / bpm);
    setIRunning(true);
  };

  const toggleR = () => {
    if (rRunning) { if (rIntervalRef.current) clearInterval(rIntervalRef.current); rIntervalRef.current = null; setRRunning(false); return; }
    stepRef.current = 0; playRStep();
    rIntervalRef.current = setInterval(playRStep, 60000 / bpm);
    setRRunning(true);
  };

  useEffect(() => {
    return () => {
      if (sIntervalRef.current) clearInterval(sIntervalRef.current);
      if (iIntervalRef.current) clearInterval(iIntervalRef.current);
      if (rIntervalRef.current) clearInterval(rIntervalRef.current);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (sRunning) {
      if (sIntervalRef.current) clearInterval(sIntervalRef.current);
      sIntervalRef.current = setInterval(playSStep, 60000 / bpm);
    }
  }, [bpm, sRunning, playSStep]);
  useEffect(() => {
    if (iRunning) {
      if (iIntervalRef.current) clearInterval(iIntervalRef.current);
      iIntervalRef.current = setInterval(playIStep, 60000 / bpm);
    }
  }, [bpm, iRunning, playIStep]);
  useEffect(() => {
    if (rRunning) {
      if (rIntervalRef.current) clearInterval(rIntervalRef.current);
      rIntervalRef.current = setInterval(playRStep, 60000 / bpm);
    }
  }, [bpm, rRunning, playRStep]);

  const toggleTimer = () => {
    if (timerRunning) {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null; setTimerRunning(false); return;
    }
    if (timerSeconds <= 0) return;
    setTimerRunning(true);
    timerIntervalRef.current = setInterval(() => {
      setTimerSeconds(prev => {
        if (prev <= 1) {
          clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; setTimerRunning(false);
          [sIntervalRef, iIntervalRef, rIntervalRef].forEach(ref => { if (ref.current) { clearInterval(ref.current); ref.current = null; } });
          setSRunning(false); setIRunning(false); setRRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const resetTimer = () => {
    if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; }
    setTimerRunning(false);
    setTimerSeconds(timerMinutes * 60);
  };

  const timerStr = `${Math.floor(timerSeconds / 60).toString().padStart(2, '0')}:${(timerSeconds % 60).toString().padStart(2, '0')}`;
  const ww = Math.max(12, Math.floor((window.innerWidth * 0.98 - 20) / WHITE_NOTES.length));

  const updateSMode = (key) => {
    setSMode(key);
    if (sRunning) { if (sIntervalRef.current) clearInterval(sIntervalRef.current); stepRef.current = 0; playSStep(); sIntervalRef.current = setInterval(playSStep, 60000 / bpm); }
  };
  const updateIMode = (key) => {
    setIMode(key);
    if (iRunning) { if (iIntervalRef.current) clearInterval(iIntervalRef.current); stepRef.current = 0; playIStep(); iIntervalRef.current = setInterval(playIStep, 60000 / bpm); }
  };
  const updateRMode = (key) => {
    setRMode(key);
    if (rRunning) { if (rIntervalRef.current) clearInterval(rIntervalRef.current); stepRef.current = 0; playRStep(); rIntervalRef.current = setInterval(playRStep, 60000 / bpm); }
  };
  const invertS = () => updateSMode(sMode === 'staccato-left' ? 'legato-left' : 'staccato-left');
  const invertI = () => updateIMode(iMode === 'fort-left' ? 'doux-left' : 'fort-left');

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white overflow-x-hidden">
      <div className="relative z-10 min-h-screen flex flex-col px-2 sm:px-4 py-2">
        <motion.button onClick={onBack} className="self-start flex items-center gap-2 text-zinc-400 hover:text-white transition-colors mb-1" whileHover={{ x: -3 }}>
          <ArrowLeft className="w-5 h-5" /><span className="text-sm">Back</span>
        </motion.button>

        {/* Three exercise panels */}
        <div className="w-full max-w-[1050px] mx-auto grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2">
          {/* Style de jeu */}
          <div className="bg-zinc-800/60 rounded-xl p-2.5 border border-zinc-700/50">
            <div className="text-[9px] font-bold uppercase tracking-widest text-cyan-400 mb-1">Style de jeu</div>
            <div className="flex flex-wrap items-center gap-1">
              {Object.entries(STYLE_MODES).map(([key, label]) => (
                <button key={key} onClick={() => updateSMode(key)}
                  className={`px-2 py-0.5 rounded-full text-[8px] font-semibold transition-all ${sMode === key ? 'bg-cyan-600/30 text-cyan-300 border border-cyan-500/30' : 'bg-zinc-700/50 text-zinc-400 border border-transparent hover:border-zinc-500'}`}
                >{label}</button>
              ))}
              <button onClick={invertS} className="px-1.5 py-0.5 text-[7px] bg-zinc-700 text-zinc-400 rounded hover:text-white">🔄</button>
              <button onClick={toggleS}
                className={`px-2 py-0.5 rounded text-[8px] font-semibold transition-all ${sRunning ? 'bg-red-500/20 text-red-300 border border-red-500/30' : 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30'}`}
              >{sRunning ? '⏹' : '▶'}</button>
              <span className="px-1.5 py-0.5 rounded-full text-[7px] font-bold bg-red-600/30 text-red-300">G: {sMode === 'staccato-left' ? 'Staccato' : 'Legato'}</span>
              <span className="px-1.5 py-0.5 rounded-full text-[7px] font-bold bg-blue-600/30 text-blue-300">D: {sMode === 'staccato-left' ? 'Legato' : 'Staccato'}</span>
            </div>
          </div>

          {/* Intensité */}
          <div className="bg-zinc-800/60 rounded-xl p-2.5 border border-zinc-700/50">
            <div className="text-[9px] font-bold uppercase tracking-widest text-cyan-400 mb-1">Intensité</div>
            <div className="flex flex-wrap items-center gap-1">
              {Object.entries(INTENSITE_MODES).map(([key, label]) => (
                <button key={key} onClick={() => updateIMode(key)}
                  className={`px-2 py-0.5 rounded-full text-[8px] font-semibold transition-all ${iMode === key ? 'bg-cyan-600/30 text-cyan-300 border border-cyan-500/30' : 'bg-zinc-700/50 text-zinc-400 border border-transparent hover:border-zinc-500'}`}
                >{label}</button>
              ))}
              <button onClick={invertI} className="px-1.5 py-0.5 text-[7px] bg-zinc-700 text-zinc-400 rounded hover:text-white">🔄</button>
              <button onClick={toggleI}
                className={`px-2 py-0.5 rounded text-[8px] font-semibold transition-all ${iRunning ? 'bg-red-500/20 text-red-300 border border-red-500/30' : 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30'}`}
              >{iRunning ? '⏹' : '▶'}</button>
              <span className="px-1.5 py-0.5 rounded-full text-[7px] font-bold bg-red-600/30 text-red-300">G: {iMode === 'fort-left' ? 'Fort' : 'Doucement'}</span>
              <span className="px-1.5 py-0.5 rounded-full text-[7px] font-bold bg-blue-600/30 text-blue-300">D: {iMode === 'fort-left' ? 'Doucement' : 'Fort'}</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-[7px] text-zinc-500">Force</span>
              <div className="flex-1 h-1.5 bg-zinc-900 rounded-full overflow-hidden border border-zinc-700">
                <motion.div className="h-full rounded-full bg-gradient-to-r from-green-400 via-amber-400 to-red-500" animate={{ width: `${velocity}%` }} transition={{ duration: 0.1 }} />
              </div>
              <span className={`text-[8px] font-mono min-w-[24px] text-right ${velocity > 65 ? 'text-red-400' : velocity > 35 ? 'text-amber-400' : 'text-green-400'}`}>{velocity}%</span>
            </div>
          </div>

          {/* Rythme */}
          <div className="bg-zinc-800/60 rounded-xl p-2.5 border border-zinc-700/50">
            <div className="text-[9px] font-bold uppercase tracking-widest text-cyan-400 mb-1">Rythme</div>
            <div className="flex flex-wrap items-center gap-1">
              {Object.entries(RYTHME_MODES).map(([key, label]) => (
                <button key={key} onClick={() => updateRMode(key)}
                  className={`px-2 py-0.5 rounded-full text-[8px] font-semibold transition-all ${rMode === key ? 'bg-cyan-600/30 text-cyan-300 border border-cyan-500/30' : 'bg-zinc-700/50 text-zinc-400 border border-transparent hover:border-zinc-500'}`}
                >{label}</button>
              ))}
              <button onClick={toggleR}
                className={`px-2 py-0.5 rounded text-[8px] font-semibold transition-all ${rRunning ? 'bg-red-500/20 text-red-300 border border-red-500/30' : 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30'}`}
              >{rRunning ? '⏹' : '▶'}</button>
              <span className="px-1.5 py-0.5 rounded-full text-[7px] font-bold bg-red-600/30 text-red-300">G: 1 note</span>
              <span className="px-1.5 py-0.5 rounded-full text-[7px] font-bold bg-blue-600/30 text-blue-300">D: {rMode === 'quatre-un' ? '4 notes' : '2 notes'}</span>
            </div>
            <div className="mt-1 text-[7px] text-zinc-500 text-center">{rMode === 'quatre-un' ? '4 notes main droite pour 1 note main gauche' : '2 notes main droite pour 1 note main gauche'}</div>
          </div>
        </div>

        {/* BPM + Timer row */}
        <div className="w-full max-w-[1050px] mx-auto mb-2 flex items-center gap-2 justify-center">
          <div className="flex items-center gap-1 bg-zinc-800/40 rounded-lg px-3 py-1 border border-zinc-700/30">
            <span className="text-[8px] text-zinc-500">🐢</span>
            <input type="range" min="40" max="160" step="5" value={bpm} onChange={(e) => setBpm(parseInt(e.target.value))} className="w-24 h-1 accent-cyan-500" />
            <span className="text-[8px] text-zinc-500">🐇</span>
            <span className="text-[9px] font-mono text-cyan-400 min-w-[36px]">{bpm} BPM</span>
          </div>
          <div className="flex items-center gap-1 bg-zinc-800/40 rounded-lg px-3 py-1 border border-zinc-700/30">
            <span className="text-[8px]">⏱️</span>
            <input type="number" min="0" max="120" value={timerMinutes} onChange={(e) => { const v = parseInt(e.target.value) || 0; setTimerMinutes(v); if (!timerRunning) setTimerSeconds(v * 60); }} className="w-9 bg-zinc-900 text-white border border-zinc-600 rounded px-1 py-0.5 text-[8px] text-center" />
            <span className="text-[8px] text-zinc-500">min</span>
            <span className="font-mono text-[11px] text-emerald-400 min-w-[32px] text-center">{timerStr}</span>
            <button onClick={toggleTimer} className="px-1.5 py-0.5 text-[7px] bg-zinc-700 text-zinc-400 rounded hover:text-white">{timerRunning ? '⏸' : '▶'}</button>
            <button onClick={resetTimer} className="px-1.5 py-0.5 text-[7px] bg-zinc-700 text-zinc-400 rounded hover:text-white">↺</button>
          </div>
        </div>

        {/* Piano */}
        <div className="w-full max-w-[1050px] mx-auto" style={{ perspective: '1400px' }}>
          <div className="bg-gradient-to-b from-zinc-700 via-zinc-800 to-black rounded-xl shadow-2xl p-3 border border-white/10">
            <div className="flex items-center justify-between bg-zinc-800/80 rounded-lg px-3 py-2 mb-2 shadow-inner">
              <div>
                <div className="text-sm font-black tracking-widest bg-gradient-to-b from-zinc-300 to-zinc-500 text-transparent bg-clip-text">YAMAHA</div>
                <div className="text-[7px] text-zinc-600 tracking-widest">PSR-E453 · 61 TOUCHES</div>
              </div>
              <div className="flex gap-1">
                {['▲','▼','▶','⏸','⏹'].map(s => (
                  <button key={s} className="text-[8px] bg-zinc-700 text-zinc-400 rounded px-1.5 py-0.5 shadow-md active:scale-90">{s}</button>
                ))}
                <div className="w-4 h-4 rounded-full bg-gradient-to-br from-zinc-500 to-zinc-900 shadow-md" />
              </div>
              <div className="bg-emerald-950 rounded px-2 py-1 text-[8px] font-mono text-emerald-400 shadow-inner border border-zinc-800 flex gap-2">
                <span>GrandPno</span><span>001</span>
              </div>
            </div>

            <div className="flex gap-2 mb-2">
              <div className="w-[60px] h-6 bg-black rounded grid grid-cols-8 p-1 gap-px">
                {Array.from({length:32}).map((_,i) => <div key={i} className="w-px h-px bg-zinc-900 rounded-full" />)}
              </div>
              <div className="flex-1 bg-zinc-900/50 rounded flex items-center justify-center gap-1">
                <button className="text-[7px] bg-zinc-700 text-zinc-400 rounded px-1.5 py-0.5">MENU</button>
                <button className="text-[7px] bg-zinc-700 text-zinc-400 rounded px-1.5 py-0.5">EXIT</button>
                <button onClick={() => setSustain(s => !s)} className={`text-[7px] rounded px-1.5 py-0.5 ${sustain ? 'bg-zinc-500 text-white' : 'bg-zinc-700 text-zinc-400'}`}>SUSTAIN</button>
                <button onClick={() => setShowOctaves(s => !s)} className={`text-[7px] rounded px-1.5 py-0.5 ${showOctaves ? 'bg-zinc-500 text-white' : 'bg-zinc-700 text-zinc-400'}`}>🎹 OCTAVES</button>
              </div>
              <div className="w-[60px] h-6 bg-black rounded grid grid-cols-8 p-1 gap-px">
                {Array.from({length:32}).map((_,i) => <div key={i} className="w-px h-px bg-zinc-900 rounded-full" />)}
              </div>
            </div>

            <div className="bg-black/80 rounded p-1">
              <div className="h-[130px] overflow-hidden rounded-sm relative">
                <div className="flex h-full" style={{ width: ww * WHITE_NOTES.length }}>
                  {WHITE_NOTES.map((note) => {
                    const isLeft = LEFT_HAND.includes(note);
                    const isRight = RIGHT_HAND.includes(note);
                    const isPressed = pressedKeys.has(note);
                    let style = {};
                    if (isPressed) {
                      style = isLeft
                        ? { background: 'linear-gradient(180deg, #f08080 0%, #d05050 38%, #b03030 100%)', boxShadow: '1px 0 0 rgba(0,0,0,0.1), 0 2px 0 #803030, 0 0 18px rgba(255,100,100,0.7)', transform: 'translateY(3px)' }
                        : isRight
                        ? { background: 'linear-gradient(180deg, #8080f0 0%, #5050d0 38%, #3030b0 100%)', boxShadow: '1px 0 0 rgba(0,0,0,0.1), 0 2px 0 #303080, 0 0 18px rgba(100,100,255,0.7)', transform: 'translateY(3px)' }
                        : { background: 'linear-gradient(180deg, #e8e8e8 0%, #d0d0d0 38%, #b8b8b8 100%)', boxShadow: '1px 0 0 rgba(0,0,0,0.1), 0 2px 0 #999, 0 0 10px rgba(0,0,0,0.15)', transform: 'translateY(3px)' };
                    } else {
                      style = isLeft
                        ? { background: 'linear-gradient(180deg, #ffe0e0 0%, #ffcccc 12%, #f0b8b8 55%, #e8a8a8 82%, #d89898 100%)', boxShadow: '1px 0 0 rgba(0,0,0,0.13), -1px 0 0 rgba(255,200,200,0.5), 0 5px 0 #b89090, 0 7px 5px rgba(0,0,0,0.28)' }
                        : isRight
                        ? { background: 'linear-gradient(180deg, #e0e0ff 0%, #ccccff 12%, #b8b8f0 55%, #a8a8e8 82%, #9898d8 100%)', boxShadow: '1px 0 0 rgba(0,0,0,0.13), -1px 0 0 rgba(200,200,255,0.5), 0 5px 0 #8080b0, 0 7px 5px rgba(0,0,0,0.28)' }
                        : { background: 'linear-gradient(180deg, #ffffff 0%, #f8f8f8 12%, #f0f0ee 55%, #e8e8e6 82%, #ddd 100%)', boxShadow: '1px 0 0 rgba(0,0,0,0.13), -1px 0 0 rgba(255,255,255,0.42), 0 5px 0 #c0c0be, 0 7px 5px rgba(0,0,0,0.28)' };
                    }
                    return (
                      <div key={note} className="relative cursor-pointer select-none flex-shrink-0" style={{ width: ww, height: '100%' }}>
                        <div onMouseDown={(e) => handleMouseDown(e, note)} className="rounded-b transition-all duration-75" style={{ height: 'calc(100% - 3px)', ...style }} />
                        {note.startsWith('DO') && (
                          <span className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[5px] px-0.5 rounded-full bg-amber-400/80 text-black z-10 ${showOctaves ? '' : 'hidden'}`}>{note}</span>
                        )}
                      </div>
                    );
                  })}
                  {(() => {
                    let bi = 0;
                    return WHITE_NOTES.map((note, i) => {
                      const base = note.replace(/[0-9]/g, '');
                      if (!['DO','RE','FA','SOL','LA'].includes(base) || bi >= BLACK_NOTES.length) return null;
                      const bk = BLACK_NOTES[bi++];
                      const isPressed = pressedKeys.has(bk);
                      return (
                        <div key={bk} onMouseDown={(e) => handleMouseDown(e, bk)}
                          className={`absolute top-0 h-[78px] rounded-b cursor-pointer z-10 transition-all duration-75 ${isPressed ? 'bg-gradient-to-b from-purple-400 to-purple-700 translate-y-[3px]' : 'bg-gradient-to-b from-zinc-600 to-black'}`}
                          style={{ width: Math.max(ww * 0.5, 9), left: ((i + 1) * ww) - Math.max(ww * 0.5, 9) / 2 }} />
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center mt-1 text-[10px] font-mono text-emerald-500 min-h-4">{noteDisplay || '—'}</div>
        {pressedKeys.size > 0 && (
          <div className="text-center text-[7px] text-zinc-500">{velocity}% vélocité</div>
        )}
        <div className="text-[8px] text-zinc-600 text-center mt-1">
          Clavier A→L = DO3→DO5 | Espace Sustain | Cliquez haut = Fort, bas = Doux | <span className="text-red-400">🔴 G (DO3-SI3)</span> | <span className="text-blue-400">🔵 D (DO4-SI4)</span>
        </div>
      </div>
    </div>
  );
};

export default ExoIndependanceMode;
