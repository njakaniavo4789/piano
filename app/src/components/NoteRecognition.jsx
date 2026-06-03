import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

const NOTES = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
const FREQS = { 'Do': 261.63, 'Ré': 293.66, 'Mi': 329.63, 'Fa': 349.23, 'Sol': 392.00, 'La': 440.00, 'Si': 493.88 };

class NoteSynth {
  constructor() { this.ctx = null; }
  async init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') await this.ctx.resume(); return; }
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    await this.ctx.resume();
  }
  playNote(freq, dur) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    const g1 = this.ctx.createGain(); g1.gain.setValueAtTime(0.5, now);
    const g2 = this.ctx.createGain(); g2.gain.setValueAtTime(0.12, now);
    const mg = this.ctx.createGain();
    mg.gain.setValueAtTime(0.25, now);
    mg.gain.linearRampToValueAtTime(0.4, now + 0.05);
    mg.gain.exponentialRampToValueAtTime(0.04, now + dur);
    osc1.connect(g1); osc2.connect(g2);
    g1.connect(mg); g2.connect(mg);
    mg.connect(this.ctx.destination);
    osc1.start(now); osc2.start(now);
    osc1.stop(now + dur); osc2.stop(now + dur);
  }
}

const NoteRecognition = ({ onBack }) => {
  const [currentNote, setCurrentNote] = useState('');
  const [options, setOptions] = useState([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [gameActive, setGameActive] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [canListen, setCanListen] = useState(true);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const synthRef = useRef(new NoteSynth());

  useEffect(() => { synthRef.current.init(); }, []);

  const getRandomNote = useCallback(() => NOTES[Math.floor(Math.random() * NOTES.length)], []);

  const generateOptions = useCallback((correct) => {
    const opts = [correct];
    while (opts.length < 4) {
      const r = NOTES[Math.floor(Math.random() * NOTES.length)];
      if (!opts.includes(r)) opts.push(r);
    }
    return opts.sort(() => Math.random() - 0.5);
  }, []);

  const playNote = useCallback((note) => {
    synthRef.current.playNote(FREQS[note], 1.2);
    setCanListen(false);
    setTimeout(() => setCanListen(true), 1300);
  }, []);

  const nextRound = useCallback(() => {
    const note = getRandomNote();
    setCurrentNote(note);
    setOptions(generateOptions(note));
    setFeedback(null);
    setGameActive(true);
    setSelectedAnswer(null);
    setTimeout(() => playNote(note), 300);
  }, [getRandomNote, generateOptions, playNote]);

  useEffect(() => { nextRound(); }, []);

  const handleAnswer = (note, idx) => {
    if (!gameActive) return;
    setGameActive(false);
    setSelectedAnswer(idx);
    if (note === currentNote) {
      setScore(s => s + 1);
      setStreak(s => s + 1);
      setFeedback('correct');
      synthRef.current.playNote(FREQS[note], 0.5);
    } else {
      setStreak(0);
      setFeedback('wrong');
      synthRef.current.playNote(100, 0.3);
    }
    setTimeout(nextRound, 1500);
  };

  const resetGame = () => {
    setScore(0);
    setStreak(0);
    setGameActive(true);
    nextRound();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-5"
      style={{ background: 'radial-gradient(circle at 20% 30%, #0a0718, #02010a)' }}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-[760px] rounded-3xl p-8"
        style={{ background: 'rgba(12,10,28,0.75)', backdropFilter: 'blur(28px)', border: '1px solid rgba(255,255,255,0.12)' }}>
        
        <div className="flex items-center justify-between mb-4">
          <button onClick={onBack} className="flex items-center gap-1.5 text-[#888] hover:text-white transition-colors text-sm">
            <ArrowLeft className="w-4 h-4" /> Retour
          </button>
        </div>

        <h1 className="text-4xl sm:text-5xl font-bold text-center mb-1"
          style={{ background: 'linear-gradient(135deg, #f0e6ff, #c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          🎹 Do Ré Mi Fa Sol La Si Do
        </h1>
        <p className="text-center text-[#bcb4e6] mb-6 text-sm">Écoute et trouve la bonne note !</p>

        <div className="flex justify-between items-center rounded-full px-6 py-3 mb-6"
          style={{ background: 'rgba(5,5,18,0.55)' }}>
          <div>Points: <span className="text-2xl font-bold" style={{ background: 'linear-gradient(to right, #f0abfc, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{score}</span></div>
          <div className="px-4 py-1.5 rounded-full text-sm" style={{ background: 'rgba(139,92,246,0.25)', border: '1px solid #8b5cf6' }}>
            Combo: <span className="font-bold">{streak}</span>
          </div>
        </div>

        <div className="text-center mb-6 p-6 rounded-3xl" style={{ background: 'rgba(0,0,0,0.45)' }}>
          <motion.div
            key={currentNote + (feedback || 'none')}
            animate={{ scale: feedback === 'correct' ? [1, 1.1, 1] : feedback === 'wrong' ? [1, 0.9, 1] : 1 }}
            className="w-[140px] h-[140px] rounded-full flex items-center justify-center mx-auto mb-4"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #7c3aed, #4c1d95)',
              boxShadow: feedback === 'correct' ? '0 0 60px #22c55e' : feedback === 'wrong' ? '0 0 60px #ef4444' : '0 0 50px #c084fc',
              animation: feedback ? 'none' : 'glow 2s infinite',
            }}
          >
            <span className={`text-5xl font-bold text-white transition-opacity duration-300 ${feedback ? 'opacity-100' : 'opacity-0'}`}>
              {feedback ? currentNote : '?'}
            </span>
          </motion.div>
          <button onClick={() => playNote(currentNote)} disabled={!canListen}
            className="px-8 py-3 rounded-full text-base font-bold border-none cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: '#5b21b6', color: 'white' }}
            onMouseEnter={e => e.currentTarget.style.background = '#7c3aed'}
            onMouseLeave={e => e.currentTarget.style.background = '#5b21b6'}
          >🔊 Écouter</button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {options.map((note, idx) => (
            <button key={idx} onClick={() => handleAnswer(note, idx)}
              disabled={!gameActive}
              className="py-3 px-4 rounded-2xl text-lg font-semibold cursor-pointer transition-all disabled:cursor-not-allowed border"
              style={{
                background: selectedAnswer === idx && feedback === 'correct'
                  ? 'rgba(34,197,94,0.3)'
                  : selectedAnswer === idx && feedback === 'wrong'
                    ? 'rgba(239,68,68,0.3)'
                    : 'rgba(18,16,40,0.9)',
                borderColor: selectedAnswer === idx && feedback === 'correct'
                  ? '#22c55e'
                  : selectedAnswer === idx && feedback === 'wrong'
                    ? '#ef4444'
                    : !gameActive && note === currentNote
                      ? '#22c55e'
                      : 'rgba(255,255,255,0.2)',
                color: selectedAnswer === idx && feedback === 'correct'
                  ? '#22c55e'
                  : selectedAnswer === idx && feedback === 'wrong'
                    ? '#ef4444'
                    : '#e2d9ff',
                boxShadow: selectedAnswer === idx && feedback === 'correct'
                  ? '0 0 15px rgba(34,197,94,0.5)'
                  : selectedAnswer === idx && feedback === 'wrong'
                    ? '0 0 15px rgba(239,68,68,0.5)'
                    : 'none',
              }}
            >{note}</button>
          ))}
        </div>

        <div className="flex gap-4">
          <button onClick={nextRound}
            className="flex-1 py-4 rounded-2xl text-base font-bold border-none cursor-pointer transition-all"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #a78bfa)', color: 'white' }}
          >Suivant</button>
          <button onClick={resetGame}
            className="flex-1 py-4 rounded-2xl text-base font-semibold cursor-pointer transition-all border"
            style={{ background: 'rgba(255,255,255,0.1)', color: '#f0ebff', border: '1px solid rgba(255,255,255,0.2)' }}
          >Recommencer</button>
        </div>
      </motion.div>
      <style>{`
        @keyframes glow {
          0% { transform: scale(0.96); box-shadow: 0 0 30px #a78bfa; }
          50% { transform: scale(1.03); box-shadow: 0 0 70px #e879f9; }
          100% { transform: scale(0.96); box-shadow: 0 0 30px #a78bfa; }
        }
      `}</style>
    </div>
  );
};

export default NoteRecognition;
