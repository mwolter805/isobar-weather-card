/** Which entity each value comes from, and whether the station is still reporting. */
import { SENSOR_KEYS, type CardConfig, type SensorKey } from "../config";
import type { HassEntity, HomeAssistant } from "../types";
import { parseBearing, toNumber } from "./format";

export interface Reading {
  /** Entity opened by a click: the sensor, or the weather entity that supplied the value. */
  entity: string;
  /** The reading's name, under which its tap action is set. */
  item: SensorKey;
  /** True when the value comes from a configured sensor (the "station"). */
  station: boolean;
  /** Undefined when the source exists in the settings but has nothing usable. */
  value: number | undefined;
  unit: string;
  /** Compass name, wind direction only. */
  name?: string;
  /** This sensor has stopped reporting although others have not. Pressure only. */
  quiet?: boolean;
}

export type Readings = Partial<Record<SensorKey, Reading>>;

export const NOT_A_VALUE = new Set(["unavailable", "unknown", "none", ""]);

/** Present, and holding an actual value. */
export function isUsable(entity: HassEntity | undefined): boolean {
  return entity !== undefined && !NOT_A_VALUE.has(entity.state);
}

/**
 * A weather entity whose condition is "unknown" still carries its readings and
 * serves forecasts; only an unavailable one has dropped them.
 */
export function isReachable(entity: HassEntity | undefined): boolean {
  return entity !== undefined && entity.state !== "unavailable";
}

/** Weather entity attribute (and its unit attribute) that can stand in for each reading. */
const WEATHER_SOURCE: Partial<Record<SensorKey, [attribute: string, unitAttribute: string | undefined]>> = {
  temperature: ["temperature", "temperature_unit"],
  feels_like: ["apparent_temperature", "temperature_unit"],
  humidity: ["humidity", undefined],
  dew_point: ["dew_point", "temperature_unit"],
  wind_speed: ["wind_speed", "wind_speed_unit"],
  wind_gust: ["wind_gust_speed", "wind_speed_unit"],
  wind_direction: ["wind_bearing", undefined],
  pressure: ["pressure", "pressure_unit"],
};

const str = (value: unknown): string => (typeof value === "string" ? value : "");

/** Whether a weather entity can stand in for this reading. */
export const weatherCanSupply = (key: SensorKey): boolean => WEATHER_SOURCE[key] !== undefined;

function fromSensor(hass: HomeAssistant, key: SensorKey, entityId: string): Reading {
  const entity = hass.states[entityId];
  const reading: Reading = {
    entity: entityId,
    item: key,
    station: true,
    value: undefined,
    unit: str(entity?.attributes.unit_of_measurement),
  };
  if (!entity || !isUsable(entity)) return reading;
  if (key === "wind_direction") {
    const bearing = parseBearing(entity.state);
    return { ...reading, value: bearing?.degrees, name: bearing?.name };
  }
  return { ...reading, value: toNumber(entity.state) };
}

/**
 * A configured sensor always wins; otherwise the weather entity fills the gap if it can.
 * `lastWeather` holds the attributes last seen while the weather entity was available,
 * so a reading it supplied keeps its place (as a dash) when the entity drops out.
 */
export function resolveReadings(
  hass: HomeAssistant,
  config: CardConfig,
  lastWeather?: Record<string, unknown>,
): Readings {
  const readings: Readings = {};
  const weather = config.entity ? hass.states[config.entity] : undefined;
  for (const key of SENSOR_KEYS) {
    const sensor = config.sensors[key];
    if (sensor) {
      readings[key] = fromSensor(hass, key, sensor);
      continue;
    }
    const source = WEATHER_SOURCE[key];
    if (!source || !weather) continue;
    const [attribute, unitAttribute] = source;
    if (!isReachable(weather)) {
      if (lastWeather && lastWeather[attribute] !== undefined && lastWeather[attribute] !== null) {
        readings[key] = { entity: weather.entity_id, item: key, station: false, unit: "", value: undefined };
      }
      continue;
    }
    const raw = weather.attributes[attribute];
    const unit = unitAttribute ? str(weather.attributes[unitAttribute]) : key === "humidity" ? "%" : "";
    if (key === "wind_direction") {
      const bearing = parseBearing(raw);
      if (bearing) {
        readings[key] = { entity: weather.entity_id, item: key, station: false, unit, value: bearing.degrees, name: bearing.name };
      }
      continue;
    }
    const value = toNumber(raw);
    if (value !== undefined) readings[key] = { entity: weather.entity_id, item: key, station: false, unit, value };
  }
  return readings;
}

