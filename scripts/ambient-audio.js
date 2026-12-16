/**
 * ambient-audio.js
 * Paisaje sonoro nocturno generativo (Web Audio API), soporte de pista ambiental propia,
 * grabadora de notas de voz en navegador y reproductor ritual con visualizador de ondas.
 */

/* ==================== PAISAJE SONORO NOCTURNO ==================== */

export class NocturnalAmbience {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.noteTimer = null;
    this.noiseSource = null;
    this.customAudio = null;
    this.mode = 'generative';
    this.customUrl = null;
  }

  setMode(mode, customUrl = null) {
    const wasPlaying = this.isPlaying;
    if (wasPlaying) this.stop();
    this.mode = mode === 'custom' && customUrl ? 'custom' : 'generative';
    this.customUrl = customUrl;
    if (wasPlaying) this.start();
  }

  async toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    await this.start();
    return true;
  }

  async start() {
    if (this.isPlaying) return;

    if (this.mode === 'custom' && this.customUrl) {
      this.customAudio = new Audio(this.customUrl);
      this.customAudio.loop = true;
      this.customAudio.volume = 0.28;
      await this.customAudio.play();
      this.isPlaying = true;
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    this.masterGain.gain.exponentialRampToValueAtTime(0.18, this.ctx.currentTime + 2.4);
    this.masterGain.connect(this.ctx.destination);

    // Brisa nocturna suave sobre vidrio de invernadero (ruido rosa filtrado)
    const bufferSize = this.ctx.sampleRate * 4;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0; let b1 = 0; let b2 = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.14;
    }

    this.noiseSource = this.ctx.createBufferSource();
    this.noiseSource.buffer = noiseBuffer;
    this.noiseSource.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(420, this.ctx.currentTime);
    windFilter.Q.setValueAtTime(0.7, this.ctx.currentTime);

    const windGain = this.ctx.createGain();
    windGain.gain.setValueAtTime(0.18, this.ctx.currentTime);

    this.noiseSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.masterGain);
    this.noiseSource.start();

    // Delay etereo para armonicos en Re Dorico (D3, F3, A3, C4, E4, A4)
    const delay = this.ctx.createDelay(2.0);
    delay.delayTime.setValueAtTime(0.62, this.ctx.currentTime);
    const feedback = this.ctx.createGain();
    feedback.gain.setValueAtTime(0.38, this.ctx.currentTime);
    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(1400, this.ctx.currentTime);

    delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delay);
    delayFilter.connect(this.masterGain);

    const notes = [146.83, 174.61, 220.0, 261.63, 293.66, 329.63, 440.0];
    const triggerPad = () => {
      if (!this.isPlaying || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const freq = notes[Math.floor(Math.random() * notes.length)];
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();

      osc.type = Math.random() > 0.4 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      oscGain.gain.setValueAtTime(0.0001, now);
      oscGain.gain.exponentialRampToValueAtTime(0.075, now + 1.8);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 6.4);

      osc.connect(oscGain);
      oscGain.connect(this.masterGain);
      oscGain.connect(delay);

      osc.start(now);
      osc.stop(now + 6.6);
    };

    this.isPlaying = true;
    triggerPad();
    this.noteTimer = window.setInterval(triggerPad, 4200);
  }

  stop() {
    this.isPlaying = false;
    if (this.noteTimer) {
      clearInterval(this.noteTimer);
      this.noteTimer = null;
    }
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.currentTime = 0;
      this.customAudio = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      } catch {
        // ignore ramp error
      }
      const sourceToStop = this.noiseSource;
      this.noiseSource = null;
      window.setTimeout(() => {
        try { sourceToStop?.stop(); } catch { /* noop */ }
      }, 500);
    }
  }
}

/* ==================== GRABADORA DE NOTAS DE VOZ ==================== */

export class VoiceRecorder {
  constructor() {
    this.mediaRecorder = null;
    this.stream = null;
    this.chunks = [];
    this.startedAt = 0;
  }

