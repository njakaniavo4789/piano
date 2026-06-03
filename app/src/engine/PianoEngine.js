import * as Tone from 'tone';

const NOTES = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];

const generateNoteMap = () => {
  const map = {};
  for (let octave = 0; octave <= 8; octave++) {
    const maxIdx = octave === 8 ? 0 : 11;
    for (let i = 0; i <= maxIdx; i++) {
      const note = `${NOTES[i]}${octave}`;
      const fileName = note.replace('s', '#');
      map[note] = `${fileName}.mp3`;
    }
  }
  return map;
};

export class PianoEngine {
  constructor() {
    this.sampler = null;
    this.fallbackSynth = null;
    this.sustainPedal = false;
    this.sustainedNotes = new Set();
    this.activeNotes = new Map();
    this.loaded = false;
    this.mainOutput = null;
    this.reverbSend = null;
  }

  async initialize(baseUrl = '/sounds/piano/') {
    this.masterGain = new Tone.Gain(0.85).toDestination();
    this.mainOutput = new Tone.Gain(0.7).connect(this.masterGain);

    this.reverbSend = new Tone.Gain(0.15).connect(this.masterGain);
    this.reverbEffect = new Tone.Reverb({ decay: 3, wet: 0.4 }).connect(this.reverbSend);

    this.fallbackSynth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 1.5,
      modulationIndex: 0.8,
      oscillator: { type: "sine" },
      envelope: { attack: 0.003, decay: 0.5, sustain: 0.05, release: 1.8 },
      modulation: {
        oscillator: { type: "triangle" },
        envelope: { attack: 0.01, decay: 0.3, sustain: 0.1, release: 0.8 },
      },
      volume: -6,
    }).connect(this.mainOutput);

    this.fallbackSynth.connect(this.reverbEffect);

    const urls = generateNoteMap();
    new Tone.Sampler({
      urls,
      baseUrl,
      release: 2.5,
      attack: 0.003,
      onload: () => {
        if (this.fallbackSynth) {
          this.fallbackSynth.dispose();
          this.fallbackSynth = null;
        }
        this.loaded = true;
      },
    });

    setTimeout(() => {
      if (!this.loaded) {
        this.loaded = true;
      }
    }, 2000);
  }

  noteOn(note, velocity = 0.7) {
    if (this.activeNotes.has(note)) {
      if (this.fallbackSynth) this.fallbackSynth.triggerRelease(note);
      this.activeNotes.delete(note);
    }

    const vel = Math.max(0.05, Math.min(1, velocity));
    const now = Tone.now();

    if (this.fallbackSynth) {
      this.fallbackSynth.triggerAttack(note, now, vel);
    }

    this.activeNotes.set(note, vel);
    if (this.sustainPedal) {
      this.sustainedNotes.add(note);
    }
  }

  noteOff(note) {
    if (this.sustainPedal) {
      this.sustainedNotes.add(note);
      return;
    }
    if (this.fallbackSynth) {
      this.fallbackSynth.triggerRelease(note);
    }
    this.activeNotes.delete(note);
  }

  setSustain(down) {
    this.sustainPedal = down;
    if (!down) {
      this.sustainedNotes.forEach(note => {
        if (this.fallbackSynth) this.fallbackSynth.triggerRelease(note);
        this.activeNotes.delete(note);
      });
      this.sustainedNotes.clear();
    }
  }

  get velocityCurve() {
    return {
      map: (timeMs) => {
        if (timeMs < 30) return 0.95;
        if (timeMs < 80) return 0.85;
        if (timeMs < 150) return 0.7;
        if (timeMs < 250) return 0.5;
        if (timeMs < 400) return 0.3;
        return 0.15;
      },
    };
  }

  setVolume(vol) {
    if (this.mainOutput) this.mainOutput.gain.value = vol / 100;
  }

  setReverbSend(wet) {
    if (this.reverbEffect) this.reverbEffect.wet.value = wet / 100;
  }

  dispose() {
    [this.sampler, this.fallbackSynth, this.reverbEffect, this.mainOutput, this.reverbSend].forEach(c => {
      try { c?.dispose(); } catch { /* ignore */ }
    });
    this.sampler = null;
    this.fallbackSynth = null;
    this.loaded = false;
  }
}
