/** Made-up Home Assistant data for tests and the demo page. */
import type { ForecastEntry, HassEntity, HomeAssistant } from "../src/types";

/** Thursday 3 December 2026, 04:30 in the fixture time zone. */
export const NOW = Date.parse("2026-12-03T12:30:00Z");
export const ZONE = "America/Los_Angeles";

const HOUR = 3600000;
const iso = (ms: number) => new Date(ms).toISOString();

export function entity(
  id: string,
  state: string | number,
  attributes: Record<string, unknown> = {},
  ageMs = 20000,
): HassEntity {
  const at = iso(NOW - ageMs);
  return { entity_id: id, state: String(state), attributes, last_changed: at, last_updated: at };
}

type DayRow = [condition: string, high: number, low: number, chance: number, amount: number];

export const WEEK_DRY_START: DayRow[] = [
  ["lightning-rainy", 52, 41, 40, 0],
  ["lightning-rainy", 55, 38, 35, 0.05],
  ["sunny", 57, 33, 0, 0],
  ["sunny", 61, 35, 0, 0],
  ["sunny", 58, 31, 0, 0],
  ["sunny", 54, 36, 0, 0],
  ["sunny", 63, 37, 0, 0],
];

export const WEEK_WET: DayRow[] = [
  ["rainy", 49, 40, 80, 0.42],
  ["lightning-rainy", 46, 38, 90, 1.15],
  ["rainy", 48, 37, 60, 0.2],
  ["partlycloudy", 51, 36, 20, 0.02],
  ["sunny", 53, 35, 0, 0],
  ["partlycloudy", 52, 36, 10, 0],
  ["rainy", 50, 38, 40, 0.08],
];

const toC = (f: number) => Math.round(((f - 32) * 5) / 9);

export function dailyForecast(rows: DayRow[], metric = false, withAmounts = false): ForecastEntry[] {
  const midnight = Date.parse("2026-12-03T08:00:00Z");
  return rows.map(([condition, high, low, chance, amount], i) => ({
    datetime: iso(midnight + i * 24 * HOUR),
    condition,
    temperature: metric ? toC(high) : high,
    templow: metric ? toC(low) : low,
    precipitation_probability: chance,
    // The frontend subscription sends unused fields as null rather than leaving them out.
    is_daytime: null,
    ...(withAmounts ? { precipitation: metric ? amount * 25.4 : amount } : {}),
  }));
}

/** Hourly entries whose amounts add up to each day's amount. */
export function hourlyForecast(rows: DayRow[], metric = false): ForecastEntry[] {
  const midnight = Date.parse("2026-12-03T08:00:00Z");
  const entries: ForecastEntry[] = [];
  rows.forEach(([condition, high, low, chance, amount], day) => {
    for (let h = 0; h < 24; h++) {
      const share = h >= 12 && h < 16 ? amount / 4 : 0;
      const temp = Math.round(low + (high - low) * Math.max(0, Math.sin(((h - 6) / 18) * Math.PI)));
      entries.push({
        datetime: iso(midnight + (day * 24 + h) * HOUR),
        condition: share > 0 ? condition : h < 7 || h > 18 ? "clear-night" : "partlycloudy",
        temperature: metric ? toC(temp) : temp,
        precipitation: metric ? share * 25.4 : share,
        precipitation_probability: share > 0 ? Math.max(chance, 40) : 10,
      });
    }
  });
  return entries;
}

export function weatherEntity(metric = false, extra: Record<string, unknown> = {}, ageMs = 60000): HassEntity {
  return entity(
    "weather.home",
    "partlycloudy",
    {
      friendly_name: "Back patio",
      supported_features: 3,
      temperature: metric ? 8 : 47,
      temperature_unit: metric ? "°C" : "°F",
      humidity: 71,
      dew_point: metric ? 3 : 38,
      pressure: metric ? 1022 : 30.18,
      pressure_unit: metric ? "hPa" : "inHg",
      wind_speed: metric ? 13 : 8,
      wind_speed_unit: metric ? "km/h" : "mph",
      wind_bearing: 247,
      precipitation_unit: metric ? "mm" : "in",
      ...extra,
    },
    ageMs,
  );
}

