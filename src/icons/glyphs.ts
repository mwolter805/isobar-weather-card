/** Small icons for readings, alerts and messages. The icon family is applied by the stylesheet. */
import { html, svg, type TemplateResult } from "lit";
import type { Trend } from "../data/trend";

const GLYPHS = {
  drop: "M12 3.5 C9 8 6.5 11 6.5 14.2 A5.5 5.5 0 0 0 17.5 14.2 C17.5 11 15 8 12 3.5 Z",
  arrow: "M12 3.5 L18.5 12 H14 V20.5 H10 V12 H5.5 Z",
  gauge: "M3.5 16.5 A8.5 8.5 0 1 1 20.5 16.5 Z",
  rain: "M8 4.5 C6.8 6.6 6 7.8 6 9 A2 2 0 0 0 10 9 C10 7.8 9.2 6.6 8 4.5 Z M16 4.5 C14.8 6.6 14 7.8 14 9 A2 2 0 0 0 18 9 C18 7.8 17.2 6.6 16 4.5 Z M12 12.5 C10.8 14.6 10 15.8 10 17 A2 2 0 0 0 14 17 C14 15.8 13.2 14.6 12 12.5 Z",
  bolt: "M13 3 L6 13.5 H11.5 L10.5 21 L17.5 10 H12 Z",
};

export type Glyph = keyof typeof GLYPHS;

export function glyph(name: Glyph, size = 18, rotate = 0): TemplateResult {
  return html`<svg class="glyph" width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true">
    <g transform="rotate(${rotate} 12 12)">
      <path class="g-fill" d=${GLYPHS[name]}></path>
      ${name === "gauge" ? svg`<line class="g-needle" x1="12" y1="16" x2="15.2" y2="9.8"></line>` : undefined}
    </g>
  </svg>`;
}

const TURN = { rising: -45, steady: 0, falling: 45 };

/** An arrow pointing up, along or down, for the pressure trend. */
export function trendArrow(direction: Trend["direction"]): TemplateResult {
  return html`<svg class="trend ${direction}" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
    <g transform="rotate(${TURN[direction]} 12 12)">
      <line x1="4" y1="12" x2="19" y2="12"></line>
      <polyline points="15,8 19,12 15,16"></polyline>
    </g>
  </svg>`;
}
