import { useEffect, useState } from "react";

import type { Tool } from "@/data/types";

type Operator = "+" | "−" | "×" | "÷";

const DIGITS = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ".", "="];

function compute(a: number, b: number, operator: Operator) {
  switch (operator) {
    case "+":
      return a + b;
    case "−":
      return a - b;
    case "×":
      return a * b;
    case "÷":
      return b === 0 ? NaN : a / b;
  }
}

function formatNumber(value: number) {
  if (!Number.isFinite(value)) return "Помилка";
  const rounded = Math.round(value * 1e10) / 1e10;
  return String(rounded);
}

export function CalculatorTool({ tool }: { tool: Tool }) {
  const [display, setDisplay] = useState("0");
  const [accumulator, setAccumulator] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [fresh, setFresh] = useState(true);

  const clear = () => {
    setDisplay("0");
    setAccumulator(null);
    setOperator(null);
    setFresh(true);
  };

  const pressDigit = (digit: string) => {
    if (fresh) {
      setDisplay(digit === "." ? "0." : digit);
      setFresh(false);
      return;
    }
    if (digit === "." && display.includes(".")) return;
    if (display.length >= 12) return;
    setDisplay(display === "0" && digit !== "." ? digit : display + digit);
  };

  const pressOperator = (next: Operator) => {
    const current = Number(display);
    if (accumulator !== null && operator && !fresh) {
      const result = compute(accumulator, current, operator);
      setAccumulator(result);
      setDisplay(formatNumber(result));
    } else {
      setAccumulator(current);
    }
    setOperator(next);
    setFresh(true);
  };

  const pressEquals = () => {
    if (accumulator === null || !operator) {
      setFresh(true);
      return;
    }
    const current = Number(display);
    const result = compute(accumulator, current, operator);
    setDisplay(formatNumber(result));
    setAccumulator(null);
    setOperator(null);
    setFresh(true);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key;
      if (/^[0-9]$/.test(key)) pressDigit(key);
      else if (key === ".") pressDigit(".");
      else if (key === "+") pressOperator("+");
      else if (key === "-") pressOperator("−");
      else if (key === "*") pressOperator("×");
      else if (key === "/") pressOperator("÷");
      else if (key === "Enter" || key === "=") pressEquals();
      else if (key === "Escape") clear();
      else if (key === "Backspace") {
        setDisplay((value) => (value.length > 1 ? value.slice(0, -1) : "0"));
        setFresh(false);
      } else return;
      event.preventDefault();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <section className="tool-panel">
      <div className="calc-display" aria-live="polite">
        {display}
      </div>

      <div className="calc-grid">
        {DIGITS.map((key) => {
          const isOperator = ["+", "−", "×", "÷"].includes(key);
          const isEquals = key === "=";
          return (
            <button
              key={key}
              className={`calc-key${isOperator ? " operator" : ""}${isEquals ? " equals" : ""}`}
              onClick={() => {
                if (isOperator) pressOperator(key as Operator);
                else if (isEquals) pressEquals();
                else pressDigit(key);
              }}
            >
              {key}
            </button>
          );
        })}
        <button className="calc-key clear" onClick={clear}>
          C
        </button>
      </div>

      <p className="tool-note">
        {tool.name} вміє рахувати на клавіатури: цифри, + − × ÷, Enter, Backspace, Esc.
      </p>
    </section>
  );
}
