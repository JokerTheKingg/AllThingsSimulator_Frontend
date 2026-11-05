import { useCallback, useEffect, useRef } from "react";

import {
  DIVISIONS_X,
  DIVISIONS_Y,
  pickVoltScale,
  signalVoltage,
  windowSeconds,
} from "./useOscilloscope";
import type { OscController, OscParams } from "./useOscilloscope";

type Geometry = { width: number; height: number; dpr: number };
type DeviceState = { params: OscParams; running: boolean };

/** Більше 2.5 не дає видимого виграшу, але множить пікселі на retina. */
const DPR_CAP = 2.5;
const TRACE = "#63f2b3";

export function OscilloscopeDevice({ osc }: { osc: OscController }) {
  const stateRef = useRef<DeviceState>({ params: osc.params, running: osc.running });
  stateRef.current = { params: osc.params, running: osc.running };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const geometryRef = useRef<Geometry>({ width: 0, height: 0, dpr: 1 });
  const backgroundRef = useRef<HTMLCanvasElement | null>(null);
  const backgroundKeyRef = useRef("");

  /**
   * Скло, сітка, осі й засічки не залежать від сигналу, тому малюються один раз
   * у прихований canvas і далі лише копіюються. Перемальовка — тільки при зміні
   * розміру або DPR.
   */
  const paintBackground = useCallback((w: number, h: number, dpr: number) => {
    let layer = backgroundRef.current;
    if (!layer) {
      layer = document.createElement("canvas");
      backgroundRef.current = layer;
    }

    const pixelW = Math.round(w * dpr);
    const pixelH = Math.round(h * dpr);
    if (layer.width !== pixelW || layer.height !== pixelH) {
      layer.width = pixelW;
      layer.height = pixelH;
      backgroundKeyRef.current = "";
    }

    const key = `${w}x${h}@${dpr}`;
    if (backgroundKeyRef.current === key) return layer;

    const ctx = layer.getContext("2d");
    if (!ctx) return layer;

    const cellW = w / DIVISIONS_X;
    const cellH = h / DIVISIONS_Y;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Скло екрана: темна зелена середина й майже чорні кути.
    const glass = ctx.createRadialGradient(w * 0.5, h * 0.44, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    glass.addColorStop(0, "#0e1a16");
    glass.addColorStop(0.62, "#0a1411");
    glass.addColorStop(1, "#060d0b");
    ctx.fillStyle = glass;
    ctx.fillRect(0, 0, w, h);

    // Дрібна сітка — п'ять клітинок на поділку.
    const minorX = cellW / 5;
    const minorY = cellH / 5;
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(99, 242, 179, .07)";
    ctx.beginPath();
    for (let i = 1; i < DIVISIONS_X * 5; i += 1) {
      if (i % 5 === 0) continue;
      const x = Math.round(i * minorX) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let i = 1; i < DIVISIONS_Y * 5; i += 1) {
      if (i % 5 === 0) continue;
      const y = Math.round(i * minorY) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Велика сітка — одна поділка.
    ctx.strokeStyle = "rgba(99, 242, 179, .15)";
    ctx.beginPath();
    for (let i = 1; i < DIVISIONS_X; i += 1) {
      const x = Math.round(i * cellW) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let i = 1; i < DIVISIONS_Y; i += 1) {
      const y = Math.round(i * cellH) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Центральні осі: горизонталь — 0 V, вертикаль — межа розгортки.
    ctx.strokeStyle = "rgba(99, 242, 179, .3)";
    ctx.beginPath();
    ctx.moveTo(0, Math.round(h / 2) + 0.5);
    ctx.lineTo(w, Math.round(h / 2) + 0.5);
    ctx.moveTo(Math.round(w / 2) + 0.5, 0);
    ctx.lineTo(Math.round(w / 2) + 0.5, h);
    ctx.stroke();

    // Короткі засічки на осях, щоб поділки читались без підписів.
    ctx.strokeStyle = "rgba(99, 242, 179, .22)";
    ctx.beginPath();
    for (let i = 1; i < DIVISIONS_X; i += 1) {
      const x = Math.round(i * cellW) + 0.5;
      ctx.moveTo(x, h / 2 - 3);
      ctx.lineTo(x, h / 2 + 3);
    }
    for (let i = 1; i < DIVISIONS_Y; i += 1) {
      const y = Math.round(i * cellH) + 0.5;
      ctx.moveTo(w / 2 - 3, y);
      ctx.lineTo(w / 2 + 3, y);
    }
    ctx.stroke();

    backgroundKeyRef.current = key;
    return layer;
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { width: w, height: h, dpr } = geometryRef.current;
    if (!ctx || w < 2 || h < 2) return;

    const { params } = stateRef.current;
    const cellH = h / DIVISIONS_Y;
    const voltScale = pickVoltScale(params.offset, params.amplitude);
    const toY = (volts: number) => h / 2 - (volts / voltScale) * cellH;

    // Скло, сітка й осі беруться з кешу — щокадру лише копіюються.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(paintBackground(w, h, dpr), 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Траса: правий край — теперішній момент, лівіше — минуле.
    const span = windowSeconds(params.timeDiv) * params.frequency;
    // Крок адаптивний: коли в кадрі багато періодів, дрібний крок прибирає
    // хибний аліасинг; коли мало — не марнуємо точки.
    const pxPerCycle = span > 0 ? w / span : w;
    const step = Math.max(0.35, Math.min(1.25, pxPerCycle / 12));
    const points: Array<[number, number]> = [];
    for (let x = 0; x <= w; x += step) {
      const cycles = osc.phase.current + ((x - w) / w) * span;
      points.push([x, toY(signalVoltage(params, cycles))]);
    }
    const last = points[points.length - 1];
    if (last && last[0] < w) {
      points.push([w, toY(signalVoltage(params, osc.phase.current))]);
    }

    const trace = (width: number, color: string) => {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i += 1) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.stroke();
    };
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    trace(7, "rgba(99, 242, 179, .1)");
    trace(3.2, "rgba(99, 242, 179, .22)");
    ctx.save();
    ctx.shadowColor = "rgba(99, 242, 179, .75)";
    ctx.shadowBlur = 6;
    trace(1.6, TRACE);
    ctx.restore();

    // Світна точка на правому краї — поточна напруга.
    const tipY = toY(signalVoltage(params, osc.phase.current));
    ctx.save();
    ctx.shadowColor = "rgba(184, 255, 224, .9)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#b8ffe0";
    ctx.beginPath();
    ctx.arc(w - 4, tipY, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, [osc.phase, paintBackground]);

  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const dpr = Math.min(DPR_CAP, window.devicePixelRatio || 1);
      const nextWidth = Math.round(rect.width * dpr);
      const nextHeight = Math.round(rect.height * dpr);
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
      }
      geometryRef.current = { width: rect.width, height: rect.height, dpr };
      drawRef.current();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    osc.bindFrame(() => drawRef.current());
    drawRef.current();
    return () => osc.bindFrame(null);
  }, [osc.bindFrame]);

  return (
    <div className="gdevice osc-device">
      <div className="gdevice-brand">
        <span className="gdevice-logo">ATS</span>
        <span className="gdevice-title">
          <b>OSCILLOSCOPE</b>
          <i>MODEL O-1 · 1 CHANNEL</i>
        </span>
        <span className="gdevice-serial">SIM-020</span>
      </div>

      <div className="osc-case">
        <div className="osc-screen">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`Екран осцилографа: ${osc.readout.formLabel.toLowerCase()}, ${osc.readout.frequencyText}, амплітуда ${osc.readout.amplitudeText}, зараз ${osc.live.voltage.toFixed(2)} вольта`}
          />
          <span className="osc-ch">CH1</span>
          <button
            type="button"
            className="osc-run"
            data-on={osc.running}
            onClick={osc.toggleRunning}
            aria-pressed={osc.running}
            aria-label={osc.running ? "Зупинити розгортку" : "Продовжити розгортку"}
          >
            {osc.running ? "RUN" : "HOLD"}
          </button>
        </div>

        <div className="osc-tags">
          <span>CH1 · SIM</span>
          <span>{osc.readout.voltScaleText}</span>
          <span>{osc.readout.scanText}</span>
        </div>
      </div>

      <div className="gdevice-plate osc-plate">
        <span>Model O-1 · Simulation</span>
        <span>{osc.readout.formShort}</span>
        <span>No probe</span>
      </div>
    </div>
  );
}
