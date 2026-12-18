// 离线 Web Audio API 合成音效引擎：抽牌滑动、落子清响、克制共鸣、交锋撞击与胜负和弦

/** 创建声音播放器，支持全局静音切换且在无音频环境安全降级 */
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'triangle', gainPeak = 0.12, delay = 0, endFreq = null) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, gainPeak = 0.06, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const sampleRate = audio.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = audio.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    const gain = audio.createGain();
    const now = audio.currentTime + delay;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    src.start(now);
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playDeal(delay = 0) {
      noiseBurst(0.06, 0.05, delay);
      tone(340, 0.07, 'sine', 0.05, delay, 520);
    },
    playSelect() {
      tone(480, 0.06, 'sine', 0.06, 0, 620);
    },
    playSnap(countered = false) {
      noiseBurst(0.05, 0.07, 0);
      tone(190, 0.09, 'triangle', 0.14, 0, 110);
      if (countered) {
        tone(587.33, 0.16, 'triangle', 0.11, 0.04, 880);
      }
    },
    playUndo() {
      tone(392, 0.09, 'sine', 0.08, 0, 260);
    },
    playClash(win) {
      if (win) {
        tone(140, 0.16, 'sawtooth', 0.11, 0, 75);
        tone(523.25, 0.22, 'triangle', 0.12, 0.04, 659.25);
      } else {
        tone(110, 0.2, 'sawtooth', 0.12, 0, 55);
      }
    },
    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => tone(n, 0.34, 'triangle', 0.12, idx * 0.09));
    },
    playDefeat() {
      const notes = [392.0, 349.23, 311.13, 261.63];
      notes.forEach((n, idx) => tone(n, 0.36, 'sine', 0.11, idx * 0.11));
    },
  };
}
