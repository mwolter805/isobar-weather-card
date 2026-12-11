/**
 * Header: the almanac (location, big temperature, condition) or the instrument
 * (wind compass beside the temperature). Both carry feels-like and today's high and low.
 */
import { html, nothing, svg, type TemplateResult } from "lit";
import type { Target } from "../config";
import { DASH, dayKey, formatAgo, formatDegrees, formatSpeed } from "../data/format";
import { isUsable, type Reading } from "../data/readings";
import { conditionIcon } from "../icons/weather";
import { CONDITIONS, S } from "../strings";
import { isNight, type SectionContext } from "./context";
import { stripCells } from "./strip-model";

interface Item extends Target {
  kind: "feels" | "single" | "high" | "low";
  text: string;
  label: string;
  faded: boolean;
}

function lineItems(ctx: SectionContext, compassShown: boolean): Item[] {
  const items: Item[] = [];
  const feels = ctx.readings.feels_like;
  if (feels) {
    const value = feels.value === undefined ? DASH : formatDegrees(feels.value);
    items.push({
      kind: "feels",
      text: `${S.feels} ${value}`,
      label: `${S.feels} ${value}`,
      entity: feels.entity,
      item: feels.item,
      faded: feels.value === undefined || (feels.station && ctx.station.stale),
    });
  }
  // A single remaining reading moves up here instead of keeping a section to itself.
  if (ctx.config.sections.some((s) => s.type === "readings")) {
    const cells = stripCells(ctx);
    // The compass already shows the wind.
    if (cells.length === 1 && !(compassShown && cells[0].key === "wind")) {
      const [only] = cells;
      items.push({ kind: "single", text: only.line, label: only.line, entity: only.entity, item: only.item, faded: only.faded });
    }
  }
  const { forecast, weather } = ctx;
  if (forecast.kind === "ok" && weather) {
    const today = forecast.days.find((d) => d.key === dayKey(new Date(ctx.now), ctx.time));
    const add = (kind: "high" | "low", short: string, long: string, value: number | undefined) => {
      if (value === undefined) return;
      items.push({
        kind,
        text: `${short} ${formatDegrees(value)}`,
        label: `${long} ${formatDegrees(value)}`,
        entity: weather.entity_id,
        item: kind,
        faded: forecast.old,
      });
    };
    add("high", S.high, S.highLong, today?.high);
    add("low", S.low, S.lowLong, today?.low);
  }
  return items;
}

function part(ctx: SectionContext, item: Item, dot = false): TemplateResult {
  return html`<button
    class="f part ${item.faded ? "faded" : ""}"
    aria-label=${item.label}
    @click=${() => ctx.tap(item)}
  >${dot ? html`<span class="hl-dot ${item.kind}"></span>` : nothing}${item.text}</button>`;
}

function line(ctx: SectionContext, items: Item[]): unknown {
  if (!items.length) return nothing;
  return html`<span class="num line">
    ${items.map((item, i) => html`${i ? html`<span class="sep">·</span>` : nothing}${part(ctx, item)}`)}
  </span>`;
}

interface Header {
  status: TemplateResult | typeof nothing;
  condition?: string;
  conditionText: string;
  temperature?: Reading;
  tempText: string;
  tempFaded: boolean;
  items: Item[];
}

function header(ctx: SectionContext, compassShown = false): Header {
  const { readings, station, weather } = ctx;
  const temperature = readings.temperature;
  const condition = weather && isUsable(weather) ? weather.state : undefined;
  return {
    status: station.stale
      ? html`<span class="status"><span class="dot"></span>${S.notReporting} · ${S.lastUpdate(formatAgo(station.age ?? 0))}</span>`
      : nothing,
    condition,
    conditionText: condition ? (CONDITIONS[condition] ?? condition) : S.conditionUnavailable,
    temperature,
    tempText: temperature?.value === undefined ? DASH : formatDegrees(temperature.value),
    tempFaded: temperature !== undefined && (temperature.value === undefined || (temperature.station && station.stale)),
    items: lineItems(ctx, compassShown),
  };
}

function almanac(ctx: SectionContext): TemplateResult | typeof nothing {
  const { config, weather } = ctx;
  const h = header(ctx);
  const name = config.name ?? (weather?.attributes.friendly_name as string | undefined) ?? "";
  if (!h.temperature && !weather && !h.items.length && !name) return nothing;
  const place = html`${name ? html`<span class="place">${name}</span>` : nothing}${h.status}`;
  const temperature = h.temperature;

  return html`<div class="now">
    ${temperature
      ? html`<button
          class="f now-temp"
          data-key="temperature"
          aria-label="${S.temperature} ${h.tempText}"
          @click=${() => ctx.tap(temperature)}
        >
          ${place}<span class="num big ${h.tempFaded ? "faded" : ""}">${h.tempText}</span>
        </button>`
      : html`<div class="now-temp">${place}</div>`}
    <div class="now-side">
      ${weather
        ? html`<button class="f condition" data-key="condition" aria-label=${h.conditionText} @click=${() => ctx.tap({ item: "condition", entity: weather.entity_id })}>
            ${conditionIcon(h.condition, 44, isNight(ctx))}
            <span class="condition-text">${h.conditionText}</span>
          </button>`
        : nothing}
      ${line(ctx, h.items)}
    </div>
  </div>`;
}

