export function createAudio() {
  let ctx = null;
  let masterGain = null;
  let engineGain = null;
  let sawOsc = null;
  let triOsc = null;
  let lowpass = null;
  let windNode = null;
  let windGain = null;
  let started = false;

  const audio = {
    enabled: true,

    start() {
      if (started) return;
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        ctx = new AudioContextClass();

        masterGain = ctx.createGain();
        masterGain.gain.value = audio.enabled ? 0.9 : 0.0;
        masterGain.connect(ctx.destination);

        // Engine sound setup
        engineGain = ctx.createGain();
        engineGain.gain.value = 0.0;

        lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 400;

        sawOsc = ctx.createOscillator();
        sawOsc.type = 'sawtooth';
        sawOsc.frequency.value = 55;

        triOsc = ctx.createOscillator();
        triOsc.type = 'triangle';
        triOsc.frequency.value = 55;

        sawOsc.connect(lowpass);
        triOsc.connect(lowpass);
        lowpass.connect(engineGain);
        engineGain.connect(masterGain);

        sawOsc.start();
        triOsc.start();

        // Wind noise buffer loop
        try {
          const bufferSize = ctx.sampleRate * 2;
          const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const output = noiseBuffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
          }

          windNode = ctx.createBufferSource();
          windNode.buffer = noiseBuffer;
          windNode.loop = true;

          const windFilter = ctx.createBiquadFilter();
          windFilter.type = 'bandpass';
          windFilter.frequency.value = 300;
          windFilter.Q.value = 1.0;

          windGain = ctx.createGain();
          windGain.gain.value = 0.0;

          windNode.connect(windFilter);
          windFilter.connect(windGain);
          windGain.connect(masterGain);

          windNode.start();
        } catch (e) {
          // Wind noise optional fallback if buffer creation fails
        }

        started = true;
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
      } catch (e) {
        // Headless / AudioContext failure safe guard
      }
    },

    setEngine(throttle, speed, flying) {
      if (!started || !ctx || !engineGain || !sawOsc || !triOsc) return;
      try {
        const now = ctx.currentTime;
        const baseFreq = 55 + throttle * 95 + speed * 0.18;
        sawOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);
        triOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);

        const targetEngineGain = (!flying || !audio.enabled) ? 0.0 : (0.015 + throttle * 0.05);
        engineGain.gain.setTargetAtTime(targetEngineGain, now, 0.05);

        if (windGain && windNode) {
          const targetWindGain = (!audio.enabled) ? 0.0 : Math.min(0.04, speed * 0.00008);
          windGain.gain.setTargetAtTime(targetWindGain, now, 0.1);
        }
      } catch (e) {}
    },

    playTone(freqs, duration, type = 'sine', gainVal = 0.1) {
      if (!started || !ctx || !masterGain || !audio.enabled) return;
      try {
        const now = ctx.currentTime;
        freqs.forEach((f, index) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(f, now + index * duration);

          g.gain.setValueAtTime(gainVal, now + index * duration);
          g.gain.exponentialRampToValueAtTime(0.0001, now + (index + 1) * duration);

          osc.connect(g);
          g.connect(masterGain);

          osc.start(now + index * duration);
          osc.stop(now + (index + 1) * duration);
        });
      } catch (e) {}
    },

    ring() {
      // E6 (~1318.5), A6 (~1760)
      audio.playTone([1318.5, 1760], 0.08, 'sine', 0.08);
    },

    click() {
      audio.playTone([800], 0.03, 'sine', 0.05);
    },

    complete() {
      // Major arpeggio: C5, E5, G5, C6
      audio.playTone([523.25, 659.25, 783.99, 1046.50], 0.08, 'triangle', 0.1);
    },

    crash() {
      if (!started || !ctx || !masterGain || !audio.enabled) return;
      try {
        const now = ctx.currentTime;
        // Low thud osc
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.4);

        g.gain.setValueAtTime(0.2, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

        osc.connect(g);
        g.connect(masterGain);

        osc.start(now);
        osc.stop(now + 0.4);

        // Noise burst
        const bufferSize = ctx.sampleRate * 0.4;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const noiseSource = ctx.createBufferSource();
        noiseSource.buffer = noiseBuffer;

        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.value = 400;

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.25, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

        noiseSource.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(masterGain);

        noiseSource.start(now);
      } catch (e) {}
    },

    warning() {
      audio.playTone([440, 440], 0.12, 'square', 0.06);
    },

    landing() {
      if (!started || !ctx || !masterGain || !audio.enabled) return;
      try {
        const now = ctx.currentTime;
        // Soft thump
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(90, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.2);

        g.gain.setValueAtTime(0.15, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

        osc.connect(g);
        g.connect(masterGain);

        osc.start(now);
        osc.stop(now + 0.2);

        // Chime follow-up
        setTimeout(() => {
          audio.ring();
        }, 150);
      } catch (e) {}
    },

    takeoff() {
      if (!started || !ctx || !masterGain || !audio.enabled) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.4);

        g.gain.setValueAtTime(0.08, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

        osc.connect(g);
        g.connect(masterGain);

        osc.start(now);
        osc.stop(now + 0.4);
      } catch (e) {}
    },

    toggle() {
      audio.enabled = !audio.enabled;
      if (masterGain && ctx) {
        masterGain.gain.value = audio.enabled ? 0.9 : 0.0;
        if (audio.enabled && ctx.state === 'suspended') {
          ctx.resume();
        }
      }
      return audio.enabled;
    }
  };

  return audio;
}
