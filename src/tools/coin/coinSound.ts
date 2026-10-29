/**
 * Звук монетки — синтезований через Web Audio, без зовнішніх файлів.
 *
 * Кінематографічна схема з чотирьох шарів:
 *  - `whoosh()` — кидок: низький поштовх, шумовий злет і металевий «клац»;
 *  - `spin()` — політ: шумове дзижчання з тремоло, що прискорюється до столу;
 *  - `ting()` — удар: клац, тілесний «тук» і дзвінкі негармонійні часткові тони;
 *  - `bounce()` — маленький відскок після удару.
 *
 * Усі голоси йдуть у сухий вихід і в коротку згенеровану реверберацію — вона
 * додає «кімнати» без жодного аудіофайлу. Контекст створюється тільки з жесту
 * користувача: перемикач звуку або саме підкидання. Поки звук вимкнений, вузли
 * не створюються взагалі.
 */

const MASTER_LEVEL = 0.55;
/** Частка сигналу, що йде в реверберацію. */
const REVERB_MIX = 0.26;
const REVERB_SECONDS = 2.2;

export class CoinAudio {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private wet: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private spinSource: AudioBufferSourceNode | null = null;
  private level = 0.55;
  /** Поки звук вимкнено, контекст не створюється і старі таймери мовчать. */
  private armed = false;

  private ensure(): AudioContext | null {
    if (!this.armed) return null;
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        // resume() відхиляється, якщо контекст закрили до завершення — це не помилка.
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    const Ctor =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;

    try {
      const ctx = new Ctor();
      const out = ctx.createGain();
      out.gain.value = this.level * MASTER_LEVEL;
      out.connect(ctx.destination);

      const convolver = ctx.createConvolver();
      convolver.buffer = this.impulse(ctx);
      const wet = ctx.createGain();
      wet.gain.value = REVERB_MIX;
      convolver.connect(wet).connect(out);

      this.ctx = ctx;
      this.out = out;
      this.wet = wet;
      if (ctx.state === "suspended") void ctx.resume().catch(() => {});
      return ctx;
    } catch {
      return null;
    }
  }

  /** Створює контекст із жесту. Повертає true, якщо звук доступний. */
  enable(): boolean {
    this.armed = true;
    const ctx = this.ensure();
    if (!ctx) this.armed = false;
    return ctx !== null;
  }

  /** Відпускає контекст, коли звук вимкнули. */
  disable() {
    this.armed = false;
    if (!this.ctx) return;
    this.spinSource = null;
    try {
      void this.ctx.close().catch(() => {});
    } catch {
      /* контекст уже закритий */
    }
    this.ctx = null;
    this.out = null;
    this.wet = null;
    this.noiseBuffer = null;
  }

  setLevel(value: number) {
    this.level = Math.min(1, Math.max(0, value));
    if (this.out && this.ctx) {
      this.out.gain.setTargetAtTime(this.level * MASTER_LEVEL, this.ctx.currentTime, 0.02);
    }
  }

