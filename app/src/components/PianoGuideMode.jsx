import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

const WHITE_NOTES = ['LA0','SI0','DO1','RE1','MI1','FA1','SOL1','LA1','SI1','DO2','RE2','MI2','FA2','SOL2','LA2','SI2','DO3','RE3','MI3','FA3','SOL3','LA3','SI3','DO4','RE4','MI4','FA4','SOL4','LA4','SI4','DO5','RE5','MI5','FA5','SOL5','LA5','SI5','DO6'];
const BLACK_AFTER = ['LA','DO','RE','FA','SOL'];
const BLACK_NOTES = ['LA#0','DO#1','RE#1','FA#1','SOL#1','LA#1','DO#2','RE#2','FA#2','SOL#2','LA#2','DO#3','RE#3','FA#3','SOL#3','LA#3','DO#4','RE#4','FA#4','SOL#4','LA#4','DO#5','RE#5','FA#5','SOL#5','LA#5'];

const ALL_NOTES = [];
for (let oct = 0; oct <= 6; oct++) {
  const notes = ['DO','DO#','RE','RE#','MI','FA','FA#','SOL','SOL#','LA','LA#','SI'];
  notes.forEach(n => {
    if (oct === 0 && (n === 'DO' || n === 'DO#' || n === 'RE' || n === 'RE#' || n === 'MI' || n === 'FA' || n === 'FA#' || n === 'SOL' || n === 'SOL#')) return;
    if (oct === 6 && n !== 'DO') return;
    ALL_NOTES.push(n + oct);
  });
}

const KEY_MAP = { 'a':'DO4','q':'DO4','z':'DO#4','w':'DO#4','s':'RE4','e':'RE#4','d':'MI4','f':'FA4','t':'FA#4','g':'SOL4','y':'SOL#4','h':'LA4','u':'LA#4','j':'SI4','k':'DO5' };

const SEM = {'DO':0,'DO#':1,'RE':2,'RE#':3,'MI':4,'FA':5,'FA#':6,'SOL':7,'SOL#':8,'LA':9,'LA#':10,'SI':11};
const INTERVAL_NAMES = [
  'Unisson', 'Seconde mineure (½ ton)', 'Seconde majeure (1 ton)', 'Tierce mineure (1 ton + ½)',
  'Tierce majeure (2 tons)', 'Quarte juste (2 tons + ½)', 'Triton (3 tons)', 'Quinte juste (3 tons + ½)',
  'Sixte mineure (4 tons)', 'Sixte majeure (4 tons + ½)', 'Septième mineure (5 tons)', 'Septième majeure (5 tons + ½)', 'Octave (6 tons)'
];

