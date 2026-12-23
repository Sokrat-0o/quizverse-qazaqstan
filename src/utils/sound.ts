class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private bgmStep = 0;
  private bgmStarted = false;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureBgmGain(ctx: AudioContext): GainNode {
    if (!this.bgmGain) {
      this.bgmGain = ctx.createGain();
      this.bgmGain.gain.setValueAtTime(this.muted ? 0 : 0.45, ctx.currentTime);
      this.bgmGain.connect(ctx.destination);
    }
    return this.bgmGain;
  }

  setMuted(next: boolean) {
    this.muted = next;
    if (this.ctx && this.bgmGain) {
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(next ? 0 : 0.45, now, 0.08);
    }
    if (next) {
      this.stopMusicTimer();
    } else if (this.bgmStarted) {
      this.startMusic();
    }
  }

  private stopMusicTimer() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  startMusic() {
    this.bgmStarted = true;
    if (this.muted || typeof window === 'undefined') return;
    if (this.bgmTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureBgmGain(ctx);

    // Calm, unobtrusive pentatonic ambient notes (D major pentatonic)
    const melody: Array<number | null> = [
      293.66, null, 329.63, 369.99,
      440.0, null, 369.99, null,
      329.63, null, 293.66, 246.94,
      293.66, null, null, null,
    ];
    const chords: number[][] = [
      [146.83, 220.0], // D5
      [123.47, 185.0], // B5
      [110.0, 164.81], // A5
      [146.83, 220.0], // D5
    ];

    const playStep = () => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const out = this.ensureBgmGain(this.ctx);
      const step = this.bgmStep % melody.length;

      // Soft warm pad chord every 4 steps
      if (step % 4 === 0) {
        const chord = chords[(step / 4) % chords.length];
        for (const freq of chord) {
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(520, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.028, now + 0.6);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(out);
          osc.start(now);
          osc.stop(now + 3.7);
        }
      }

      // Gentle plucked note
      const note = melody[step];
      if (note) {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1100, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.032, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 1.4);
      }

      this.bgmStep += 1;
    };

    playStep();
    this.bgmTimer = setInterval(playStep, 900);
  }

  stopMusic() {
    this.bgmStarted = false;
    this.stopMusicTimer();
  }

  private beep(freq: number, duration: number, type: OscillatorType = 'triangle', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.beep(420, 0.06, 'square', 0.04);
  }

  correct() {
    this.beep(523.25, 0.12, 'triangle', 0.09, 0);
    this.beep(659.25, 0.14, 'triangle', 0.09, 0.08);
    this.beep(783.99, 0.22, 'triangle', 0.1, 0.16);
  }

  wrong() {
    this.beep(220, 0.16, 'sawtooth', 0.06, 0);
    this.beep(175, 0.22, 'sawtooth', 0.06, 0.12);
  }

  tick() {
    this.beep(880, 0.04, 'square', 0.025);
  }

  victory() {
    this.beep(523.25, 0.14, 'triangle', 0.09, 0);
    this.beep(659.25, 0.14, 'triangle', 0.09, 0.1);
    this.beep(783.99, 0.14, 'triangle', 0.09, 0.2);
    this.beep(1046.5, 0.35, 'triangle', 0.11, 0.32);
  }
}

export const sfx = new SoundEngine();

/**
 * Web Speech API TTS helper tuned for Kazakh (kk-KZ) with fallback to ru-RU / silent visual hint.
 */
export function speakKazakh(text: string, rate = 0.92, onEnd?: () => void): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const kkVoice = voices.find((v) => v.lang.toLowerCase().startsWith('kk'));
    const ruVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ru'));
    if (kkVoice) {
      utter.voice = kkVoice;
      utter.lang = kkVoice.lang;
    } else if (ruVoice) {
      utter.voice = ruVoice;
      utter.lang = ruVoice.lang;
    } else {
      utter.lang = 'kk-KZ';
    }
    utter.rate = rate;
    utter.onend = () => onEnd?.();
    utter.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}
