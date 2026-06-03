import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

const WHITE_NOTES = ['DO3','RE3','MI3','FA3','SOL3','LA3','SI3','DO4','RE4','MI4','FA4','SOL4','LA4','SI4','DO5'];
const BLACK_AFTER = ['DO','RE','FA','SOL','LA'];
const BLACK_NOTES = ['DO#3','RE#3','FA#3','SOL#3','LA#3','DO#4','RE#4','FA#4','SOL#4','LA#4'];
const NOTE_FREQS = {'C3':130.81,'C#3':138.59,'D3':146.83,'D#3':155.56,'E3':164.81,'F3':174.61,'F#3':185.00,'G3':196.00,'G#3':207.65,'A3':220.00,'A#3':233.08,'B3':246.94,'C4':261.63,'C#4':277.18,'D4':293.66,'D#4':311.13,'E4':329.63,'F4':349.23,'F#4':369.99,'G4':392.00,'G#4':415.30,'A4':440.00,'A#4':466.16,'B4':493.88,'C5':523.25,'C#5':554.37,'D5':587.33,'D#5':622.25,'E5':659.25,'F5':698.46,'F#5':739.99,'G5':783.99};

const NOTE_MAP = {
  'DO':'C','RE':'D','MI':'E','FA':'F','SOL':'G','LA':'A','SI':'B',
  'DO#':'C#','RE#':'D#','FA#':'F#','SOL#':'G#','LA#':'A#'
};

const EXERCISES = [
  { id:'pulse', title:'🎯 Pulsation Pure', desc:'Jouez exactement sur chaque temps', notes:['C4','C4','C4','C4'], rhythm:['♩','♩','♩','♩'] },
  { id:'subdivision', title:'➗ Subdivisions', desc:'2 notes par temps (croches)', notes:['C4','D4','E4','F4','G4','A4','B4','C5'], rhythm:['♪','♪','♪','♪','♪','♪','♪','♪'] },
  { id:'syncopation', title:'💫 Syncopes', desc:'Maîtrisez les contretemps', notes:['C4','E4','G4','C5','G4','E4','C4','G4'], rhythm:['♪','♩','♪','♩','♪','♩','♪','♩'] },
  { id:'polyrhythm', title:'🔮 Polyrythmie 3:2', desc:'3 notes main droite contre 2 main gauche', notes:['C4','E4','G4','C4','E4','G4'], rhythm:['♫','♫','♫','♫','♫','♫'] },
];

class RhythAudio {
  constructor() { this.ctx = null; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return true; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.mg = this.ctx.createGain(); this.mg.gain.value = 0.3; this.mg.connect(this.ctx.destination); return true; }
    catch(e) { return false; }
  }
  playNote(freq, dur) {
    if (!this.init()) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
    o.connect(g); g.connect(this.mg); o.frequency.value = freq; o.type = 'triangle';
    g.gain.setValueAtTime(0.3, now); g.gain.exponentialRampToValueAtTime(0.01, now + dur);
    o.start(now); o.stop(now + dur);
  }
  playTick(downbeat) {
    if (!this.init()) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
    o.connect(g); g.connect(this.mg); o.frequency.value = downbeat ? 880 : 440; o.type = 'square';
    g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    o.start(now); o.stop(now + 0.05);
  }
  freq(n) { return NOTE_FREQS[n] || 440; }
}

