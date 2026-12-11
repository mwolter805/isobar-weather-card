/**
 * The forecast section. Daily draws as columns, lines or rows, with the rain band
 * behind or below. With `forecast.primary: hourly` the hours are on the card and
 * the days are in the popup.
 */
import { html, nothing, svg, type TemplateResult } from "lit";
import { defaultFullRain, rainShares, showsRain, type Day } from "../data/forecast";
import { dayKey, formatDegrees, formatRainAmount, formatWeekday, DASH } from "../data/format";
import { conditionIcon } from "../icons/weather";
import { CONDITIONS, S } from "../strings";
import type { SectionContext } from "./context";
import { hourList } from "./hourly";
import { note, oldNote, sinceText } from "./since";
import { rowFill, turned } from "./turned";

/** Which forecast is on the card: hours only when asked for and the provider has them. */
export const hourlyOnCard = (ctx: SectionContext): boolean =>
  ctx.config.forecast.primary === "hourly" &&
  (ctx.hours.length > 0 || ctx.forecast.kind === "hourly-only");

/** The heading and the switch, which is also the only way into the popup. */
function header(ctx: SectionContext): TemplateResult | typeof nothing {
  if (!ctx.config.forecast.show_header) return nothing;
  const onHourly = hourlyOnCard(ctx);
  const other = onHourly ? ctx.forecast.kind === "ok" : ctx.hasHourly;
  const current = (label: string) => html`<span class="seg on" aria-current="true">${label}</span>`;
  const open = (label: string, key: string) =>
    html`<button class="f seg" data-key=${key} aria-haspopup="dialog" @click=${ctx.openPopup}>${label}</button>`;
  return html`<div class="fc-head">
    <span class="fc-title">${S.forecast}</span>
    ${other
      ? html`<span class="toggle">
          ${onHourly ? html`${open(S.daily, "daily")}${current(S.hourly)}` : html`${current(S.daily)}${open(S.hourly, "hourly")}`}
        </span>`
      : nothing}
  </div>`;
}

function emptyState(ctx: SectionContext, title: string, detail: string[]): TemplateResult {
  const entity = ctx.weather?.entity_id ?? "";
  return html`${header(ctx)}<button class="f fc-empty" data-key="forecast-empty" @click=${() => ctx.moreInfo(entity)}>
      <span class="fc-empty-icon">${conditionIcon("partlycloudy", 36)}</span>
      <span class="fc-empty-title">${title}</span>
      <span class="muted fc-empty-detail">${detail.map((line) => html`<span>${line}</span>`)}</span>
    </button>`;
}

interface Slot {
  day: Day;
  name: string;
  today: boolean;
  rain: boolean;
  amount?: string;
  chance?: string;
  /** Share of the rain scale, for the band's size. */
  share: number;
  label: string;
}

interface Week {
  slots: Slot[];
  /** With nothing to show in view, the rain space is removed altogether. */
  wet: boolean;
  /** Temperature range of the week, with a degree of room at each end. */
  lowest: number;
  highest: number;
  entity: string;
}

function week(ctx: SectionContext, days: Day[]): Week {
  const temps = days.flatMap((d) => [d.high, d.low]).filter((t): t is number => t !== undefined);
  const shares = rainShares(
    days.map((d) => d.amount),
    ctx.config.forecast.daily_full_rain ?? defaultFullRain(ctx.precipitationUnit, "daily"),
  );
  const today = dayKey(new Date(ctx.now), ctx.time);
  const slots = days.map((d, i) => {
    const rain = showsRain(d.chance, d.amount);
    const name = d.key === today ? S.today : formatWeekday(d.date, ctx.time);
    // With nothing expected the chance stands alone.
    const amount = d.amount !== undefined && d.amount > 0 ? formatRainAmount(d.amount, ctx.precipitationUnit) : undefined;
    const chance = d.chance === undefined ? undefined : `${Math.round(d.chance)}%`;
    return {
      day: d,
      name,
      today: d.key === today,
      rain,
      amount,
      chance,
      share: shares[i],
      label: [
        name,
        d.condition ? (CONDITIONS[d.condition] ?? d.condition) : "",
        d.high === undefined ? "" : `${S.highLong} ${formatDegrees(d.high)}`,
        d.low === undefined ? "" : `${S.lowLong} ${formatDegrees(d.low)}`,
        rain ? [amount, chance].filter(Boolean).join(" ") : "",
      ]
        .filter(Boolean)
        .join(", "),
    };
  });
  return {
    slots,
    wet: slots.some((s) => s.rain),
    lowest: Math.min(...temps) - 1,
    highest: Math.max(...temps) + 1,
    entity: ctx.weather?.entity_id ?? "",
  };
}

const degrees = (value: number | undefined) => (value === undefined ? DASH : formatDegrees(value));

