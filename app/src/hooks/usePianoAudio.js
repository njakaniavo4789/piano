import { useState, useRef, useCallback, useEffect } from 'react';
import * as Tone from 'tone';

export const usePianoAudio = () => {
  const [isReady, setIsReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sustainActive, setSustainActive] = useState(false);
  const synthRef = useRef(null);
  const chorusRef = useRef(null);
  const reverbRef = useRef(null);
  const compressorRef = useRef(null);
  const eqRef = useRef(null);
  const masterGainRef = useRef(null);
  const initializedRef = useRef(false);

  const initialize = useCallback(async () => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    setLoading(true);

    try {
      await Tone.start();

      masterGainRef.current = new Tone.Gain(0.85).toDestination();

      compressorRef.current = new Tone.Compressor({
        threshold: -26, ratio: 2.5, attack: 0.005, release: 0.3, knee: 6,
      }).connect(masterGainRef.current);

      eqRef.current = new Tone.EQ3({
        low: -1, mid: 1, high: 2, lowFrequency: 200, highFrequency: 4000,
      }).connect(compressorRef.current);

      chorusRef.current = new Tone.Chorus(3, 1.5, 0.2).start();
      chorusRef.current.connect(eqRef.current);

      reverbRef.current = new Tone.Reverb({
        decay: 2.5, wet: 0.28, preDelay: 0.05,
      }).connect(eqRef.current);

      synthRef.current = new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: 1.5,
        modulationIndex: 0.8,
        oscillator: { type: "sine" },
        envelope: { attack: 0.003, decay: 0.5, sustain: 0.05, release: 1.8 },
        modulation: {
          oscillator: { type: "triangle" },
          envelope: { attack: 0.01, decay: 0.3, sustain: 0.1, release: 0.8 },
        },
        volume: -6,
      });

      synthRef.current.connect(chorusRef.current);
      synthRef.current.connect(reverbRef.current);

      setIsReady(true);
      setLoading(false);
    } catch {
      initializedRef.current = false;
      setLoading(false);
    }
  }, []);

  const playNote = useCallback((note, velocity = 0.7) => {
    if (!synthRef.current) return;
    try {
      synthRef.current.triggerAttack(note, Tone.now(), velocity);
    } catch { /* ignore */ }
  }, []);

  const stopNote = useCallback((note) => {
    if (!synthRef.current) return;
    try {
      synthRef.current.triggerRelease(note);
    } catch { /* ignore */ }
  }, []);

  const setVolume = useCallback((vol) => {
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = vol / 100;
    }
  }, []);

  const setReverbWet = useCallback((wet) => {
    if (reverbRef.current) {
      reverbRef.current.wet.value = wet / 100;
    }
  }, []);

  const setCompression = useCallback((val) => {
    if (compressorRef.current) {
      compressorRef.current.ratio.value = 1 + (val / 100) * 6;
    }
  }, []);

  const setEqHigh = useCallback((val) => {
    if (eqRef.current) {
      eqRef.current.high.value = val;
    }
  }, []);

  const setPreset = useCallback(() => {}, []);

  const setSustain = useCallback((down) => {
    setSustainActive(down);
  }, []);

  const getVelocityFromDuration = useCallback((durationMs) => {
    if (durationMs < 30) return 0.95;
    if (durationMs < 80) return 0.85;
    if (durationMs < 150) return 0.7;
    if (durationMs < 250) return 0.5;
    if (durationMs < 400) return 0.3;
    return 0.15;
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        setSustain(true);
      }
    };
    const handleKeyUp = (e) => {
      if (e.code === 'Space') setSustain(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [setSustain]);

  useEffect(() => {
    return () => {
      try {
        synthRef.current?.dispose();
        chorusRef.current?.dispose();
        reverbRef.current?.dispose();
        compressorRef.current?.dispose();
        eqRef.current?.dispose();
        masterGainRef.current?.dispose();
      } catch { /* ignore */ }
    };
  }, []);

  return {
    initialize, isReady, loading,
    playNote, stopNote,
    setVolume, setReverbWet, setCompression, setEqHigh, setPreset,
    setSustain, sustainActive, getVelocityFromDuration,
    getAnalyser: () => null,
  };
};
