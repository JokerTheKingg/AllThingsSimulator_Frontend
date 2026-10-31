import { useEffect, useMemo, useRef } from "react";

import { faceLabel, IMPACT_AT } from "./useCoin";
import type { CoinController } from "./useCoin";

const RIM_COUNT = 256;

type RimSegment = {
  transform: string;
  background: string;
};

/**
 * Ребро монетки — 256 вузьких стінок, повернутих навколо осі Z.
 *
 * Кожна стінка спершу стає на край кола (`translateY`), а потім
 * повертається на 90° навколо X — так плоский прямокутник перетворюється
 * на стінку циліндра завтовшки з монетку. Ширина береться з хорди кола
 * (плюс невелике перекриття), щоб між стінками не просвічував темний фон.
 *
 * Градієнт по глибині — фаска: темний тил → світлий гребінь → тінь → тон
 * грані. Напрямок критичний: після `rotateX(90deg)` стінка дивиться на
 * глядача своїм низом, тож `0%` градієнта — це **задній** край (глибина
 * всередину монетки), а `100%` — передній, що межує з гранню. Симетричний і
 * «світлий-зверху» градієнти ставили темний край до грані, і на стику
 * виходила темна смуга. Останній стоп — рівно тон широкої грані (`#6d4e10`),
 * тому перехід у площину не видно.
 * Усі стопи непрозорі: напівпрозорий градієнт у зоні перекриття стінок
 * додавався б сам до себе.
 *
 * Стінка стоїть на 1 px усередині кола: так її зовнішній край не виходить за
 * грань, і згладжений край грані перекриває шов. Раніше шов ховали висотою
 * `+2px` — це давало горбистий контур і «драбинку» на силуеті.
 */
function buildRim(): RimSegment[] {
  return Array.from({ length: RIM_COUNT }, (_, index) => {
    const angle = (index / RIM_COUNT) * 360;
    // −1…1: наскільки стінка повернута до світла.
    const light = Math.cos(((angle - 18) * Math.PI) / 180);
    const front = Math.max(0, light);
    const hue = 41 + light * 3;
    // Тло фаски й гребінь мають різну насиченість, інакше метал виглядає
    // пласким; легка варіація по колу тримає об'єм.
    const sat = 58 + front * 8;
    const satBevel = 68 + front * 4;
    const back = 22 + light * 3;
    const bevel = 60 + front * 4;
    const shade = 34 + light * 3;
    return {
      transform: `rotateZ(${angle}deg) translateY(calc(var(--coin-d) / -2 + 1px)) rotateX(90deg)`,
      background:
        `linear-gradient(180deg, ` +
        `hsl(${hue.toFixed(1)} ${sat.toFixed(1)}% ${back.toFixed(1)}%) 0%, ` +
        `hsl(${hue.toFixed(1)} ${satBevel.toFixed(1)}% ${bevel.toFixed(1)}%) 46%, ` +
        `hsl(${hue.toFixed(1)} ${sat.toFixed(1)}% ${shade.toFixed(1)}%) 82%, ` +
        `#6d4e10 100%)`,
    };
  });
}

