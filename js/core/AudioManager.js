// Pure Web Audio API romantic Christmas music box, warm ambient pads, hearth crackle & SFX.
// Zero broken external dependencies; also supports optional user-uploaded MP3/WAV tracks.

const CHORD_PROGRESSIONS = [
  // Warm major-7th winter waltz progressions (MIDI notes)
  [
    [53, 57, 60, 64], // Fmaj7
    [50, 53, 57, 60], // Dm7
    [55, 58, 62, 65], // Gm7 -> soft shift
    [48, 52, 55, 59]  // Cmaj7
  ],
  [
    [57, 60, 64, 67], // Am7
    [53, 57, 60, 64], // Fmaj7
    [48, 52, 55, 59], // Cmaj7
    [55, 59, 62, 65]  // G7
  ]
];

const MELODY_MOTIF = [
  72, 76, 79, 76, 74, 72, 69, 72,
  74, 77, 81, 79, 76, 74, 72, null,
  76, 79, 84, 81, 79, 76, 74, 76,
  77, 76, 74, 72, 71, 72, 76, null
];

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.crackleGain = null;
    this.volume = 0.55;
    this.muted = false;
    this.started = false;
    this.mood = 0;

    this.stepIndex = 0;
    this.musicTimer = null;
    this.bgAudio = document.getElementById('bg-music') || null;
    if (this.bgAudio) {
      this.bgAudio.loop = true;
      this.bgAudio.volume = this.muted ? 0 : this.volume;
    }
    this.santaAudio = document.getElementById('santa-audio') || null;
    if (this.santaAudio) {
      this.santaAudio.volume = this.muted ? 0 : Math.min(1, this.volume * 0.92);
    }
    this.customAudio = null;
    this.usingCustom = Boolean(this.bgAudio && this.bgAudio.getAttribute('src'));
    this.customObjectUrl = null;
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;

    // Gentle low-pass compressor/limiter so bells & fireworks stay silky
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -16;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 4;

    this.masterGain.connect(this.compressor);
    this.compressor.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.65;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.72;
    this.sfxGain.connect(this.masterGain);

    // Subtle fireplace crackle bed (World 5)
    this.crackleGain = this.ctx.createGain();
    this.crackleGain.gain.value = 0.0;
    this.crackleGain.connect(this.masterGain);
    this._createCrackleBed();

    return this.ctx;
  }

  _createCrackleBed() {
    const sampleRate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, sampleRate * 2, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const rand = Math.random();
      // Warm gentle crackle impulses over very soft filtered hiss
      data[i] = (rand > 0.996 ? (Math.random() * 2 - 1) * 0.55 : (Math.random() * 2 - 1) * 0.025);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    filter.Q.value = 0.6;

    noise.connect(filter);
    filter.connect(this.crackleGain);
    noise.start();
  }

  start() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    // iOS Safari silent-buffer unlock so music plays reliably after first tap
    try {
      const unlockBuf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = unlockBuf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {}
    if (this.started) {
      this._ensureActiveTrackPlaying();
      return;
    }
    this.started = true;

    // Ưu tiên phát file nhạc nền HTML (<audio id="bg-music" src="./LastChristmasWham.mp3">)
    if (this.bgAudio && this.bgAudio.getAttribute('src')) {
      this.bgAudio.volume = this.muted ? 0 : this.volume;
      const playPromise = this.bgAudio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Chỉ fallback sang hộp nhạc tổng hợp nếu file nhạc lỗi/không tải được
          if (this.bgAudio.error) {
            this.usingCustom = false;
            this._startSynthLoop();
          }
        });
      }
      this.setMood(this.mood);
      return;
    }

    this._startSynthLoop();
    this.setMood(this.mood);
  }

  _ensureActiveTrackPlaying() {
    const active = this.customAudio || this.bgAudio;
    if (active && !this.muted && active.paused) {
      active.volume = this.volume;
      active.play().catch(() => {});
    }
  }

  _startSynthLoop() {
    if (this.musicTimer) return;
    this.stepIndex = 0;
    const tick = () => {
      if (!this.started) return;
      if (!this.muted && !this.usingCustom && this.ctx && this.ctx.state === 'running') {
        this._playMusicStep(this.stepIndex);
      }
      this.stepIndex = (this.stepIndex + 1) % MELODY_MOTIF.length;
    };
    tick();
    this.musicTimer = setInterval(tick, 680);
  }

  setMood(moodIndex) {
    this.mood = moodIndex;
    if (!this.ctx || !this.crackleGain) return;
    const now = this.ctx.currentTime;
    const targetCrackle = moodIndex === 4 && !this.muted ? 0.28 : 0.0;
    this.crackleGain.gain.cancelScheduledValues(now);
    this.crackleGain.gain.setTargetAtTime(targetCrackle, now, 0.55);
  }

  _playMusicStep(step) {
    const now = this.ctx.currentTime;
    const prog = CHORD_PROGRESSIONS[this.mood % 2];
    if (step % 8 === 0) {
      const chord = prog[Math.floor(step / 8) % prog.length];
      chord.forEach((note, i) => {
        this._playPadNote(midiToFreq(note), now + i * 0.05, 5.2, 0.055);
      });
    }

    const melodyNote = MELODY_MOTIF[step];
    if (melodyNote !== null) {
      const transpose = this.mood === 3 ? 2 : this.mood === 4 ? -2 : 0;
      const freq = midiToFreq(melodyNote + transpose);
      this._playMusicBox(freq, now, 0.12);
      if (this.mood === 5 && step % 4 === 0) {
        this._playMusicBox(freq * 1.5, now + 0.14, 0.055);
      }
    }
  }

  _playPadNote(freq, startTime, duration, peakGain) {
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.value = freq;
    osc2.frequency.value = freq * 1.003;

    filter.type = 'lowpass';
    filter.frequency.value = 680;

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 1.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration + 0.1);
    osc2.stop(startTime + duration + 0.1);
  }

  _playMusicBox(freq, startTime, peakGain) {
    const osc = this.ctx.createOscillator();
    const shimmer = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    shimmer.type = 'sine';
    osc.frequency.value = freq;
    shimmer.frequency.value = freq * 2;

    const shimmerGain = this.ctx.createGain();
    shimmerGain.gain.value = 0.22;

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.75);

    osc.connect(gain);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(gain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    shimmer.start(startTime);
    osc.stop(startTime + 1.85);
    shimmer.stop(startTime + 1.85);
  }

  playSparkle() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [84, 88, 91, 96].forEach((n, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = midiToFreq(n);
      const t = now + idx * 0.065;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  playGiftOpen() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [72, 76, 79, 84, 88, 91].forEach((n, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = midiToFreq(n);
      const t = now + i * 0.055;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.05);
    });
  }

  playChargeStep(ratio) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [67, 72, 76, 79, 84];
    const idx = Math.min(notes.length - 1, Math.floor(ratio * notes.length));
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = midiToFreq(notes[idx]);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  playPortalUnlock() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [72, 79, 84, 88].forEach((n, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = midiToFreq(n);
      const t = now + i * 0.04;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  playPortalWhoosh() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Silky rising harmonic sweep
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.9);
    osc.frequency.exponentialRampToValueAtTime(140, now + 1.7);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(1850, now + 0.95);
    filter.frequency.exponentialRampToValueAtTime(320, now + 1.75);
    filter.Q.value = 2.8;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 1.9);

    // Chime shimmer on exit
    [79, 86, 91].forEach((n, i) => {
      const bell = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bell.type = 'sine';
      bell.frequency.value = midiToFreq(n);
      const t = now + 0.88 + i * 0.08;
      bGain.gain.setValueAtTime(0.0001, t);
      bGain.gain.linearRampToValueAtTime(0.09, t + 0.02);
      bGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      bell.connect(bGain);
      bGain.connect(this.sfxGain);
      bell.start(t);
      bell.stop(t + 1.25);
    });
  }

  playFireworkBurst() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Soft low pop + shimmering sparkle burst
    const pop = this.ctx.createOscillator();
    const popGain = this.ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(150, now);
    pop.frequency.exponentialRampToValueAtTime(36, now + 0.24);
    popGain.gain.setValueAtTime(0.14, now);
    popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    pop.connect(popGain);
    popGain.connect(this.sfxGain);
    pop.start(now);
    pop.stop(now + 0.28);

    const sampleCount = Math.floor(this.ctx.sampleRate * 0.55);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.pow(1 - i / sampleCount, 2.2);
      ch[i] = (Math.random() * 2 - 1) * env * 0.25;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const nGain = this.ctx.createGain();
    nGain.gain.value = 0.24;
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
  }

  // Play real recorded Santa Claus "Ho Ho Ho" laugh MP3 (from <audio id="santa-audio">)
  playSantaHoHo() {
    if (this.muted || !this.santaAudio) return;
    try {
      this.santaAudio.currentTime = 0;
      this.santaAudio.muted = this.muted;
      this.santaAudio.volume = Math.min(1, this.volume * 0.92);
      const p = this.santaAudio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {}
  }

  stopSantaHoHo() {
    if (!this.santaAudio) return;
    try {
      this.santaAudio.pause();
      this.santaAudio.currentTime = 0;
    } catch {}
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && !this.muted && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.06);
    }
    if (this.bgAudio) {
      this.bgAudio.volume = this.muted ? 0 : this.volume;
    }
    if (this.santaAudio) {
      this.santaAudio.volume = this.muted ? 0 : Math.min(1, this.volume * 0.92);
    }
    if (this.customAudio) {
      this.customAudio.volume = this.muted ? 0 : this.volume;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.08);
    }
    if (this.santaAudio) {
      this.santaAudio.muted = this.muted;
      if (this.muted) this.stopSantaHoHo();
    }
    const active = this.customAudio || this.bgAudio;
    if (active) {
      active.muted = this.muted;
      active.volume = this.muted ? 0 : this.volume;
      if (!this.muted && this.started && active.paused) {
        active.play().catch(() => {});
      }
    }
    this.setMood(this.mood);
    return !this.muted;
  }

  loadCustomAudio(file) {
    if (!file) return;
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
    }
    if (this.bgAudio) {
      this.bgAudio.pause();
    }
    this.stopSantaHoHo();
    if (this.customAudio) {
      this.customAudio.pause();
    }
    this.customObjectUrl = URL.createObjectURL(file);
    this.customAudio = new Audio(this.customObjectUrl);
    this.customAudio.loop = true;
    this.customAudio.muted = this.muted;
    this.customAudio.volume = this.muted ? 0 : this.volume;
    this.customAudio.play().catch(() => {});
    this.usingCustom = true;
  }

  dispose() {
    this.started = false;
    if (this.musicTimer) clearInterval(this.musicTimer);
    if (this.bgAudio) {
      this.bgAudio.pause();
    }
    this.stopSantaHoHo();
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio = null;
    }
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
    }
  }
}

