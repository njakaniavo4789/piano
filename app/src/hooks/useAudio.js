import { useState, useEffect, useRef, useCallback } from 'react';
import * as Tone from 'tone';

export const useAudio = () => {
  const [isReady, setIsReady] = useState(false);
  const synthRef = useRef(null);
  const chorusRef = useRef(null);
  const reverbRef = useRef(null);
  const initializedRef = useRef(false);

  const initialize = useCallback(async () => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    try {
      await Tone.start();

      synthRef.current = new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: 1.5,
        modulationIndex: 0.8,
        oscillator: { type: "sine" },
        envelope: {
          attack: 0.002,
          decay: 0.5,
          sustain: 0.05,
          release: 1.5,
        },
        modulation: {
          oscillator: { type: "triangle" },
          envelope: {
            attack: 0.01,
            decay: 0.3,
            sustain: 0.1,
            release: 0.5,
          },
        },
        volume: -8,
      });

      chorusRef.current = new Tone.Chorus(3, 1.5, 0.2).start();

      reverbRef.current = new Tone.Reverb({
        decay: 2.5,
        wet: 0.28,
        preDelay: 0.05,
      }).toDestination();

      synthRef.current.connect(chorusRef.current);
      chorusRef.current.connect(reverbRef.current);
      setIsReady(true);
    } catch {
      initializedRef.current = false;
    }
  }, []);

  const playNote = useCallback((noteFullName) => {
    if (!synthRef.current) return;
    try { synthRef.current.triggerAttack(noteFullName); } catch { /* ignore */ }
  }, []);

  const stopNote = useCallback((noteFullName) => {
    if (!synthRef.current) return;
    try { synthRef.current.triggerRelease(noteFullName); } catch { /* ignore */ }
  }, []);

  const setVolume = useCallback((vol) => {
    if (synthRef.current) {
      synthRef.current.volume.value = (vol / 100) * 20 - 20;
    }
  }, []);

  const setReverbWet = useCallback((wet) => {
    if (reverbRef.current) {
      reverbRef.current.wet.value = wet / 100;
    }
  }, []);

  useEffect(() => {
    return () => {
      try {
        synthRef.current?.dispose();
        chorusRef.current?.dispose();
        reverbRef.current?.dispose();
      } catch { /* ignore */ }
    };
  }, []);

  return { initialize, isReady, playNote, stopNote, setVolume, setReverbWet };
};
