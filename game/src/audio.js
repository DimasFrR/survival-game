// Synthesized sound effects for Emberwild: every sound is a WebAudio
// oscillator or filtered noise burst, no audio files anywhere.
export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone({ frequency = 440, endFrequency = null, type = 'sine', duration = 0.15, volume = 0.2, delay = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t0);
    if (endFrequency !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), t0 + duration);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  function noise({ duration = 0.2, volume = 0.2, filterFrequency = 1200, type = 'bandpass', delay = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFrequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
    source.stop(t0 + duration + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    chop() {
      noise({ duration: 0.09, volume: 0.3, filterFrequency: 900 });
      tone({ frequency: 180, endFrequency: 70, type: 'triangle', duration: 0.09, volume: 0.18 });
    },
    pickup() {
      tone({ frequency: 520, endFrequency: 780, type: 'sine', duration: 0.12, volume: 0.18 });
    },
    eat() {
      tone({ frequency: 300, endFrequency: 180, type: 'triangle', duration: 0.12, volume: 0.2 });
      tone({ frequency: 420, endFrequency: 240, type: 'triangle', duration: 0.12, volume: 0.15, delay: 0.1 });
    },
    drink() {
      tone({ frequency: 600, endFrequency: 900, type: 'sine', duration: 0.18, volume: 0.12 });
      tone({ frequency: 500, endFrequency: 800, type: 'sine', duration: 0.18, volume: 0.1, delay: 0.14 });
    },
    craft() {
      tone({ frequency: 392, type: 'triangle', duration: 0.1, volume: 0.2 });
      tone({ frequency: 523, type: 'triangle', duration: 0.1, volume: 0.2, delay: 0.09 });
      tone({ frequency: 659, type: 'triangle', duration: 0.16, volume: 0.2, delay: 0.18 });
    },
    denied() {
      tone({ frequency: 160, endFrequency: 110, type: 'square', duration: 0.16, volume: 0.1 });
    },
    swing() {
      noise({ duration: 0.12, volume: 0.14, filterFrequency: 2400, type: 'highpass' });
    },
    hit() {
      noise({ duration: 0.12, volume: 0.3, filterFrequency: 500, type: 'lowpass' });
      tone({ frequency: 140, endFrequency: 60, type: 'square', duration: 0.12, volume: 0.16 });
    },
    hurt() {
      tone({ frequency: 220, endFrequency: 90, type: 'sawtooth', duration: 0.25, volume: 0.18 });
    },
    wolfDie() {
      tone({ frequency: 300, endFrequency: 60, type: 'sawtooth', duration: 0.4, volume: 0.16 });
    },
    howl() {
      tone({ frequency: 420, endFrequency: 640, type: 'sine', duration: 0.9, volume: 0.1 });
      tone({ frequency: 420, endFrequency: 580, type: 'sine', duration: 0.7, volume: 0.07, delay: 0.25 });
    },
    dawn() {
      tone({ frequency: 523, type: 'sine', duration: 0.25, volume: 0.14 });
      tone({ frequency: 659, type: 'sine', duration: 0.25, volume: 0.14, delay: 0.15 });
      tone({ frequency: 784, type: 'sine', duration: 0.4, volume: 0.14, delay: 0.3 });
    },
    gameOver() {
      tone({ frequency: 392, type: 'triangle', duration: 0.3, volume: 0.2 });
      tone({ frequency: 311, type: 'triangle', duration: 0.3, volume: 0.2, delay: 0.28 });
      tone({ frequency: 233, type: 'triangle', duration: 0.6, volume: 0.2, delay: 0.56 });
    },
    fireCrackle() {
      noise({ duration: 0.05, volume: 0.06, filterFrequency: 1800 });
    },
  };
}
