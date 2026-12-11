import { describe, expect, it } from "vitest";
import { normalizeConfig } from "../src/config";
import { activeAlerts } from "../src/data/alerts";
import { buildDays, defaultFullRain, forecastAge, rainShares, showsRain } from "../src/data/forecast";
import {
  cardinal,
  formatPressureChange,
  formatRainAmount,
  formatRainTotal,
  formatPressure,
  formatTime,
  formatSpeed,
  parseBearing,
  timeContext,
} from "../src/data/format";
import { resolveReadings, stationStatus } from "../src/data/readings";
import { pressureTrend } from "../src/data/trend";
import {
  dailyForecast,
  entity,
  fakeHass,
  hourlyForecast,
  NOW,
  STATION_SENSORS,
  stationEntities,
  WEEK_WET,
  weatherEntity,
  ZONE,
} from "./fixtures";

const config = (extra: Record<string, unknown> = {}) =>
  normalizeConfig({ entity: "weather.home", sensors: STATION_SENSORS, ...extra });
const ctx = timeContext({ language: "en-US", time_zone: "server" }, ZONE);

describe("entity resolution", () => {
  const hass = fakeHass({ entities: [weatherEntity(), ...stationEntities()] });

  it("prefers a station sensor over the weather entity", () => {
    const r = resolveReadings(hass, config());
    expect(r.temperature).toMatchObject({ entity: STATION_SENSORS.temperature, value: 47.3, station: true });
  });

  it("fills gaps from the weather entity and records it as the source", () => {
    const r = resolveReadings(hass, normalizeConfig({ entity: "weather.home" }));
    expect(r.humidity).toMatchObject({ entity: "weather.home", value: 71, station: false, unit: "%" });
    expect(r.wind_direction).toMatchObject({ entity: "weather.home", name: "WSW" });
    expect(r.rain_today).toBeUndefined();
    expect(r.feels_like).toBeUndefined();
  });

  it("keeps a configured but missing or unavailable sensor as an empty slot", () => {
    const r = resolveReadings(
      fakeHass({ entities: [weatherEntity(), entity("sensor.h", "unknown")] }),
      normalizeConfig({ entity: "weather.home", sensors: { humidity: "sensor.h", pressure: "sensor.nope" } }),
    );
    expect(r.humidity).toMatchObject({ entity: "sensor.h", value: undefined });
    expect(r.pressure).toMatchObject({ entity: "sensor.nope", value: undefined });
  });

  it("keeps weather-filled slots while the weather entity is unavailable", () => {
    const down = fakeHass({ entities: [entity("weather.home", "unavailable")] });
    const r = resolveReadings(down, normalizeConfig({ entity: "weather.home" }), weatherEntity().attributes);
    expect(r.humidity).toMatchObject({ entity: "weather.home", value: undefined });
    expect(r.feels_like).toBeUndefined();
  });
});

