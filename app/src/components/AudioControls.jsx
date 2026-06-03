import { useState } from 'react';
import { motion } from 'framer-motion';

const Knob = ({ label, value, min, max, step, onChange, size = 'sm', color = 'amber' }) => {
  const [isDragging, setIsDragging] = useState(false);
  const percentage = ((value - min) / (max - min)) * 100;
  const rotation = -135 + (percentage / 100) * 270;
  const sizeClass = size === 'sm' ? 'w-12 h-12' : 'w-16 h-16';

  const handleMouseDown = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const centerY = rect.top + rect.height / 2;
    setIsDragging(true);

    const onMove = (me) => {
      const dy = centerY - me.clientY;
      const range = max - min;
      const newVal = Math.min(max, Math.max(min, min + (dy / 120) * range));
      onChange(Math.round(newVal / step) * step);
    };

    const onUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const colorMap = {
    amber: { active: 'from-amber-400 to-amber-600', glow: 'shadow-amber-400/30', track: 'bg-amber-500/20' },
    purple: { active: 'from-purple-400 to-purple-600', glow: 'shadow-purple-400/30', track: 'bg-purple-500/20' },
    cyan: { active: 'from-cyan-400 to-cyan-600', glow: 'shadow-cyan-400/30', track: 'bg-cyan-500/20' },
    rose: { active: 'from-rose-400 to-rose-600', glow: 'shadow-rose-400/30', track: 'bg-rose-500/20' },
  };
  const c = colorMap[color] || colorMap.amber;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className={`${sizeClass} rounded-full bg-zinc-800 border border-zinc-700 cursor-pointer relative ${isDragging ? 'scale-105' : ''}`}
        onMouseDown={handleMouseDown}
      >
        <div className={`absolute inset-1 rounded-full bg-gradient-to-b from-zinc-700 to-zinc-900 border border-zinc-600 ${isDragging ? c.glow : ''}`}>
          <motion.div
            className={`absolute inset-0 rounded-full bg-gradient-to-br from-transparent ${c.track}`}
            style={{ opacity: percentage / 100 }}
          />
          <motion.div
            className={`absolute bottom-3 left-1/2 w-[3px] h-4 rounded-full bg-gradient-to-t ${c.active} shadow-lg`}
            style={{ originX: '0%', originY: '100%' }}
            animate={{ rotate: rotation }}
            transition={{ type: 'spring', stiffness: 200, damping: 25 }}
          />
        </div>
        <div className="absolute top-0.5 left-1/2 -translate-x-1/2 w-[5px] h-[5px] rounded-full bg-white/20" />
      </div>
      <span className="text-[9px] text-zinc-500 uppercase tracking-wider font-medium">{label}</span>
      <span className="text-[10px] font-mono text-zinc-400">{Math.round(value)}</span>
    </div>
  );
};

const Slider = ({ label, value, min, max, step, onChange, color = 'amber' }) => {
  const percentage = ((value - min) / (max - min)) * 100;

  const colorMap = {
    amber: 'from-amber-400 to-amber-500',
    purple: 'from-purple-400 to-purple-500',
    cyan: 'from-cyan-400 to-cyan-500',
    rose: 'from-rose-400 to-rose-500',
  };
  const barColor = colorMap[color] || colorMap.amber;

  return (
    <div className="flex items-center gap-3">
      <span className="text-[10px] text-zinc-500 uppercase tracking-wider min-w-[70px] text-right">{label}</span>
      <div
        className="relative w-20 h-2 bg-zinc-800 rounded-full border border-zinc-700 cursor-pointer"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const range = max - min;
          const newVal = Math.min(max, Math.max(min, min + (x / rect.width) * range));
          onChange(Math.round(newVal / step) * step);
        }}
      >
        <div className="absolute inset-0 rounded-full overflow-hidden">
          <motion.div
            className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
            animate={{ width: `${percentage}%` }}
            transition={{ type: 'spring', stiffness: 200, damping: 25 }}
          />
        </div>
        <motion.div
          className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-zinc-200 rounded-full shadow-md border border-zinc-400 cursor-pointer"
          animate={{ left: `${percentage}%`, marginLeft: '-6px' }}
          transition={{ type: 'spring', stiffness: 200, damping: 25 }}
        />
      </div>
    </div>
  );
};

const PresetButton = ({ label, active, onClick }) => (
  <motion.button
    onClick={onClick}
    className={`px-2 py-1 text-[9px] uppercase tracking-widest font-bold rounded border transition-colors ${
      active ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-zinc-800/50 border-zinc-700 text-zinc-500 hover:text-zinc-300'
    }`}
    whileTap={{ scale: 0.95 }}
  >
    {label}
  </motion.button>
);

const AudioControls = ({
  volume, onVolumeChange,
  reverb, onReverbChange,
  compression, onCompressionChange,
  brightness, onBrightnessChange,
  ambience, onAmbienceChange,
  sustainActive,
  preset, onPresetChange,
}) => {
  return (
    <div className="bg-gradient-to-b from-red-600 to-red-700 border border-red-500/30 rounded-xl p-4 shadow-2xl">
      <div className="flex flex-wrap items-end gap-5">
        <div className="flex items-center gap-3">
          <Knob label="Volume" value={volume} min={0} max={100} step={1} onChange={onVolumeChange} color="amber" />
          <Knob label="Reverb" value={reverb} min={0} max={100} step={1} onChange={onReverbChange} color="cyan" />
          <Knob label="Compress" value={compression} min={0} max={100} step={1} onChange={onCompressionChange} color="rose" />
          <Knob label="Bright" value={brightness} min={0} max={100} step={1} onChange={onBrightnessChange} color="amber" />
          <Knob label="Ambience" value={ambience} min={0} max={100} step={1} onChange={onAmbienceChange} color="purple" />
        </div>

        <div className="w-px h-16 bg-zinc-800" />

        <div className="flex flex-col gap-2">
          <span className="text-[9px] text-zinc-600 uppercase tracking-widest font-medium">Preset</span>
          <div className="flex gap-1">
            {['studio', 'concert', 'cinematic'].map((p) => (
              <PresetButton key={p} label={p} active={preset === p} onClick={() => onPresetChange(p)} />
            ))}
          </div>
        </div>

        <div className="w-px h-16 bg-zinc-800" />

        <div className="flex items-center gap-2">
          <motion.div
            animate={{ scale: sustainActive ? [1, 1.1, 1] : 1 }}
            transition={{ repeat: sustainActive ? Infinity : 0, duration: 0.8 }}
            className={`w-3 h-6 rounded-sm border ${sustainActive ? 'bg-amber-400 border-amber-500 shadow-lg shadow-amber-400/40' : 'bg-zinc-800 border-zinc-700'}`}
          />
          <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Sustain</span>
          <span className="text-[9px] font-mono text-zinc-600">[SPACE]</span>
        </div>
      </div>
    </div>
  );
};

export { AudioControls, Knob, Slider };
