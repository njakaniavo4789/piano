import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { PIANO_NOTES } from '../utils/musicTheory';
import PianoKey from './PianoKey';
import { AudioControls } from './AudioControls';

const Piano = ({
  volume, reverb, compression, brightness, ambience, preset,
  onVolumeChange, onReverbChange, onCompressionChange, onBrightnessChange, onAmbienceChange, onPresetChange,
  targetNotes = [], playNote, stopNote, sustainActive, getVelocity,
}) => {
  const [activeNotes, setActiveNotes] = useState(new Set());

  const handleNoteOn = useCallback((note, velocity = 0.7) => {
    playNote(note.fullName, velocity);
    setActiveNotes(prev => new Set([...prev, note.fullName]));
  }, [playNote]);

  const handleNoteOff = useCallback((note) => {
    stopNote(note.fullName);
    setActiveNotes(prev => {
      const newSet = new Set(prev);
      newSet.delete(note.fullName);
      return newSet;
    });
  }, [stopNote]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.repeat) return;
      const note = PIANO_NOTES.find(n => n.key === e.key.toUpperCase() || n.key === e.key);
      if (note) {
        e.preventDefault();
        handleNoteOn(note, 0.8);
      }
    };
    const handleKeyUp = (e) => {
      const note = PIANO_NOTES.find(n => n.key === e.key.toUpperCase() || n.key === e.key);
      if (note) handleNoteOff(note);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleNoteOn, handleNoteOff]);

  const whiteKeyPositions = [];
  let currentPosition = 0;
  PIANO_NOTES.forEach(note => {
    if (note.type === 'white') {
      whiteKeyPositions.push({ ...note, position: currentPosition });
      currentPosition += 24;
    }
  });

  const blackKeyPositions = [];
  PIANO_NOTES.forEach(note => {
    if (note.type === 'black') {
      const whiteNoteBefore = note.fullName.replace('#', '');
      const whiteKey = whiteKeyPositions.find(w =>
        w.fullName === whiteNoteBefore || (w.name + w.octave) === whiteNoteBefore
      );
      if (whiteKey) {
        blackKeyPositions.push({ ...note, position: whiteKey.position + 16 });
      }
    }
  });

  return (
    <div className="w-full max-w-[1400px] mx-auto px-2 sm:px-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative"
      >
        <AudioControls
          volume={volume}
          onVolumeChange={onVolumeChange}
          reverb={reverb}
          onReverbChange={onReverbChange}
          compression={compression}
          onCompressionChange={onCompressionChange}
          brightness={brightness}
          onBrightnessChange={onBrightnessChange}
          ambience={ambience}
          onAmbienceChange={onAmbienceChange}
          preset={preset}
          onPresetChange={onPresetChange}
          sustainActive={sustainActive}
        />

        <div className="mt-3 relative bg-gradient-to-b from-red-600 to-red-700 rounded-b-xl shadow-2xl border-t border-red-500/30">
          <div className="relative">
            <div className="absolute top-2 left-4 w-2.5 h-2.5 rounded-full bg-gradient-to-br from-zinc-300 to-zinc-500 border border-zinc-600 shadow-inner">
              <div className="absolute top-[2px] left-[2px] w-1 h-1 bg-white/40 rounded-full" />
            </div>
            <div className="absolute top-2 right-4 w-2.5 h-2.5 rounded-full bg-gradient-to-br from-zinc-300 to-zinc-500 border border-zinc-600 shadow-inner">
              <div className="absolute top-[2px] left-[2px] w-1 h-1 bg-white/40 rounded-full" />
            </div>
          </div>
          <div className="relative bg-[#b0b4b8] m-3 rounded-lg shadow-[inset_6px_6px_12px_#909498,_inset_-6px_-6px_12px_#d0d4d8]">
            <div className="relative p-2 overflow-x-auto scrollbar-hide">
              <div className="relative" style={{
                width: `${whiteKeyPositions.length * 24}px`,
                minWidth: '100%',
                height: '120px'
              }}>
                {whiteKeyPositions.map((note) => (
                  <PianoKey
                    key={note.fullName}
                    note={note}
                    isActive={activeNotes.has(note.fullName)}
                    isTarget={targetNotes.includes(note.fullName)}
                    onNoteOn={handleNoteOn}
                    onNoteOff={handleNoteOff}
                    position={note.position}
                    getVelocity={getVelocity}
                  />
                ))}
                {blackKeyPositions.map((note) => (
                  <PianoKey
                    key={note.fullName}
                    note={note}
                    isActive={activeNotes.has(note.fullName)}
                    isTarget={targetNotes.includes(note.fullName)}
                    onNoteOn={handleNoteOn}
                    onNoteOff={handleNoteOff}
                    position={note.position}
                    getVelocity={getVelocity}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Piano;