describe("staleness", () => {
  it("judges the station by its most recent sensor", () => {
    const hass = fakeHass({ entities: stationEntities() });
    // rain_today last changed two hours ago; others are seconds old
    expect(stationStatus(hass, config(), NOW)).toEqual({ stale: false });
  });

  const answered = (at: number, times: Record<string, number> = {}) => ({ at, times: new Map(Object.entries(times)) });

  it("is stale once nothing has changed or been reported for stale_after", () => {
    const hass = fakeHass({ entities: stationEntities(false, 40 * 60000) });
    expect(stationStatus(hass, config(), NOW, answered(NOW))).toMatchObject({ stale: true, age: 40 * 60000 });
    expect(stationStatus(hass, config({ stale_after: 60 }), NOW).stale).toBe(false);
  });

  it("asks for last_reported before warning", () => {
    const hass = fakeHass({ entities: stationEntities(false, 40 * 60000) });
    const first = stationStatus(hass, config(), NOW);
    expect(first.stale).toBe(false);
    expect(first.check).toContain(STATION_SENSORS.temperature);
  });

  it("does not warn for an unchanged sensor that is still reporting", () => {
    const rain = normalizeConfig({ sensors: { rain_today: STATION_SENSORS.rain_today } });
    const hass = fakeHass({ entities: stationEntities() });
    const report = answered(NOW, { [STATION_SENSORS.rain_today]: NOW - 40000 });
    expect(stationStatus(hass, rain, NOW, report).stale).toBe(false);
    // the same sensor gone quiet still warns
    const quiet = answered(NOW, { [STATION_SENSORS.rain_today]: NOW - 2 * 3600000 });
    expect(stationStatus(hass, rain, NOW, quiet).stale).toBe(true);
  });

  it("judges an answer as of when it was asked", () => {
    const rain = normalizeConfig({ sensors: { rain_today: STATION_SENSORS.rain_today }, stale_after: 1 });
    const hass = fakeHass({ entities: stationEntities() });
    const report = answered(NOW - 29000, { [STATION_SENSORS.rain_today]: NOW - 69000 });
    expect(stationStatus(hass, rain, NOW, report).stale).toBe(false);
  });

  it("without templates, ignores totals that rightly stay unchanged", () => {
    const rain = normalizeConfig({ sensors: { rain_today: STATION_SENSORS.rain_today } });
    expect(stationStatus(fakeHass({ entities: stationEntities() }), rain, NOW, "unsupported").stale).toBe(false);
    const old = fakeHass({ entities: stationEntities(false, 40 * 60000) });
    expect(stationStatus(old, config(), NOW, "unsupported").stale).toBe(true);
  });

  it("ignores a recently-unavailable sensor when others have gone quiet", () => {
    const hass = fakeHass({
      entities: [...stationEntities(false, 3600000), entity(STATION_SENSORS.humidity, "unavailable", {}, 1000)],
    });
    expect(stationStatus(hass, config(), NOW, answered(NOW)).stale).toBe(true);
  });

  it("uses the time they went away when every sensor is unavailable", () => {
    const hass = fakeHass({ entities: [entity("sensor.t", "unavailable", {}, 3600000)] });
    const c = normalizeConfig({ sensors: { temperature: "sensor.t" } });
    expect(stationStatus(hass, c, NOW).stale).toBe(true);
  });

  it("has no station to judge without sensors", () => {
    expect(stationStatus(fakeHass({ entities: [] }), normalizeConfig({ entity: "weather.home" }), NOW).stale).toBe(false);
  });
});

describe("rain rules", () => {
  it("shows the band at 20 % chance or any amount", () => {
    expect(showsRain(19, 0)).toBe(false);
    expect(showsRain(20, undefined)).toBe(true);
    expect(showsRain(0, 0.01)).toBe(true);
    expect(showsRain(undefined, undefined)).toBe(false);
  });

  it("scales to the full amount, or to the wettest shown when that is larger", () => {
    expect(rainShares([undefined, 0, 0.5, 1], 1)).toEqual([0, 0, 0.5, 1]);
    expect(rainShares([1, 2], 1)).toEqual([0.5, 1]);
    expect(rainShares([0.05], 0.25)).toEqual([0.2]);
  });

  it("takes the full amount from the unit and the kind of period", () => {
    expect([defaultFullRain("in", "daily"), defaultFullRain("in", "hourly")]).toEqual([1, 0.25]);
    expect([defaultFullRain("mm", "daily"), defaultFullRain("mm", "hourly")]).toEqual([25, 6]);
  });

  it("sums hourly amounts when the daily forecast has none", () => {
    const days = buildDays(dailyForecast(WEEK_WET), hourlyForecast(WEEK_WET), ctx, NOW);
    expect(days).toHaveLength(7);
    expect(days[1].amount).toBeCloseTo(1.15);
  });

  it("prefers the provider's daily amount", () => {
    const daily = dailyForecast(WEEK_WET, false, true).map((d) => ({ ...d, precipitation: 2 }));
    expect(buildDays(daily, hourlyForecast(WEEK_WET), ctx, NOW)[0].amount).toBe(2);
  });

  it("leaves the amount empty with neither", () => {
    expect(buildDays(dailyForecast(WEEK_WET), [], ctx, NOW)[0].amount).toBeUndefined();
  });

  it("tolerates entries with almost nothing in them", () => {
    const [day] = buildDays([{ datetime: new Date(NOW).toISOString() }], [], ctx, NOW);
    expect(day).toMatchObject({ high: undefined, low: undefined, chance: undefined });
  });

  it("joins day and night halves", () => {
    const [day] = buildDays(
      [
        { datetime: "2026-12-03T14:00:00Z", temperature: 73, is_daytime: true, condition: "sunny" },
        { datetime: "2026-12-04T02:00:00Z", temperature: 50, is_daytime: false, precipitation_probability: 40 },
      ],
      [],
      ctx,
      NOW,
      true,
    );
    expect(day).toMatchObject({ high: 73, low: 50, chance: 40, condition: "sunny" });
  });

  it("drops days before today", () => {
    const days = buildDays(dailyForecast(WEEK_WET), [], ctx, NOW + 24 * 3600000);
    expect(days[0].key).toBe("2026-12-04");
  });
});

