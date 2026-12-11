/** Named cases drawn by the demo page and checked by the card tests. */
import type { HomeAssistant } from "../src/types";
import {
  dailyForecast,
  entity,
  fakeHass,
  hourlyForecast,
  NOW,
  STATION_SENSORS,
  stationEntities,
  sunEntity,
  WEEK_DRY_START,
  WEEK_WET,
  weatherEntity,
} from "./fixtures";

export interface Scenario {
  title: string;
  config: Record<string, unknown>;
  hass: HomeAssistant;
  /** A later state handed to the card once it has drawn, for cases that happen over time. */
  then?: HomeAssistant;
}

const station = { entity: "weather.home", name: "Back patio", sensors: STATION_SENSORS };
const week = { daily: dailyForecast(WEEK_DRY_START), hourly: hourlyForecast(WEEK_DRY_START) };
const HOURS = 3600000;

const withState = (id: string, state: string) =>
  stationEntities().map((e) => (e.entity_id === id ? entity(id, state, e.attributes) : e));

export function scenarios(): Record<string, Scenario> {
  const base = () => [weatherEntity(), sunEntity(), ...stationEntities()];
  /** A weather provider that gives no feels-like temperature. */
  const weatherOnly = () => [weatherEntity(false, { dew_point: undefined }), sunEntity()];
  return {
    card1: { title: "Card 1, full station", config: station, hass: fakeHass({ entities: base(), ...week }) },
    stale: {
      title: "Station stops reporting",
      config: station,
      hass: fakeHass({ entities: [weatherEntity(), sunEntity(), ...stationEntities(false, 2 * HOURS)], ...week }),
    },
    "one-unavailable": {
      title: "One sensor unavailable",
      config: station,
      hass: fakeHass({
        entities: [weatherEntity(), sunEntity(), ...withState(STATION_SENSORS.wind_speed, "unavailable")],
        ...week,
      }),
    },
    "all-unavailable": {
      title: "Every station sensor unavailable",
      config: station,
      hass: fakeHass({
        entities: [
          weatherEntity(),
          sunEntity(),
          ...stationEntities().map((e) => entity(e.entity_id, "unavailable", e.attributes, HOURS)),
        ],
        ...week,
      }),
    },
    "wind-speed-unavailable": {
      title: "Wind speed unavailable, direction and gust known; dew point and rain gone",
      config: station,
      hass: fakeHass({
        entities: [
          weatherEntity(),
          sunEntity(),
          ...stationEntities().map((e) =>
            [STATION_SENSORS.wind_speed, STATION_SENSORS.dew_point].includes(e.entity_id)
              ? entity(e.entity_id, "unavailable", e.attributes)
              : e,
          ),
        ],
        ...week,
      }),
    },
    "slow-healthy": {
      title: "A rarely changing sensor that is still reporting",
      config: { entity: "weather.home", name: "Back patio", sensors: { rain_today: STATION_SENSORS.rain_today } },
      hass: fakeHass({
        entities: [weatherEntity(), sunEntity(), ...stationEntities()],
        reported: { [STATION_SENSORS.rain_today]: NOW - 30000 },
        ...week,
      }),
    },
    "missing-entity": {
      title: "One reading points at a missing entity",
      config: { ...station, sensors: { ...STATION_SENSORS, humidity: "sensor.does_not_exist" } },
      hass: fakeHass({ entities: base(), ...week }),
    },
    "forecast-old": {
      title: "Forecast is old: the weather entity drops out while the card is open",
      config: station,
      hass: fakeHass({ entities: base(), ...week }),
      then: fakeHass({
        entities: [
          entity("weather.home", "unavailable", { friendly_name: "Back patio" }, 80 * 60000),
          sunEntity(),
          ...stationEntities(),
        ],
        ...week,
      }),
    },
    "forecast-outrun": {
      title: "Forecast has not moved on for two days",
      config: station,
      hass: fakeHass({
        entities: base(),
        daily: dailyForecast(WEEK_DRY_START).map((e) => ({
          ...e,
          datetime: new Date(Date.parse(e.datetime) - 48 * HOURS).toISOString(),
        })),
        hourly: [],
      }),
    },
    "no-forecast": {
      title: "No forecast at all",
      config: station,
      hass: fakeHass({
        entities: [
          entity("weather.home", "unavailable", { friendly_name: "Back patio" }, 80 * 60000),
          sunEntity(),
          ...stationEntities(),
        ],
        failSubscribe: true,
      }),
    },
    "setup-error": {
      title: "Setup error",
      config: { entity: "weather.home" },
      hass: fakeHass({ entities: [sunEntity()] }),
    },
    "weather-only": {
      title: "Forecast entity only",
      config: { entity: "weather.home" },
      hass: fakeHass({ entities: weatherOnly(), ...week }),
    },
    "one-sensor": {
      title: "One extra reading and a forecast",
      config: { entity: "weather.home", name: "Back yard", sensors: { humidity: STATION_SENSORS.humidity } },
      hass: fakeHass({
        entities: [
          weatherEntity(false, {
            dew_point: undefined,
            wind_speed: undefined,
            wind_bearing: undefined,
            pressure: undefined,
          }),
          sunEntity(),
          ...stationEntities(),
        ],
        ...week,
      }),
    },
    "no-forecast-entity": {
      title: "Station, no forecast entity",
      config: { name: "Back patio", sensors: STATION_SENSORS },
      hass: fakeHass({ entities: [sunEntity(), ...stationEntities()] }),
    },
    "dry-week": {
      title: "Dry week",
      config: station,
      hass: fakeHass({
        entities: base(),
        daily: dailyForecast(WEEK_DRY_START.map(([, hi, lo]) => ["sunny", hi, lo, 0, 0])),
        hourly: hourlyForecast(WEEK_DRY_START.map(([, hi, lo]) => ["sunny", hi, lo, 0, 0])),
      }),
    },
    wet: {
      title: "Wet week with lightning and rain falling",
      config: {
        ...station,
        sensors: {
          ...STATION_SENSORS,
          lightning_distance: "sensor.strike_distance",
          lightning_strikes: "sensor.strike_count",
          lightning_time: "sensor.strike_time",
        },
        sections: [
          { type: "now" },
          { type: "alerts" },
          { type: "readings" },
          { type: "sun" },
          { type: "forecast" },
        ],
      },
      hass: fakeHass({
        entities: [
          weatherEntity(),
          sunEntity(),
          ...stationEntities().map((e) =>
            e.entity_id === STATION_SENSORS.rain_rate ? entity(e.entity_id, "0.04", e.attributes) : e,
          ),
          entity("sensor.strike_distance", 6.2, { unit_of_measurement: "mi" }),
          entity("sensor.strike_count", 3),
          entity("sensor.strike_time", new Date(NOW - 120000).toISOString()),
        ],
        daily: dailyForecast(WEEK_WET, false, true),
        hourly: hourlyForecast(WEEK_WET),
        pressureHistory: [30.22, 30.18],
      }),
    },
    turned: {
      title: "Wet week and changing hours: dry, chance only, trace and heavy rain",
      config: station,
      hass: fakeHass({
        entities: base(),
        daily: dailyForecast(WEEK_WET, false, true),
        hourly: (
          [
            [50, 10, 0], [50, 40, 0], [48, 50, 0.004], [47, 70, 0.08], [45, 90, 0.34], [43, 90, 0.62],
            [42, 70, 0.16], [42, 50, 0.02], [41, 30, 0], [40, 20, 0], [39, 10, 0], [39, 0, 0],
          ] as const
        ).map(([temperature, chance, amount], i) => ({
          datetime: new Date(NOW + i * HOURS).toISOString(),
          condition: amount > 0 ? "rainy" : "partlycloudy",
          temperature,
          precipitation_probability: chance,
          precipitation: amount,
        })),
      }),
    },
    metric: {
      title: "Metric units, 24-hour clock, wet week",
      config: station,
      hass: fakeHass({
        metric: true,
        dark: false,
        entities: [weatherEntity(true), sunEntity(), ...stationEntities(true)],
        daily: dailyForecast(WEEK_WET, true),
        hourly: hourlyForecast(WEEK_WET, true),
        pressureHistory: [1022, 1022.2],
      }),
    },
  };
}

export { NOW };
