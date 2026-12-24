/**
 * Peaceful tropical Web Audio soundscape:
 * - Soft ocean wave ambience (filtered noise modulated like rolling surf)
 * - Gentle island melody (warm kalimba/marimba pentatonic notes & soft pad)
 * - Subtle UI & planting chimes
 */
class TropicalAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.oceanGain = null;
    this.musicGain = null;
    this.enabled = false;
    this.initialized = false;
    this.melodyTimer = null;
    this.chordIndex = 0;

    // C major / A minor tropical pentatonic chords
    this.chords = [
      [261.63, 329.63, 392.0], // C major
      [220.0, 261.63, 329.63], // A minor
      [174.61, 220.0, 261.63], // F major
      [196.0, 246.94, 293.66], // G major
    ];
    this.melodyNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  }

  init() {
    if (this.initialized) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);

    this.oceanGain = this.ctx.createGain();
    this.oceanGain.gain.value = 0.24;
    this.oceanGain.connect(this.masterGain);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.34;
    this.musicGain.connect(this.masterGain);

    this._createOceanAmbience();
    this._startMusicLoop();
    this.initialized = true;
  }

  _createOceanAmbience() {
    const bufferSize = this.ctx.sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Pink-ish noise for natural surf
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.02) * 0.7;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    filter.Q.value = 0.8;

    // Gentle wave swell LFO
    const swellLfo = this.ctx.createOscillator();
    swellLfo.type = 'sine';
    swellLfo.frequency.value = 0.14; // ~7s wave cycle

    const swellDepth = this.ctx.createGain();
    swellDepth.gain.value = 0.14;
    swellLfo.connect(swellDepth);
    swellDepth.connect(this.oceanGain.gain);

    // Filter shimmer LFO
    const freqDepth = this.ctx.createGain();
    freqDepth.gain.value = 180;
    swellLfo.connect(freqDepth);
    freqDepth.connect(filter.frequency);

    noise.connect(filter);
    filter.connect(this.oceanGain);

    noise.start();
    swellLfo.start();
  }

  _playPadChord(notes) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const duration = 5.2;

    notes.forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.value = freq;

      filter.type = 'lowpass';
      filter.frequency.value = 620;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 1.4);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(now);
      osc.stop(now + duration + 0.1);
    });
  }

  _playKalimbaNote(freq, delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const start = this.ctx.currentTime + delay;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.11, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.2);

    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.start(start);
    osc.stop(start + 1.3);
  }

  _startMusicLoop() {
    const tick = () => {
      if (this.enabled && this.ctx && this.ctx.state === 'running') {
        const chord = this.chords[this.chordIndex % this.chords.length];
        this._playPadChord(chord);

        // Sparse peaceful tropical melody notes
        const noteA = this.melodyNotes[Math.floor(Math.random() * this.melodyNotes.length)];
        const noteB = this.melodyNotes[Math.floor(Math.random() * this.melodyNotes.length)];
        const noteC = this.melodyNotes[Math.floor(Math.random() * (this.melodyNotes.length - 1))];

        this._playKalimbaNote(noteA, 0.3);
        if (Math.random() > 0.25) this._playKalimbaNote(noteB, 1.55);
        if (Math.random() > 0.35) this._playKalimbaNote(noteC, 2.95);

        this.chordIndex++;
      }
      this.melodyTimer = window.setTimeout(tick, 4200);
    };
    tick();
  }

  toggle() {
    if (!this.initialized) {
      this.init();
    }
    if (!this.ctx) return false;

    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;

    if (this.enabled) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.75, now, 0.25);
      this.playClick();
    } else {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.18);
    }
    return this.enabled;
  }

  playClick() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playPlantChime() {
    if (!this.ctx || !this.enabled) return;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      this._playKalimbaNote(n, i * 0.07);
    });
  }
}

window.tropicalAudio = new TropicalAudio();
