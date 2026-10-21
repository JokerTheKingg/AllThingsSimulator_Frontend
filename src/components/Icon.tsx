import type { ReactNode } from "react";

import type { ToolIconName } from "@/data/types";

const TOOL_PATHS: Record<ToolIconName, ReactNode> = {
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
  oscilloscope: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M6 12h3l2-5 3 10 2-5h2" />
    </>
  ),
  crt: (
    <>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 21h8M12 17v4M6 9h3l2 3 3-4 2 2h2" />
    </>
  ),
  cellular: (
    <>
      <rect x="3" y="3" width="8" height="8" />
      <rect x="13" y="3" width="8" height="8" />
      <rect x="3" y="13" width="8" height="8" />
      <rect x="13" y="13" width="8" height="8" />
      <path d="M11 7h2M7 11v2M16 11v2M11 16h2" />
    </>
  ),
  chaos: (
    <>
      <path d="M12 3c5 3 5 6 0 9s-5 6 0 9" />
      <path d="M12 3c-5 3-5 6 0 9s5 6 0 9" />
      <circle cx="12" cy="12" r="1.5" />
    </>
  ),
  sand: (
    <>
      <path d="M4 4h16v16H4z" />
      <path d="M8 7v2M13 6v2M18 8v2M6 13v2M11 12v2M16 14v2M9 17v2M14 18v2" />
    </>
  ),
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
