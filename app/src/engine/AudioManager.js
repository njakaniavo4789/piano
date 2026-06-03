import * as Tone from 'tone';

export class AudioManager {
  constructor() {
    this.initialized = false;
    this.chain = {};
  }

  initialize() {
    const masterGain = new Tone.Gain(0.85).toDestination();

    const compressor = new Tone.Compressor({
      threshold: -26,
      ratio: 2.5,
      attack: 0.005,
      release: 0.3,
      knee: 6,
    }).connect(masterGain);

    const eq = new Tone.EQ3({
      low: -1,
      mid: 1,
      high: 2,
      lowFrequency: 200,
      highFrequency: 4000,
    }).connect(compressor);

    const stereoWidener = new Tone.StereoWidener({
      width: 0.45,
    }).connect(eq);

    this.chain = { masterGain, compressor, eq, stereoWidener };

    const analyser = new Tone.Analyser({
      type: 'waveform',
      size: 1024,
    });
    this.analyser = analyser;
    stereoWidener.connect(analyser);

    this.initialized = true;
    return stereoWidener;
  }

  connectSampler(samplerOutput) {
    if (!this.initialized) return;
    samplerOutput.connect(this.chain.stereoWidener);
  }

  setVolume(val) {
    if (this.chain.masterGain) {
      this.chain.masterGain.gain.value = val / 100;
    }
  }

  setCompression(val) {
    if (this.chain.compressor) {
      const ratio = 1 + (val / 100) * 6;
      this.chain.compressor.ratio.value = ratio;
    }
  }

  setEqLow(val) {
    if (this.chain.eq) {
      this.chain.eq.low.value = (val / 100) * 8 - 4;
    }
  }

  setEqMid(val) {
    if (this.chain.eq) {
      this.chain.eq.mid.value = (val / 100) * 8 - 4;
    }
  }

  setEqHigh(val) {
    if (this.chain.eq) {
      this.chain.eq.high.value = (val / 100) * 8 - 4;
    }
  }

  setStereoWidth(val) {
    if (this.chain.stereoWidener) {
      this.chain.stereoWidener.width.value = val / 100;
    }
  }

  getAnalyser() {
    return this.analyser;
  }

  setPreset(preset) {
    const presets = {
      concert: { low: 1, mid: 2, high: 3, width: 0.6, compression: 40 },
      studio: { low: 0, mid: 1, high: 1.5, width: 0.3, compression: 25 },
      cinematic: { low: 3, mid: -1, high: 1, width: 0.8, compression: 55 },
    };
    const p = presets[preset] || presets.studio;
    this.setEqLow(p.low);
    this.setEqMid(p.mid);
    this.setEqHigh(p.high);
    this.setStereoWidth(p.width);
    this.setCompression(p.compression);
  }

  dispose() {
    Object.values(this.chain).forEach(c => {
      try { c.dispose(); } catch { /* ignore */ }
    });
    this.chain = {};
    this.initialized = false;
  }
}
