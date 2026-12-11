/** The sun: a full-width 24-hour bar, or the sun's path above and below the horizon. */
import { html, nothing, svg, type TemplateResult } from "lit";
import { formatMidnight, formatTime, hourOfDay, type TimeContext } from "../data/format";
import { S } from "../strings";
import type { SectionContext } from "./context";

const percent = (hours: number) => (hours / 24) * 100;

/** Width from one time of day to a later one, stopping at the end of the track. */
const span = (from: number, to: number) => percent((to > from ? to : 24) - from);

interface Times {
  dawn: Date;
  rise: Date;
  noon?: Date;
  set: Date;
  dusk: Date;
}

/** The time without its AM or PM, where the position already says which. */
const short = (date: Date, time: TimeContext) => formatTime(date, time).replace(/\s?[AP]M$/i, "");

function readTimes(ctx: SectionContext): Times | undefined {
  const read = (key: string): Date | undefined => {
    const value = ctx.sun?.attributes[key];
    const date = typeof value === "string" ? new Date(value) : undefined;
    return date && !Number.isNaN(date.getTime()) ? date : undefined;
  };
  // sun.sun gives the next occurrence of each; today's differs by at most a couple of minutes.
  const rise = read("next_rising");
  const set = read("next_setting");
  if (!rise || !set) return undefined;
  return { rise, set, dawn: read("next_dawn") ?? rise, dusk: read("next_dusk") ?? set, noon: read("next_noon") };
}

function bar(ctx: SectionContext, { dawn, rise, noon, set, dusk }: Times): TemplateResult {
  const { time } = ctx;
  const at = (d: Date) => hourOfDay(d, time);
  const minutes = Math.round((((at(set) - at(rise) + 24) % 24) * 60));
  const length = S.daylight(Math.floor(minutes / 60), minutes % 60, time.hour12 === false ? "min" : "m");

  return html`<span class="sun-head">
      <span><span class="muted">${S.sunrise}</span> <b>${formatTime(rise, time)}</b></span>
      ${ctx.wide ? html`<span class="muted daylight">${length}</span>` : nothing}
      <span><span class="muted">${S.sunset}</span> <b>${formatTime(set, time)}</b></span>
    </span>
    <span class="sun-track">
      <span class="sun-twilight" style="left:${percent(at(dawn))}%;width:${span(at(dawn), at(dusk))}%"></span>
      <span class="sun-day" style="left:${percent(at(rise))}%;width:${span(at(rise), at(set))}%"></span>
      <span class="sun-now" style="left:${percent(at(new Date(ctx.now)))}%"></span>
    </span>
    <span class="sun-axis">
      <span>${formatMidnight(time)}</span>
      <span>${S.dawn} ${short(dawn, time)}</span>
      ${noon ? html`<span>${S.noon} ${short(noon, time)}</span>` : nothing}
      <span>${S.dusk} ${short(dusk, time)}</span>
      <span>${formatMidnight(time)}</span>
    </span>`;
}

const PATH_WIDTH = 480;
const PATH_HEIGHT = 84;
const HORIZON = 50;

/** Height of the sun in the drawing at an hour of the day: a half wave by day, a shallower one by night. */
export function sunHeight(hour: number, rise: number, set: number): number {
  const daylight = (set - rise + 24) % 24;
  const since = (hour - rise + 24) % 24;
  if (since <= daylight) return HORIZON - 36 * Math.sin((since / daylight) * Math.PI);
  return HORIZON + 16 * Math.sin(((since - daylight) / (24 - daylight)) * Math.PI);
}

function path(ctx: SectionContext, { dawn, rise, noon, set, dusk }: Times): TemplateResult {
  const { time } = ctx;
  const at = (d: Date) => hourOfDay(d, time);
  const y = (hour: number) => sunHeight(hour, at(rise), at(set));
  const points = Array.from({ length: 97 }, (_, i) => `${((i / 96) * PATH_WIDTH).toFixed(1)},${y(i / 4).toFixed(1)}`).join(" ");
  const now = at(new Date(ctx.now));
  const times: [string, Date | undefined][] = [
    [S.dawn, dawn],
    [S.sunrise, rise],
    [S.noon, noon],
    [S.sunset, set],
    [S.dusk, dusk],
  ];
  const shown = times.filter((t): t is [string, Date] => t[1] !== undefined);

  return html`<span class="path-sky">
      <svg viewBox="0 0 ${PATH_WIDTH} ${PATH_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">
        ${svg`<rect class="path-ground" x="0" y=${HORIZON} width=${PATH_WIDTH} height=${PATH_HEIGHT - HORIZON}></rect>
        <line class="path-horizon" x1="0" y1=${HORIZON} x2=${PATH_WIDTH} y2=${HORIZON}></line>
        <polyline class="path-curve" points=${points}></polyline>`}
      </svg>
      <span class="path-sun" style="left:${percent(now).toFixed(2)}%;top:${((y(now) / PATH_HEIGHT) * 100).toFixed(2)}%"></span>
    </span>
    <span class="path-times" style="grid-template-columns:repeat(${shown.length},minmax(0,1fr))">
      ${shown.map(
        ([name, date]) => html`<span class="path-time"><span class="muted path-name">${name}</span><b class="num">${short(date, time)}</b></span>`,
      )}
    </span>`;
}

export function renderSun(ctx: SectionContext, style: string): TemplateResult | typeof nothing {
  const sun = ctx.sun;
  const times = readTimes(ctx);
  if (!sun || !times) return nothing;
  return html`<button
    class="f sun ${style === "path" ? "sun-path" : ""}"
    data-key="sun"
    aria-label="${S.sunrise} ${formatTime(times.rise, ctx.time)}, ${S.sunset} ${formatTime(times.set, ctx.time)}"
    @click=${() => ctx.tap({ item: "sun", entity: sun.entity_id })}
  >
    ${style === "path" ? path(ctx, times) : bar(ctx, times)}
  </button>`;
}
