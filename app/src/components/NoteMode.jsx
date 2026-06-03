import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Plus, Minus, RotateCcw, Eye, EyeOff, Timer as TimerIcon } from 'lucide-react';
import Piano from './Piano';
import { PIANO_NOTES, toFrenchNoteName } from '../utils/musicTheory';

const getRandomNote = () => {
  const candidates = PIANO_NOTES.filter(n => n.type === 'white' && n.octave >= 2 && n.octave <= 6);
  return candidates[Math.floor(Math.random() * candidates.length)];
};

const NoteMode = ({
  volume, reverb, compression, brightness, ambience, preset,
  onVolumeChange, onReverbChange, onCompressionChange, onBrightnessChange, onAmbienceChange, onPresetChange,
  playNote, stopNote, sustainActive, getVelocity, onBack,
}) => {
  const [currentNote, setCurrentNote] = useState(getRandomNote);
  const [speed, setSpeed] = useState(1500);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showTarget, setShowTarget] = useState(true);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [showTimerMenu, setShowTimerMenu] = useState(false);
  const timerMenuRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (timerMenuRef.current && !timerMenuRef.current.contains(e.target)) setShowTimerMenu(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    if (!isPlaying || timerSeconds === 0) { setTimeLeft(0); return; }
    setTimeLeft(timerSeconds);
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { setIsPlaying(false); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying, timerSeconds]);

  const handleStart = () => {
    const startWithTimer = (timerSeconds === 0 || timeLeft <= 0)
      ? timerSeconds
      : timeLeft;
    if (timerSeconds > 0 && timeLeft === 0) setTimeLeft(timerSeconds);
    pickRandomNote();
    setIsPlaying(true);
  };

  const pickRandomNote = useCallback(() => {
    setCurrentNote(getRandomNote());
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(pickRandomNote, speed);
    return () => clearInterval(interval);
  }, [speed, pickRandomNote, isPlaying]);

  const adjustSpeed = (delta) => {
    setSpeed(prev => Math.max(500, Math.min(4000, prev + delta)));
  };

  const targetNotes = currentNote && showTarget ? [currentNote.fullName] : [];
  const frenchName = currentNote ? toFrenchNoteName(currentNote.fullName) : '';

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white">
      <div className="fixed inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-900/50 to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-amber-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <div className="flex items-center justify-between px-4 sm:px-8 py-4">
          <motion.button
            onClick={onBack}
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
            whileHover={{ x: -3 }}
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm">Back</span>
          </motion.button>

          <div className="flex items-center gap-3">
            <motion.button
              onClick={handleStart}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg border transition-colors font-semibold ${
                isPlaying
                  ? 'bg-amber-500/20 border-amber-500/30 text-amber-300'
                  : 'bg-gradient-to-r from-amber-500/30 to-rose-500/30 border-amber-500/40 text-amber-200 hover:text-white hover:bg-amber-500/40'
              }`}
              whileTap={{ scale: 0.95 }}
            >
              <span className="text-xs">{isPlaying ? 'En cours...' : 'Démarrer'}</span>
            </motion.button>

            <motion.button
              onClick={pickRandomNote}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
              whileTap={{ scale: 0.95 }}
            >
              <RotateCcw className="w-4 h-4" />
              <span className="text-xs hidden sm:inline">Suivant</span>
            </motion.button>

            <motion.button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-colors ${
                isPlaying
                  ? 'bg-white/10 border-white/20 text-white'
                  : 'bg-white/5 border-white/10 text-zinc-500 hover:text-zinc-300'
              }`}
              whileTap={{ scale: 0.95 }}
            >
              <span className="text-xs">{isPlaying ? 'Pause' : 'Play'}</span>
            </motion.button>

            <motion.button
              onClick={() => setShowTarget(!showTarget)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-colors ${
                showTarget
                  ? 'bg-white/10 border-white/20 text-white'
                  : 'bg-white/5 border-white/10 text-zinc-500 hover:text-zinc-300'
              }`}
              whileTap={{ scale: 0.95 }}
            >
              {showTarget ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span className="text-xs">{showTarget ? 'Visible' : 'Caché'}</span>
            </motion.button>

            <div className="relative" ref={timerMenuRef}>
              <motion.button
                onClick={() => setShowTimerMenu(!showTimerMenu)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors text-xs ${
                  timerSeconds > 0 ? 'bg-amber-500/20 border-amber-500/30 text-amber-300' : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                }`}
                whileTap={{ scale: 0.95 }}
              >
                <TimerIcon className="w-3.5 h-3.5" />
                <span>{timeLeft > 0 ? `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, '0')}` : timerSeconds > 0 ? `${Math.floor(timerSeconds / 60)}:${String(timerSeconds % 60).padStart(2, '0')}` : '∞'}</span>
              </motion.button>
              {showTimerMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="absolute top-full right-0 mt-2 bg-zinc-800 border border-white/10 rounded-xl overflow-hidden z-20 min-w-[200px] shadow-2xl"
                >
                  <div className="p-3 border-b border-white/10">
                    <div className="text-xs text-zinc-400 mb-2 font-semibold">Personnaliser le minuteur</div>
                    <div className="flex items-center gap-2">
                      <input type="number" min="0" max="99" placeholder="min"
                        className="w-16 bg-zinc-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white text-center focus:outline-none focus:border-amber-500/50"
                        onChange={(e) => {
                          const m = parseInt(e.target.value) || 0;
                          const s = timerSeconds % 60;
                          setTimerSeconds(m * 60 + s);
                          setTimeLeft(0);
                        }}
                      />
                      <span className="text-zinc-500 text-xs">min</span>
                      <input type="number" min="0" max="59" placeholder="sec"
                        className="w-16 bg-zinc-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white text-center focus:outline-none focus:border-amber-500/50"
                        onChange={(e) => {
                          const s = Math.min(parseInt(e.target.value) || 0, 59);
                          const m = Math.floor(timerSeconds / 60);
                          setTimerSeconds(m * 60 + s);
                          setTimeLeft(0);
                        }}
                      />
                      <span className="text-zinc-500 text-xs">sec</span>
                    </div>
                  </div>
                  <div className="p-2">
                    <button onClick={() => { setTimerSeconds(0); setShowTimerMenu(false); setTimeLeft(0); }}
                      className="w-full text-left px-3 py-1.5 text-xs text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                    >∞ Illimité</button>
                    <button onClick={() => { setTimerSeconds(60); setShowTimerMenu(false); setTimeLeft(0); }}
                      className="w-full text-left px-3 py-1.5 text-xs text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                    >1 minute</button>
                    <button onClick={() => { setTimerSeconds(300); setShowTimerMenu(false); setTimeLeft(0); }}
                      className="w-full text-left px-3 py-1.5 text-xs text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                    >5 minutes</button>
                  </div>
                </motion.div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-zinc-500 uppercase tracking-wider">Speed</span>
              <div className="flex items-center gap-2 bg-white/5 rounded-lg px-3 py-1.5 border border-white/10">
                <motion.button
                  onClick={() => adjustSpeed(-200)}
                  className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                  whileTap={{ scale: 0.9 }}
                >
                  <Minus className="w-4 h-4" />
                </motion.button>
                <span className="text-sm font-mono min-w-[50px] text-center text-amber-400">
                  {(speed / 1000).toFixed(1)}s
                </span>
                <motion.button
                  onClick={() => adjustSpeed(200)}
                  className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                  whileTap={{ scale: 0.9 }}
                >
                  <Plus className="w-4 h-4" />
                </motion.button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4 pb-8">
          <AnimatePresence mode="wait">
            {currentNote && (
              <motion.div
                key={currentNote.fullName}
                initial={{ scale: 0.5, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.5, opacity: 0, y: -20 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="text-center"
              >
              <span className="text-xs text-zinc-500 uppercase tracking-widest mb-2 block">Joue cette note</span>
              <span className="text-6xl sm:text-7xl md:text-8xl font-bold bg-gradient-to-r from-amber-200 to-rose-400 text-transparent bg-clip-text">
                {frenchName}
              </span>
            </motion.div>
            )}
          </AnimatePresence>

          <div className="w-full max-w-[1200px]">
            <Piano
              volume={volume}
              reverb={reverb}
              compression={compression}
              brightness={brightness}
              ambience={ambience}
              preset={preset}
              onVolumeChange={onVolumeChange}
              onReverbChange={onReverbChange}
              onCompressionChange={onCompressionChange}
              onBrightnessChange={onBrightnessChange}
              onAmbienceChange={onAmbienceChange}
              onPresetChange={onPresetChange}
              targetNotes={targetNotes}
              playNote={playNote}
              stopNote={stopNote}
              sustainActive={sustainActive}
              getVelocity={getVelocity}
            />
          </div>

          <div className="w-64 h-1 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-amber-400 to-rose-400 rounded-full"
              animate={isPlaying ? { width: "100%" } : { width: "0%" }}
              transition={isPlaying ? { duration: speed / 1000, ease: "linear", repeat: Infinity } : { duration: 0.3 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default NoteMode;