describe("old forecast", () => {
  const daily = dailyForecast(WEEK_WET);
  it("is current while its first day is recent", () => {
    expect(forecastAge({ entries: daily, now: NOW }).old).toBe(false);
  });
  it("is old when the weather entity is down, the feed stopped, or the days have passed", () => {
    expect(forecastAge({ entries: daily, now: NOW, entityDownSince: 5 })).toEqual({ old: true, since: 5 });
    expect(forecastAge({ entries: daily, now: NOW, lostSince: 7 })).toEqual({ old: true, since: 7 });
    // with only the first day to go by, no clock time is claimed
    const later = NOW + 48 * 3600000;
    expect(forecastAge({ entries: daily, now: later })).toEqual({ old: true, sinceDay: Date.parse(daily[0].datetime) });
    expect(forecastAge({ entries: daily, now: later, changedAt: 9 })).toEqual({ old: true, since: 9 });
  });
});

describe("unit formatting", () => {
  it("writes rain with one decimal under 10 mm and whole numbers from 10 mm", () => {
    expect(formatRainTotal(0, "mm")).toBe("0.0 mm");
    expect(formatRainTotal(3.44, "mm")).toBe("3.4 mm");
    expect(formatRainTotal(9.96, "mm")).toBe("10 mm");
    expect(formatRainTotal(29.2, "mm")).toBe("29 mm");
    expect(formatRainAmount(0, "mm")).toBe("0 mm");
    expect(formatRainAmount(0.05, "mm")).toBe("<0.1 mm");
  });
  it("writes inches with two decimals", () => {
    expect(formatRainTotal(0, "in")).toBe("0.00 in");
    expect(formatRainAmount(0.004, "in")).toBe("<0.01 in");
    expect(formatRainAmount(1.15, "in")).toBe("1.15 in");
  });
  it("keeps each pressure unit's usual precision", () => {
    expect(formatPressure(30.446, "inHg")).toBe("30.45");
    expect(formatPressure(1007.2, "hPa")).toBe("1007");
    expect(formatSpeed(2.4, "m/s")).toBe("2.4");
    expect(formatSpeed(2.4, "mph")).toBe("2");
  });
  it("follows the 12 or 24 hour setting", () => {
    const at = new Date("2026-12-04T00:27:00Z");
    expect(formatTime(at, timeContext({ language: "en-US", time_format: "24" }, ZONE))).toBe("16:27");
    expect(formatTime(at, timeContext({ language: "en-US", time_format: "12" }, ZONE))).toMatch(/^4:27\sPM$/);
  });
  it("names wind directions", () => {
    expect(cardinal(101)).toBe("E");
    expect(cardinal(359)).toBe("N");
    expect(parseBearing("ene")).toEqual({ degrees: 67.5, name: "ENE" });
    expect(parseBearing("unknown")).toBeUndefined();
  });
  it("reads a pressure trend", () => {
    expect(pressureTrend([30.43, 30.44], "inHg")?.direction).toBe("steady");
    expect(pressureTrend([30.37, 30.44], "inHg")?.direction).toBe("rising");
    expect(pressureTrend([1016, 1014], "hPa")?.direction).toBe("falling");
    expect(pressureTrend([1016], "hPa")).toEqual({ direction: "steady", change: 0, from: 1016 });
    expect(pressureTrend([], "hPa")).toBeUndefined();
  });
  it("measures the change from the start of the window to the newest value", () => {
    const trend = pressureTrend([30.41, 30.3, 30.45], "inHg")!;
    expect(formatPressureChange(trend.change, "inHg")).toBe("+0.04");
    expect(formatPressureChange(-1.26, "hPa")).toBe("-1.3");
    expect(formatPressureChange(-0.001, "inHg")).toBe("0.00");
  });
});

