/** Number, unit and time formatting. Units always come from the source entity. */
import { S } from "../strings";
import type { HassLocale } from "../types";

export const DASH = "—";

export function toNumber(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function fixed(value: number, digits: number): string {
  const text = value.toFixed(digits);
  // never show "-0"
  return /^-0(\.0+)?$/.test(text) ? text.slice(1) : text;
}

export function formatDegrees(value: number): string {
  return `${fixed(value, 0)}°`;
}

const PRESSURE_DIGITS: Record<string, number> = { inHg: 2, hPa: 0, mbar: 0, mmHg: 0, kPa: 1, Pa: 0, psi: 2 };

export function formatPressure(value: number, unit: string): string {
  return fixed(value, PRESSURE_DIGITS[unit] ?? 1);
}

const CHANGE_DIGITS: Record<string, number> = { inHg: 2, hPa: 1, mbar: 1, mmHg: 1, kPa: 2, Pa: 0, psi: 2 };

/** A signed pressure change: "+0.04", "-1.2", "0.00". */
export function formatPressureChange(change: number, unit: string): string {
  const text = fixed(change, CHANGE_DIGITS[unit] ?? 1);
  return Number(text) > 0 ? `+${text}` : text;
}

export function formatSpeed(value: number, unit: string): string {
  return fixed(value, unit === "m/s" && Math.abs(value) < 10 && value !== 0 ? 1 : 0);
}

const isMetricRain = (unit: string) => unit.startsWith("mm");

/** A measured rain total: "0.00 in", "0.0 mm", "12 mm". */
export function formatRainTotal(value: number, unit: string): string {
  let digits = 2;
  if (isMetricRain(unit)) digits = Number(value.toFixed(1)) < 10 ? 1 : 0;
  else if (unit === "cm") digits = 1;
  return `${fixed(value, digits)} ${unit}`.trim();
}

/** A forecast rain amount, kept short for narrow columns: "0 in", "<0.01 in", "3.4 mm". */
export function formatRainAmount(value: number, unit: string): string {
  if (value <= 0) return `0 ${unit}`.trim();
  const smallest = isMetricRain(unit) ? 0.1 : 0.01;
  if (value < smallest) return `<${smallest} ${unit}`.trim();
  return formatRainTotal(value, unit);
}

const CARDINALS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

export function cardinal(degrees: number): string {
  return CARDINALS[Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16];
}

/** Accepts a bearing in degrees or a compass name such as "ENE". */
export function parseBearing(value: unknown): { degrees: number; name: string } | undefined {
  const n = toNumber(value);
  if (n !== undefined) return { degrees: ((n % 360) + 360) % 360, name: cardinal(n) };
  if (typeof value !== "string") return undefined;
  const index = CARDINALS.indexOf(value.trim().toUpperCase());
  return index < 0 ? undefined : { degrees: index * 22.5, name: CARDINALS[index] };
}

export interface TimeContext {
  locale: string | undefined;
  hour12: boolean | undefined;
  timeZone: string | undefined;
}

export function timeContext(locale: HassLocale, serverTimeZone: string): TimeContext {
  const format = locale.time_format ?? "language";
  return {
    locale: format === "system" ? undefined : locale.language,
    hour12: format === "12" ? true : format === "24" ? false : undefined,
    timeZone: locale.time_zone === "local" ? undefined : serverTimeZone,
  };
}

function hourOptions(ctx: TimeContext): Intl.DateTimeFormatOptions {
  if (ctx.hour12 === undefined) return {};
  return { hourCycle: ctx.hour12 ? "h12" : "h23" };
}

function uses12Hour(ctx: TimeContext): boolean {
  if (ctx.hour12 !== undefined) return ctx.hour12;
  return new Intl.DateTimeFormat(ctx.locale, { hour: "numeric" }).resolvedOptions().hour12 === true;
}

export function formatTime(date: Date, ctx: TimeContext): string {
  return new Intl.DateTimeFormat(ctx.locale, {
    hour: uses12Hour(ctx) ? "numeric" : "2-digit",
    minute: "2-digit",
    timeZone: ctx.timeZone,
    ...hourOptions(ctx),
  }).format(date);
}

export function formatHour(date: Date, ctx: TimeContext): string {
  if (!uses12Hour(ctx)) return formatTime(date, ctx);
  return new Intl.DateTimeFormat(ctx.locale, {
    hour: "numeric",
    timeZone: ctx.timeZone,
    ...hourOptions(ctx),
  }).format(date);
}

export function formatMidnight(ctx: TimeContext): string {
  return uses12Hour(ctx) ? "12 AM" : "00:00";
}

export function formatWeekday(date: Date, ctx: TimeContext): string {
  return new Intl.DateTimeFormat(ctx.locale, { weekday: "short", timeZone: ctx.timeZone }).format(date);
}

/** Sortable local calendar date, YYYY-MM-DD, in the display time zone. */
export function dayKey(date: Date, ctx: TimeContext): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: ctx.timeZone,
  }).format(date);
}

/** Hours since local midnight, for placing a time on the 24-hour sun bar. */
export function hourOfDay(date: Date, ctx: TimeContext): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: ctx.timeZone,
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return get("hour") + get("minute") / 60;
}

export function formatAgo(milliseconds: number): string {
  const minutes = Math.max(1, Math.floor(milliseconds / 60000));
  if (minutes < 60) return S.minutesAgo(minutes);
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? S.hoursAgo(hours) : S.daysAgo(Math.floor(hours / 24));
}
