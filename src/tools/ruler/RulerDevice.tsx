import { useRef, useState } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";

import { MAX_REFERENCE_PX, MIN_REFERENCE_PX, REFERENCE_PRESETS, UNIT_LABEL } from "./useRuler";
import type { RulerController, RulerMarker, RulerOrientation } from "./useRuler";

const TAP_SLOP = 4;

function localAxis(
  event: ReactPointerEvent<HTMLElement>,
  node: HTMLElement,
  orientation: RulerOrientation,
) {
  const rect = node.getBoundingClientRect();
  return orientation === "horizontal" ? event.clientX - rect.left : event.clientY - rect.top;
}

export function RulerDevice({ ruler }: { ruler: RulerController }) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    pointer: number;
    x: number;
    y: number;
    along: number;
    across: number;
    moved: boolean;
  } | null>(null);
  const gripRef = useRef<{ pointer: number; which: RulerMarker } | null>(null);

  const { orientation, layout, markers, ticks, readout } = ruler;
  const along = orientation === "horizontal" ? layout.x : layout.y;
  const across = orientation === "horizontal" ? layout.y : layout.x;

  function onBodyDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      along,
      across,
      moved: false,
    };
  }

  function onBodyMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < TAP_SLOP) return;
    drag.moved = true;
    ruler.moveRuler({
      along: drag.along + (orientation === "horizontal" ? dx : dy),
      across: drag.across + (orientation === "horizontal" ? dy : dx),
    });
  }

  function onBodyUp(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    dragRef.current = null;
    if (drag.moved) return;
    const node = bodyRef.current;
    if (!node) return;
    const at = localAxis(event, node, orientation);
    const { a, b } = markers;
    if (b === null || a === null) {
      ruler.moveMarker(b === null ? "b" : "a", at);
      return;
    }
    ruler.moveMarker(Math.abs(at - a) <= Math.abs(at - b) ? "a" : "b", at);
  }

  function onBodyCancel(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointer === event.pointerId) dragRef.current = null;
  }

  function startMarker(event: ReactPointerEvent<HTMLElement>, which: RulerMarker) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gripRef.current = { pointer: event.pointerId, which };
  }

  function moveMarkerHandle(event: ReactPointerEvent<HTMLElement>) {
    const active = gripRef.current;
    if (!active || active.pointer !== event.pointerId) return;
    const node = bodyRef.current;
    if (!node) return;
    event.stopPropagation();
    ruler.moveMarker(active.which, localAxis(event, node, orientation));
  }

  function endMarker(event: ReactPointerEvent<HTMLElement>) {
    if (gripRef.current?.pointer === event.pointerId) gripRef.current = null;
  }

  function markerKeys(event: ReactKeyboardEvent<HTMLElement>, which: RulerMarker) {
    const current = which === "a" ? markers.a : markers.b;
    if (current === null) return;
    const step = event.shiftKey ? 10 : 1;
    const back = event.key === "ArrowLeft" || event.key === "ArrowUp";
    const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
    if (back) {
      event.preventDefault();
      ruler.moveMarker(which, current - step);
    } else if (forward) {
      event.preventDefault();
      ruler.moveMarker(which, current + step);
    } else if (event.key === "Home") {
      event.preventDefault();
      ruler.moveMarker(which, 0);
    } else if (event.key === "End") {
      event.preventDefault();
      ruler.moveMarker(which, layout.length);
    }
  }

  function gripKeys(event: ReactKeyboardEvent<HTMLButtonElement>) {
    const dx = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const dy = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (dx === 0 && dy === 0) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 1;
    ruler.moveRuler({
      along: along + (orientation === "horizontal" ? dx : dy) * step,
      across: across + (orientation === "horizontal" ? dy : dx) * step,
    });
  }

  const band =
    markers.a !== null && markers.b !== null ? (
      <span
        className="ruler-band"
        style={
          orientation === "horizontal"
            ? {
                left: Math.min(markers.a, markers.b),
                width: Math.abs(markers.b - markers.a),
              }
            : {
                top: Math.min(markers.a, markers.b),
                height: Math.abs(markers.b - markers.a),
              }
        }
      />
    ) : null;

  function markerNode(which: RulerMarker) {
    const at = which === "a" ? markers.a : markers.b;
    if (at === null) return null;
    const value = which === "a" ? readout.a : readout.b;
    return (
      <span
        className="ruler-marker"
        data-marker={which}
        style={orientation === "horizontal" ? { left: at } : { top: at }}
        role="slider"
        tabIndex={0}
        aria-label={`Позначка ${which.toUpperCase()}`}
        aria-orientation={orientation === "horizontal" ? "horizontal" : "vertical"}
        aria-valuemin={0}
        aria-valuemax={Math.round(layout.length)}
        aria-valuenow={Math.round(at)}
        aria-valuetext={`${value ?? "—"} ${UNIT_LABEL[ruler.unit]}`}
        onPointerDown={(event) => startMarker(event, which)}
        onPointerMove={moveMarkerHandle}
        onPointerUp={endMarker}
        onPointerCancel={endMarker}
        onKeyDown={(event) => markerKeys(event, which)}
      >
        <span className="ruler-marker-line" />
        <span className="ruler-tag">{which.toUpperCase()}</span>
      </span>
    );
  }

  return (
    <div className="ruler-stage" ref={ruler.stageRef} data-orientation={orientation}>
      <div
        ref={bodyRef}
        className="ruler-body"
        data-orientation={orientation}
        style={{ left: layout.x, top: layout.y, width: layout.width, height: layout.height }}
        onPointerDown={onBodyDown}
        onPointerMove={onBodyMove}
        onPointerUp={onBodyUp}
        onPointerCancel={onBodyCancel}
      >
        {band}
        <div className="ruler-scale">
          {ticks.map((tick, index) => (
            <span
              key={`t${index}`}
              className={`ruler-tick is-${tick.kind}`}
              style={orientation === "horizontal" ? { left: tick.at } : { top: tick.at }}
            />
          ))}
          {ticks.map((tick, index) =>
            tick.label === null ? null : (
              <span
                key={`n${index}`}
                className="ruler-num"
                data-edge={
                  tick.at <= 0.5 ? "start" : tick.at >= layout.length - 0.5 ? "end" : undefined
                }
                style={orientation === "horizontal" ? { left: tick.at } : { top: tick.at }}
              >
                {tick.label}
              </span>
            ),
          )}
        </div>
        {markerNode("a")}
        {markerNode("b")}
        <div className="ruler-foot">
          <span className="ruler-unit">{UNIT_LABEL[ruler.unit]}</span>
          <button
            type="button"
            className="ruler-grip"
            aria-label="Перетягнути лінійку"
            title="Тягни лінійку мишею або стрілками"
            onKeyDown={gripKeys}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>
    </div>
  );
}

