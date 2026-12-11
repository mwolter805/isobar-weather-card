/**
 * The readings, worded for each style (strip, list, gauges).
 * With only one left it moves into the header line.
 */
import type { Target } from "../config";
import { DASH, formatDegrees, formatPressure, formatPressureChange, formatRainAmount, formatRainTotal, formatSpeed } from "../data/format";
import type { Reading } from "../data/readings";
import { TREND_HOURS } from "../data/trend";
import type { Glyph } from "../icons/glyphs";
import { S } from "../strings";
import type { SectionContext } from "./context";

export interface Part extends Target {
  text: string;
  /** Shows a dash: drawn faded. */
  missing?: boolean;
  /** Long wording that may break onto a second line in a narrow cell. */
  wrap?: boolean;
}

/** The icon and big value open the cell's own target. */
export interface Cell extends Target {
  key: "humidity" | "dew_point" | "wind" | "pressure" | "rain_today";
  glyph: Glyph;
  rotate: number;
  /** Strip: the big value and the line under it. */
  value: string;
  label: Part[];
  /** List and gauges: the reading's name. */
  name: string;
  /** List: the value with its unit, and the line under it. */
  full: string;
  detail: Part[];
  /** Gauges: the figure in the dial, the title and line under it, and where the needle sits (0 to 1). */
  dial: string;
  gaugeName: string;
  gaugeDetail: Part[];
  level?: number;
  /** Where the pressure needle was at the start of the trend window. */
  levelBefore?: number;
  /** Compact wording for the header line, used when this is the only reading. */
  line: string;
  unavailable: boolean;
  faded: boolean;
}

/** Dial ranges for the pressure gauge, per unit. */
const PRESSURE_RANGE: Record<string, [number, number]> = {
  inHg: [29, 30.9],
  hPa: [982, 1046],
  mbar: [982, 1046],
  mmHg: [737, 785],
  kPa: [98.2, 104.6],
  Pa: [98200, 104600],
  psi: [14.24, 15.17],
};

