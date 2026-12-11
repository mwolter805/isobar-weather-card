/** Rules for forecast data. Every field of a forecast entry is optional. */
import type { ForecastEntry } from "../types";
import { dayKey, toNumber, type TimeContext } from "./format";

export const FEATURE_DAILY = 1;
export const FEATURE_HOURLY = 2;
export const FEATURE_TWICE_DAILY = 4;

/** Chance of rain (percent) from which the rain band is drawn. */
export const RAIN_CHANCE_THRESHOLD = 20;

export const FORECAST_DAYS = 7;
export const FORECAST_HOURS = 24;

const HOUR = 3600000;

export interface Day {
  date: Date;
  key: string;
  condition?: string;
  high?: number;
  low?: number;
  chance?: number;
  amount?: number;
}

export interface Hour {
  date: Date;
  condition?: string;
  temperature?: number;
  chance?: number;
  amount?: number;
}

export function showsRain(chance: number | undefined, amount: number | undefined): boolean {
  return (chance ?? 0) >= RAIN_CHANCE_THRESHOLD || (amount ?? 0) > 0;
}

export type RainPeriod = "daily" | "hourly";

/** The amount that fills a rain band unless something wetter is shown, by unit. */
const FULL_RAIN: Record<string, Record<RainPeriod, number>> = {
  in: { daily: 1, hourly: 0.25 },
  mm: { daily: 25, hourly: 6 },
  cm: { daily: 2.5, hourly: 0.6 },
};

/** Falls back to inches for a unit that is not known. */
export const defaultFullRain = (unit: string, period: RainPeriod): number => (FULL_RAIN[unit] ?? FULL_RAIN.in)[period];

/**
 * How much of its space each rain band takes, from 0 to 1: the amount over the
 * larger of the full-band amount and the wettest amount shown.
 */
export function rainShares(amounts: (number | undefined)[], full: number): number[] {
  const scale = Math.max(full, ...amounts.map((a) => a ?? 0));
  return amounts.map((a) => (a !== undefined && a > 0 ? a / scale : 0));
}

/** Rain per local day, summed from hourly amounts. */
export function hourlyTotals(hourly: ForecastEntry[], ctx: TimeContext): Map<string, number> {
  const totals = new Map<string, number>();
  for (const entry of hourly) {
    const amount = toNumber(entry.precipitation);
    if (amount === undefined) continue;
    const key = dayKey(new Date(entry.datetime), ctx);
    totals.set(key, (totals.get(key) ?? 0) + amount);
  }
  return totals;
}

const maxOf = (a: number | undefined, b: number | undefined) =>
  a === undefined ? b : b === undefined ? a : Math.max(a, b);

/** Join day and night halves ("twice daily" providers) into one entry per date. */
function mergeHalves(entries: ForecastEntry[], ctx: TimeContext): Day[] {
  const days = new Map<string, Day>();
  for (const entry of entries) {
    const date = new Date(entry.datetime);
    const key = dayKey(date, ctx);
    const day = days.get(key) ?? { date, key };
    const temperature = toNumber(entry.temperature);
    if (entry.is_daytime === false) {
      day.low = temperature ?? day.low;
      day.condition ??= entry.condition;
    } else {
      day.high = temperature ?? day.high;
      day.condition = entry.condition ?? day.condition;
    }
    day.chance = maxOf(day.chance, toNumber(entry.precipitation_probability));
    const amount = toNumber(entry.precipitation);
    if (amount !== undefined) day.amount = (day.amount ?? 0) + amount;
    days.set(key, day);
  }
  return [...days.values()];
}

/**
 * Days to draw, from today on. The amount is the provider's daily one when present,
 * otherwise the sum of that day's hourly amounts.
 */
export function buildDays(
  entries: ForecastEntry[],
  hourly: ForecastEntry[],
  ctx: TimeContext,
  now: number,
  twiceDaily = false,
  limit = FORECAST_DAYS,
): Day[] {
  const totals = hourlyTotals(hourly, ctx);
  const days: Day[] = twiceDaily
    ? mergeHalves(entries, ctx)
    : entries.map((entry) => {
        const date = new Date(entry.datetime);
        return {
          date,
          key: dayKey(date, ctx),
          condition: entry.condition,
          high: toNumber(entry.temperature),
          low: toNumber(entry.templow),
          chance: toNumber(entry.precipitation_probability),
          amount: toNumber(entry.precipitation),
        };
      });
  for (const day of days) day.amount ??= totals.get(day.key);
  const today = dayKey(new Date(now), ctx);
  const upcoming = days.filter((d) => d.key >= today);
  // A forecast that has entirely run out is still shown (faded) rather than dropped.
  return (upcoming.length ? upcoming : days).slice(0, limit);
}

export function buildHours(entries: ForecastEntry[], now: number, limit = FORECAST_HOURS): Hour[] {
  const hours = entries
    .map((entry) => ({
      date: new Date(entry.datetime),
      condition: entry.condition,
      temperature: toNumber(entry.temperature),
      chance: toNumber(entry.precipitation_probability),
      amount: toNumber(entry.precipitation),
    }));
  const upcoming = hours.filter((h) => h.date.getTime() > now - HOUR);
  // A forecast with no hour left to come keeps its latest hours; forecastAge marks them old.
  return upcoming.length ? upcoming.slice(0, limit) : hours.slice(-limit);
}

/** A forecast whose first entry began this long ago has not been refreshed. */
const OUTRUN_AFTER = 36 * HOUR;

export interface ForecastAge {
  old: boolean;
  /** When it stopped updating, if that can be told. */
  since?: number;
  /** Otherwise the first day it covers: all that is known is that nothing newer came since. */
  sinceDay?: number;
  /** Every hour held is past, so none of them is "next". */
  exhausted?: boolean;
}

/**
 * Weather entities carry no "forecast issued at" time, so a held forecast counts as
 * old when the weather entity is unavailable, when the provider stopped sending one,
 * or when its first entry is more than 36 hours in the past. The daily and hourly
 * feeds are each judged on their own entries. The hourly feed is also old once none
 * of its hours is still to come.
 */
export function forecastAge(options: {
  entries: ForecastEntry[];
  entityDownSince?: number;
  lostSince?: number;
  /** When the card last saw the forecast change, if it has while open. */
  changedAt?: number;
  now: number;
  /** The entries are hours. */
  hourly?: boolean;
}): ForecastAge {
  const { entries, entityDownSince, lostSince, changedAt, now, hourly } = options;
  const exhausted =
    hourly && entries.length > 0 && entries.every((e) => Date.parse(e.datetime) <= now - HOUR)
      ? { exhausted: true }
      : {};
  if (entityDownSince !== undefined) return { old: true, since: entityDownSince, ...exhausted };
  if (lostSince !== undefined) return { old: true, since: lostSince, ...exhausted };
  const first = entries.length ? Date.parse(entries[0].datetime) : NaN;
  if (now - first > OUTRUN_AFTER || "exhausted" in exhausted) {
    const age = changedAt === undefined ? { sinceDay: first } : { since: changedAt };
    return { old: true, ...age, ...exhausted };
  }
  return { old: false };
}
