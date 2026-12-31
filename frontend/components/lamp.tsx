'use client';
import { flipTheme, useDark } from '@/lib/theme';

export function Lamp() {
  return (
    <button
      id="lamp"
      type="button"
      aria-label="Dark mode"
      title="Dark mode"
      aria-pressed={useDark()}
      onClick={flipTheme}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M7 28h12M13 28v-4L8 15l6-7" />
        <g className="head">
          <path className="glow" d="M17 12l-3 12h16l-6-14z" />
          <path d="M14 13L22 6q5 1 5 6z" />
        </g>
      </svg>
    </button>
  );
}