export function CoinDevice({ coin }: { coin: CoinController }) {
  const { phase, face, spin, pace, stats, toss } = coin;

  const rotorRef = useRef<HTMLDivElement | null>(null);
  const flyerRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const animsRef = useRef<Animation[]>([]);
  const rim = useMemo(buildRim, []);

  useEffect(() => {
    if (!spin) return;

    const rotor = rotorRef.current;
    const flyer = flyerRef.current;
    const tilt = tiltRef.current;
    const shadow = shadowRef.current;
    if (!rotor || !flyer || !tilt || !shadow) return;

    const reduced = spin.reduced;
    const flight = spin.duration * IMPACT_AT;

    const flyerFrames: Keyframe[] = reduced
      ? [
          { offset: 0, transform: "translateY(0%) scale(1)", easing: "cubic-bezier(.3,.7,.4,1)" },
          {
            offset: 0.5,
            transform: "translateY(-26%) scale(.94)",
            easing: "cubic-bezier(.5,0,.8,.5)",
          },
          { offset: IMPACT_AT, transform: "translateY(0%) scale(1)" },
          { offset: 1, transform: "translateY(0%) scale(1)" },
        ]
      : [
          { offset: 0, transform: "translateY(0%) scale(1)", easing: "cubic-bezier(.18,.72,.32,1)" },
          {
            offset: 0.16,
            transform: "translateY(-30%) scale(1.02)",
            easing: "cubic-bezier(.2,.7,.4,1)",
          },
          {
            offset: 0.45,
            transform: "translateY(-54%) scale(.84)",
            easing: "cubic-bezier(.55,0,.85,.46)",
          },
          {
            offset: IMPACT_AT,
            transform: "translateY(0%) scale(1)",
            easing: "cubic-bezier(.18,.9,.42,1)",
          },
          {
            offset: 0.915,
            transform: "translateY(-8.5%) scale(1.008)",
            easing: "cubic-bezier(.4,0,.7,.5)",
          },
          { offset: 0.95, transform: "translateY(0%) scale(1)", easing: "cubic-bezier(.2,.8,.4,1)" },
          {
            offset: 0.975,
            transform: "translateY(-2.4%) scale(1)",
            easing: "cubic-bezier(.4,0,.7,.5)",
          },
          { offset: 1, transform: "translateY(0%) scale(1)" },
        ];

    // Обертання: короткий розгін, рівний хід, коротке гальмування.
    // Довгий плавний «вибіг» наприкінці давав змогу прочитати бік монетки
    // ще до удару об стіл, тому гальмування зібране в останні 10 %.
    const delta = spin.to - spin.from;
    const rotorFrames: Keyframe[] = reduced
      ? [
          { offset: 0, transform: `rotateX(${spin.from}deg)` },
          { offset: 1, transform: `rotateX(${spin.to}deg)` },
        ]
      : [
          {
            offset: 0,
            transform: `rotateX(${spin.from}deg)`,
            easing: "cubic-bezier(.42,0,.85,.5)",
          },
          {
            offset: 0.16,
            transform: `rotateX(${spin.from + delta * 0.14}deg)`,
            easing: "linear",
          },
          {
            offset: 0.9,
            transform: `rotateX(${spin.from + delta * 0.94}deg)`,
            easing: "cubic-bezier(.25,.55,.4,1)",
          },
          { offset: 1, transform: `rotateX(${spin.to}deg)` },
        ];

    const animations: Animation[] = [
      rotor.animate(rotorFrames, {
        duration: flight,
        easing: reduced ? "ease-in-out" : "linear",
        fill: "forwards",
      }),
      flyer.animate(flyerFrames, { duration: spin.duration, easing: "linear", fill: "forwards" }),
      shadow.animate(
        [
          {
            offset: 0,
            transform: "scale(1, 1)",
            opacity: 0.85,
            easing: "cubic-bezier(.2,.7,.4,1)",
          },
          {
            offset: 0.45,
            transform: "scale(.56, .78)",
            opacity: 0.34,
            easing: "cubic-bezier(.5,0,.85,.5)",
          },
          {
            offset: IMPACT_AT,
            transform: "scale(1.05, .94)",
            opacity: 0.92,
            easing: "cubic-bezier(.2,.8,.4,1)",
          },
          { offset: 1, transform: "scale(1, 1)", opacity: 0.85 },
        ],
        { duration: spin.duration, easing: "linear", fill: "forwards" },
      ),
    ];

    if (!reduced) {
      animations.push(
        tilt.animate(
          [
            { offset: 0, transform: "rotateY(0deg) rotateZ(0deg)", easing: "ease-out" },
            { offset: 0.3, transform: "rotateY(-8deg) rotateZ(-2.2deg)", easing: "ease-in-out" },
            { offset: 0.58, transform: "rotateY(6.5deg) rotateZ(1.5deg)", easing: "ease-in" },
            { offset: IMPACT_AT, transform: "rotateY(0deg) rotateZ(0deg)", easing: "ease-out" },
            { offset: 1, transform: "rotateY(0deg) rotateZ(0deg)" },
          ],
          { duration: spin.duration, easing: "linear", fill: "forwards" },
        ),
      );
    }

    // Нові анімації вже стоять на місці — старі можна прибирати без стрибка.
    animsRef.current.forEach((animation) => animation.cancel());
    animsRef.current = animations;
  }, [spin]);

  useEffect(() => {
    return () => {
      animsRef.current.forEach((animation) => animation.cancel());
      animsRef.current = [];
    };
  }, []);

  const resultValue = phase === "result" ? faceLabel(face) : phase === "tossing" ? "…" : "—";
  const resultNote =
    phase === "result"
      ? `Кидок №${stats.total} · ${pace.short.toLowerCase()}`
      : phase === "tossing"
        ? "Результат уже визначено — лишилось долетіти."
        : "Натисни кнопку, і монетка вирішить.";

  return (
    <div className="coin-device">
      <div
        className="coin-stage"
        data-phase={phase}
        data-face={phase === "result" ? face : "none"}
        aria-hidden="true"
      >
        <div className="coin-shadow" ref={shadowRef} />

        <div className="coin-rig">
          <div className="coin-flyer" ref={flyerRef}>
            <div className="coin-tilt" ref={tiltRef}>
              <div className="coin-rotor" ref={rotorRef}>
                <div className="coin-face coin-face-front">
                  <span className="coin-face-ring" />
                  <span className="coin-legend">Allthings · Simulator</span>
                  <svg className="coin-emblem" viewBox="0 0 100 100">
                    <defs>
                      <linearGradient id="coin-eagle" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#f7e4a8" />
                        <stop offset="0.42" stopColor="#b8871f" />
                        <stop offset="1" stopColor="#6b4909" />
                      </linearGradient>
                    </defs>
                    <g
                      fill="url(#coin-eagle)"
                      stroke="rgba(72, 46, 3, .5)"
                      strokeWidth="0.55"
                      strokeLinejoin="round"
                    >
                      <path d="M50 44C58 38 68 33 80 31c-4 5-6 8-8 11 7-1 14 0 18 3-7 3-13 6-18 9 5 1 10 4 12 8-8-1-17-4-23-7-5-2-9-5-11-8z" />
                      <path d="M50 44C42 38 32 33 20 31c4 5 6 8 8 11-7-1-14 0-18 3 7 3 13 6 18 9-5 1-10 4-12 8 8-1 17-4 23-7 5-2 9-5 11-8z" />
                      <path d="M50 32c4 0 7 4 7 10 0 8-3 16-7 25-4-9-7-17-7-25 0-6 3-10 7-10z" />
                      <circle cx="50" cy="29" r="4.6" />
                      <path d="M45.6 28.6 39.6 30l6 1.6z" />
                      <path d="M50 64l5 13-5-2.6L45 77z" />
                    </g>
                    <circle cx="48.4" cy="28.4" r="0.9" fill="rgba(60, 38, 2, .6)" />
                  </svg>
                  <span className="coin-word">
                    Орел
                    <i>50 / 50</i>
                  </span>
                </div>

                <div className="coin-face coin-face-back">
                  <span className="coin-face-ring" />
                  <span className="coin-legend">Allthings · Simulator</span>
                  <span className="coin-numeral">1</span>
                  <span className="coin-word">
                    Решка
                    <i>50 / 50</i>
                  </span>
                </div>

                <div className="coin-rim">
                  {rim.map((segment, index) => (
                    <i key={index} style={{ transform: segment.transform, background: segment.background }} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="coin-console">
        <div
          className="coin-result"
          data-phase={phase}
          data-face={phase === "result" ? face : "none"}
          aria-live="polite"
          aria-atomic="true"
        >
          <span className="coin-result-label">РЕЗУЛЬТАТ</span>
          <strong className="coin-result-value">{resultValue}</strong>
          <span className="coin-result-note">{resultNote}</span>
        </div>

        <button
          type="button"
          className="coin-toss"
          onClick={toss}
          disabled={phase === "tossing"}
          aria-busy={phase === "tossing"}
        >
          <span className="coin-toss-glyph" aria-hidden="true" />
          {phase === "tossing"
            ? "Монетка в повітрі"
            : phase === "result"
              ? "Підкинути ще раз"
              : "Підкинути монетку"}
        </button>
      </div>
    </div>
  );
}