  async start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Tu navegador no permite grabar audio desde el microfono.');
    }
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const preferredTypes = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus'
    ];
    const mimeType = preferredTypes.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
    this.chunks = [];
    this.mediaRecorder = mimeType
      ? new MediaRecorder(this.stream, { mimeType })
      : new MediaRecorder(this.stream);

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data);
    };
    this.startedAt = Date.now();
    this.mediaRecorder.start(250);
  }

  stop() {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error('No hay grabacion activa.'));
        return;
      }
      const durationSec = Math.max(1, Math.round((Date.now() - this.startedAt) / 1000));
      const mime = this.mediaRecorder.mimeType || 'audio/webm';
      this.mediaRecorder.onstop = async () => {
        const blob = new Blob(this.chunks, { type: mime });
        this.cleanup();
        resolve({
          blob,
          buffer: await blob.arrayBuffer(),
          mime,
          durationSec
        });
      };
      this.mediaRecorder.stop();
    });
  }

  cleanup() {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
  }
}

/* ==================== VISUALIZADOR RITUAL DE ONDAS ==================== */

export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export class RitualAudioVisualizer {
  constructor(audioEl, canvasEl) {
    this.audioEl = audioEl;
    this.canvasEl = canvasEl;
    this.ctx2d = canvasEl ? canvasEl.getContext('2d') : null;
    this.audioCtx = null;
    this.analyser = null;
    this.source = null;
    this.rafId = null;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.drawIdle();
  }

  attachAudioContext() {
    if (this.audioCtx || !this.audioEl) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.audioCtx = new AudioCtx();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 128;
      this.source = this.audioCtx.createMediaElementSource(this.audioEl);
      this.source.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);
    } catch {
      this.analyser = null;
    }
  }

  start() {
    this.attachAudioContext();
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    if (this.reducedMotion) {
      this.drawIdle(true);
      return;
    }
    const loop = () => {
      this.drawFrame();
      this.rafId = requestAnimationFrame(loop);
    };
    cancelAnimationFrame(this.rafId);
    loop();
  }

  stop() {
    cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.drawIdle(false);
  }

  drawIdle(active = false) {
    if (!this.ctx2d || !this.canvasEl) return;
    const { width, height } = this.canvasEl;
    const ctx = this.ctx2d;
    ctx.clearRect(0, 0, width, height);
    const bars = 44;
    const step = width / bars;
    const mid = height / 2;

    for (let i = 0; i < bars; i += 1) {
      const wave = Math.sin(i * 0.42) * 0.45 + Math.cos(i * 0.19) * 0.35;
      const amp = (active ? 14 : 6) + Math.abs(wave) * (active ? 16 : 9);
      ctx.fillStyle = active ? 'rgba(156, 196, 178, 0.72)' : 'rgba(224, 231, 227, 0.24)';
      ctx.fillRect(i * step + step * 0.28, mid - amp / 2, Math.max(2, step * 0.36), amp);
    }
  }

  drawFrame() {
    if (!this.ctx2d || !this.canvasEl) return;
    const { width, height } = this.canvasEl;
    const ctx = this.ctx2d;
    ctx.clearRect(0, 0, width, height);

    const bars = 44;
    const step = width / bars;
    const mid = height / 2;
    const freqData = this.analyser ? new Uint8Array(this.analyser.frequencyBinCount) : null;
    if (this.analyser && freqData) {
      this.analyser.getByteFrequencyData(freqData);
    }

    const t = performance.now() * 0.003;
    for (let i = 0; i < bars; i += 1) {
      let norm = 0.18 + Math.abs(Math.sin(t + i * 0.32)) * 0.35;
      if (freqData && freqData.length > 0) {
        const idx = Math.floor((i / bars) * (freqData.length * 0.75));
        norm = Math.max(0.08, freqData[idx] / 255);
      }
      const barH = Math.max(4, norm * (height * 0.84));
      const x = i * step + step * 0.28;
      ctx.fillStyle = `rgba(156, 196, 178, ${0.35 + norm * 0.65})`;
      ctx.fillRect(x, mid - barH / 2, Math.max(2, step * 0.36), barH);
    }
  }

  destroy() {
    this.stop();
    if (this.audioCtx) {
      try { this.audioCtx.close(); } catch { /* noop */ }
      this.audioCtx = null;
    }
  }
}