class PianoEngine {
  constructor() { this.ctx = null; this.mg = null; this.sp = false; this.an = new Map(); this.sn = new Set(); this.ri = null; }
  async init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') await this.ctx.resume(); return; }
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    await this.ctx.resume();
    this.mg = this.ctx.createGain(); this.mg.gain.value = 0.72; this.mg.connect(this.ctx.destination);
    this._buildReverb();
  }
  _buildReverb() {
    const ctx = this.ctx; const ro = ctx.createGain(); ro.gain.value = 0.20; ro.connect(ctx.destination);
    const ri = ctx.createGain(); ri.gain.value = 1; this.ri = ri;
    [0.027,0.065,0.105,0.160,0.225,0.310,0.420].forEach((t,i)=>{
      const d = ctx.createDelay(1); d.delayTime.value = t; const g = ctx.createGain(); g.gain.value = [0.5,0.36,0.25,0.17,0.11,0.07,0.04][i];
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = [3500,2800,2200,1700,1300,1000,750][i];
      ri.connect(d); d.connect(f); f.connect(g); g.connect(ro);
    });
  }
  _freq(note) {
    const m = note.match(/^([A-Z]+#?)(\d+)$/); if (!m) return 440; const s = SEM[m[1]]; if (s === undefined) return 440;
    return 440 * Math.pow(2, (s + (parseInt(m[2]) + 1) * 12 - 69) / 12);
  }
  playNote(note) {
    if (!this.ctx) return; const freq = this._freq(note); if (!freq || freq < 18 || freq > 9500) return;
    const ctx = this.ctx, now = ctx.currentTime;
    if (this.an.has(note)) { const old = this.an.get(note); try { old.env.gain.cancelScheduledValues(now); old.env.gain.exponentialRampToValueAtTime(0.0001, now + 0.04); old.oscs.forEach(o => { try { o.stop(now + 0.06) } catch (e) { } }) } catch (e) { } this.an.delete(note); }
    const isLow = freq < 180, isMid = freq >= 180 && freq < 900, vel = Math.max(0.06, 0.88 - (69 + 12 * Math.log2(freq / 440) - 21) * 0.0028);
    const atk = isLow ? 0.007 : 0.003, dec = isLow ? 1 : isMid ? 0.55 : 0.32, sl = Math.max(0.001, vel * (isLow ? 0.55 : 0.42)), rel = isLow ? 4 : isMid ? 2.6 : 1.5;
    const env = ctx.createGain(); env.gain.setValueAtTime(0.0001, now); env.gain.linearRampToValueAtTime(vel, now + atk); env.gain.exponentialRampToValueAtTime(Math.max(0.001, sl), now + dec); env.gain.exponentialRampToValueAtTime(0.0001, now + rel);
    const bf = ctx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = Math.min(freq * 2.8, 8000); bf.Q.value = 0.65;
    const hf = ctx.createBiquadFilter(); hf.type = 'highshelf'; hf.frequency.value = 3200; hf.gain.value = isLow ? -5 : isMid ? 0 : 4;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -22; comp.knee.value = 14; comp.ratio.value = 3.5; comp.attack.value = 0.002; comp.release.value = 0.28;
    env.connect(bf); bf.connect(hf); hf.connect(comp); comp.connect(this.mg); if (this.ri) env.connect(this.ri);
    const B = isLow ? 0.00005 : isMid ? 0.0001 : 0.00015;
    const partials = [{ n: 1, g: 1, t: 'sawtooth' }, { n: 2, g: 0.58, t: 'triangle' }, { n: 3, g: 0.3, t: 'sine' }, { n: 4, g: 0.16, t: 'sine' }, { n: 5, g: 0.09, t: 'sine' }, { n: 6, g: 0.055, t: 'sine' }, { n: 8, g: 0.028, t: 'sine' }, { n: 10, g: 0.014, t: 'sine' }];
    const oscs = [];
    partials.forEach(p => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = p.t; o.frequency.value = freq * p.n * Math.sqrt(1 + B * p.n * p.n); o.detune.value = (Math.random() - 0.5) * 4; const pg = vel * p.g; og.gain.setValueAtTime(pg, now); og.gain.exponentialRampToValueAtTime(Math.max(0.00001, pg * 0.008), now + rel / p.n); o.connect(og); og.connect(env); o.start(now); o.stop(now + rel + 0.15); oscs.push(o); });
    const impLen = Math.floor(ctx.sampleRate * 0.018), impBuf = ctx.createBuffer(1, impLen, ctx.sampleRate), impData = impBuf.getChannelData(0);
    for (let i = 0; i < impLen; i++) { const t = i / impLen; impData[i] = (Math.random() * 2 - 1) * (1 - t) * Math.exp(-t * 30); }
    const impSrc = ctx.createBufferSource(); impSrc.buffer = impBuf; const ig = ctx.createGain(); ig.gain.value = vel * 0.18; impSrc.connect(ig); ig.connect(env); impSrc.start(now);
    this.an.set(note, { env, oscs, end: now + rel });
  }
  releaseNote(note) { if (!this.ctx) return; if (this.sp) { this.sn.add(note); return; } this._apply(note); }
  _apply(note) { const node = this.an.get(note); if (!node) return; const now = this.ctx.currentTime; try { node.env.gain.cancelScheduledValues(now); node.env.gain.setValueAtTime(node.env.gain.value, now); node.env.gain.exponentialRampToValueAtTime(0.0001, now + 0.4); node.oscs.forEach(o => { try { o.stop(now + 0.45) } catch (e) { } }) } catch (e) { } this.an.delete(note); }
  setSustain(on) { this.sp = on; if (!on) { this.sn.forEach(n => this._apply(n)); this.sn.clear(); } }
}

