import type { ReactNode } from "react";

import type { ToolIconName } from "@/data/types";

const TOOL_PATHS: Record<ToolIconName, ReactNode> = {
  calculator: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8 7h8M8 11h1m3 0h1m3 0h.01M8 15h1m3 0h1m3 0h.01M8 18h5" />
    </>
  ),
  timer: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v5l3 2M9 2h6" />
    </>
  ),
  ruler: (
    <>
      <path d="m4 17 13-13 3 3L7 20l-3-3Z" />
      <path d="m13 8 3 3m-6 0 2 2m-5 1 3 3" />
    </>
  ),
  radar: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <path d="M12 12 18 7M12 3v2M3 12h2" />
    </>
  ),
  gauge: (
    <>
      <path d="M4 17a8 8 0 1 1 16 0" />
      <path d="m12 14 4-5M7 18h10" />
    </>
  ),
  thermometer: (
    <>
      <path d="M9 14.8V5a3 3 0 0 1 6 0v9.8a5 5 0 1 1-6 0Z" />
      <path d="M12 8v9" />
    </>
  ),
  metronome: (
    <>
      <path d="m8 3-3 18h14L16 3H8Z" />
      <path d="m12 16 2-9M9 17h6" />
    </>
  ),
  spark: (
    <>
      <path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z" />
      <path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" />
    </>
  ),
  radio: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="m7 7 10-4M7 11h7M7 15h4" />
      <circle cx="17" cy="15" r="2" />
    </>
  ),
  coin: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 8h4a3 3 0 0 1 0 6H9m3-6v10" />
    </>
  ),
  sound: (
    <>
      <path d="M5 10v4h3l4 4V6L8 10H5Z" />
      <path d="M16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12" />
    </>
  ),
  cloud: <path d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.2 9 4.5 4.5 0 0 0 7 18Z" />,
};

export function ToolIcon({ name }: { name: ToolIconName }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {TOOL_PATHS[name]}
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 5 5" />
    </svg>
  );
}
