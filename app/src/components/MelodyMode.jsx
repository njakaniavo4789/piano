import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Play, Pause, Plus, Minus, RotateCcw, Eye, EyeOff } from 'lucide-react';
import Piano from './Piano';
import { MELODIES, toFrenchNoteName, toFrenchChordName, FRENCH_NOTE_NAMES, getChordNotes } from '../utils/musicTheory';

const getEffectiveChordType = (type) => {
  if (type === 'both') return Math.random() < 0.5 ? 'major' : 'minor';
  return type;
};

const getDeterministicType = (noteIdx, baseType) => {
  if (baseType !== 'both') return baseType;
  return noteIdx % 2 === 0 ? 'major' : 'minor';
};

const parseNote = (fullName) => {
  const m = fullName.match(/^([A-G]#?)(\d+)$/);
  return m ? { name: m[1], octave: parseInt(m[2]) } : null;
};

const MelodyMode = ({
  volume, reverb, compression, brightness, ambience, preset,
  onVolumeChange, onReverbChange, onCompressionChange, onBrightnessChange, onAmbienceChange, onPresetChange,
  playNote, stopNote, sustainActive, getVelocity, onBack,
}) => {
  const [melody, setMelody] = useState(MELODIES[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [tempo, setTempo] = useState(MELODIES[0].tempo);
  const [displayMode, setDisplayMode] = useState('note');
  const [chordType, setChordType] = useState('major');
  const [showTarget, setShowTarget] = useState(true);
  const [restartCounter, setRestartCounter] = useState(0);

  const timeoutRef = useRef(null);
  const lastNoteRef = useRef(null);

  const melodyRef = useRef(melody);
  const tempoRef = useRef(tempo);
  const playNoteRef = useRef(playNote);
  const stopNoteRef = useRef(stopNote);
  const isPlayingRef = useRef(isPlaying);

  useEffect(() => {
    melodyRef.current = melody;
    tempoRef.current = tempo;
    playNoteRef.current = playNote;
    stopNoteRef.current = stopNote;
    isPlayingRef.current = isPlaying;
  });

  const clearScheduled = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (lastNoteRef.current) {
      stopNoteRef.current(lastNoteRef.current);
      lastNoteRef.current = null;
    }
  }, []);

  const startPlayback = useCallback(() => {
    clearScheduled();
    if (!melodyRef.current) return;

    const notes = melodyRef.current.notes;
    let idx = 0;
    setCurrentIndex(0);

    const playNext = () => {
      if (!isPlayingRef.current) return;

      if (idx >= notes.length) {
        idx = 0;
        setCurrentIndex(0);
      }

      const [noteName, beats] = notes[idx];
      const beatMs = 60000 / tempoRef.current;

      playNoteRef.current(noteName);
      lastNoteRef.current = noteName;
      setCurrentIndex(idx);
      idx++;

      timeoutRef.current = setTimeout(() => {
        stopNoteRef.current(noteName);
        lastNoteRef.current = null;
        playNext();
      }, beats * beatMs);
    };

    playNext();
  }, [clearScheduled]);

  useEffect(() => {
    if (isPlaying) {
      startPlayback();
    } else {
      clearScheduled();
    }
    return clearScheduled;
  }, [isPlaying, startPlayback, clearScheduled, restartCounter]);

  const selectMelody = (m) => {
    clearScheduled();
    setMelody(m);
    setTempo(m.tempo);
    setIsPlaying(false);
    setCurrentIndex(-1);
  };

  const adjustTempo = (delta) => {
    setTempo(prev => Math.max(40, Math.min(200, prev + delta)));
  };

  const handleRestart = () => {
    clearScheduled();
    setCurrentIndex(0);
    setRestartCounter(prev => prev + 1);
  };

  const getCurrentChordNotes = (noteFullName) => {
    const match = noteFullName.match(/^([A-G]#?)(\d+)$/);
    if (!match) return [noteFullName];
    const effectiveType = getEffectiveChordType(chordType);
    return getChordNotes(match[1], parseInt(match[2]), effectiveType);
  };

  const currentNoteName = currentIndex >= 0
    ? melody.notes[currentIndex][0]
    : null;

  const targetNotes = currentNoteName && showTarget
    ? (displayMode === 'chord'
        ? getCurrentChordNotes(currentNoteName)
        : [currentNoteName])
    : [];

  const progress = currentIndex >= 0
    ? ((currentIndex) / melody.notes.length) * 100
    : 0;

  const displayName = currentNoteName ? toFrenchNoteName(currentNoteName) : '';

  const chordOptions = [
    { key: 'major', label: 'Majeur' },
    { key: 'minor', label: 'Mineur' },
    { key: 'both', label: 'Les Deux' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white">
      <div className="fixed inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-900/50 to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-purple-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <div className="flex flex-col gap-3 px-4 sm:px-8 py-4">
          <div className="flex items-center justify-between">
            <motion.button
              onClick={onBack}
              className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
              whileHover={{ x: -3 }}
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="text-sm">Back</span>
            </motion.button>

            <div className="flex bg-white/5 rounded-lg border border-white/10 overflow-hidden">
              {MELODIES.map((m) => (
                <motion.button
                  key={m.id}
                  onClick={() => selectMelody(m)}
                  className={`px-3 py-1.5 text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition-colors ${
                    melody.id === m.id ? 'bg-purple-500/30 text-purple-300' : 'text-zinc-400 hover:text-white'
                  }`}
                  whileTap={{ scale: 0.95 }}
                >
                  {m.title}
                </motion.button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-white/5 rounded-lg border border-white/10 overflow-hidden">
              {[
                { key: 'note', label: 'Note' },
                { key: 'chord', label: 'Accord' },
              ].map((opt) => (
                <motion.button
                  key={opt.key}
                  onClick={() => setDisplayMode(opt.key)}
                  className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                    displayMode === opt.key ? 'bg-purple-500/30 text-purple-300' : 'text-zinc-400 hover:text-white'
                  }`}
                  whileTap={{ scale: 0.95 }}
                >
                  {opt.label}
                </motion.button>
              ))}
            </div>

            {displayMode === 'chord' && (
              <div className="flex bg-white/5 rounded-lg border border-white/10 overflow-hidden">
                {chordOptions.map((opt) => (
                  <motion.button
                    key={opt.key}
                    onClick={() => setChordType(opt.key)}
                    className={`px-2.5 py-1.5 text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition-colors ${
                      chordType === opt.key ? 'bg-cyan-500/30 text-cyan-300' : 'text-zinc-400 hover:text-white'
                    }`}
                    whileTap={{ scale: 0.95 }}
                  >
                    {opt.label}
                  </motion.button>
                ))}
              </div>
            )}

            <div className="w-px h-6 bg-white/10" />

            <motion.button
              onClick={handleRestart}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
              whileTap={{ scale: 0.95 }}
            >
              <RotateCcw className="w-4 h-4" />
              <span className="text-xs hidden sm:inline">Restart</span>
            </motion.button>

            <motion.button
              onClick={() => setIsPlaying(!isPlaying)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
              whileTap={{ scale: 0.95 }}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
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
              <span className="text-xs">{showTarget ? 'Montrer' : 'Cacher'}</span>
            </motion.button>

            <div className="w-px h-6 bg-white/10" />

            <div className="flex items-center gap-3">
              <span className="text-xs text-zinc-500 uppercase tracking-wider">Tempo</span>
              <div className="flex items-center gap-2 bg-white/5 rounded-lg px-3 py-1.5 border border-white/10">
                <motion.button
                  onClick={() => adjustTempo(-5)}
                  className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                  whileTap={{ scale: 0.9 }}
                >
                  <Minus className="w-4 h-4" />
                </motion.button>
                <span className="text-sm font-mono min-w-[60px] text-center text-purple-400">
                  ♩={tempo}
                </span>
                <motion.button
                  onClick={() => adjustTempo(5)}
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
          <div className="text-center overflow-hidden">
            <span className="text-xs text-zinc-500 uppercase tracking-widest mb-2 block">{melody.title}</span>

            <div className="relative w-full max-w-4xl mx-auto h-24 overflow-hidden px-4 sm:px-8">
              <div className="absolute inset-y-0 left-0 w-16 sm:w-24 bg-gradient-to-r from-zinc-950 via-zinc-950/80 to-transparent z-10 pointer-events-none" />
              <div className="absolute inset-y-0 right-0 w-16 sm:w-24 bg-gradient-to-l from-zinc-950 via-zinc-950/80 to-transparent z-10 pointer-events-none" />
              <motion.div
                className="flex items-center gap-4"
                animate={{ x: `calc(50% - ${(currentIndex + 0.5) * 96}px)` }}
                transition={{ type: "spring", stiffness: 150, damping: 25 }}
              >
                {melody.notes.map(([noteName, beats], i) => {
                  const isCurrent = i === currentIndex;
                  const parsed = parseNote(noteName);
                  const chordTypeForNote = displayMode === 'chord' && parsed
                    ? getDeterministicType(i, chordType)
                    : null;
                  const displayLabel = chordTypeForNote
                    ? `${FRENCH_NOTE_NAMES[parsed.name]} ${chordTypeForNote === 'major' ? 'Maj' : 'Min'}`
                    : toFrenchNoteName(noteName);
                  return (
                    <div
                      key={i}
                      className={`flex-shrink-0 w-24 h-20 rounded-2xl flex items-center justify-center font-bold select-none transition-all duration-300 ${
                        isCurrent
                          ? 'bg-purple-500/30 border-2 border-purple-400 shadow-lg shadow-purple-500/30 scale-110 text-white'
                          : 'bg-white/5 border border-white/10 text-zinc-500'
                      }`}
                    >
                      <span className="text-xl font-bold">{displayLabel}</span>
                    </div>
                  );
                })}
              </motion.div>
            </div>

            {displayMode === 'chord' && currentIndex >= 0 && (
              <div className="text-sm text-zinc-400 mt-1 font-semibold">
                {chordType === 'both'
                  ? 'Alterné Majeur / Mineur'
                  : chordType === 'major' ? 'Majeur' : 'Mineur'}
              </div>
            )}
          </div>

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
              className="h-full bg-gradient-to-r from-purple-400 to-pink-400 rounded-full"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MelodyMode;