export function sunEntity(): HassEntity {
  return entity("sun.sun", "below_horizon", {
    next_dawn: "2026-12-03T15:10:00Z",
    next_rising: "2026-12-03T15:41:00Z",
    next_noon: "2026-12-03T20:04:00Z",
    next_setting: "2026-12-04T00:27:00Z",
    next_dusk: "2026-12-04T00:58:00Z",
  });
}

export const STATION_SENSORS = {
  temperature: "sensor.outdoor_temperature",
  feels_like: "sensor.outdoor_feels_like",
  humidity: "sensor.outdoor_humidity",
  dew_point: "sensor.outdoor_dew_point",
  wind_speed: "sensor.wind_speed",
  wind_gust: "sensor.wind_gust",
  wind_direction: "sensor.wind_direction",
  pressure: "sensor.sea_level_pressure",
  rain_today: "sensor.rain_today",
  rain_rate: "sensor.rain_rate",
};

export function stationEntities(metric = false, ageMs = 20000): HassEntity[] {
  const u = (unit: string) => ({ unit_of_measurement: unit });
  const t = u(metric ? "°C" : "°F");
  const speed = u(metric ? "km/h" : "mph");
  return [
    entity(STATION_SENSORS.temperature, metric ? 8.2 : 47.3, t, ageMs),
    entity(STATION_SENSORS.feels_like, metric ? 7 : 44, t, ageMs),
    entity(STATION_SENSORS.humidity, 71, u("%"), ageMs),
    entity(STATION_SENSORS.dew_point, metric ? 3 : 38, t, ageMs),
    entity(STATION_SENSORS.wind_speed, metric ? 13 : 8.1, speed, ageMs),
    entity(STATION_SENSORS.wind_gust, metric ? 24 : 15, speed, ageMs),
    entity(STATION_SENSORS.wind_direction, 247, u("°"), ageMs),
    entity(STATION_SENSORS.pressure, metric ? 1022.3 : 30.18, u(metric ? "hPa" : "inHg"), ageMs),
    // Unchanged for hours: must not make the station look quiet on its own.
    entity(STATION_SENSORS.rain_today, 0, u(metric ? "mm" : "in"), ageMs + 2 * HOUR),
    entity(STATION_SENSORS.rain_rate, 0, u(metric ? "mm/h" : "in/h"), ageMs + 2 * HOUR),
  ];
}

export interface FakeOptions {
  entities: HassEntity[];
  daily?: ForecastEntry[] | null;
  hourly?: ForecastEntry[] | null;
  metric?: boolean;
  dark?: boolean;
  timeFormat?: "12" | "24" | "language";
  failSubscribe?: boolean;
  pressureHistory?: number[];
  /** Number of history reads to fail before answering. */
  historyFailures?: number;
  /** Live last_reported per entity, in ms; otherwise the same as last_updated. */
  reported?: Record<string, number>;
  /** Refuse templates, as a locked-down instance might. */
  noTemplates?: boolean;
}

export function fakeHass(options: FakeOptions): HomeAssistant {
  const states = Object.fromEntries(options.entities.map((e) => [e.entity_id, e]));
  return {
    states,
    locale: {
      language: "en-US",
      time_format: options.timeFormat ?? (options.metric ? "24" : "language"),
      time_zone: "server",
    },
    config: { time_zone: ZONE },
    themes: { darkMode: options.dark ?? true },
    connection: {
      subscribeMessage<T>(callback: (message: T) => void, message: Record<string, unknown>) {
        if (message.type === "render_template") {
          if (options.noTemplates) return Promise.reject(new Error("unauthorized"));
          const ids = (message.variables as { ids: string[] }).ids;
          const result = ids.map((id) => (options.reported?.[id] ?? Date.parse(states[id]!.last_updated)) / 1000);
          queueMicrotask(() => callback({ result } as T));
          return Promise.resolve(() => undefined);
        }
        if (options.failSubscribe) return Promise.reject(new Error("not available"));
        const type = message.forecast_type as string;
        const forecast = (type === "hourly" ? options.hourly : options.daily) ?? null;
        queueMicrotask(() => callback({ type, forecast } as T));
        return Promise.resolve(() => undefined);
      },
    },
    callWS<T>(message: Record<string, unknown>) {
      const [id] = message.entity_ids as string[];
      if (options.historyFailures && options.historyFailures-- > 0) return Promise.reject(new Error("busy"));
      return Promise.resolve({ [id]: (options.pressureHistory ?? [30.17, 30.18]).map((s) => ({ s: String(s) })) } as T);
    },
  };
}
