/**
 * A forecast with time running down in rows: the vertical card styles (columns,
 * lines) turned on their side, and the rows style for hours. Used for the hours,
 * on the card or in the popup, and for the days in the popup.
 */
import { html, nothing, svg, type TemplateResult } from "lit";
import { DASH, formatDegrees } from "../data/format";

export interface TurnedRow {
  when: string;
  today?: boolean;
  /** Left out when icons are hidden. */
  icon?: TemplateResult;
  /** Hours have one temperature, held in `high`. */
  high?: number;
  low?: number;
  /** This row has a chance or an amount of rain worth showing. */
  rain: boolean;
  amount?: string;
  chance?: string;
  /** Share of the rain scale, for the band's length. */
  share: number;
  label: string;
}

export interface TurnedOptions {
  kind: "hourly" | "daily";
  style: string;
  below: boolean;
  /** Ends of the temperature scale. */
  lowest: number;
  highest: number;
  open: () => void;
}

const degrees = (value: number | undefined) => (value === undefined ? DASH : formatDegrees(value));

const cellText = (row: TurnedRow) =>
  row.rain
    ? html`${row.amount ? html`<span class="num rain-amount">${row.amount}</span>` : nothing}${row.chance
        ? html`<span class="num rain-chance">${row.chance}</span>`
        : nothing}`
    : nothing;

const share = (row: TurnedRow) => `--_share:${row.share.toFixed(3)}`;

/** The rows style's fill behind a row: a stub for a dry chance, the whole row at full scale. */
export const rowFill = (amountShare: number): TemplateResult =>
  html`<span class="row-rain" style="width:${(8 + 92 * amountShare).toFixed(1)}%"
    ><span class="band-fill"></span><span class="band-edge"></span
  ></span>`;

export function turned(rows: TurnedRow[], options: TurnedOptions): TemplateResult {
  const { kind, style, open } = options;
  const lines = style === "lines";
  const asRows = style === "rows";
  const below = options.below && !asRows;
  // With nothing to show in view, the rain space is removed altogether.
  const wet = rows.some((row) => row.rain);
  const scale = (t: number) => ((t - options.lowest) / (options.highest - options.lowest || 1)) * 100;

  /** One line's piece in one row: from the row's top edge, through its point, to its bottom edge. */
  const series = (i: number, pick: (row: TurnedRow) => number | undefined, kindOf: "high" | "low") => {
    const here = pick(rows[i]);
    if (here === undefined) return nothing;
    const x = scale(here);
    const toward = (other: TurnedRow | undefined) => {
      const t = other && pick(other);
      return t === undefined ? undefined : (x + scale(t)) / 2;
    };
    const above = toward(rows[i - 1]);
    const under = toward(rows[i + 1]);
    const points = [
      above === undefined ? "" : `${above.toFixed(2)},0`,
      `${x.toFixed(2)},50`,
      under === undefined ? "" : `${under.toFixed(2)},100`,
    ]
      .filter(Boolean)
      .join(" ");
    return html`<svg class="turn-line ${kindOf}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        ${svg`<polyline points=${points}></polyline>`}
      </svg>
      <span class="turn-point ${kindOf}" style="left:${x.toFixed(2)}%">
        <span class="point-dot"></span><span class="num turn-text ${kindOf}">${formatDegrees(here)}</span>
      </span>`;
  };

  /** The bar between the temperature columns. */
  const bar = (i: number) => {
    const row = rows[i];
    let from: number | undefined;
    let to: number | undefined;
    if (kind === "daily") {
      from = row.low ?? row.high;
      to = row.high ?? row.low;
    } else if (row.high !== undefined) {
      // Rows: from the coolest edge. Columns: the change since the hour before.
      from = asRows ? options.lowest : (rows[i - 1]?.high ?? row.high);
      to = row.high;
    }
    let fill: TemplateResult | typeof nothing = nothing;
    if (from !== undefined && to !== undefined) {
      const left = scale(Math.min(from, to));
      const width = Math.abs(scale(to) - scale(from));
      // A steady hour keeps a dot, which must not hang over the end of the track.
      fill = html`<span
        class="turn-fill"
        style="left:min(${left.toFixed(2)}%, calc(100% - var(--isobar-range-thickness, 6px)));width:${width.toFixed(2)}%"
      ></span>`;
    }
    return html`<span class="turn-track">${fill}</span>`;
  };

  return html`<div class="turned ${kind} ${style} ${below ? "below" : "behind"} ${wet ? "wet" : ""}">
    ${rows.map((row, i) => {
      return html`<button
        class="f turn-row ${kind === "hourly" ? "hour" : "turn-day"} ${row.today ? "today" : ""}"
        aria-label=${row.label}
        @click=${open}
      >
        ${row.rain && asRows ? rowFill(row.share) : nothing}
        ${row.rain && !asRows && !below
          ? html`<span class="side-band" style=${share(row)}><span class="band-fill"></span><span class="band-edge"></span></span>`
          : nothing}
        <span class="num turn-when">${row.when}</span>
        ${row.icon ? html`<span class="turn-icon">${row.icon}</span>` : nothing}
        ${lines
          ? html`<span class="turn-plot">
              <span class="turn-series">
                ${kind === "daily" ? series(i, (r) => r.low, "low") : nothing}${series(i, (r) => r.high, "high")}
              </span>
            </span>`
          : kind === "daily"
            ? html`<span class="num turn-temp low">${degrees(row.low)}</span>${bar(i)}<span class="num turn-temp high">${degrees(row.high)}</span>`
            : html`<span class="num turn-temp high">${degrees(row.high)}</span>${bar(i)}`}
        ${wet
          ? html`<span class="rain-cell">
              ${row.rain && below
                ? html`<span class="side-band" style=${share(row)}><span class="band-fill"></span><span class="band-edge"></span></span>`
                : nothing}
              ${cellText(row)}
            </span>`
          : nothing}
      </button>`;
    })}
  </div>`;
}