const rainText = (slot: Slot) =>
  html`${slot.rain && slot.amount ? html`<span class="num rain-amount">${slot.amount}</span>` : nothing}
  ${slot.rain && slot.chance ? html`<span class="num rain-chance">${slot.chance}</span>` : nothing}`;

const band = (slot: Slot) =>
  html`<span class="band" style="--_share:${slot.share.toFixed(3)}"><span class="band-fill"></span><span class="band-edge"></span></span>`;

function columns(ctx: SectionContext, w: Week, old: boolean): TemplateResult {
  const below = ctx.config.forecast.rain_position === "below";
  // Positions are percentages so the bar's themed height can be anything.
  const y = (t: number) => ((w.highest - t) / (w.highest - w.lowest)) * 100;
  const size = ctx.wide ? 30 : 26;

  return html`<div
    class="days columns ${w.wet ? "wet" : ""} ${below ? "below" : "behind"} ${old ? "faded" : ""}"
    style="grid-template-columns:repeat(${w.slots.length},minmax(0,1fr))"
  >
    ${w.slots.map((slot) => {
      const d = slot.day;
      const top = d.high ?? d.low;
      const bottom = d.low ?? d.high;
      return html`<button class="f day ${slot.today ? "today" : ""}" aria-label=${slot.label} @click=${() => ctx.moreInfo(w.entity)}>
        ${slot.rain && !below ? band(slot) : nothing}
        <span class="day-name">${slot.name}</span>
        ${ctx.config.forecast.show_icons ? html`<span class="over">${conditionIcon(d.condition, size)}</span>` : nothing}
        <span class="num high">${degrees(d.high)}</span>
        <span class="range">
          ${top === undefined || bottom === undefined
            ? nothing
            : html`<span class="range-fill" style="top:${y(top).toFixed(2)}%;height:${(y(bottom) - y(top)).toFixed(2)}%"></span>`}
        </span>
        <span class="num low">${degrees(d.low)}</span>
        ${w.wet
          ? html`<span class="rain-zone">
              ${slot.rain && below ? band(slot) : nothing}
              ${rainText(slot)}
            </span>`
          : nothing}
      </button>`;
    })}
  </div>`;
}

/** Plot heights of the line chart, in the drawing's own units (also its default pixels). */
const PLOT = { dry: 104, behind: 136, below: 176 };
/** Where the temperatures run, from the top of the plot. */
const TEMP_TOP = 16;
const TEMP_SPAN = 62;

function lines(ctx: SectionContext, w: Week, old: boolean): TemplateResult {
  const below = ctx.config.forecast.rain_position === "below";
  const mode = !w.wet ? "dry" : below ? "below" : "behind";
  const height = PLOT[mode];
  const y = (t: number) => TEMP_TOP + ((w.highest - t) / (w.highest - w.lowest)) * TEMP_SPAN;
  const percent = (value: number) => `${((value / height) * 100).toFixed(2)}%`;
  const count = w.slots.length;
  const points = (pick: (d: Day) => number | undefined) =>
    w.slots
      .flatMap((slot, i) => {
        const t = pick(slot.day);
        return t === undefined ? [] : [`${((i + 0.5) * 100).toFixed(0)},${y(t).toFixed(1)}`];
      })
      .join(" ");
  const point = (t: number | undefined, kind: "high" | "low") =>
    t === undefined
      ? nothing
      : html`<span class="point ${kind}" style="top:${percent(y(t))}">
          <span class="point-dot"></span><span class="num point-text ${kind}">${formatDegrees(t)}</span>
        </span>`;

  const bare = ctx.config.forecast.show_icons ? "" : "no-icons";
  return html`<div class="days lines ${mode} ${bare} ${old ? "faded" : ""}" style="grid-template-columns:repeat(${count},minmax(0,1fr))">
    ${w.slots.map(
      (slot) => html`<button class="f day ${slot.today ? "today" : ""}" aria-label=${slot.label} @click=${() => ctx.moreInfo(w.entity)}>
        ${slot.rain
          ? html`<span class="line-rain" style="--_share:${slot.share.toFixed(3)}">
              <span class="band-fill"></span><span class="band-edge"></span>
              <span class="line-rain-text">${rainText(slot)}</span>
            </span>`
          : nothing}
        ${ctx.config.forecast.show_icons ? html`<span class="over">${conditionIcon(slot.day.condition, 24)}</span>` : nothing}
        <span class="day-name">${slot.name}</span>
        <span class="plot">
          ${point(slot.day.high, "high")}${point(slot.day.low, "low")}
        </span>
      </button>`,
    )}
    <svg class="chart" viewBox="0 0 ${count * 100} ${height}" preserveAspectRatio="none" aria-hidden="true">
      ${svg`<polyline class="line-high" points=${points((d) => d.high)}></polyline>
      <polyline class="line-low" points=${points((d) => d.low)}></polyline>`}
    </svg>
  </div>`;
}