const getIdx = note => ALL_NOTES.indexOf(note);

const PianoGuideMode = ({ onBack }) => {
  const [mode, setMode] = useState(null);
  const [selectedNote, setSelectedNote] = useState(null);
  const [pressedKeys, setPressedKeys] = useState(new Set());
  const [displayText, setDisplayText] = useState('Bienvenue sur le guide piano');
  const [showOctaves, setShowOctaves] = useState(false);
  const [showKeys, setShowKeys] = useState(false);
  const [sustainOn, setSustainOn] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [styleOn, setStyleOn] = useState(false);
  const [tempo] = useState(120);
  const pianoRef = useRef(new PianoEngine());
  const [keyWidth, setKeyWidth] = useState(0);
  const vpRef = useRef(null);
  const [highlightMap, setHighlightMap] = useState(new Map());
  const pressedRef = useRef(new Set());

  useEffect(() => {
    const upd = () => { if (vpRef.current) setKeyWidth(Math.floor((vpRef.current.clientWidth - 6) / WHITE_NOTES.length)); };
    upd(); window.addEventListener('resize', upd); return () => window.removeEventListener('resize', upd);
  }, []);

  const getKeyEl = note => document.querySelector(`[data-note="${note}"]`);

  const pressKey = useCallback((note) => {
    if (pressedRef.current.has(note)) return;
    pressedRef.current.add(note);
    setPressedKeys(prev => new Set(prev).add(note));
    pianoRef.current.init().then(() => pianoRef.current.playNote(note));
    if (!mode) setDisplayText(note);
  }, [mode]);

  const releaseKey = useCallback((note) => {
    if (!pressedRef.current.has(note)) return;
    pressedRef.current.delete(note);
    setPressedKeys(prev => { const n = new Set(prev); n.delete(note); return n; });
    pianoRef.current.releaseNote(note);
  }, []);

  useEffect(() => {
    const cleanup = () => { pressedRef.current.forEach(n => releaseKey(n)); };
    return cleanup;
  }, [releaseKey]);

  const handleKeyClick = useCallback((note) => {
    if (mode === 'intervals') {
      if (!selectedNote) {
        setSelectedNote(note);
        setHighlightMap(new Map([[note, 'interval-highlight']]));
        setDisplayText(`🎵 Note de référence : ${note}\n👉 Cliquez une autre note pour mesurer l'intervalle`);
      } else {
        const n1 = selectedNote, n2 = note;
        const i1 = getIdx(n1), i2 = getIdx(n2);
        if (i1 !== -1 && i2 !== -1) {
          const interval = Math.abs(i2 - i1);
          const name = interval <= 12 ? INTERVAL_NAMES[interval] : `${interval} demi-tons`;
          const tons = Math.floor(interval / 2);
          const demis = interval % 2;
          let exp = `📏 Distance : ${interval} demi-ton${interval > 1 ? 's' : ''}`;
          if (tons > 0 || demis > 0) {
            exp += `\n📐 Composition : ${tons > 0 ? `${tons} ton${tons > 1 ? 's' : ''}` : ''}${tons > 0 && demis > 0 ? ' + ' : ''}${demis > 0 ? `${demis} demi-ton` : ''}`;
          }
          if (interval > 1 && interval <= 6) {
            exp += '\n🔍 Chemin : ';
            const step = i1 < i2 ? 1 : -1;
            for (let i = i1; i !== i2 + step; i += step) exp += ALL_NOTES[i] + (i !== i2 ? ' → ' : '');
          }
          setDisplayText(`🎶 Intervalle ${n1} → ${n2}\n${name}\n${exp}`);
          setHighlightMap(new Map([[n1, 'interval-highlight'], [n2, 'interval-highlight']]));
        }
        setSelectedNote(null);
      }
    } else if (mode === 'tones') {
      const idx = getIdx(note);
      if (idx === -1) return;
      const toneNotes = [note];
      const exps = [];
      const ti = idx + 2;
      if (ti < ALL_NOTES.length) {
        toneNotes.push(ALL_NOTES[ti]);
        const hs = ALL_NOTES[idx + 1];
        exps.push(`📏 1 ton = 2 demi-tons`);
        exps.push(`🔍 Chemin : ${note} → ${hs} (½ ton) → ${ALL_NOTES[ti]} (1 ton)`);
        exps.push(`💡 Un ton saute une touche (blanche ou noire)`);
      } else exps.push(`⚠️ Pas de note suivante`);
      const hm = new Map(); toneNotes.forEach(n => hm.set(n, 'tone-highlight'));
      setHighlightMap(hm);
      setDisplayText(`🎼 Ton depuis ${note}\n${toneNotes.join(' → ')}\n${exps.join('\n')}`);
    } else if (mode === 'semitones') {
      const idx = getIdx(note);
      if (idx === -1) return;
      const sn = [note]; const exps = [];
      const si = idx + 1;
      if (si < ALL_NOTES.length) {
        sn.push(ALL_NOTES[si]);
        exps.push(`📏 Distance : 1 demi-ton`);
        exps.push(`🔍 ${note} → ${ALL_NOTES[si]} (touche suivante)`);
        exps.push(`💡 Le demi-ton est le plus petit intervalle`);
      } else exps.push(`⚠️ Pas de note suivante`);
      const hm = new Map(); sn.forEach(n => hm.set(n, 'semitone-highlight'));
      setHighlightMap(hm);
      setDisplayText(`🎵 Demi-ton depuis ${note}\n${sn.join(' → ')}\n${exps.join('\n')}`);
    } else {
      pressKey(note);
      setTimeout(() => releaseKey(note), 400);
    }
  }, [mode, selectedNote, pressKey, releaseKey]);

  const toggleSustain = () => {
    const next = !sustainOn;
    setSustainOn(next);
    pianoRef.current.setSustain(next);
  };

  const deactivateAll = () => {
    setMode(null);
    setSelectedNote(null);
    setHighlightMap(new Map());
    if (!pressedRef.current.size) setDisplayText('—');
  };

  const activateMode = (m) => {
    deactivateAll();
    if (mode !== m) {
      setMode(m);
      if (m === 'intervals') setDisplayText('🎵 Mode Intervalles activé\nCliquez une première note de référence');
      else if (m === 'tones') setDisplayText('🎼 Mode Tons activé\nCliquez une note pour voir le ton (2 demi-tons)');
      else if (m === 'semitones') setDisplayText('🎵 Mode Demi-tons activé\nCliquez une note pour voir le demi-ton suivant');
    }
  };

  const ww = keyWidth > 0 ? keyWidth : 32;

  const octaves = new Set();
  WHITE_NOTES.forEach(n => { const m = n.match(/\d+$/); if (m) octaves.add(parseInt(m[0])); });

  return (
    <div className="min-h-screen flex flex-col items-center" style={{ background: 'radial-gradient(ellipse at 50% 20%, #1a1a2e 0%, #0a0a0f 100%)', overflowX: 'hidden' }}>
      <div style={{ position: 'fixed', top: '-80px', left: '50%', transform: 'translateX(-50%)', width: '700px', height: '450px', background: 'radial-gradient(ellipse, rgba(255,220,100,0.07) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />

      <motion.nav initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        className="w-full z-10 flex items-center justify-between px-4 py-2.5"
        style={{ background: 'rgba(15,15,25,0.92)', backdropFilter: 'blur(16px)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <button onClick={onBack} className="flex items-center gap-1.5 text-[#888] hover:text-white transition-colors text-xs font-semibold">
          <ArrowLeft className="w-4 h-4" /> Retour
        </button>
        <span className="text-sm font-bold" style={{ color: '#b388ff' }}>🎹 TOUT SAVOIR SUR PIANO</span>
        <div className="w-16" />
      </motion.nav>

      <div className="w-full max-w-[950px] z-[1] p-3 mx-auto">

        <div style={{ perspective: '1000px' }}>
          <div className="rounded-[16px_16px_8px_8px] p-3 pb-3 relative mx-auto" style={{
            background: 'linear-gradient(160deg, #2d2d2d 0%, #1c1c1c 35%, #111 65%, #0d0d0d 100%)',
            transform: 'rotateX(2deg)', transformOrigin: 'bottom center',
            boxShadow: '0 0 0 1px rgba(255,255,255,0.07), 0 0 0 2px #000, 0 -1px 6px rgba(255,255,255,0.04) inset, 0 2px 0 #000, 8px 20px 60px rgba(0,0,0,0.95), -4px 8px 30px rgba(0,0,0,0.75)',
          }}>
            {/* Top bar: brand + LCD + controls compact */}
            <div className="flex items-center gap-2 mb-2">
              <div className="flex flex-col leading-tight">
                <div style={{ fontFamily: "'Arial Black', sans-serif", fontWeight: 900, fontSize: '0.75rem', letterSpacing: '1px', background: 'linear-gradient(180deg, #e5e5e5 0%, #888 55%, #aaa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>YAMAHA</div>
                <div style={{ fontSize: '0.4rem', color: '#4a4a4a', letterSpacing: '2px' }}>PSR-E453</div>
              </div>

              <div className="flex items-center gap-1 ml-2">
                <div className="w-[6px] h-[6px] rounded-full" style={{ background: voiceOn ? '#00e5a0' : '#1a2a22', boxShadow: voiceOn ? '0 0 4px #00e5a0' : 'inset 0 0 2px #000' }} />
                <span className="text-[0.35rem] text-[#555]">VOICE</span>
                <div className="w-[6px] h-[6px] rounded-full ml-1" style={{ background: styleOn ? '#00e5a0' : '#1a2a22', boxShadow: styleOn ? '0 0 4px #00e5a0' : 'inset 0 0 2px #000' }} />
                <span className="text-[0.35rem] text-[#555]">STYLE</span>
              </div>

              <div className="h-5 rounded px-2 py-0.5 flex items-center relative flex-1 max-w-[130px]" style={{ background: '#0c1c15', boxShadow: '0 0 0 1px #050f0a, 0 0 0 2px #1c1c1c, 2px 2px 5px rgba(0,0,0,0.9) inset' }}>
                <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.18) 2px, rgba(0,0,0,0.18) 3px)', pointerEvents: 'none' }} />
                <div className="flex justify-between w-full relative z-[3]">
                  <span className="text-[0.35rem] text-[#3a8060] tracking-wider font-mono">GRAND PNO</span>
                  <span className="text-[0.3rem] text-[#3aac7a] font-mono">001</span>
                </div>
              </div>

              <div className="flex gap-1 ml-auto">
                <div className="w-5 h-5 rounded-full relative" style={{ background: 'radial-gradient(circle at 35% 35%, #444, #111)', boxShadow: '3px 3px 6px rgba(0,0,0,0.9), -1px -1px 2px rgba(60,60,60,0.1)' }}>
                  <span style={{ position: 'absolute', top: '4px', left: '50%', width: '1.5px', height: '7px', background: 'linear-gradient(180deg, #bbb, #555)', transform: 'translateX(-50%) rotate(30deg)', borderRadius: '1px' }} />
                </div>
                <button onClick={toggleSustain} className={`px-1.5 py-0.5 rounded text-[0.35rem] font-bold cursor-pointer border-none transition-all`} style={{
                  background: sustainOn ? '#3a3a3a' : '#2e2e2e', color: sustainOn ? '#3aac7a' : '#6e6e6e',
                  boxShadow: sustainOn ? '0 0 6px rgba(58,172,122,0.45)' : '2px 2px 4px rgba(0,0,0,0.75) inset, 0 1px 0 rgba(255,255,255,0.04) inset'
                }}>SUSTAIN</button>
              </div>
            </div>

            {/* Learning mode buttons */}
            <div className="flex items-center gap-1 mb-1.5 flex-wrap">
              {[
                { label: '🎹 OCTAVES', onClick: () => { setShowOctaves(!showOctaves); deactivateAll(); }, active: showOctaves },
                { label: '🔤 TOUCHES', onClick: () => { setShowKeys(!showKeys); deactivateAll(); }, active: showKeys },
                { label: '↔️ INTERVALLES', onClick: () => activateMode('intervals'), active: mode === 'intervals' },
                { label: '🎼 TONS', onClick: () => activateMode('tones'), active: mode === 'tones' },
                { label: '🎵 DEMI-TONS', onClick: () => activateMode('semitones'), active: mode === 'semitones' },
              ].map((btn, i) => (
                <button key={i} onClick={btn.onClick} className={`px-2 py-1 rounded text-[0.45rem] font-bold cursor-pointer border-none transition-all whitespace-nowrap`}
                  style={{
                    background: btn.active ? 'linear-gradient(145deg, #4a4a4a, #2a2a2a)' : 'linear-gradient(145deg, #2a2a2a, #1a1a1a)',
                    color: btn.active ? '#e0e0e0' : '#7a7a7a',
                    boxShadow: btn.active ? '0 0 8px rgba(255,215,0,0.25)' : '2px 2px 4px rgba(0,0,0,0.75), 0 1px 0 rgba(255,255,255,0.04) inset'
                  }}
                >{btn.label}</button>
              ))}
            </div>

            {/* Keyboard */}
            <div className="rounded-[3px_3px_8px_8px] p-1.5 pb-1" style={{ background: 'linear-gradient(145deg, #0e0e0e, #080808)', boxShadow: '3px 3px 8px rgba(0,0,0,0.85) inset, 0 4px 12px rgba(0,0,0,0.85)' }}>
              <div className="relative h-[110px] overflow-hidden rounded-[2px_2px_6px_6px] flex items-center justify-center" ref={vpRef}>
                <div className={`relative h-full whitespace-nowrap text-[0] ${showOctaves ? 'show-octaves' : ''} shrink-0`} style={{ width: ww * WHITE_NOTES.length + 'px' }}>
                  {/* Octave zones */}
                  {Array.from(octaves).map(oct => {
                    const firstDO = WHITE_NOTES.findIndex(n => n === `DO${oct}`);
                    let lastSI = WHITE_NOTES.findIndex(n => n === `SI${oct}`);
                    if (lastSI === -1) {
                      if (oct === 0) lastSI = WHITE_NOTES.indexOf('SI0');
                      else if (oct === 6) lastSI = WHITE_NOTES.indexOf('DO6');
                    }
                    if (firstDO === -1 || lastSI === -1) return null;
                    const left = firstDO * ww;
                    const width = (lastSI - firstDO + 1) * ww;
                    return (
                      <div key={oct}>
                        <div style={{
                          position: 'absolute', top: 0, bottom: 0, pointerEvents: 'none', zIndex: 0,
                          borderRadius: '4px',
                          display: showOctaves ? 'block' : 'none',
                          left: left + 'px', width: width + 'px',
                          background: oct % 2 ? 'rgba(100,200,255,0.18)' : 'rgba(255,200,50,0.18)',
                          border: oct % 2 ? '2px solid rgba(100,200,255,0.5)' : '2px solid rgba(255,200,50,0.5)'
                        }} />
                        {showOctaves && (
                          <div style={{
                            position: 'absolute', top: '8px', left: `calc(${left}px + ${width / 2}px)`,
                            transform: 'translateX(-50%)', fontSize: '11px', fontWeight: 'bold',
                            color: 'white', background: 'rgba(0,0,0,0.8)', padding: '3px 10px',
                            borderRadius: '12px', zIndex: 5, whiteSpace: 'nowrap', letterSpacing: '1px',
                            pointerEvents: 'none'
                          }}>Octave {oct}</div>
                        )}
                      </div>
                    );
                  })}

                  {/* White keys */}
                  {WHITE_NOTES.map((note, idx) => {
                    const hmVal = highlightMap.get(note);
                    const isPressed = pressedKeys.has(note);
                    return (
                      <div key={note} data-note={note}
                        onMouseDown={() => handleKeyClick(note)}
                        onMouseEnter={(e) => { if (e.buttons > 0) handleKeyClick(note); }}
                        className={hmVal ? hmVal : ''}
                        style={{
                          display: 'inline-block', height: 'calc(100% - 5px)', verticalAlign: 'top',
                          position: 'relative', cursor: 'pointer', zIndex: 1,
                          borderRadius: '0 0 8px 8px', border: 'none', width: ww + 'px',
                          marginRight: '1px', userSelect: 'none',
                          background: isPressed
                            ? 'linear-gradient(180deg, #a0d8ef 0%, #88c8e4 38%, #70b8da 100%)'
                            : hmVal === 'interval-highlight' ? 'rgba(255,100,100,0.4)'
                            : hmVal === 'tone-highlight' ? 'rgba(100,255,100,0.4)'
                            : hmVal === 'semitone-highlight' ? 'rgba(100,100,255,0.4)'
                            : 'linear-gradient(180deg, #fafafa 0%, #f5f5f5 12%, #eeeeed 55%, #e5e5e4 82%, #d8d8d6 100%)',
                          boxShadow: isPressed
                            ? '1px 0 0 rgba(0,0,0,0.1), 0 4px 0 #4888b8, 0 6px 5px rgba(0,0,0,0.32), 0 0 22px rgba(100,180,224,0.45), 2px 2px 7px rgba(0,0,0,0.42) inset'
                            : hmVal
                            ? '0 0 15px rgba(255,100,100,0.6), 1px 0 0 rgba(0,0,0,0.13), -1px 0 0 rgba(255,255,255,0.42), 0 8px 0 #c0c0be, 0 10px 7px rgba(0,0,0,0.28)'
                            : '1px 0 0 rgba(0,0,0,0.13), -1px 0 0 rgba(255,255,255,0.42), 0 8px 0 #c0c0be, 0 10px 7px rgba(0,0,0,0.28), 1px 2px 0 rgba(255,255,255,0.72) inset, 0 -10px 14px rgba(0,0,0,0.055) inset',
                          transform: isPressed ? 'translateY(4px)' : 'none',
                          transition: 'box-shadow 0.08s, transform 0.08s, background 0.08s',
                        }}
                      >
                        {showKeys && (
                          <span style={{
                            position: 'absolute', bottom: '8px', left: '50%', transform: 'translateX(-50%)',
                            fontSize: '9px', fontWeight: 'bold', color: 'rgba(0,0,0,0.85)',
                            background: 'rgba(255,255,255,0.9)', padding: '2px 6px', borderRadius: '10px',
                            zIndex: 6, whiteSpace: 'nowrap', border: '1px solid rgba(0,0,0,0.2)',
                            pointerEvents: 'none'
                          }}>{note}</span>
                        )}
                      </div>
                    );
                  })}

                  {/* Black keys */}
                  {(() => {
                    let bi = 0; const blacks = [];
                    for (let i = 0; i < WHITE_NOTES.length; i++) {
                      const base = WHITE_NOTES[i].replace(/[0-9]/g, '');
                      if (BLACK_AFTER.includes(base) && bi < BLACK_NOTES.length) {
                        blacks.push({ note: BLACK_NOTES[bi], idx: i });
                        bi++;
                      }
                    }
                    return blacks.map(({ note, idx }) => {
                      const hmVal = highlightMap.get(note);
                      const isPressed = pressedKeys.has(note);
                      const bw = Math.max(Math.floor(ww * 0.60), 10);
                      return (
                        <div key={note} data-note={note}
                          onMouseDown={(e) => { e.stopPropagation(); handleKeyClick(note); }}
                          onMouseEnter={(e) => { if (e.buttons > 0) handleKeyClick(note); }}
                          className={hmVal ? hmVal : ''}
                          style={{
                            position: 'absolute', top: 0, height: '67px', border: 'none', cursor: 'pointer',
                            zIndex: 2, borderRadius: '0 0 7px 7px', userSelect: 'none',
                            transform: isPressed ? 'translateX(-50%) translateY(5px)' : 'translateX(-50%)',
                            width: bw + 'px', left: ((idx + 1) * ww) + 'px',
                            background: isPressed
                              ? 'linear-gradient(155deg, #7060b0 0%, #503888 38%, #341e62 100%)'
                              : hmVal === 'interval-highlight' ? 'rgba(255,100,100,0.5)'
                              : hmVal === 'tone-highlight' ? 'rgba(100,255,100,0.5)'
                              : hmVal === 'semitone-highlight' ? 'rgba(100,100,255,0.5)'
                              : 'linear-gradient(155deg, #3a3a3a 0%, #252525 28%, #151515 62%, #0a0a0a 100%)',
                            boxShadow: isPressed
                              ? '2px 0 0 rgba(0,0,0,0.85), 0 5px 0 #1a0a3a, 0 7px 7px rgba(0,0,0,0.55), 0 0 28px rgba(100,60,165,0.55), 3px 3px 9px rgba(0,0,0,0.75) inset'
                              : hmVal
                              ? '0 0 15px rgba(255,100,100,0.6), 3px 0 0 rgba(0,0,0,0.85), 0 10px 0 #000, 0 13px 9px rgba(0,0,0,0.65)'
                              : '3px 0 0 rgba(0,0,0,0.85), -3px 0 0 rgba(255,255,255,0.07), 0 10px 0 #000, 0 13px 9px rgba(0,0,0,0.65), 1px 1px 0 rgba(255,255,255,0.11) inset, 0 -9px 12px rgba(0,0,0,0.65) inset',
                            transition: 'box-shadow 0.08s, transform 0.08s, background 0.08s',
                          }}
                        >
                          {showKeys && (
                            <span style={{
                              position: 'absolute', bottom: '6px', left: '50%', transform: 'translateX(-50%)',
                              fontSize: '8px', fontWeight: 'bold', color: '#111',
                              background: 'rgba(255,255,220,0.95)', padding: '1px 4px', borderRadius: '10px',
                              zIndex: 6, whiteSpace: 'nowrap', border: '1px solid rgba(0,0,0,0.3)',
                              pointerEvents: 'none'
                            }}>{note}</span>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Display info panel */}
        <div className="mt-3 rounded-xl p-3" style={{ background: 'rgba(12,10,28,0.75)', backdropFilter: 'blur(28px)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="text-center text-xs leading-relaxed" style={{
            color: '#5dcea0', fontFamily: 'monospace',
            letterSpacing: '1px', textShadow: '0 0 9px rgba(93,206,160,0.5)',
            whiteSpace: 'pre-line', minHeight: '1.5em',
          }}>{displayText}</div>
        </div>
        <div className="text-[0.45rem] text-[#444] text-center mt-1.5 tracking-wider">
          Clavier : A→J = DO4→SI4 · Z=RÉ#4 E=DO#4 T=FA#4 Y=SOL#4 U=LA#4 · [Espace] = Sustain
        </div>
      </div>
    </div>
  );
};

export default PianoGuideMode;
