import { useState, useRef, useCallback, useEffect } from 'react';
import * as Tone from 'tone';

const SAMPLE_BASE = 'https://gleitz.github.io/midi-js-soundfonts/MusyngKite/acoustic_grand_piano-mp3/';

const SHARP_MAP = { 'C#': 'Cs', 'D#': 'Ds', 'F#': 'Fs', 'G#': 'Gs', 'A#': 'As' };
const toToneNote = (name) => SHARP_MAP[name] || name;

const SHARP_TO_FLAT = { 'Cs': 'Db', 'Ds': 'Eb', 'Fs': 'Gb', 'Gs': 'Ab', 'As': 'Bb' };

const generateSampleUrls = () => {
  const notes = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
  const urls = {};
  for (let o = 0; o <= 8; o++) {
    const max = o === 8 ? 0 : 11;
    for (let i = 0; i <= max; i++) {
      const toneNote = `${notes[i]}${o}`;
      const fileName = `${SHARP_TO_FLAT[toneNote] || toneNote}.mp3`;
      urls[toneNote] = fileName;
    }
  }
  return urls;
};

export const usePianoSound = () => {
  const [isReady, setIsReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sustainActive, setSustainActive] = useState(false);
  const [sampleStatus, setSampleStatus] = useState('pending');

  const samplerRef = useRef(null);
  const fallbackRef = useRef(null);
  const reverbRef = useRef(null);
  const eqRef = useRef(null);
  const compressorRef = useRef(null);
  const masterGainRef = useRef(null);
  const initializedRef = useRef(false);

  const initialize = useCallback(async () => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    setLoading(true);

    try {
      await Tone.start();

      // Master output
      masterGainRef.current = new Tone.Gain(0.85).toDestination();

      // Compressor — glue léger pour préserver la dynamique du piano
      compressorRef.current = new Tone.Compressor({
        threshold: -24, ratio: 1.8, attack: 0.012, release: 0.5, knee: 6,
      }).connect(masterGainRef.current);

      // EQ3 — courbe grand piano: basses pleines, médiums naturels, aigus brillants
      eqRef.current = new Tone.EQ3({
        low: 2.8, mid: 0, high: 2.5,
        lowFrequency: 220, highFrequency: 4000,
      }).connect(compressorRef.current);

      // Reverb — salle de concert, généreuse mais naturelle
      reverbRef.current = new Tone.Reverb({
        decay: 3.0, wet: 0.22, preDelay: 0.04,
      }).connect(eqRef.current);

      // Fallback synth — piano à queue par synthèse à deux voix (DuoSynth)
      // voice0 = corps de la note (triangle, chaleureux)
      // voice1 = attaque + brillant (sine, rapide, aérien)
      fallbackRef.current = new Tone.PolySynth(Tone.DuoSynth, {
        voice0: {
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.003, decay: 2.0, sustain: 0.02, release: 3.5 },
          filter: { type: 'lowpass', Q: 1, rolloff: -12 },
          filterEnvelope: { attack: 0.005, decay: 0.3, sustain: 0.4, release: 1.0, baseFrequency: 300, octaves: 2.5, exponent: 2 },
        },
        voice1: {
          oscillator: { type: 'sine' },
          envelope: { attack: 0.002, decay: 1.0, sustain: 0.01, release: 2.5 },
          filter: { type: 'highpass', Q: 0.5, rolloff: -12 },
          filterEnvelope: { attack: 0.002, decay: 0.5, sustain: 0.2, release: 1.0, baseFrequency: 800, octaves: 1.5, exponent: 2 },
        },
        harmonicity: 1.0,
        vibratoAmount: 0,
        volume: -2,
      }).connect(reverbRef.current);

      // Sampler
      const urls = generateSampleUrls();
      const sampler = new Tone.Sampler({
        urls,
        baseUrl: SAMPLE_BASE,
        release: 3.5,
        attack: 0.003,
        onload: () => {
          sampler.connect(reverbRef.current);
          samplerRef.current = sampler;
          if (fallbackRef.current) {
            fallbackRef.current.dispose();
            fallbackRef.current = null;
          }
          setSampleStatus('samples');
        },
        onerror: () => {
          setSampleStatus('synth');
        },
      });

      setTimeout(() => {
        if (!samplerRef.current) {
          setSampleStatus('synth');
        }
      }, 4000);

      setIsReady(true);
      setLoading(false);
    } catch {
      initializedRef.current = false;
      setLoading(false);
    }
  }, []);

  const getSource = () => samplerRef.current || fallbackRef.current;

  const playNote = useCallback((note, velocity = 0.75) => {
    const src = getSource();
    if (!src) return;
    try {
      const vel = Math.max(0.05, Math.min(1, velocity));
      src.triggerAttack(note, Tone.now(), vel);
    } catch { /* ignore */ }
  }, []);

  const stopNote = useCallback((note) => {
    const src = getSource();
    if (!src) return;
    try { src.triggerRelease(note); } catch { /* ignore */ }
  }, []);

  const setVolume = useCallback((vol) => {
    if (masterGainRef.current) masterGainRef.current.gain.value = vol / 100;
  }, []);

  const setReverbWet = useCallback((wet) => {
    if (reverbRef.current) reverbRef.current.wet.value = wet / 100;
  }, []);

  const setCompression = useCallback((val) => {
    if (compressorRef.current) {
      const ratio = 1 + (val / 100) * 5;
      const threshold = -20 - (val / 100) * 12;
      compressorRef.current.ratio.value = ratio;
      compressorRef.current.threshold.value = threshold;
    }
  }, []);

  const setEqHigh = useCallback((val) => {
    if (eqRef.current) eqRef.current.high.value = val;
  }, []);

  const setPreset = useCallback(() => {}, []);

  const setSustain = useCallback((down) => {
    setSustainActive(down);
  }, []);

  const getVelocityFromDuration = useCallback((ms) => {
    if (ms < 30) return 0.95;
    if (ms < 80) return 0.85;
    if (ms < 150) return 0.7;
    if (ms < 250) return 0.5;
    if (ms < 400) return 0.3;
    return 0.15;
  }, []);

  useEffect(() => {
    const onDown = (e) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        setSustain(true);
      }
    };
    const onUp = (e) => {
      if (e.code === 'Space') setSustain(false);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [setSustain]);

  useEffect(() => {
    return () => {
      [samplerRef, fallbackRef, reverbRef, eqRef, compressorRef, masterGainRef].forEach(ref => {
        try { ref.current?.dispose(); } catch { /* ignore */ }
      });
    };
  }, []);

  const ensureAudio = useCallback(async () => {
    try { await Tone.start(); } catch { /* context may already be running */ }
  }, []);

  return {
    initialize, isReady, loading, sampleStatus,
    playNote, stopNote,
    setVolume, setReverbWet, setCompression, setEqHigh, setPreset,
    setSustain, sustainActive, getVelocityFromDuration,
    ensureAudio,
  };
};