const toEng = (frNote) => {
  const m = frNote.match(/^([A-Z]+#?)(\d+)$/); if (!m) return frNote;
  return (NOTE_MAP[m[1]] || m[1]) + m[2];
};

const RythmeMode = ({ onBack }) => {
  const [exercise, setExercise] = useState(0);
  const [tempo, setTempo] = useState(80);
  const [playing, setPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [noteIndex, setNoteIndex] = useState(0);
  const [pressedKeys, setPressedKeys] = useState(new Set());
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState('');
  const [stats, setStats] = useState({ total:0, correct:0, streak:0, score:0 });
  const [demo, setDemo] = useState(false);
  const audioRef = useRef(new RhythAudio());
  const intervalRef = useRef(null);
  const lastBeatRef = useRef(0);
  const containerRef = useRef(null);
  const [keyboardWidth, setKeyboardWidth] = useState(0);

  useEffect(() => {
    const upd = () => { if (containerRef.current) { const vp = containerRef.current.querySelector('.keys-viewport'); if (vp) setKeyboardWidth(vp.clientWidth); } };
    upd(); window.addEventListener('resize', upd); return () => window.removeEventListener('resize', upd);
  }, []);

  useEffect(() => { return () => { if (intervalRef.current) clearInterval(intervalRef.current); }; }, []);

  const showFeedback = useCallback((msg, type) => {
    setFeedback(msg); setFeedbackType(type);
    setTimeout(() => { setFeedback(''); setFeedbackType(''); }, 2000);
  }, []);

  const updateStats = useCallback((upd) => { setStats(prev => { const n = {...prev, ...upd}; return n; }); }, []);

  const playBeat = useCallback((beat) => { audioRef.current.playTick(beat === 0); }, []);

  const startMetro = useCallback(() => {
    audioRef.current.init();
    if (audioRef.current.ctx?.state === 'suspended') audioRef.current.ctx.resume();
    setPlaying(true); setCurrentBeat(0); setNoteIndex(0);
    lastBeatRef.current = Date.now();
    playBeat(0);
    const int = (60 / tempo) * 1000;
    let b = 0;
    intervalRef.current = setInterval(() => {
      b = (b + 1) % 4; setCurrentBeat(b); lastBeatRef.current = Date.now(); playBeat(b);
    }, int);
  }, [tempo, playBeat]);

  const stopMetro = useCallback(() => {
    setPlaying(false); if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
  }, []);

  useEffect(() => { return () => stopMetro(); }, [stopMetro]);

  const handleKeyPress = useCallback((note) => {
    if (!playing || demo) return;
    const eng = toEng(note);
    audioRef.current.playNote(audioRef.current.freq(eng), 0.3);
    setPressedKeys(prev => new Set(prev).add(note));
    setTimeout(() => setPressedKeys(prev => { const n = new Set(prev); n.delete(note); return n; }), 150);

    const now = Date.now();
    const diff = now - lastBeatRef.current;
    const bi = (60 / tempo) * 1000;
    const beats = diff / bi;
    const closest = Math.round(beats);
    const err = Math.abs(beats - closest) * bi;
    const tol = 120;

    updateStats({ total: stats.total + 1 });
    if (err < tol) {
      const acc = 1 - (err / tol);
      const s = Math.floor(acc * 100);
      const newStreak = stats.streak + 1;
      updateStats({ correct: stats.correct + 1, streak: newStreak, score: stats.score + s });
      if (err < tol / 3) showFeedback('✨ PARFAIT !', 'success');
      else if (err < tol / 2) showFeedback('👍 Très bien !', 'success');
      else showFeedback('✅ Correct', 'info');
      setNoteIndex(prev => (prev + 1) % EXERCISES[exercise].notes.length);
    } else {
      updateStats({ streak: 0 });
      showFeedback('❌ Hors rythme', 'error');
    }
  }, [playing, demo, tempo, stats, exercise, showFeedback, updateStats]);

  const changeTempo = (d) => {
    const nt = Math.max(30, Math.min(250, tempo + d));
    setTempo(nt);
    if (playing) { stopMetro(); setTimeout(() => startMetro(), 50); }
  };

  const selectExercise = (idx) => {
    if (playing) stopMetro();
    setExercise(idx); setNoteIndex(0);
    setStats({ total:0, correct:0, streak:0, score:0 }); setFeedback('');
  };

  const playDemo = useCallback(() => {
    audioRef.current.init();
    if (playing) stopMetro();
    setDemo(true);
    showFeedback('🎵 Écoutez la démonstration...', 'info');
    const ex = EXERCISES[exercise];
    const bi = (60 / tempo) * 1000;
    ex.notes.forEach((n, i) => {
      setTimeout(() => {
        audioRef.current.playNote(audioRef.current.freq(n), 0.3);
        const frNote = Object.keys(NOTE_MAP).find(k => NOTE_MAP[k] === n.replace(/\d+/,''));
        const oct = n.replace(/[A-Z#]+/,'');
        const displayNote = frNote ? frNote + oct : n;
        setPressedKeys(prev => new Set(prev).add(displayNote));
        setTimeout(() => setPressedKeys(prev => { const n2 = new Set(prev); n2.delete(displayNote); return n2; }), 200);
        setNoteIndex(i);
      }, i * bi);
    });
    setTimeout(() => {
      setDemo(false); setNoteIndex(0);
      showFeedback('✅ Lancez le métronome et jouez !', 'info');
    }, ex.notes.length * bi + 500);
  }, [exercise, tempo, playing, stopMetro, showFeedback]);

  const resetAll = () => {
    stopMetro(); setStats({ total:0, correct:0, streak:0, score:0 }); setNoteIndex(0);
    showFeedback('🔄 Tout a été réinitialisé', 'info');
  };

  const ww = keyboardWidth > 0 ? Math.floor((keyboardWidth - 6) / WHITE_NOTES.length) : 32;
  const acc = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
  const ex = EXERCISES[exercise];

  return (
    <div className="min-h-screen flex flex-col items-center" style={{ background: 'radial-gradient(ellipse at 50% 20%, #1a1a2e 0%, #0a0a0f 100%)' }}>
      <div style={{ position:'fixed', top:'-80px', left:'50%', transform:'translateX(-50%)', width:'700px', height:'450px', background:'radial-gradient(ellipse, rgba(255,220,100,0.07) 0%, transparent 70%)', pointerEvents:'none', zIndex:0 }} />

      <motion.nav initial={{ y:-20, opacity:0 }} animate={{ y:0, opacity:1 }}
        className="w-full z-10 flex items-center justify-center gap-3 flex-wrap px-4 py-2.5"
        style={{ background:'rgba(15,15,25,0.92)', backdropFilter:'blur(16px)', borderBottom:'1px solid rgba(255,255,255,0.08)' }}>
        <button onClick={onBack} className="flex items-center gap-1.5 text-[#888] hover:text-white transition-colors text-xs font-semibold">
          <ArrowLeft className="w-4 h-4" /> Retour
        </button>
        <span className="text-sm font-bold" style={{ color:'#4dd0e1' }}>🥁 RYTHMES</span>
        <div className="flex gap-1.5 flex-wrap justify-center">
          {EXERCISES.map((ex, idx) => (
            <button key={ex.id} onClick={() => selectExercise(idx)}
              className="px-2.5 py-1 rounded-full text-[10px] font-semibold cursor-pointer transition-all whitespace-nowrap"
              style={{
                background: exercise === idx ? '#4dd0e1' : 'rgba(255,255,255,0.04)',
                color: exercise === idx ? '#000' : '#888',
                border: exercise === idx ? 'none' : '1px solid rgba(255,255,255,0.08)',
              }}
            >{ex.title}</button>
          ))}
        </div>
      </motion.nav>

      <div className="flex w-full max-w-[1200px] flex-1 z-[1] p-4 gap-2.5">
        <div className="flex-1 flex flex-col items-center gap-3 min-w-0" ref={containerRef}>

          {/* Metronome + Stats */}
          <div className="w-full max-w-[900px] rounded-xl p-5" style={{ background:'linear-gradient(135deg, #2d3436, #636e72)', boxShadow:'0 6px 18px rgba(0,0,0,0.5)' }}>
            <div className="text-center text-white">
              <div className="text-5xl sm:text-6xl font-bold mb-1">
                <span>{tempo}</span>
                <span className="text-sm sm:text-base font-normal ml-1" style={{ color:'#a29bfe' }}>BPM</span>
              </div>
              <div className="flex gap-1.5 justify-center mb-3 flex-wrap">
                {[-10,-5,-1,1,5,10].map(d => (
                  <button key={d} onClick={() => changeTempo(d)}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full text-xs font-bold border cursor-pointer transition-all hover:scale-110"
                    style={{ border:'2px solid rgba(255,255,255,0.5)', background:'rgba(255,255,255,0.08)', color:'white' }}
                  >{d > 0 ? '+' : ''}{d}</button>
                ))}
              </div>
              <div className="flex justify-center gap-3 mb-4">
                {[0,1,2,3].map(b => (
                  <div key={b} className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-lg font-bold transition-all duration-200 ${
                    currentBeat === b && playing ? 'scale-110' : ''
                  }`}
                    style={{
                      background: currentBeat === b && playing ? '#6c5ce7' : 'rgba(255,255,255,0.08)',
                      border: b === 0 ? '2px solid #fdcb6e' : '2px solid transparent',
                      boxShadow: currentBeat === b && playing ? '0 0 30px rgba(108,92,231,0.8)' : 'none',
                    }}
                  >{b+1}</div>
                ))}
              </div>
              <div className="flex gap-2 justify-center flex-wrap">
                <button onClick={playing ? stopMetro : startMetro}
                  className="px-5 py-2.5 rounded-full text-sm font-bold border-none cursor-pointer transition-all"
                  style={{ background: playing ? '#d63031' : '#00b894', color: 'white' }}
                >{playing ? '⏹ Arrêter' : '▶ Démarrer'}</button>
                <button onClick={playDemo} disabled={demo}
                  className="px-5 py-2.5 rounded-full text-sm font-bold border-none cursor-pointer transition-all disabled:opacity-50"
                  style={{ background:'linear-gradient(135deg, #6c5ce7, #a29bfe)', color:'white' }}
                >🎵 Démo</button>
                <button onClick={resetAll}
                  className="px-5 py-2.5 rounded-full text-sm font-bold border-none cursor-pointer transition-all"
                  style={{ background:'#636e72', color:'white' }}
                >🔄 Reset</button>
              </div>
            </div>
          </div>

          {/* Exercise Info */}
          <div className="w-full max-w-[900px] rounded-xl p-4 text-center" style={{ background:'rgba(12,10,28,0.75)', backdropFilter:'blur(28px)', border:'1px solid rgba(255,255,255,0.12)' }}>
            <h2 className="text-lg font-bold mb-1" style={{ color:'#e2d9ff' }}>{ex.title}</h2>
            <p className="text-xs mb-3" style={{ color:'#bcb4e6' }}>{ex.desc}</p>
            <div className="flex justify-center gap-3 sm:gap-5 flex-wrap mb-3">
              {ex.rhythm.map((sym, idx) => (
                <div key={idx} className={`text-3xl sm:text-4xl transition-all duration-300 ${
                  idx === noteIndex ? 'opacity-100 scale-125' : 'opacity-30'
                }`} style={{ color: idx === noteIndex ? '#6c5ce7' : '#888' }}>{sym}</div>
              ))}
            </div>
            {feedback && (
              <div className={`px-4 py-2 rounded-lg text-sm font-bold transition-all`}
                style={{
                  background: feedbackType === 'success' ? '#d4edda' : feedbackType === 'error' ? '#f8d7da' : '#d1ecf1',
                  color: feedbackType === 'success' ? '#155724' : feedbackType === 'error' ? '#721c24' : '#0c5460',
                }}
              >{feedback}</div>
            )}
          </div>

          {/* Stats */}
          <div className="w-full max-w-[900px] grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { label:'Précision', value: acc + '%' },
              { label:'Notes', value: stats.total },
              { label:'Série', value: stats.streak },
              { label:'Score', value: stats.score },
            ].map((s, i) => (
              <div key={i} className="rounded-xl p-3 text-center" style={{ background:'rgba(12,10,28,0.75)', backdropFilter:'blur(28px)', border:'1px solid rgba(255,255,255,0.08)' }}>
                <div className="text-xl sm:text-2xl font-bold" style={{ color:'#6c5ce7' }}>{s.value}</div>
                <div className="text-[10px] uppercase tracking-wider" style={{ color:'#636e72' }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Yamaha style piano */}
          <div className="w-full max-w-[900px]" style={{ perspective:'1000px' }}>
            <div className="rounded-[20px_20px_10px_10px] p-4 pb-3.5 relative" style={{
              background:'linear-gradient(160deg, #2d2d2d 0%, #1c1c1c 35%, #111 65%, #0d0d0d 100%)',
              transform:'rotateX(2deg)', transformOrigin:'bottom center',
              boxShadow:'0 0 0 1px rgba(255,255,255,0.06), 0 0 0 2px #000, 0 -1px 6px rgba(255,255,255,0.03) inset, 0 3px 0 #000, 10px 24px 70px rgba(0,0,0,0.9), -4px 10px 35px rgba(0,0,0,0.7), 0 50px 90px rgba(0,0,0,0.8)',
            }}>
              <div className="flex justify-between items-center h-[46px] mb-2.5 rounded-xl px-4" style={{ background:'linear-gradient(145deg, #262626, #191919)', boxShadow:'0 4px 10px rgba(0,0,0,0.6) inset, 0 -1px 0 rgba(255,255,255,0.04) inset' }}>
                <div>
                  <div style={{ fontFamily:"'Arial Black', sans-serif", fontWeight:900, fontSize:'0.85rem', letterSpacing:'2px', background:'linear-gradient(180deg, #e5e5e5 0%, #888 55%, #aaa 100%)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>YAMAHA</div>
                  <div style={{ fontSize:'0.42rem', color:'#4a4a4a', letterSpacing:'2px' }}>PSR-E453</div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-[100px] h-[30px] rounded-[4px] p-1 px-2 relative overflow-hidden" style={{ background:'#0c1c15', boxShadow:'0 0 0 1px #050f0a, 0 0 0 2px #1c1c1c, 2px 2px 6px rgba(0,0,0,0.8) inset' }}>
                    <div style={{ position:'absolute', inset:0, background:'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.15) 3px, rgba(0,0,0,0.15) 4px)', pointerEvents:'none', zIndex:2 }} />
                    <div className="flex justify-between text-[0.35rem] text-[#3a8060] tracking-wider font-mono relative z-[3]"><span>RHYTHM PRO</span><span>♩={tempo}</span></div>
                    <div className="flex justify-between items-center relative z-[3]">
                      <span style={{ fontFamily:"'Courier New', monospace", fontSize:'0.5rem', color:'#5dcea0', textShadow:'0 0 6px rgba(93,206,160,0.7)' }}>♪ {ex.id}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-[4px_4px_12px_12px] p-2 pt-2 pb-1.5" style={{ background:'linear-gradient(145deg, #0e0e0e, #080808)', boxShadow:'4px 4px 10px rgba(0,0,0,0.8) inset, 0 5px 15px rgba(0,0,0,0.8)' }}>
                <div className="relative h-[110px] overflow-hidden rounded-[2px_2px_8px_8px]">
                  <div className="keys-viewport" style={{ overflowX:'auto', scrollbarWidth:'thin', scrollbarColor:'#4dd0e1 transparent', height:'100%' }}>
                    <div className="relative h-full whitespace-nowrap text-[0]" style={{ width: ww * WHITE_NOTES.length + 'px' }}>
                      {WHITE_NOTES.map((note, idx) => (
                        <div key={note} data-note={note} data-index={idx}
                          onMouseDown={() => handleKeyPress(note)}
                          onMouseEnter={(e) => { if (e.buttons > 0) handleKeyPress(note); }}
                          className="white-key"
                          style={{
                            display:'inline-block', height:'calc(100% - 4px)', verticalAlign:'top',
                            position:'relative', cursor:'pointer', zIndex:1,
                            borderRadius:'0 0 6px 6px', border:'none', width: ww + 'px',
                            marginRight:'1px', userSelect:'none',
                            background: pressedKeys.has(note)
                              ? 'linear-gradient(180deg, #a0d8ef 0%, #88c8e4 38%, #70b8da 100%)'
                              : 'linear-gradient(180deg, #fafafa 0%, #f0f0f0 15%, #e8e8e6 55%, #dededc 85%, #d0d0ce 100%)',
                            boxShadow: pressedKeys.has(note)
                              ? '0 3px 0 #4888b8, 0 5px 4px rgba(0,0,0,0.3), 0 0 18px rgba(100,180,224,0.4)'
                              : '1px 0 0 rgba(0,0,0,0.1), -1px 0 0 rgba(255,255,255,0.4), 0 6px 0 #b8b8b6, 0 8px 5px rgba(0,0,0,0.25)',
                            transform: pressedKeys.has(note) ? 'translateY(3px)' : 'none',
                            transition: 'background 0.05s, transform 0.05s, box-shadow 0.05s',
                          }}
                        >
                          {note.startsWith('DO') && (
                            <span style={{ position:'absolute', bottom:'2px', left:'50%', transform:'translateX(-50%)', fontSize:'6px', fontWeight:'bold', color:'rgba(0,0,0,0.6)', background:'rgba(255,215,0,0.7)', padding:'0px 4px', borderRadius:'8px', pointerEvents:'none' }}>{note.replace('DO','')}</span>
                          )}
                        </div>
                      ))}
                      {(() => {
                        let bi = 0; const blacks = [];
                        for (let i=0; i<WHITE_NOTES.length; i++) {
                          const base = WHITE_NOTES[i].replace(/[0-9]/g, '');
                          if (BLACK_AFTER.includes(base) && bi < BLACK_NOTES.length) { blacks.push({ note:BLACK_NOTES[bi], idx:i }); bi++; }
                        }
                        return blacks.map(({note, idx}) => (
                          <div key={note} data-note={note}
                            onMouseDown={() => handleKeyPress(note)}
                            onMouseEnter={(e) => { if (e.buttons > 0) handleKeyPress(note); }}
                            className="black-key"
                            style={{
                              position:'absolute', top:0, height:'65px', border:'none', cursor:'pointer',
                              zIndex:2, borderRadius:'0 0 5px 5px', userSelect:'none',
                              transform: pressedKeys.has(note) ? 'translateX(-50%) translateY(4px)' : 'translateX(-50%)',
                              width: Math.max(Math.floor(ww * 0.58), 9) + 'px',
                              left: ((idx + 1) * ww) + 'px',
                              background: pressedKeys.has(note)
                                ? 'linear-gradient(155deg, #7060b0 0%, #503888 38%, #341e62 100%)'
                                : 'linear-gradient(155deg, #3a3a3a 0%, #222 30%, #111 65%, #080808 100%)',
                              boxShadow: pressedKeys.has(note)
                                ? '2px 0 0 rgba(0,0,0,0.8), 0 3px 0 #1a0a3a, 0 5px 5px rgba(0,0,0,0.5), 0 0 20px rgba(100,60,165,0.5)'
                                : '2px 0 0 rgba(0,0,0,0.8), 0 7px 0 #000, 0 10px 6px rgba(0,0,0,0.6)',
                              transition: 'background 0.05s, transform 0.05s, box-shadow 0.05s',
                            }}
                          />
                        ));
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .keys-viewport::-webkit-scrollbar { height: 4px; }
        .keys-viewport::-webkit-scrollbar-track { background: transparent; }
        .keys-viewport::-webkit-scrollbar-thumb { background: #4dd0e1; border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default RythmeMode;
