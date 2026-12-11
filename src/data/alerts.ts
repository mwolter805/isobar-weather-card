/** What is happening right now that is worth a pill: recent lightning, or rain falling. */
import type { CardConfig } from "../config";
import type { HomeAssistant } from "../types";
import { toNumber } from "./format";
import { isUsable, type Readings, type StationStatus } from "./readings";

/** A strike older than this is no longer news. */
export const LIGHTNING_RECENT = 30 * 60000;

export interface Lightning {
  distance?: { value: number; unit: string; entity: string };
  strikes?: { value: number; entity: string };
  last?: { age: number; entity: string };
  /** Entity opened by the pill's title. */
  entity: string;
}

export interface Alerts {
  lightning?: Lightning;
  rain?: { rate: number; unit: string; entity: string };
}

/** The sensor the lightning pill's title opens, out of those configured and usable. */
export const lightningTitleEntity = (distance?: string, time?: string, strikes?: string): string | undefined =>
  distance ?? time ?? strikes;

/**
 * Lightning is on when the last-strike time is recent. Without a usable time, a
 * strike count above zero turns it on only if it changed recently, because many
 * counts keep their total for days. A distance alone cannot say "now", because it
 * keeps the last strike's distance for good.
 */
function lightning(hass: HomeAssistant, config: CardConfig, now: number): Lightning | undefined {
  const read = (id: string | undefined) => {
    const entity = id ? hass.states[id] : undefined;
    return id && entity && isUsable(entity) ? { id, entity } : undefined;
  };
  const time = read(config.sensors.lightning_time);
  const count = read(config.sensors.lightning_strikes);
  const distance = read(config.sensors.lightning_distance);

  const struck = time ? Date.parse(time.entity.state) : NaN;
  const strikes = count ? toNumber(count.entity.state) : undefined;
  const active = Number.isFinite(struck)
    ? now - struck <= LIGHTNING_RECENT
    : (strikes ?? 0) > 0 && now - Date.parse(count!.entity.last_changed) <= LIGHTNING_RECENT;
  if (!active) return undefined;

  const result: Lightning = { entity: lightningTitleEntity(distance?.id, time?.id, count?.id)! };
  const far = distance ? toNumber(distance.entity.state) : undefined;
  if (distance && far !== undefined) {
    result.distance = {
      value: far,
      unit: String(distance.entity.attributes.unit_of_measurement ?? ""),
      entity: distance.id,
    };
  }
  if (count && strikes !== undefined && strikes > 0) result.strikes = { value: strikes, entity: count.id };
  if (time && Number.isFinite(struck)) result.last = { age: Math.max(0, now - struck), entity: time.id };
  return result;
}

export function activeAlerts(
  hass: HomeAssistant,
  config: CardConfig,
  readings: Readings,
  station: StationStatus,
  now: number,
): Alerts {
  const rate = readings.rain_rate;
  return {
    lightning: lightning(hass, config, now),
    // A quiet station's last rate says nothing about now.
    rain:
      rate?.value !== undefined && rate.value > 0 && !station.stale
        ? { rate: rate.value, unit: rate.unit, entity: rate.entity }
        : undefined,
  };
}
