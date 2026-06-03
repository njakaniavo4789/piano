import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Plus, Minus, RotateCcw, Sparkles, Play, X } from 'lucide-react';
import Piano from './Piano';
import { PIANO_NOTES, getChordNotes, toFrenchChordName } from '../utils/musicTheory';

const CHORDS_4MAGIQUES = [
  { root: 'C', type: 'major', bass: 'C3' },
  { root: 'G', type: 'major', bass: 'G3' },
  { root: 'A', type: 'minor', bass: 'A3' },
  { root: 'F', type: 'major', bass: 'F3' },
];

const SONGS = {
  'libre': { title: 'Libre', sequence: [0, 1, 2, 3], beats: 4, videoSrc: '/videos/libre.mp4', videoUrl: 'https://www.youtube.com/watch?v=G8d_Z5Rc5ro' },
  'let-it-be': { title: 'Let It Be — The Beatles', sequence: [0, 1, 2, 3, 0, 1, 3, 0], beats: 4, videoSrc: '/videos/let-it-be.mp4', videoUrl: 'https://www.youtube.com/watch?v=QDYfEBY9NM4' },
  'someone-like-you': { title: 'Someone Like You — Adele', sequence: [0, 1, 2, 3, 0, 1, 3, 0], beats: 4, videoSrc: '/videos/someone-like-you.mp4', videoUrl: 'https://www.youtube.com/watch?v=hLQl3WQQoQ0' },
  'no-woman': { title: 'No Woman No Cry — B. Marley', sequence: [0, 1, 2, 3], beats: 4, videoSrc: '/videos/no-woman.mp4', videoUrl: 'https://www.youtube.com/watch?v=IT08ZTsRqFc' },
};

const PROGRESSIONS = {
  '4-magiques': {
    title: 'Les 4 accords magiques',
    chords: CHORDS_4MAGIQUES,
    color: 'from-pink-200 to-rose-400',
  },
};