  private noise(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 1.4);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    return buffer;
  }

  /** Коротка реверберація: шум із експоненційним затуханням, без файлу. */
  private impulse(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * REVERB_SECONDS);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < length; i += 1) {
        const decay = Math.pow(1 - i / length, 2.8);
        data[i] = (Math.random() * 2 - 1) * decay;
      }
    }
    return buffer;
  }

  /** Підключає голос і в сухий вихід, і в реверберацію. */
  private voice(node: AudioNode) {
    if (this.out) node.connect(this.out);
    if (this.wet) node.connect(this.wet);
  }

  /** Кидок: поштовх, шумовий злет і металевий клац. */
  whoosh() {
    const ctx = this.ensure();
    const out = this.out;
    if (!ctx || !out) return;

    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noise(ctx);
    src.loop = true;

    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 0.75;
    band.frequency.setValueAtTime(220, t);
    band.frequency.exponentialRampToValueAtTime(2400, t + 0.26);
    band.frequency.exponentialRampToValueAtTime(760, t + 0.82);

    const air = ctx.createGain();
    air.gain.setValueAtTime(0.0001, t);
    air.gain.exponentialRampToValueAtTime(0.42, t + 0.06);
    air.gain.exponentialRampToValueAtTime(0.0001, t + 0.86);

    src.connect(band).connect(air);
    this.voice(air);
    src.start(t);
    src.stop(t + 0.92);

    // Низький поштовх — рука відпускає монетку.
    const thump = ctx.createOscillator();
    thump.type = "triangle";
    thump.frequency.setValueAtTime(132, t);
    thump.frequency.exponentialRampToValueAtTime(62, t + 0.22);

    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.0001, t);
    thumpGain.gain.exponentialRampToValueAtTime(0.3, t + 0.012);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

    thump.connect(thumpGain);
    this.voice(thumpGain);
    thump.start(t);
    thump.stop(t + 0.28);

    // Металевий «клац» пальця по ребру.
    [2360, 3420, 4810].forEach((freq, index) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * (1 + (Math.random() - 0.5) * 0.01);

      const gain = ctx.createGain();
      const peak = 0.055 / (index + 1);
      const tail = 0.1 - index * 0.02;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(peak, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + tail);

      osc.connect(gain);
      this.voice(gain);
      osc.start(t);
      osc.stop(t + tail + 0.02);
    });
  }

  /**
   * Політ: шумове дзижчання, що повільно підвищується й тремтить, як ребро
   * монетки в повітрі. Саме затухає рівно на момент удару.
   */
  spin(flight: number) {
    const ctx = this.ensure();
    const out = this.out;
    if (!ctx || !out || flight < 0.25) return;

    this.stopSpin();

    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise(ctx);
    src.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 780;

    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 1.3;
    band.frequency.setValueAtTime(1900, t);
    band.frequency.linearRampToValueAtTime(3200, t + flight);

    // Тремоло: швидке «дзижчання» поверх повільного погойдування.
    const flutter = ctx.createGain();
    flutter.gain.value = 0.62;
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(11, t);
    lfo.frequency.linearRampToValueAtTime(17, t + flight);
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.38;
    lfo.connect(lfoDepth).connect(flutter.gain);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.17, t + 0.16);
    gain.gain.setValueAtTime(0.17, t + Math.max(0.2, flight - 0.18));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + flight);

    src.connect(highpass).connect(band).connect(flutter).connect(gain);
    this.voice(gain);
    src.start(t);
    lfo.start(t);
    src.stop(t + flight + 0.06);
    lfo.stop(t + flight + 0.06);
    this.spinSource = src;
  }

  private stopSpin() {
    if (!this.spinSource) return;
    try {
      this.spinSource.stop();
    } catch {
      /* джерело вже зупинене */
    }
    this.spinSource = null;
  }

  /** Удар об стіл: клац, тілесний «тук» і довгий металевий дзвін. */
  ting() {
    const ctx = this.ensure();
    const out = this.out;
    if (!ctx || !out) return;

    this.stopSpin();
    const t = ctx.currentTime;

    // Транзієнт: короткий шумовий сплеск.
    const click = ctx.createBufferSource();
    click.buffer = this.noise(ctx);
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = "highpass";
    clickFilter.frequency.value = 2600;
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.0001, t);
    clickGain.gain.exponentialRampToValueAtTime(0.34, t + 0.003);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    click.connect(clickFilter).connect(clickGain);
    this.voice(clickGain);
    click.start(t);
    click.stop(t + 0.05);

    // Тілесний удар: монетка гасить енергію в стіл.
    const thud = ctx.createOscillator();
    thud.type = "triangle";
    thud.frequency.setValueAtTime(178, t);
    thud.frequency.exponentialRampToValueAtTime(68, t + 0.18);

    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.0001, t);
    thudGain.gain.exponentialRampToValueAtTime(0.34, t + 0.01);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);

    thud.connect(thudGain);
    this.voice(thudGain);
    thud.start(t);
    thud.stop(t + 0.3);

    // Дзвін: негармонійні часткові тони з різним часом затухання.
    const partials = [1732, 2318, 2964, 3891, 5140];
    partials.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * (1 + (Math.random() - 0.5) * 0.006);

      const pan = ctx.createStereoPanner();
      pan.pan.value = index % 2 === 0 ? -0.28 : 0.28;

      const gain = ctx.createGain();
      const peak = 0.17 / (1 + index * 0.55);
      const tail = 1.35 + index * 0.22;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(peak, t + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + tail);

      osc.connect(gain).connect(pan);
      this.voice(pan);
      osc.start(t);
      osc.stop(t + tail + 0.05);
    });

    // Низький «гул» кімнати під дзвоном.
    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(96, t);
    sub.frequency.exponentialRampToValueAtTime(54, t + 0.5);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, t);
    subGain.gain.exponentialRampToValueAtTime(0.13, t + 0.02);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
    sub.connect(subGain);
    this.voice(subGain);
    sub.start(t);
    sub.stop(t + 0.66);
  }

  /** Маленький відскок: короткий тик металу об стіл. `strength` 0…1. */
  bounce(strength = 1) {
    const ctx = this.ensure();
    const out = this.out;
    if (!ctx || !out) return;

    const t = ctx.currentTime;
    const power = Math.min(1, Math.max(0.1, strength));

    const tick = ctx.createBufferSource();
    tick.buffer = this.noise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 3200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.16 * power, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    tick.connect(filter).connect(gain);
    this.voice(gain);
    tick.start(t);
    tick.stop(t + 0.04);

    const ring = ctx.createOscillator();
    ring.type = "sine";
    ring.frequency.value = 2680 * (1 + (Math.random() - 0.5) * 0.01);
    const ringGain = ctx.createGain();
    ringGain.gain.setValueAtTime(0.0001, t);
    ringGain.gain.exponentialRampToValueAtTime(0.075 * power, t + 0.004);
    ringGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    ring.connect(ringGain);
    this.voice(ringGain);
    ring.start(t);
    ring.stop(t + 0.16);
  }
}
