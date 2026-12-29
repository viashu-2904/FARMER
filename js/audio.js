(() => {
  "use strict";

  const MELODY_NOTES = [
    523.25, 659.25, 783.99, 659.25, // C5 E5 G5 E5
    587.33, 659.25, 523.25, 392.00, // D5 E5 C5 G4
    440.00, 523.25, 659.25, 523.25, // A4 C5 E5 C5
    587.33, 523.25, 493.88, 392.00  // D5 C5 B4 G4
  ];

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;

      this.masterVolume = 0.7;
      this.muted = false;
      this.sfxEnabled = true;
      this.musicEnabled = true;

      this.musicTimer = null;
      this.noteIndex = 0;
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }

      if (typeof window === "undefined") return false;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.#syncGains();
        return true;
      } catch (_err) {
        return false;
      }
    }

    #syncGains() {
      if (!this.ctx) return;
      const effectiveMaster = this.muted ? 0 : this.masterVolume;
      this.masterGain.gain.setValueAtTime(effectiveMaster, this.ctx.currentTime);
      this.musicGain.gain.setValueAtTime(
        this.musicEnabled ? 0.16 : 0,
        this.ctx.currentTime
      );
      this.sfxGain.gain.setValueAtTime(
        this.sfxEnabled ? 0.55 : 0,
        this.ctx.currentTime
      );
    }

    setMasterVolume(vol) {
      this.masterVolume = Math.max(0, Math.min(1, Number(vol) || 0));
      this.#syncGains();
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      this.#syncGains();
      if (this.muted) {
        this.stopMusic();
      } else if (this.musicEnabled && this.ctx) {
        this.startMusic();
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    setSfxEnabled(enabled) {
      this.sfxEnabled = Boolean(enabled);
      this.#syncGains();
    }

    setMusicEnabled(enabled) {
      this.musicEnabled = Boolean(enabled);
      this.#syncGains();
      if (this.musicEnabled && !this.muted && this.ctx) {
        this.startMusic();
      } else {
        this.stopMusic();
      }
    }

    startMusic() {
      if (!this.musicEnabled || this.muted || this.musicTimer) return;
      if (!this.ensureContext()) return;

      this.musicTimer = setInterval(() => {
        if (!this.ctx || !this.musicEnabled || this.muted) return;
        const freq = MELODY_NOTES[this.noteIndex % MELODY_NOTES.length];
        this.noteIndex += 1;
        this.#playTone(freq, 0.34, "sine", 0.25, this.musicGain);
      }, 420);
    }

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    playSfx(type) {
      if (!this.sfxEnabled || this.muted) return;
      if (!this.ensureContext()) return;

      const now = this.ctx.currentTime;

      if (type === "button") {
        this.#playSweep(520, 680, 0.06, "triangle", 0.25, now);
      } else if (type === "plant") {
        this.#playSweep(180, 110, 0.09, "sine", 0.35, now);
        this.#playTone(440, 0.08, "triangle", 0.18, this.sfxGain, now + 0.04);
      } else if (type === "water") {
        this.#playSweep(360, 620, 0.11, "sine", 0.24, now);
        this.#playSweep(480, 740, 0.1, "sine", 0.18, now + 0.08);
      } else if (type === "harvest") {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.#playTone(f, 0.14, "triangle", 0.24, this.sfxGain, now + i * 0.055);
        });
      } else if (type === "error") {
        this.#playSweep(190, 125, 0.16, "sawtooth", 0.16, now);
      } else if (type === "win") {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.#playTone(f, 0.26, "triangle", 0.28, this.sfxGain, now + i * 0.1);
        });
      } else if (type === "lose") {
        [329.63, 293.66, 261.63, 220.0].forEach((f, i) => {
          this.#playTone(f, 0.28, "sine", 0.26, this.sfxGain, now + i * 0.13);
        });
      }
    }

    #playTone(freq, duration, wave, volume, targetNode, startTime = null) {
      if (!this.ctx || !targetNode) return;
      const t = startTime !== null ? startTime : this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

      osc.connect(gain);
      gain.connect(targetNode);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    #playSweep(startFreq, endFreq, duration, wave, volume, startTime = null) {
      if (!this.ctx || !this.sfxGain) return;
      const t = startTime !== null ? startTime : this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);

      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }
  }

  window.AudioManager = AudioManager;
})();