function rows(ctx: SectionContext, w: Week, old: boolean): TemplateResult {
  const x = (t: number) => ((t - w.lowest) / (w.highest - w.lowest)) * 100;
  const bare = ctx.config.forecast.show_icons ? "" : "no-icons";
  return html`<div class="days rows ${w.wet ? "wet" : ""} ${bare} ${old ? "faded" : ""}">
    ${w.slots.map((slot) => {
      const d = slot.day;
      const from = d.low ?? d.high;
      const to = d.high ?? d.low;
      return html`<button class="f day ${slot.today ? "today" : ""}" aria-label=${slot.label} @click=${() => ctx.moreInfo(w.entity)}>
        ${slot.rain
          ? rowFill(slot.share)
          : nothing}
        <span class="day-name">${slot.name}</span>
        ${ctx.config.forecast.show_icons ? html`<span class="over">${conditionIcon(d.condition, 24)}</span>` : nothing}
        <span class="num low">${degrees(d.low)}</span>
        <span class="row-range">
          ${from === undefined || to === undefined
            ? nothing
            : html`<span class="range-fill" style="left:${x(from).toFixed(2)}%;width:${(x(to) - x(from)).toFixed(2)}%"></span>`}
        </span>
        <span class="num high">${degrees(d.high)}</span>
        ${w.wet ? html`<span class="rain-cell">${rainText(slot)}</span>` : nothing}
      </button>`;
    })}
  </div>`;
}

/** The days turned so they run down in rows, for the popup. The rows style already does. */
export function dailyPopupBody(ctx: SectionContext, style: string): TemplateResult | typeof nothing {
  const view = ctx.forecast;
  if (view.kind !== "ok" || style === "rows") return dailyBody(ctx, style);
  const text = oldNote(view, ctx);
  const w = week(ctx, view.days);
  const days = w.slots.map((slot) => ({
    when: slot.name,
    today: slot.today,
    icon: ctx.config.forecast.show_icons ? conditionIcon(slot.day.condition, 24) : undefined,
    high: slot.day.high,
    low: slot.day.low,
    rain: slot.rain,
    amount: slot.rain ? slot.amount : undefined,
    chance: slot.rain ? slot.chance : undefined,
    share: slot.share,
    label: slot.label,
  }));
  return html`${text ? note(text) : nothing}
    <div class=${view.old ? "faded" : ""}>
      ${turned(days, {
        kind: "daily",
        style,
        below: ctx.config.forecast.rain_position === "below",
        lowest: w.lowest,
        highest: w.highest,
        open: () => ctx.moreInfo(w.entity),
      })}
    </div>`;
}

/** The daily forecast in the chosen style, with its "not updated" note. */
export function dailyBody(ctx: SectionContext, style: string): TemplateResult | typeof nothing {
  const view = ctx.forecast;
  if (view.kind !== "ok") return nothing;
  const text = oldNote(view, ctx);
  const draw = style === "lines" ? lines : style === "rows" ? rows : columns;
  return html`${text ? note(text) : nothing}${draw(ctx, week(ctx, view.days), view.old)}`;
}

export function renderForecast(ctx: SectionContext, style: string): TemplateResult | typeof nothing {
  const view = ctx.forecast;
  if (view.kind !== "none" && ctx.config.forecast.primary === "hourly" && ctx.hours.length) {
    const text = oldNote(ctx.hoursAge, ctx);
    const visible = ctx.config.forecast.visible_hours;
    return html`${header(ctx)}${text ? note(text) : nothing}
      <div
        class="hour-list on-card ${visible ? "set" : ""} ${ctx.hoursAge.old ? "faded" : ""}"
        style=${visible ? `--_visible-hours:${visible}` : nothing}
      >
        ${hourList(ctx, style, ctx.moreInfo)}
      </div>`;
  }
  switch (view.kind) {
    case "none":
      return nothing;
    case "loading":
      return html`${header(ctx)}<div class="fc-loading" aria-busy="true"></div>`;
    case "unavailable":
      return emptyState(ctx, S.forecastGone, [
        view.since === undefined ? S.forecastGoneNoTime : S.forecastGoneSince(sinceText(view.since, ctx)),
        S.forecastGoneWillFill,
      ]);
    case "hourly-only":
      // With hourly first choice there is nothing missing to report, only hours still to come.
      return ctx.config.forecast.primary === "hourly"
        ? html`${header(ctx)}<div class="fc-loading" aria-busy="true"></div>`
        : emptyState(ctx, S.noDaily, [S.noDailyDetail]);
    case "ok":
      return html`${header(ctx)}${dailyBody(ctx, style)}`;
  }
}