/** Rain that fills the rain gauge, per unit. */
const RAIN_FULL: Record<string, number> = { in: 1, mm: 25, cm: 2.5 };

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function pressureLevel(value: number | undefined, unit: string): number | undefined {
  const range = PRESSURE_RANGE[unit];
  return value === undefined || !range ? undefined : clamp((value - range[0]) / (range[1] - range[0]));
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const target = ({ entity, item }: Reading): Target => ({ entity, item });

export function stripCells(ctx: SectionContext): Cell[] {
  const { readings: r, station } = ctx;
  const cells: Cell[] = [];
  const faded = (reading: Reading) =>
    reading.value === undefined || reading.quiet === true || (reading.station && station.stale);
  const missing = (what: string) => `${what} ${S.unavailable}`;

  type Words = Pick<Cell, "key" | "glyph" | "name" | "value" | "label" | "line"> &
    Partial<Pick<Cell, "rotate" | "full" | "detail" | "dial" | "gaugeName" | "gaugeDetail" | "level" | "levelBefore">>;

  const cell = (main: Reading, words: Words) => {
    const unavailable = main.value === undefined;
    // Companion values (dew point, direction, gust) stay beside an unavailable main one.
    const gone: Part = { text: S.unavailable, ...target(main), wrap: true };
    const detail = words.detail ?? [];
    const gaugeDetail = words.gaugeDetail ?? [];
    cells.push({
      ...words,
      rotate: words.rotate ?? 0,
      ...target(main),
      value: unavailable ? DASH : words.value,
      label: unavailable ? [{ ...gone, text: missing(words.name) }, ...words.label.slice(1)] : words.label,
      full: unavailable ? DASH : (words.full ?? words.value),
      detail: unavailable ? [gone, ...detail] : detail,
      dial: unavailable ? DASH : (words.dial ?? words.value),
      gaugeName: words.gaugeName ?? words.name,
      gaugeDetail: unavailable ? [gone, ...gaugeDetail] : gaugeDetail,
      level: unavailable ? undefined : words.level,
      levelBefore: unavailable ? undefined : words.levelBefore,
      line: unavailable ? `${words.name} ${DASH}` : words.line,
      unavailable,
      faded: faded(main),
    });
  };

  const humidity = r.humidity;
  const dew = r.dew_point;
  const dewText = dew?.value !== undefined ? formatDegrees(dew.value) : DASH;
  if (humidity) {
    const value = `${Math.round(humidity.value ?? 0)}%`;
    const label: Part[] = [{ text: S.humidity, ...target(humidity) }];
    const dewPart = (word: string): Part[] =>
      dew ? [{ text: `${word} ${dewText}`, ...target(dew), missing: dew.value === undefined }] : [];
    label.push(...dewPart(S.dew));
    cell(humidity, {
      key: "humidity",
      glyph: "drop",
      name: S.humidity,
      value,
      label,
      detail: dewPart(S.dewPoint),
      gaugeDetail: dewPart(capital(S.dew)),
      level: humidity.value === undefined ? undefined : clamp(humidity.value / 100),
      line: `${S.humidity} ${value}`,
    });
  } else if (dew) {
    cell(dew, {
      key: "dew_point",
      glyph: "drop",
      name: S.dewPoint,
      value: dewText,
      label: [{ text: S.dewPoint, ...target(dew) }],
      line: `${S.dewPoint} ${dewText}`,
    });
  }

  const speed = r.wind_speed;
  const direction = r.wind_direction;
  const gust = r.wind_gust;
  const wind = speed ?? direction ?? gust;
  if (wind) {
    const name = direction?.name;
    const withUnit = (x: Reading) => (x.value === undefined ? DASH : `${formatSpeed(x.value, x.unit)} ${x.unit}`.trim());
    const value = speed ? withUnit(speed) : direction ? (name ?? DASH) : withUnit(gust as Reading);
    const label: Part[] = [];
    // A direction source with nothing to give shows its own dash.
    const lost = direction !== undefined && direction.value === undefined && direction !== wind;
    const heading = !speed ? S.wind : lost ? `${S.wind} ${DASH}` : name ? `${S.wind} ${name}` : S.wind;
    label.push({ text: heading, ...target(direction ?? wind), missing: lost });
    const directionPart: Part | undefined =
      speed && direction
        ? { text: name ?? `${S.direction} ${DASH}`, ...target(direction), missing: direction.value === undefined }
        : undefined;
    // With the speed unavailable the first label is replaced, so the direction gets its own.
    if (speed && speed.value === undefined && directionPart) label.push(directionPart);
    const gustValue = gust?.value === undefined ? DASH : formatSpeed(gust.value, gust.unit);
    const gustPart = (text: string): Part => ({ text, ...target(gust!), missing: gust!.value === undefined });
    if (gust) label.push(gustPart(`${S.gust} ${gustValue}`));
    const detail: Part[] = [];
    const gaugeDetail: Part[] = [];
    if (directionPart) {
      gaugeDetail.push(directionPart);
      // The list shows the direction beside the speed; it needs its own place only when one of them is a dash.
      if (speed!.value === undefined || lost) detail.push(directionPart);
    }
    if (gust) {
      detail.push(gustPart(`${S.gusts} ${gust.value === undefined ? DASH : `${gustValue} ${gust.unit}`.trim()}`));
      gaugeDetail.push(gustPart(`${S.gust} ${gustValue}`));
    }
    const main = speed ?? gust;
    cell(wind, {
      key: "wind",
      glyph: "arrow",
      rotate: direction?.value !== undefined ? direction.value + 180 : 0,
      name: S.wind,
      value,
      label,
      full: speed && name ? `${value} ${name}` : value,
      detail,
      dial: speed?.value !== undefined ? formatSpeed(speed.value, speed.unit) : value,
      gaugeName: main?.unit ? `${S.wind} ${main.unit}` : S.wind,
      gaugeDetail,
      // The wind dial's pointer is the direction, as a share of a full turn.
      level: direction?.value === undefined ? undefined : direction.value / 360,
      line: `${S.wind} ${value}${speed && name ? ` ${name}` : ""}`,
    });
  }

  const pressure = r.pressure;
  if (pressure) {
    const value = pressure.value === undefined ? DASH : formatPressure(pressure.value, pressure.unit);
    const trend = ctx.trend;
    const text = [pressure.unit || S.pressure, trend ? S[trend.direction] : ""].filter(Boolean).join(" · ");
    const change = trend
      ? `${formatPressureChange(trend.change, pressure.unit)} ${S.inHours(TREND_HOURS)}`
      : undefined;
    const part = (words: string): Part => ({ text: words, ...target(pressure) });
    cell(pressure, {
      key: "pressure",
      glyph: "gauge",
      name: S.pressure,
      value,
      label: [part(text)],
      full: `${value} ${pressure.unit}`.trim(),
      detail: trend ? [part(capital(S[trend.direction])), part(change!)] : [],
      gaugeDetail: trend ? [part(capital(S[trend.direction])), part(change!)] : [],
      level: pressureLevel(pressure.value, pressure.unit),
      levelBefore: pressureLevel(trend?.from, pressure.unit),
      line: `${value} ${pressure.unit}`.trim(),
    });
  }

  const rain = r.rain_today;
  if (rain) {
    const value = rain.value === undefined ? DASH : formatRainTotal(rain.value, rain.unit);
    const rate = r.rain_rate;
    const detail: Part[] = rate
      ? [
          {
            text: `${S.rate} ${
              rate.value === undefined
              ? DASH
              : (rate.value > 0 ? formatRainAmount : formatRainTotal)(rate.value, rate.unit)
          }`,
            ...target(rate),
            missing: rate.value === undefined,
          },
        ]
      : [];
    const full = RAIN_FULL[rain.unit];
    cell(rain, {
      key: "rain_today",
      glyph: "rain",
      name: S.rainToday,
      value,
      label: [{ text: S.rainToday, ...target(rain) }],
      detail,
      gaugeDetail: [{ text: value, ...target(rain) }],
      level: rain.value === undefined || !full ? undefined : clamp(rain.value / full),
      line: `${S.rainToday} ${value}`,
    });
  }

  return cells;
}
