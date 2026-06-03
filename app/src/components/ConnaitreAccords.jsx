import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import Piano from './Piano';
import { PIANO_NOTES, getChordNotes, FRENCH_NOTE_NAMES } from '../utils/musicTheory';

const ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const CHORD_TYPES_LIST = ['major', 'minor', 'dominant7'];
const CHORD_LABELS = { major: 'Majeur', minor: 'Mineur', dominant7: '7ème' };
const CHORD_COLORS = { major: 'from-cyan-200 to-blue-400', minor: 'from-rose-200 to-pink-400', dominant7: 'from-amber-200 to-orange-400' };
const CHORD_BTN_COLORS = { major: 'bg-cyan-500/20 border-cyan-500/30 text-cyan-300', minor: 'bg-rose-500/20 border-rose-500/30 text-rose-300', dominant7: 'bg-amber-500/20 border-amber-500/30 text-amber-300' };

const CHORD_DATA = ROOTS.map(name => {
  const note = PIANO_NOTES.find(n => n.name === name && n.octave === 3);
  if (!note) return null;
  const majorNotes = getChordNotes(name, 3, 'major');
  const minorNotes = getChordNotes(name, 3, 'minor');
  const seventhNotes = getChordNotes(name, 3, 'dominant7');
  return { root: note, majorNotes, minorNotes, seventhNotes, frenchName: FRENCH_NOTE_NAMES[name] };
}).filter(Boolean);

const ConnaitreAccords = ({
  volume, reverb, compression, brightness, ambience, preset,
  onVolumeChange, onReverbChange, onCompressionChange, onBrightnessChange, onAmbienceChange, onPresetChange,
  playNote, stopNote, sustainActive, getVelocity, onBack,
}) => {
  const [index, setIndex] = useState(0);
  const [chordType, setChordType] = useState('major');
  const chord = CHORD_DATA[index];
  const noteMap = { major: 'majorNotes', minor: 'minorNotes', dominant7: 'seventhNotes' };
  const targetNotes = chord[noteMap[chordType]];
  const typeLabel = CHORD_LABELS[chordType];

  const playChord = useCallback(() => {
    targetNotes.forEach((note, i) => {
      setTimeout(() => playNote(note, 0.7), i * 80);
    });
  }, [targetNotes, playNote]);

  useEffect(() => { playChord(); }, [playChord]);

  const nav = (dir) => {
    const next = (index + dir + CHORD_DATA.length) % CHORD_DATA.length;
    setIndex(next);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white">
      <div className="fixed inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-900/50 to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-cyan-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <div className="flex items-center justify-between px-4 sm:px-8 py-4">
          <motion.button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors" whileHover={{ x: -3 }}>
            <ArrowLeft className="w-5 h-5" /> <span className="text-sm">Back</span>
          </motion.button>

          <div className="flex items-center gap-2">
            <motion.button onClick={() => nav(-1)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors" whileTap={{ scale: 0.95 }}>
              <ChevronLeft className="w-4 h-4" /> <span className="text-xs hidden sm:inline">Précédent</span>
            </motion.button>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
              {CHORD_DATA.map((_, i) => (
                <button key={i} onClick={() => setIndex(i)}
                  className={`w-2 h-2 rounded-full transition-all ${i === index ? 'bg-cyan-400 scale-125' : 'bg-zinc-600 hover:bg-zinc-500'}`}
                />
              ))}
            </div>

            <motion.button onClick={() => nav(1)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors" whileTap={{ scale: 0.95 }}>
              <span className="text-xs hidden sm:inline">Suivant</span> <ChevronRight className="w-4 h-4" />
            </motion.button>

            {CHORD_TYPES_LIST.map(type => (
              <motion.button key={type} onClick={() => setChordType(type)}
                className={`px-3 py-1.5 rounded-lg border transition-colors text-xs font-semibold ${CHORD_BTN_COLORS[type]} ${
                  chordType === type ? 'opacity-100' : 'opacity-50 hover:opacity-80'
                }`}
                whileTap={{ scale: 0.95 }}
              >{CHORD_LABELS[type]}</motion.button>
            ))}

            <motion.button onClick={playChord} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors text-xs" whileTap={{ scale: 0.95 }}>
              ▶ Jouer
            </motion.button>
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4 pb-8">
          <AnimatePresence mode="wait">
            <motion.div key={`${index}-${chordType}`}
              initial={{ scale: 0.5, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.5, opacity: 0, y: -20 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="text-center"
            >
              <span className="text-xs text-zinc-500 uppercase tracking-widest mb-2 block">
                Accord {typeLabel} — {index + 1}/{CHORD_DATA.length}
              </span>
              <span className={`text-5xl sm:text-6xl md:text-7xl font-bold bg-gradient-to-r ${CHORD_COLORS[chordType]} text-transparent bg-clip-text`}>
                {chord.frenchName} {typeLabel}
              </span>
              <div className="flex justify-center gap-3 mt-4">
                {targetNotes.map(noteName => (
                  <span key={noteName} className="text-sm text-zinc-400 font-mono bg-white/5 px-3 py-1 rounded-md border border-white/10">
                    {noteName}
                  </span>
                ))}
              </div>
              <div className="mt-2 text-xs text-zinc-600">
                {chord.root.fullName} → {targetNotes.join(' · ')}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="w-full max-w-[1200px]">
            <Piano
              volume={volume} reverb={reverb} compression={compression}
              brightness={brightness} ambience={ambience} preset={preset}
              onVolumeChange={onVolumeChange} onReverbChange={onReverbChange}
              onCompressionChange={onCompressionChange} onBrightnessChange={onBrightnessChange}
              onAmbienceChange={onAmbienceChange} onPresetChange={onPresetChange}
              targetNotes={targetNotes}
              playNote={playNote} stopNote={stopNote}
              sustainActive={sustainActive} getVelocity={getVelocity}
            />
          </div>

          <div className="flex items-center gap-4">
            <motion.button onClick={() => nav(-1)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors text-sm" whileTap={{ scale: 0.95 }}>
              <ChevronLeft className="w-4 h-4" /> Précédent
            </motion.button>
            <span className="text-sm text-zinc-500 font-mono">{chord.frenchName} {typeLabel}</span>
            <motion.button onClick={() => nav(1)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors text-sm" whileTap={{ scale: 0.95 }}>
              Suivant <ChevronRight className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConnaitreAccords;