export function RulerCalibration({ ruler }: { ruler: RulerController }) {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ pointer: number; grab: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  function start(event: ReactPointerEvent<HTMLSpanElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const node = stripRef.current;
    if (!node) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointer: event.pointerId,
      /* наскільки курсор стоїть праворуч від поточного краю — щоб смужка не стрибала під палець */
      grab: event.clientX - node.getBoundingClientRect().left - ruler.referencePx,
    };
    setDragging(true);
  }

  function move(event: ReactPointerEvent<HTMLSpanElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    const node = stripRef.current;
    if (!node) return;
    ruler.resizeReference(event.clientX - node.getBoundingClientRect().left - drag.grab);
  }

  function stop(event: ReactPointerEvent<HTMLSpanElement>) {
    if (dragRef.current?.pointer !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
  }

  return (
    <div className="ruler-cal">
      <div className="ruler-cal-head">
        <span className="ruler-cal-title">Калібрування за відомим предметом</span>
        <span className="ruler-cal-state" data-on={ruler.calibrated}>
          {ruler.calibrated
            ? `${ruler.pxPerMm.toFixed(2)} пкс/мм`
            : "не відкалібровано"}
        </span>
      </div>
      <div className="ruler-cal-presets">
        {REFERENCE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="ruler-cal-preset"
            data-active={Math.abs(ruler.referenceMm - preset.mm) < 0.05}
            onClick={() => ruler.chooseReference(preset.mm)}
          >
            {preset.label} <b>{preset.mm} мм</b>
          </button>
        ))}
      </div>
      <div className="ruler-cal-track">
        <div className="ruler-cal-strip" ref={stripRef} style={{ width: ruler.referencePx }}>
          <span className="ruler-cal-strip-label">{ruler.referenceMm} мм</span>
          <span
            className="ruler-cal-grip"
            data-dragging={dragging}
            role="slider"
            tabIndex={0}
            aria-label="Довжина еталона в пікселях"
            aria-valuemin={MIN_REFERENCE_PX}
            aria-valuemax={MAX_REFERENCE_PX}
            aria-valuenow={Math.round(ruler.referencePx)}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={stop}
            onPointerCancel={stop}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              ruler.resizeReference(ruler.referencePx + (event.key === "ArrowLeft" ? -1 : 1));
            }}
          />
        </div>
      </div>
      <p className="ruler-cal-note">
        Приклади предмет поруч з екраном і тягни правий край смужки, доки вона не збіжиться з
        ним. Далі мм і см рахуються від цього масштабу.
      </p>
    </div>
  );
}
