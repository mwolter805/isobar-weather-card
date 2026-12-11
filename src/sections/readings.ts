/** Readings: a strip of equal columns, a two-column list, or a row of gauges. */
import { html, nothing, svg, type TemplateResult } from "lit";
import { glyph, trendArrow } from "../icons/glyphs";
import type { SectionContext } from "./context";
import { stripCells, type Cell, type Part } from "./strip-model";

/** Separate buttons for each value in a line, so each opens its own entity. */
function parts(ctx: SectionContext, list: Part[]): unknown {
  return list.map(
    (part, i) => html`${i ? html`<span class="sep">·</span>` : nothing}<button
        class="f part ${part.missing ? "faded" : ""} ${part.wrap ? "wrap" : ""}"
        @click=${() => ctx.tap(part)}
      >${part.text}</button>`,
  );
}

const mainClass = (cell: Cell) => `f cell-main ${cell.faded ? "faded" : ""}`;

function strip(ctx: SectionContext, cells: Cell[]): TemplateResult {
  return html`<div class="strip">
    ${cells.map(
      (cell, i) => html`${i ? html`<span class="rule"></span>` : nothing}
        <div class="cell" data-key=${cell.key}>
          <button class=${mainClass(cell)} aria-label=${cell.line} @click=${() => ctx.tap(cell)}>
            ${glyph(cell.glyph, 18, cell.rotate)}
            <span class="num cell-value">${cell.value}</span>
          </button>
          <span class="cell-label">${parts(ctx, cell.label)}</span>
        </div>`,
    )}
  </div>`;
}

function list(ctx: SectionContext, cells: Cell[]): TemplateResult {
  return html`<div class="list">
    ${cells.map(
      (cell) => html`<div class="row" data-key=${cell.key}>
        <button class="f row-icon ${cell.faded ? "faded" : ""}" tabindex="-1" aria-hidden="true" @click=${() => ctx.tap(cell)}>
          ${glyph(cell.glyph, 22, cell.rotate)}
        </button>
        <span class="row-text">
          <button class=${mainClass(cell)} aria-label="${cell.name} ${cell.full}" @click=${() => ctx.tap(cell)}>
            <span class="row-name">${cell.name}</span>
            <span class="num row-value">${cell.full}</span>
          </button>
          ${cell.detail.length
            ? html`<span class="num row-detail">
                ${cell.key === "pressure" && ctx.trend && !cell.unavailable ? trendArrow(ctx.trend.direction) : nothing}
                ${parts(ctx, cell.detail)}
              </span>`
            : nothing}
        </span>
      </div>`,
    )}
  </div>`;
}

/** Points on a circle of radius r about (c, c), clockwise from the top. */
const at = (c: number, r: number, turn: number): [number, number] => [
  c + r * Math.sin(turn * 2 * Math.PI),
  c - r * Math.cos(turn * 2 * Math.PI),
];

const n = (value: number) => value.toFixed(1);

function dial(cell: Cell, size: number): TemplateResult {
  const c = size / 2;
  const r = c - 6;
  const large = size > 60;
  const centre = (text: string, y = c) =>
    svg`<text class="g-text ${text.length > 5 ? "small" : ""}" x=${c} y=${y} text-anchor="middle" dominant-baseline="central">${text}</text>`;
  const ring = svg`<circle class="g-track" cx=${c} cy=${c} r=${r}></circle>`;
  let body: unknown;
  switch (cell.key) {
    case "humidity": {
      const length = 2 * Math.PI * r;
      body = [
        ring,
        cell.level
          ? svg`<circle class="g-value" cx=${c} cy=${c} r=${r} stroke-dasharray="${n(length * cell.level)} ${n(length)}" transform="rotate(-90 ${c} ${c})"></circle>`
          : nothing,
        centre(cell.dial),
      ];
      break;
    }
    case "wind":
      body = [
        ring,
        cell.level === undefined
          ? nothing
          : svg`<polygon class="g-pointer" transform="rotate(${n(cell.level * 360)} ${c} ${c})"
              points="${c},${n(c - r - 3)} ${c + 6},${n(c - r + 9)} ${c - 6},${n(c - r + 9)}"></polygon>`,
        centre(cell.dial),
      ];
      break;
    case "pressure": {
      const needle = (level: number, kind: string) => {
        // The half dial runs from the left (low) to the right (high).
        const [x, y] = at(c, r - 4, (level - 0.5) / 2);
        return svg`<line class=${kind} x1=${c} y1=${c + 6} x2=${n(x)} y2=${n(y + 6)}></line>`;
      };
      body = [
        svg`<path class="g-track" d="M${c - r} ${c + 6} A${r} ${r} 0 0 1 ${c + r} ${c + 6}"></path>`,
        cell.levelBefore === undefined ? nothing : needle(cell.levelBefore, "g-needle-before"),
        cell.level === undefined ? nothing : needle(cell.level, "g-needle-now"),
        svg`<circle class="g-hub" cx=${c} cy=${c + 6} r="3"></circle>`,
        centre(cell.dial, size - (large ? 7 : 6)),
      ];
      break;
    }
    case "rain_today": {
      const height = size - 10;
      const filled = cell.level === undefined ? 0 : Math.max(3, cell.level * (height - 4));
      body = [
        svg`<rect class="g-tube" x=${c - 8} y="5" width="16" height=${height} rx="8"></rect>`,
        filled
          ? svg`<rect class="g-pointer" x=${c - 4} y=${n(3 + height - filled)} width="8" height=${n(filled)} rx="1.5"></rect>`
          : centre(cell.dial),
      ];
      break;
    }
    default:
      body = [ring, centre(cell.dial)];
  }
  return html`<svg class="dial ${large ? "" : "compact"}" width=${size} height=${size} viewBox="0 0 ${size} ${size}" aria-hidden="true">
    ${body}
  </svg>`;
}

function gauges(ctx: SectionContext, cells: Cell[]): TemplateResult {
  const size = ctx.wide ? 64 : 54;
  return html`<div class="gauges" style="grid-template-columns:repeat(${cells.length},minmax(0,1fr))">
    ${cells.map(
      (cell) => html`<div class="gauge" data-key=${cell.key}>
        <button class=${mainClass(cell)} aria-label="${cell.name} ${cell.full}" @click=${() => ctx.tap(cell)}>
          ${dial(cell, size)}
          <span class="gauge-name">${cell.gaugeName}</span>
        </button>
        <span class="num gauge-detail">
          ${cell.key === "pressure" && ctx.trend && !cell.unavailable ? trendArrow(ctx.trend.direction) : nothing}
          ${parts(ctx, cell.gaugeDetail)}
        </span>
      </div>`,
    )}
  </div>`;
}

export function renderReadings(ctx: SectionContext, style: string): TemplateResult | typeof nothing {
  const cells = stripCells(ctx);
  // One reading alone is shown in the header line, when there is a header to take it.
  const hasHeader = ctx.config.sections.some((s) => s.type === "now");
  if (!cells.length || (cells.length === 1 && hasHeader)) return nothing;
  if (style === "list") return list(ctx, cells);
  if (style === "gauges") return gauges(ctx, cells);
  return strip(ctx, cells);
}
