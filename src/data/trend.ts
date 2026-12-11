/** How pressure moved over the last three hours, read from recorder history. */
import type { HomeAssistant } from "../types";
import { formatPressureChange, toNumber } from "./format";

export interface Trend {
  direction: "rising" | "steady" | "falling";
  /** Newest minus oldest value in the window, in the sensor's unit. */
  change: number;
  /** The value at the start of the window. */
  from: number;
}

export const TREND_HOURS = 3;
const WINDOW = TREND_HOURS * 3600000;

/** Smallest change over the window that counts as movement, per unit. */
const STEADY_LIMIT: Record<string, number> = {
  inHg: 0.02,
  hPa: 0.7,
  mbar: 0.7,
  mmHg: 0.5,
  kPa: 0.07,
  Pa: 70,
  psi: 0.01,
};

export function pressureTrend(values: number[], unit: string): Trend | undefined {
  // History starts with the value at the start of the window, so one point means no change.
  if (!values.length) return undefined;
  const from = values[0];
  const change = values[values.length - 1] - from;
  const limit = STEADY_LIMIT[unit];
  if (limit === undefined) return undefined;
  // Judged on the figure as shown, so the word never contradicts the amount beside it.
  const shown = Math.abs(Number(formatPressureChange(change, unit)));
  const direction = shown < limit ? "steady" : change > 0 ? "rising" : "falling";
  return { direction, change, from };
}

export async function fetchPressureTrend(
  hass: HomeAssistant,
  entityId: string,
  unit: string,
  now: number,
): Promise<Trend | undefined> {
  const result = await hass.callWS<Record<string, { s: string }[]>>({
    type: "history/history_during_period",
    start_time: new Date(now - WINDOW).toISOString(),
    end_time: new Date(now).toISOString(),
    entity_ids: [entityId],
    minimal_response: true,
    no_attributes: true,
    significant_changes_only: false,
  });
  const values = (result[entityId] ?? [])
    .map((row) => toNumber(row.s))
    .filter((v): v is number => v !== undefined);
  return pressureTrend(values, unit);
}
