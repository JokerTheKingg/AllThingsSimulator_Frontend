/**
 * Клацання лічильника Гейгера через Web Audio.
 *
 * Основа — реальний запис: «Geiger counter sound KCl» (автор uyt384,
 * CC BY 3.0, Wikimedia Commons). З нього нарізано шість окремих клацань
 * по ~60 мс у clicks.wav; під час роботи випадково беремо одне з них.
 * Якщо файл ще не завантажився або не декодувався — грає синтезований
 * шумовий клац, щоб прилад не мовчав.
 *
 * Контекст створюється тільки з жесту користувача (кнопка живлення або
 * перемикач звуку) — інакше браузер його заблокує. Поки звук вимкнений,
 * жодних вузлів не створюємо взагалі.
 */

import clicksUrl from "./clicks.wav?url";

const SLICE_COUNT = 6;
const NOISE_SECONDS = 0.06;
const MIN_GAP_MS = 12;

export class ClickAudio {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private fallback: AudioBuffer | null = null;
  private sample: AudioBuffer | null = null;
  private loading = false;
  private level = 0.5;
  private lastPlayed = 0;

  /** Створює (один раз) контекст і починає вантажити семпл. Викликати з обробника жесту. */
  async enable(): Promise<boolean> {
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return false;

      const ctx = new Ctor();
      const out = ctx.createGain();
      out.gain.value = this.gain();
      out.connect(ctx.destination);

      this.ctx = ctx;
      this.out = out;
      this.fallback = this.makeNoise(ctx);
    }

    if (!this.sample) void this.loadSample();

    if (this.ctx.state === "suspended") {
      try {
        await this.ctx.resume();
      } catch {
        return false;
      }
    }

    return this.ctx.state === "running";
  }

  setLevel(value: number) {
    this.level = Math.min(1, Math.max(0, value));
    if (this.ctx && this.out) {
      this.out.gain.setTargetAtTime(this.gain(), this.ctx.currentTime, 0.02);
    }
  }

  /** Один імпульс. strength 0..1 — наскільки гучно/різко. */
  click(strength = 1) {
    const ctx = this.ctx;
    const out = this.out;
    if (!ctx || !out || ctx.state !== "running") return;

    const stamp = performance.now();
    if (stamp - this.lastPlayed < MIN_GAP_MS) return;
    this.lastPlayed = stamp;

    const peak = Math.min(1, 0.55 + strength * 0.45);
    const t = ctx.currentTime;

    if (this.sample) {
      const source = ctx.createBufferSource();
      source.buffer = this.sample;
      source.playbackRate.value = 0.94 + Math.random() * 0.12;

      const slice = this.sample.duration / SLICE_COUNT;
      const index = Math.floor(Math.random() * SLICE_COUNT);

      const env = ctx.createGain();
      env.gain.setValueAtTime(peak, t);

      source.connect(env).connect(out);
      source.start(t, index * slice, slice);
      source.onended = () => {
        source.disconnect();
        env.disconnect();
      };
      return;
    }

    const buffer = this.fallback;
    if (!buffer) return;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 0.85 + Math.random() * 0.4;

    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 1100 + Math.random() * 500;

    const body = ctx.createBiquadFilter();
    body.type = "bandpass";
    body.frequency.value = 2400;
    body.Q.value = 0.7;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(peak, t + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);

    source.connect(highpass).connect(body).connect(env).connect(out);
    source.start(t);
    source.stop(t + NOISE_SECONDS);
    source.onended = () => {
      source.disconnect();
      highpass.disconnect();
      body.disconnect();
      env.disconnect();
    };
  }

  close() {
    void this.ctx?.close();
    this.ctx = null;
    this.out = null;
    this.fallback = null;
    this.sample = null;
  }

  private async loadSample() {
    if (this.loading || this.sample) return;
    const ctx = this.ctx;
    if (!ctx) return;

    this.loading = true;
    try {
      const response = await fetch(clicksUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = await response.arrayBuffer();
      const decoded = await ctx.decodeAudioData(bytes);
      // Контекст могли закрити, поки йшло завантаження.
      if (this.ctx === ctx) this.sample = decoded;
    } catch {
      // Лишаємось на синтезованому клаці.
    } finally {
      this.loading = false;
    }
  }

  private gain() {
    return this.level <= 0 ? 0 : Math.pow(this.level, 1.5) * 0.9;
  }

  private makeNoise(ctx: AudioContext) {
    const length = Math.ceil(ctx.sampleRate * NOISE_SECONDS);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i += 1) {
      const fade = 1 - i / length;
      data[i] = (Math.random() * 2 - 1) * fade;
    }

    return buffer;
  }
}