export interface StationStatus {
  stale: boolean;
  /** Milliseconds since the station was last heard from; only set when stale. */
  age?: number;
  /** Sensors whose live last_reported is needed to confirm or clear a warning. */
  check?: string[];
  /** The pressure sensor itself has not reported within the limit. */
  pressureQuiet?: boolean;
}

/** The last answer about last_reported, or "unsupported" when it cannot be asked. */
export type ReportCheck = { at: number; times: Map<string, number> } | "unsupported";

/** Totals that can rightly stay unchanged for days; no guide to whether a station is alive. */
const SLOW_BY_NATURE: ReadonlySet<SensorKey> = new Set<SensorKey>(["rain_today", "rain_rate"]);

/**
 * Silence after which the pressure sensor alone is judged dead. Far longer than
 * `stale_after`: a system that only reports changes is quiet while pressure holds.
 */
const PRESSURE_QUIET_AFTER = 3 * 3600000;

const newest = (entities: HassEntity[], times?: Map<string, number>) =>
  Math.max(...entities.map((e) => Math.max(Date.parse(e.last_updated), times?.get(e.entity_id) ?? 0)));

/**
 * The station is judged as a whole, by the sensor heard from most recently.
 * The pressure sensor is also judged by itself, because a dead one would
 * otherwise go on reading "steady" beside live values.
 * last_updated only moves when a value changes, so before warning, the live
 * last_reported of the sensors is consulted.
 */
export function stationStatus(
  hass: HomeAssistant,
  config: CardConfig,
  now: number,
  report?: ReportCheck,
): StationStatus {
  const sensors = SENSOR_KEYS.filter((key) => config.sensors[key] !== undefined)
    .map((key) => ({ key, entity: hass.states[config.sensors[key]!] }))
    .filter((s): s is { key: SensorKey; entity: HassEntity } => s.entity !== undefined);
  const limit = config.stale_after * 60000;
  const judged = (latest: number, asOf: number) =>
    asOf - latest > limit ? { stale: true, age: now - latest } : { stale: false };

  const live = sensors.filter((s) => isUsable(s.entity));
  if (!live.length) {
    // With every sensor unavailable, last_updated is when they went away.
    return sensors.length ? judged(newest(sensors.map((s) => s.entity)), now) : { stale: false };
  }
  const entities = live.map((s) => s.entity);
  const fresh = now - newest(entities) <= limit;
  const pressure = live.find((s) => s.key === "pressure")?.entity;
  const unchanged = pressure !== undefined && now - Date.parse(pressure.last_updated) > PRESSURE_QUIET_AFTER;
  if (fresh && !unchanged) return { stale: false };
  if (report === "unsupported") {
    // An unchanged pressure sensor cannot be told from a dead one, so it is left alone.
    if (fresh) return { stale: false };
    const changing = live.filter((s) => !SLOW_BY_NATURE.has(s.key)).map((s) => s.entity);
    return changing.length ? judged(newest(changing), now) : { stale: false };
  }
  const check = entities.map((e) => e.entity_id);
  // No warning until the question has been answered.
  if (!report) return { stale: false, check };
  // Judged as of the moment of asking, so the answer's own age is not counted.
  const station = fresh ? { stale: false } : judged(newest(entities, report.times), report.at);
  const pressureQuiet =
    unchanged && report.times.has(pressure.entity_id) && report.at - newest([pressure], report.times) > PRESSURE_QUIET_AFTER;
  return { ...station, check, ...(pressureQuiet ? { pressureQuiet } : {}) };
}
