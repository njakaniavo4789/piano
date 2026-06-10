import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import LandingPage from './components/LandingPage';
import NoteMode from './components/NoteMode';
import ChordMode from './components/ChordMode';
import MelodyMode from './components/MelodyMode';
import ChatMode from './components/ChatMode';
import RenversementMode from './components/RenversementMode';
import RythmeMode from './components/RythmeMode';
import PianoGuideMode from './components/PianoGuideMode';
import ConnaitreAccords from './components/ConnaitreAccords';
import SolfegeMode from './components/SolfegeMode';
import ConnaitreRenversements from './components/ConnaitreRenversements';
import YouTubeMode from './components/YouTubeMode';
import AIExercisesMode from './components/AIExercisesMode';
import Accord7Mode from './components/Accord7Mode';
import SuiteAccordsMode from './components/SuiteAccordsMode';
import ExoIndependanceMode from './components/ExoIndependanceMode';
import NoteRecognition from './components/NoteRecognition';
import ComingSoon from './components/ComingSoon';
import { usePianoSound } from './hooks/usePianoSound';

const App = () => {
  const [mode, setMode] = useState('landing');
  const [volume, setVolume] = useState(70);
  const [reverb, setReverb] = useState(35);
  const [compression, setCompression] = useState(30);
  const [brightness, setBrightness] = useState(60);
  const [ambience, setAmbience] = useState(40);
  const [preset, setPreset] = useState('studio');

  const {
    initialize, playNote, stopNote,
    setVolume: setAudioVolume, setReverbWet,
    setCompression: setAudioCompression,
    setEqHigh, setPreset: setAudioPreset,
    sustainActive, getVelocityFromDuration,
    ensureAudio,
  } = usePianoSound();

  const handleSelectMode = async (selectedMode) => {
    await initialize();
    setMode(selectedMode);
  };

  useEffect(() => { setAudioVolume(volume); }, [volume, setAudioVolume]);
  useEffect(() => { setReverbWet(reverb); }, [reverb, setReverbWet]);
  useEffect(() => { setAudioCompression(compression); }, [compression, setAudioCompression]);
  useEffect(() => { setEqHigh(brightness * 0.08 - 4); }, [brightness, setEqHigh]);
  useEffect(() => { setAudioPreset(preset); }, [preset, setAudioPreset]);

  const pianoProps = {
    volume, reverb, compression, brightness, ambience, preset,
    onVolumeChange: setVolume,
    onReverbChange: setReverb,
    onCompressionChange: setCompression,
    onBrightnessChange: setBrightness,
    onAmbienceChange: setAmbience,
    onPresetChange: setPreset,
    playNote, stopNote, sustainActive, getVelocity: getVelocityFromDuration,
  };

  return (
    <AnimatePresence mode="wait">
      {mode === 'landing' && (
        <motion.div key="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <LandingPage onSelectMode={handleSelectMode} onAudioReady={ensureAudio} />
        </motion.div>
      )}
      {mode === 'note' && (
        <motion.div key="note" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <NoteMode {...pianoProps} onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'chord' && (
        <motion.div key="chord" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <ChordMode {...pianoProps} onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'melody' && (
        <motion.div key="melody" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <MelodyMode {...pianoProps} onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'chat' && (
        <motion.div key="chat" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <ChatMode onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'renversement' && (
        <motion.div key="renversement" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <RenversementMode {...pianoProps} onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'accord-7' && (
        <motion.div key="accord-7" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <Accord7Mode {...pianoProps} onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'exo-independance' && (
        <motion.div key="exo-independance" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <ExoIndependanceMode {...pianoProps} onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'suite-accords' && (
        <motion.div key="suite-accords" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <SuiteAccordsMode {...pianoProps} onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'note-recognition' && (
        <motion.div key="note-recognition" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <NoteRecognition onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'rythme' && (
        <motion.div key="rythme" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <RythmeMode {...pianoProps} onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'piano-guide' && (
        <motion.div key="piano-guide" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <PianoGuideMode onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'connaitre-accords' && (
        <motion.div key="connaitre-accords" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <ConnaitreAccords {...pianoProps} onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'connaitre-renversements' && (
        <motion.div key="connaitre-renversements" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <ConnaitreRenversements {...pianoProps} onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'solfege' && (
        <motion.div key="solfege" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <SolfegeMode onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'youtube' && (
        <motion.div key="youtube" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <YouTubeMode onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'ai-exercises' && (
        <motion.div key="ai-exercises" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <AIExercisesMode onBack={() => setMode('landing')} />
        </motion.div>
      )}
      {mode === 'coming-soon' && (
        <motion.div key="coming-soon" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <ComingSoon onBack={() => setMode('landing')} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default App;
