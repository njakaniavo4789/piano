import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import Piano from './Piano';
import { PIANO_NOTES, getChordNotes, FRENCH_NOTE_NAMES, NOTE_NAMES } from '../utils/musicTheory';

const ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const INV_LABELS = ['Fondamentale', '1er renversement', '2ème renversement'];
const INV_SUFFIXES = ['(état fondamental)', '(1er renv.)', '(2ème renv.)'];

const getInversions = (rootName, rootOctave, type) => {
  const baseNotes = getChordNotes(rootName, rootOctave, type);
  const parseNote = (n) => {
    const m = n.match(/^([A-G]#?)(\d+)$/);
    return { name: m[1], octave: parseInt(m[2]) };
  };
  const parsed = baseNotes.map(parseNote);
  return [
    parsed.map(n => `${n.name}${n.octave}`),
    [
      `${parsed[1].name}${parsed[1].octave}`,
      `${parsed[2].name}${parsed[2].octave}`,
      `${parsed[0].name}${parsed[0].octave + 1}`,
    ],
    [
      `${parsed[2].name}${parsed[2].octave}`,
      `${parsed[0].name}${parsed[0].octave + 1}`,
      `${parsed[1].name}${parsed[1].octave + 1}`,
    ],
  ];
};

const CHORD_DATA = ROOTS.map(name => {
  const note = PIANO_NOTES.find(n => n.name === name && n.octave === 3);
  if (!note) return null;
  return {
    root: note,
    frenchName: FRENCH_NOTE_NAMES[name],
    major: getInversions(name, 3, 'major'),
    minor: getInversions(name, 3, 'minor'),
  };
}).filter(Boolean);

const ConnaitreRenversements = ({
  volume, reverb, compression, brightness, ambience, preset,
  onVolumeChange, onReverbChange, onCompressionChange, onBrightnessChange, onAmbienceChange, onPresetChange,
  playNote, stopNote, sustainActive, getVelocity, onBack,
}) => {
  const [index, setIndex] = useState(0);
  const [invIndex, setInvIndex] = useState(0);
  const [isMinor, setIsMinor] = useState(false);
  const chord = CHORD_DATA[index];
  const typeLabel = isMinor ? 'Mineur' : 'Majeur';
  const targetNotes = chord[isMinor ? 'minor' : 'major'][invIndex];
  const toFrench = (n) => FRENCH_NOTE_NAMES[n.replace(/\d+$/, '')];

  const play = useCallback(() => {
    targetNotes.forEach((note, i) => {
      setTimeout(() => playNote(note, 0.7), i * 80);
    });
  }, [targetNotes, playNote]);

  useEffect(() => { play(); }, [play]);

  const navChord = (dir) => {
    const next = (index + dir + CHORD_DATA.length) % CHORD_DATA.length;
    setIndex(next);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white">
      <div className="fixed inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-900/50 to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-amber-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <div className="flex items-center justify-between px-4 sm:px-8 py-4">
          <motion.button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors" whileHover={{ x: -3 }}>
            <ArrowLeft className="w-5 h-5" /> <span className="text-sm">Back</span>
          </motion.button>

          <div className="flex items-center gap-2">
            <motion.button onClick={() => navChord(-1)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors" whileTap={{ scale: 0.95 }}>
              <ChevronLeft className="w-4 h-4" /> <span className="text-xs hidden sm:inline">Précédent</span>
            </motion.button>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
              {CHORD_DATA.map((_, i) => (
                <button key={i} onClick={() => setIndex(i)}
                  className={`w-2 h-2 rounded-full transition-all ${i === index ? 'bg-amber-400 scale-125' : 'bg-zinc-600 hover:bg-zinc-500'}`}
                />
              ))}
            </div>

            <motion.button onClick={() => navChord(1)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors" whileTap={{ scale: 0.95 }}>
              <span className="text-xs hidden sm:inline">Suivant</span> <ChevronRight className="w-4 h-4" />
            </motion.button>

            <motion.button onClick={() => setIsMinor(p => !p)}
              className={`px-3 py-1.5 rounded-lg border transition-colors text-xs font-semibold ${isMinor ? 'bg-rose-500/20 border-rose-500/30 text-rose-300' : 'bg-cyan-500/20 border-cyan-500/30 text-cyan-300'}`}
              whileTap={{ scale: 0.95 }}
            >{isMinor ? 'Mineur' : 'Majeur'}</motion.button>

            <motion.button onClick={play} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors text-xs" whileTap={{ scale: 0.95 }}>
              ▶ Jouer
            </motion.button>
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4 pb-8">
          <AnimatePresence mode="wait">
            <motion.div key={`${index}-${invIndex}-${isMinor}`}
              initial={{ scale: 0.5, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.5, opacity: 0, y: -20 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="text-center"
            >
              <span className="text-xs text-zinc-500 uppercase tracking-widest mb-2 block">
                {chord.frenchName} {typeLabel} — {index + 1}/{CHORD_DATA.length}
              </span>
              <span className={`text-4xl sm:text-5xl md:text-6xl font-bold bg-gradient-to-r ${isMinor ? 'from-rose-200 to-pink-400' : 'from-amber-200 to-orange-400'} text-transparent bg-clip-text`}>
                {chord.frenchName} {typeLabel}
              </span>
              <span className="block text-lg text-zinc-400 mt-2">{INV_LABELS[invIndex]}</span>

              {/* Inversion tabs */}
              <div className="flex justify-center gap-2 mt-6">
                {[0, 1, 2].map(i => (
                  <motion.button key={i} onClick={() => setInvIndex(i)}
                    className={`px-4 py-2 rounded-lg border text-xs font-bold transition-all ${
                      invIndex === i
                        ? `${isMinor ? 'bg-rose-500/20 border-rose-500/30 text-rose-300' : 'bg-amber-500/20 border-amber-500/30 text-amber-300'}`
                        : 'bg-white/5 border-white/10 text-zinc-500 hover:text-white'
                    }`}
                    whileTap={{ scale: 0.95 }}
                  >{INV_LABELS[i]}</motion.button>
                ))}
              </div>

              <div className="flex justify-center gap-3 mt-4">
                {targetNotes.map(noteName => (
                  <span key={noteName} className="text-sm text-zinc-400 font-mono bg-white/5 px-3 py-1 rounded-md border border-white/10">
                    {toFrench(noteName)}
                  </span>
                ))}
              </div>
              <div className="mt-2 text-xs text-zinc-600">
                {targetNotes.map(n => toFrench(n)).join(' · ')} <span className="text-zinc-700">{INV_SUFFIXES[invIndex]}</span>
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
            <motion.button onClick={() => navChord(-1)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors text-sm" whileTap={{ scale: 0.95 }}>
              <ChevronLeft className="w-4 h-4" /> Précédent
            </motion.button>
            <span className="text-sm text-zinc-500 font-mono">{chord.frenchName} {typeLabel} — {INV_LABELS[invIndex]}</span>
            <motion.button onClick={() => navChord(1)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 transition-colors text-sm" whileTap={{ scale: 0.95 }}>
              Suivant <ChevronRight className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConnaitreRenversements;
