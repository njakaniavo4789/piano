import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';

const PianoKey = ({ note, isActive, isTarget, onNoteOn, onNoteOff, position, getVelocity }) => {
  const [isPressed, setIsPressed] = useState(false);
  const showPressed = isPressed || isActive;
  const isBlack = note.type === 'black';

  const handleNoteOn = useCallback((e) => {
    e?.preventDefault();
    setIsPressed(true);
    if (onNoteOn) onNoteOn(note, 0.75);
  }, [note, onNoteOn]);

  const handleNoteOff = useCallback((e) => {
    e?.preventDefault();
    setIsPressed(false);
    if (onNoteOff) onNoteOff(note);
  }, [note, onNoteOff]);

  return (
    <motion.div
      className={`
        absolute cursor-pointer select-none
        ${isBlack
          ? 'w-[14px] sm:w-[16px] h-[65px] sm:h-[80px] z-20'
          : 'w-[21px] sm:w-[23px] h-[95px] sm:h-[115px] z-10'
        }
      `}
      style={{
        left: `${position}px`,
        ...(isBlack && { marginLeft: '-7px' })
      }}
      animate={{
        y: showPressed ? 3 : 0,
        scale: showPressed && !isBlack ? 0.95 : 1,
      }}
      transition={{ type: "spring", stiffness: 700, damping: 25, mass: 0.25 }}
      onMouseDown={handleNoteOn}
      onMouseUp={handleNoteOff}
      onMouseLeave={handleNoteOff}
      onTouchStart={handleNoteOn}
      onTouchEnd={handleNoteOff}
    >
      <motion.div
        className={`
          w-full h-full relative overflow-hidden
          ${isBlack ? 'rounded-sm' : 'rounded-b-xl'}
        `}
        animate={{
          background: showPressed
            ? isBlack ? '#2a2d32' : isTarget ? '#d5d1cc' : '#d8dce0'
            : isBlack ? isTarget ? '#4a4045' : '#3d4045'
            : isTarget ? '#f0f0ec' : '#f2f4f6',
          boxShadow: showPressed
            ? isBlack
              ? 'inset 3px 3px 6px #1e2024, inset -2px -2px 4px #3a3d42'
              : isTarget
                ? 'inset 6px 6px 12px #c0b8b0, inset -4px -4px 8px #f0ece8, 0 0 16px rgba(251,191,36,0.25)'
                : 'inset 6px 6px 12px #b8bcc0, inset -4px -4px 8px #f8fcff'
            : isTarget
              ? '10px 10px 20px #909498, -10px -10px 20px #d0d4d8, 0 0 20px rgba(251,191,36,0.12)'
              : isBlack
                ? '5px 7px 12px #909498, -4px -4px 8px #d0d4d8'
                : '10px 10px 20px #909498, -10px -10px 20px #d0d4d8',
        }}
        transition={{ duration: 0.1 }}
      >
        {!isBlack && (
          <>
            <div className="absolute top-0 left-0 right-0 h-[4px] bg-gradient-to-b from-white/80 to-transparent rounded-t" />
            <div className="absolute bottom-0 left-[2px] right-[2px] h-[2px] bg-gradient-to-t from-zinc-400/30 to-transparent rounded-b" />
            <div className="absolute left-0 top-1 bottom-1 w-[1px] bg-gradient-to-b from-zinc-300/40 via-zinc-400/15 to-zinc-300/40" />
            <div className="absolute right-0 top-1 bottom-1 w-[1px] bg-gradient-to-b from-zinc-300/30 via-zinc-400/10 to-zinc-300/30" />
          </>
        )}
        {isBlack && (
          <>
            <div className="absolute top-0 left-1 right-1 h-1/3 bg-gradient-to-b from-white/[0.08] to-transparent rounded-t-sm" />
            <div className="absolute bottom-0 left-1 right-1 h-[1px] bg-gradient-to-r from-transparent via-zinc-500/30 to-transparent" />
          </>
        )}
        {isTarget && (
          <motion.div
            className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)]"
            animate={{ scale: [1, 1.8, 1], opacity: [1, 0.25, 1] }}
            transition={{ repeat: Infinity, duration: 1, ease: "easeInOut" }}
          />
        )}
      </motion.div>
    </motion.div>
  );
};

export default PianoKey;