const SuiteAccordsMode = ({
  volume, reverb, compression, brightness, ambience, preset,
  onVolumeChange, onReverbChange, onCompressionChange, onBrightnessChange, onAmbienceChange, onPresetChange,
  playNote, stopNote, sustainActive, getVelocity, onBack,
}) => {
  const [progKey] = useState('4-magiques');
  const [songKey, setSongKey] = useState('libre');
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1600);
  const [showTarget, setShowTarget] = useState(true);
  const [showSongMenu, setShowSongMenu] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [style, setStyle] = useState('magnifique');
  const intervalRef = useRef(null);
  const menuRef = useRef(null);
  const stepRef = useRef(0);
  const videoRef = useRef(null);
  const prog = PROGRESSIONS[progKey];
  const song = SONGS[songKey];
  const chordIdx = song?.sequence[currentStep % song.sequence.length] ?? 0;
  const chord = prog?.chords[chordIdx];

  const allNotes = chord ? [...getChordNotes(chord.root, 4, chord.type), chord.bass] : [];

  useEffect(() => {
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setShowSongMenu(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  useEffect(() => { stepRef.current = currentStep; }, [currentStep]);

  const playChordWithBass = useCallback((idx) => {
    const c = prog.chords[idx];
    if (!c) return;
    const notes = getChordNotes(c.root, 4, c.type);
    if (style === 'magnifique') {
      playNote(c.bass, 0.45);
      notes.forEach((n, i) => {
        const delay = 120 + i * 160;
        const vel = 0.55 + (i / (notes.length - 1)) * 0.35;
        setTimeout(() => playNote(n, vel), delay);
      });
      const highRoot = c.root + '5';
      setTimeout(() => playNote(highRoot, 0.35), 120 + notes.length * 160 + 100);
    } else {
      notes.forEach((n, i) => setTimeout(() => playNote(n, 0.9), i * 60));
      playNote(c.bass, 0.5);
    }
  }, [prog, playNote, style]);

  useEffect(() => {
    if (!isPlaying) return;
    playChordWithBass(song.sequence[stepRef.current % song.sequence.length]);
    intervalRef.current = setInterval(() => {
      const next = stepRef.current + 1;
      playChordWithBass(song.sequence[next % song.sequence.length]);
      setCurrentStep(next);
    }, speed);
    return () => clearInterval(intervalRef.current);
  }, [isPlaying, speed, songKey]);

  const handleStart = () => {
    if (isPlaying) {
      setIsPlaying(false);
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    setIsPlaying(true);
  };

  const handleNext = () => setCurrentStep(prev => { const next = prev + 1; playChordWithBass(song.sequence[next % song.sequence.length]); return next; });
  const handlePrev = () => setCurrentStep(prev => { const next = prev - 1 + song.sequence.length; playChordWithBass(song.sequence[next % song.sequence.length]); return next; });

  const adjustSpeed = (delta) => setSpeed(prev => Math.max(500, Math.min(5000, prev + delta)));

  const targetNotes = showTarget ? allNotes : [];
  const frenchName = chord ? toFrenchChordName(chord.root, chord.type) : '';
  const stepInSeq = currentStep % song.sequence.length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white">
      <div className="fixed inset-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-pink-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Video modal */}
        <AnimatePresence>
          {showVideo && song.videoSrc && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
              onClick={() => { setShowVideo(false); setVideoError(false); videoRef.current?.pause(); }}
            >
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                className="relative w-full max-w-3xl aspect-video rounded-xl overflow-hidden shadow-2xl border border-white/10"
                onClick={e => e.stopPropagation()}
              >
                <button onClick={() => { setShowVideo(false); setVideoError(false); videoRef.current?.pause(); }}
                  className="absolute top-2 right-2 z-10 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                ><X className="w-5 h-5" /></button>
                {videoError ? (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-900 text-center p-8 gap-4">
                    <span className="text-zinc-400 text-sm">Fichier vidéo introuvable</span>
                    <span className="text-zinc-600 text-xs">Téléchargez la vidéo dans <code className="text-zinc-500 bg-white/5 px-1.5 py-0.5 rounded">public/videos/{songKey}.mp4</code></span>
                    {song.videoUrl && (
                      <a href={song.videoUrl} target="_blank" rel="noopener noreferrer"
                        className="mt-2 px-4 py-2 rounded-lg bg-red-500/20 border border-red-500/30 text-red-300 hover:text-red-200 text-xs font-semibold transition-colors"
                      >Regarder sur YouTube ↗</a>
                    )}
                  </div>
                ) : (
                  <video ref={videoRef} src={song.videoSrc} controls autoPlay
                    onError={() => setVideoError(true)}
                    className="w-full h-full bg-black"
                  />
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between px-4 sm:px-8 py-4">
          <motion.button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors" whileHover={{ x: -3 }}>
            <ArrowLeft className="w-5 h-5" /><span className="text-sm">Back</span>
          </motion.button>

          <div className="flex items-center gap-2">
            <div className="relative" ref={menuRef}>
              <motion.button onClick={() => setShowSongMenu(!showSongMenu)}
                className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 text-zinc-300 hover:text-white text-[10px] sm:text-xs font-semibold whitespace-nowrap"
                whileTap={{ scale: 0.95 }}
              >{song.title} <span className="text-[8px] ml-1">▼</span></motion.button>
              {showSongMenu && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  className="absolute top-full left-0 mt-1 bg-zinc-800 border border-white/10 rounded-lg overflow-hidden z-20 min-w-[180px]"
                >
                  {Object.entries(SONGS).map(([k, v]) => (
                    <button key={k} onClick={() => { setSongKey(k); setShowSongMenu(false); setCurrentStep(0); if (isPlaying) { setIsPlaying(false); if (intervalRef.current) clearInterval(intervalRef.current); } }}
                      className={`w-full text-left px-3 py-2 text-[10px] sm:text-xs transition-colors ${songKey === k ? 'bg-pink-500/30 text-pink-300' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}
                    >{v.title}</button>
                  ))}
                </motion.div>
              )}
            </div>

            <motion.button onClick={() => setStyle(s => s === 'magnifique' ? 'bloc' : 'magnifique')}
              className={`px-2 py-1.5 rounded-lg border text-[10px] sm:text-xs font-semibold transition-colors flex items-center gap-1 ${style === 'magnifique' ? 'bg-amber-400/20 border-amber-400/30 text-amber-300' : 'bg-white/5 border-white/10 text-zinc-500'}`}
              whileTap={{ scale: 0.95 }}
            ><Sparkles className={`w-3 h-3 ${style === 'magnifique' ? 'text-amber-300' : ''}`} />{style === 'magnifique' ? 'Magnifique' : 'Bloc'}</motion.button>

            <motion.button onClick={handleStart}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${isPlaying ? 'bg-pink-500/20 border-pink-500/30 text-pink-300' : 'bg-gradient-to-r from-pink-500/30 to-rose-500/30 border-pink-500/40 text-pink-200 hover:text-white'}`}
              whileTap={{ scale: 0.95 }}
            >{isPlaying ? 'Stop' : 'Lecture'}</motion.button>

            {song.videoSrc && (
              <motion.button onClick={() => setShowVideo(true)}
                className="px-2 py-1.5 rounded-lg border text-xs font-semibold transition-colors flex items-center gap-1 bg-red-500/20 border-red-500/30 text-red-300 hover:text-red-200"
                whileTap={{ scale: 0.95 }}
              ><Play className="w-3 h-3" />Vidéo</motion.button>
            )}

            <motion.button onClick={() => setShowTarget(!showTarget)}
              className={`px-2 py-1.5 rounded-lg border text-xs transition-colors ${showTarget ? 'bg-white/10 border-white/20 text-white' : 'bg-white/5 border-white/10 text-zinc-500'}`}
              whileTap={{ scale: 0.95 }}
            >{showTarget ? 'Visible' : 'Caché'}</motion.button>

            <div className="hidden sm:flex items-center gap-2 bg-white/5 rounded-lg px-3 py-1.5 border border-white/10">
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Speed</span>
              <motion.button onClick={() => adjustSpeed(-300)} className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white" whileTap={{ scale: 0.9 }}><Minus className="w-3.5 h-3.5" /></motion.button>
              <span className="text-sm font-mono min-w-[50px] text-center text-pink-400">{(speed / 1000).toFixed(1)}s</span>
              <motion.button onClick={() => adjustSpeed(300)} className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white" whileTap={{ scale: 0.9 }}><Plus className="w-3.5 h-3.5" /></motion.button>
            </div>
          </div>
        </div>

        {/* Song chord strip */}
        <div className="px-4 sm:px-8 mb-4">
          <div className="flex flex-wrap gap-1.5 justify-center">
            {song.sequence.map((ci, i) => {
              const c = prog.chords[ci];
              const name = toFrenchChordName(c.root, c.type);
              const isActive = i === stepInSeq;
              const isPast = isPlaying && i < stepInSeq;
              return (
                <motion.button key={i} onClick={() => { setCurrentStep(i); playChordWithBass(song.sequence[i]); if (isPlaying) { setIsPlaying(false); if (intervalRef.current) clearInterval(intervalRef.current); } }}
                  className={`px-2 sm:px-3 py-1 rounded-lg text-center transition-all text-[8px] sm:text-[10px] font-semibold ${isActive ? 'bg-pink-500/20 border border-pink-500/40 scale-110 text-pink-200' : isPast ? 'bg-pink-500/10 border border-pink-500/20 text-pink-400/60' : 'bg-white/5 border border-white/10 text-zinc-500 hover:border-pink-500/30 hover:text-zinc-300'}`}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="whitespace-nowrap">{name}</span>
                  <span className="text-[6px] text-zinc-600 ml-1">({c.bass})</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4 pb-8">
          <AnimatePresence mode="wait">
            {chord && (
              <motion.div key={`${chord.root}-${chord.type}-${currentStep}`}
                initial={{ scale: 0.5, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.5, opacity: 0, y: -20 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="text-center"
              >
                <span className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1 block">
                  {song.title} · {stepInSeq + 1}/{song.sequence.length}
                </span>
                <span className="text-4xl sm:text-5xl md:text-7xl font-bold bg-gradient-to-r from-pink-200 to-rose-400 text-transparent bg-clip-text">
                  {frenchName}
                </span>
                <div className="flex justify-center gap-3 mt-3">
                  <span className="text-xs sm:text-sm text-rose-400 font-mono bg-white/5 px-2 sm:px-3 py-1 rounded-md border border-white/10">
                    Basse: {chord.bass}
                  </span>
                </div>
                {showTarget && (
                  <div className="flex justify-center gap-2 mt-2 flex-wrap">
                    {allNotes.map(n => (
                      <span key={n} className="text-[10px] sm:text-xs text-zinc-400 font-mono bg-white/5 px-2 py-0.5 rounded border border-white/10">{n}</span>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="w-full max-w-[1200px]">
            <Piano
              volume={volume} reverb={reverb} compression={compression} brightness={brightness} ambience={ambience} preset={preset}
              onVolumeChange={onVolumeChange} onReverbChange={onReverbChange} onCompressionChange={onCompressionChange}
              onBrightnessChange={onBrightnessChange} onAmbienceChange={onAmbienceChange} onPresetChange={onPresetChange}
              targetNotes={targetNotes} playNote={playNote} stopNote={stopNote} sustainActive={sustainActive} getVelocity={getVelocity}
            />
          </div>

          <div className="flex items-center gap-3">
            <motion.button onClick={handlePrev} className="p-2 rounded-lg bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:border-pink-500/30 transition-all" whileTap={{ scale: 0.9 }}>
              <RotateCcw className="w-4 h-4" />
            </motion.button>
            <motion.button onClick={handleNext} className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:border-pink-500/30 transition-all text-xs font-semibold" whileTap={{ scale: 0.95 }}>
              Suivant
            </motion.button>
          </div>

          {/* Speed control mobile */}
          <div className="flex sm:hidden items-center gap-2 bg-white/5 rounded-lg px-3 py-1.5 border border-white/10">
            <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Speed</span>
            <motion.button onClick={() => adjustSpeed(-300)} className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white" whileTap={{ scale: 0.9 }}><Minus className="w-3.5 h-3.5" /></motion.button>
            <span className="text-sm font-mono min-w-[50px] text-center text-pink-400">{(speed / 1000).toFixed(1)}s</span>
            <motion.button onClick={() => adjustSpeed(300)} className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white" whileTap={{ scale: 0.9 }}><Plus className="w-3.5 h-3.5" /></motion.button>
          </div>

          <div className="w-64 h-1 bg-white/10 rounded-full overflow-hidden">
            <motion.div className="h-full bg-gradient-to-r from-pink-400 to-rose-400 rounded-full"
              animate={{ width: `${((stepInSeq + 1) / song.sequence.length) * 100}%` }}
              transition={{ duration: isPlaying ? speed / 1000 : 0.3, ease: "linear" }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuiteAccordsMode;