const n = (value: number) => value.toFixed(1);

/** The compass face: ticks, the four points, and a pointer at the bearing the wind comes from. */
function face(size: number, bearing: number | undefined): TemplateResult {
  const c = size / 2;
  const radius = c - 4;
  const point = (degrees: number, r: number): [string, string] => {
    const a = (degrees * Math.PI) / 180;
    return [n(c + r * Math.sin(a)), n(c - r * Math.cos(a))];
  };
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const major = i % 9 === 0;
    const [x1, y1] = point(i * 5, radius - (major ? 12 : 6));
    const [x2, y2] = point(i * 5, radius);
    return svg`<line class=${major ? "c-major" : "c-minor"} x1=${x1} y1=${y1} x2=${x2} y2=${y2}></line>`;
  });
  const points = S.compass.map((letter, i) => {
    const [x, y] = point(i * 90, radius - 24);
    return svg`<text class="c-letter" x=${x} y=${y} text-anchor="middle" dominant-baseline="central">${letter}</text>`;
  });
  return html`<svg class="compass-face" width=${size} height=${size} viewBox="0 0 ${size} ${size}" aria-hidden="true">
    ${ticks}${points}${bearing === undefined
      ? nothing
      : svg`<polygon class="c-pointer" transform="rotate(${n(bearing)} ${c} ${c})"
          points="${c},${n(c - radius + 1)} ${c + 7},${n(c - radius + 16)} ${c - 7},${n(c - radius + 16)}"></polygon>`}
  </svg>`;
}

function compass(ctx: SectionContext): TemplateResult | typeof nothing {
  const { wind_speed: speed, wind_direction: direction, wind_gust: gust } = ctx.readings;
  const main = speed ?? direction ?? gust;
  if (!main) return nothing;
  const faded = (r: Reading | undefined) => !r || r.value === undefined || (r.station && ctx.station.stale);
  const text = (r: Reading | undefined) => (r?.value === undefined ? DASH : formatSpeed(r.value, r.unit));
  const size = ctx.wide ? 160 : 124;
  const centre = speed ? text(speed) : direction ? (direction.name ?? DASH) : text(gust);
  const unit = speed?.unit || gust?.unit || "";
  const ring = direction ?? main;
  const label = [
    S.wind,
    speed ? `${text(speed)} ${speed.unit}` : "",
    direction ? (direction.name ?? DASH) : "",
  ]
    .filter(Boolean)
    .join(" ");

  return html`<div class="compass" data-key="compass">
    <button class="f compass-ring ${faded(ring) ? "faded" : ""}" aria-label=${label} @click=${() => ctx.tap(ring)}>
      ${face(size, direction?.value)}
    </button>
    <span class="compass-centre">
      <button class="f num compass-speed ${faded(main) ? "faded" : ""}" aria-label=${label} @click=${() => ctx.tap(main)}>${centre}</button>
      <span class="num compass-sub">
        ${unit ? html`<button class="f part" @click=${() => ctx.tap((speed ?? gust)!)}>${unit}</button>` : nothing}
        ${gust
          ? html`${unit ? html`<span class="sep">·</span>` : nothing}<button class="f part ${faded(gust) ? "faded" : ""}" @click=${() => ctx.tap(gust)}>${S.gust} ${text(gust)}</button>`
          : nothing}
      </span>
    </span>
  </div>`;
}

function instrument(ctx: SectionContext): TemplateResult | typeof nothing {
  const { config, weather } = ctx;
  const dialPart = compass(ctx);
  const h = header(ctx, dialPart !== nothing);
  if (!h.temperature && !weather && !h.items.length && !config.name && dialPart === nothing) return nothing;
  const temperature = h.temperature;
  const extremes = h.items.filter((i) => i.kind === "high" || i.kind === "low");

  return html`<div class="instrument">
    ${dialPart}
    <div class="inst-side">
      ${config.name ? html`<span class="place">${config.name}</span>` : nothing}${h.status}
      ${weather
        ? html`<button class="f inst-condition" data-key="condition" aria-label=${h.conditionText} @click=${() => ctx.tap({ item: "condition", entity: weather.entity_id })}>
            ${conditionIcon(h.condition, 24, isNight(ctx))}
            <span class="muted inst-condition-text">${h.conditionText}</span>
          </button>`
        : nothing}
      ${temperature
        ? html`<button
            class="f inst-temp"
            data-key="temperature"
            aria-label="${S.temperature} ${h.tempText}"
            @click=${() => ctx.tap(temperature)}
          ><span class="num inst-big ${h.tempFaded ? "faded" : ""}">${h.tempText}</span></button>`
        : nothing}
      ${line(ctx, h.items.filter((i) => i.kind === "feels" || i.kind === "single"))}
      ${extremes.length ? html`<span class="num hl">${extremes.map((item) => part(ctx, item, true))}</span>` : nothing}
    </div>
  </div>`;
}

export function renderNow(ctx: SectionContext, style: string): TemplateResult | typeof nothing {
  return style === "instrument" ? instrument(ctx) : almanac(ctx);
}