describe("alerts", () => {
  const lightning = (struck: string | undefined, count: string, distance = "6.2") => {
    const states = [
      entity("sensor.strike_count", count),
      entity("sensor.strike_distance", distance, { unit_of_measurement: "mi" }),
      ...(struck ? [entity("sensor.strike_time", struck)] : []),
    ];
    const config = normalizeConfig({
      sensors: {
        lightning_strikes: "sensor.strike_count",
        lightning_distance: "sensor.strike_distance",
        ...(struck ? { lightning_time: "sensor.strike_time" } : {}),
      },
    });
    const hass = fakeHass({ entities: states });
    return activeAlerts(hass, config, resolveReadings(hass, config), { stale: false }, NOW).lightning;
  };
  const ago = (minutes: number) => new Date(NOW - minutes * 60000).toISOString();

  it("shows lightning only while the last strike is recent", () => {
    expect(lightning(ago(2), "3")).toMatchObject({ strikes: { value: 3 }, last: { age: 120000 } });
    // a stale count must not override an old strike time
    expect(lightning(ago(90), "3")).toBeUndefined();
  });
  it("falls back to the count without a usable strike time", () => {
    expect(lightning(undefined, "2")).toBeDefined();
    expect(lightning("unknown", "0")).toBeUndefined();
    // a distance alone says nothing about now
    expect(lightning(undefined, "unavailable")).toBeUndefined();
  });
  it("shows rain only while it is falling and the station is reporting", () => {
    const config = normalizeConfig({ sensors: { rain_rate: "sensor.rain_rate" } });
    const rain = (rate: string, stale = false) => {
      const hass = fakeHass({ entities: [entity("sensor.rain_rate", rate, { unit_of_measurement: "in/h" })] });
      return activeAlerts(hass, config, resolveReadings(hass, config), { stale }, NOW).rain;
    };
    expect(rain("0.04")).toMatchObject({ rate: 0.04, unit: "in/h" });
    expect(rain("0")).toBeUndefined();
    expect(rain("0.04", true)).toBeUndefined();
    expect(rain("unavailable")).toBeUndefined();
  });
  it("leaves lightning sensors out of judging the station", () => {
    const config = normalizeConfig({
      sensors: { temperature: "sensor.t", lightning_strikes: "sensor.strike_count" },
    });
    const hass = fakeHass({
      entities: [entity("sensor.t", "50", {}, 2 * 3600000), entity("sensor.strike_count", "0", {}, 1000)],
    });
    expect(stationStatus(hass, config, NOW, "unsupported").stale).toBe(true);
  });
});

describe("configuration", () => {
  it("defaults to the Card 1 sections", () => {
    expect(normalizeConfig({ entity: "weather.home" }).sections.map((s) => `${s.type}:${s.style}`)).toEqual([
      "now:almanac",
      "readings:strip",
      "sun:bar",
      "forecast:columns",
    ]);
  });
  it("needs a weather entity or a sensor, and rejects what it cannot draw", () => {
    expect(() => normalizeConfig({})).toThrow(/entity/);
    expect(() => normalizeConfig({ entity: "sensor.x" })).toThrow(/weather/);
    expect(() => normalizeConfig({ entity: "weather.home", sections: [{ type: "forecast", style: "tiles" }] })).toThrow(/rows/);
    expect(() => normalizeConfig({ entity: "weather.home", sections: [{ type: "toString" }] })).toThrow(/type/);
    expect(() => normalizeConfig({ entity: "weather.home", icons: "emoji" })).toThrow(/duotone/);
    expect(() => normalizeConfig({ entity: "weather.home", forecast: { rain_position: "above" } })).toThrow(/behind/);
    expect(() => normalizeConfig({ entity: "weather.home", sensors: { temp: "sensor.x" } })).toThrow(/temp/);
    expect(() => normalizeConfig({ entity: "weather.home", forecast: { primary: "weekly" } })).toThrow(/daily/);
    expect(() => normalizeConfig({ entity: "weather.home", stale_after: 0 })).toThrow(/stale_after/);
  });
});
