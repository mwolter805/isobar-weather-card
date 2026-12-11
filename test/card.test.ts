// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/isobar-weather-card";
import type { IsobarWeatherCard } from "../src/isobar-weather-card";
import {
  dailyForecast,
  fakeHass,
  hourlyForecast,
  NOW,
  STATION_SENSORS,
  stationEntities,
  sunEntity,
  WEEK_DRY_START,
  weatherEntity,
} from "./fixtures";
import { scenarios } from "./scenarios";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

async function draw(name: string) {
  const { config, hass, then } = scenarios()[name];
  const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
  card.setConfig(config);
  card.hass = hass;
  document.body.append(card);
  const settle = async () => {
    for (let i = 0; i < 6; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      await card.updateComplete;
    }
  };
  await settle();
  if (then) {
    card.hass = then;
    await settle();
  }
  const root = card.shadowRoot!;
  const text = () =>
    [...root.querySelectorAll(".card")].map((n) => n.textContent).join(" ").replace(/\s+/g, " ");
  const opened: string[] = [];
  card.addEventListener("hass-more-info", (e) => opened.push((e as CustomEvent).detail.entityId));
  const click = (selector: string, label?: string) => {
    const nodes = [...root.querySelectorAll<HTMLElement>(selector)];
    const node = label ? nodes.find((n) => n.textContent!.includes(label)) : nodes[0];
    if (!node) throw new Error(`nothing matches ${selector} ${label ?? ""}`);
    node.click();
    return opened.at(-1);
  };
  const sections = () => [...root.querySelectorAll<HTMLElement>("[data-section]")].map((n) => n.dataset.section);
  return { card, root, text, click, sections, opened };
}

const RAW = /\b(unknown|NaN|undefined|null)\b/;

describe("every scenario", () => {
  for (const name of Object.keys(scenarios())) {
    it(`${name} never shows a raw missing value`, async () => {
      const { text, root } = await draw(name);
      expect(text()).not.toMatch(RAW);
      // the word "unavailable" only appears as written-out English, never as a value
      for (const node of root.querySelectorAll(".num")) expect(node.textContent!.trim()).not.toBe("unavailable");
    });
  }
});

describe("Card 1", () => {
  it("draws the four sections with their values", async () => {
    const { sections, text, root } = await draw("card1");
    expect(sections()).toEqual(["now", "readings", "sun", "forecast"]);
    expect(text()).toContain("47°");
    expect(text()).toContain("Feels 44°");
    expect(text()).toContain("H 52°");
    expect(text()).toContain("L 41°");
    expect([...root.querySelectorAll(".day .low")].map((n) => n.textContent)).not.toContain("—");
    expect(text()).toContain("30.18");
    expect(text()).toContain("inHg · steady");
    expect(text()).toContain("8 h 46 m of daylight");
    expect(root.querySelectorAll(".day")).toHaveLength(7);
    expect(root.querySelectorAll(".band")).toHaveLength(2);
    expect(text()).toContain("0.05 in");
    expect(text()).not.toContain("Station not reporting");
  });

  it("opens the right entity from every value", async () => {
    const { click } = await draw("card1");
    expect(click('[data-key="temperature"]')).toBe(STATION_SENSORS.temperature);
    expect(click('[data-key="condition"]')).toBe("weather.home");
    expect(click(".line .part", "Feels")).toBe(STATION_SENSORS.feels_like);
    expect(click(".line .part", "H 52")).toBe("weather.home");
    expect(click(".line .part", "L 41")).toBe("weather.home");
    expect(click('[data-key="humidity"] .cell-main')).toBe(STATION_SENSORS.humidity);
    expect(click('[data-key="humidity"] .part', "Humidity")).toBe(STATION_SENSORS.humidity);
    expect(click('[data-key="humidity"] .part', "dew")).toBe(STATION_SENSORS.dew_point);
    expect(click('[data-key="wind"] .cell-main')).toBe(STATION_SENSORS.wind_speed);
    expect(click('[data-key="wind"] .part', "Wind WSW")).toBe(STATION_SENSORS.wind_direction);
    expect(click('[data-key="wind"] .part', "gust")).toBe(STATION_SENSORS.wind_gust);
    expect(click('[data-key="pressure"] .cell-main')).toBe(STATION_SENSORS.pressure);
    expect(click('[data-key="pressure"] .part')).toBe(STATION_SENSORS.pressure);
    expect(click('[data-key="rain_today"] .cell-main')).toBe(STATION_SENSORS.rain_today);
    expect(click('[data-key="sun"]')).toBe("sun.sun");
    expect(click(".day")).toBe("weather.home");
  });

  it("shows hourly rows in a popup and closes it before opening more info", async () => {
    const { card, root, click } = await draw("card1");
    root.querySelector<HTMLElement>('[data-key="hourly"]')!.click();
    await card.updateComplete;
    expect(root.querySelector("dialog")!.open).toBe(true);
    expect(root.querySelectorAll(".hour")).toHaveLength(24);
    expect(click(".hour")).toBe("weather.home");
    await card.updateComplete;
    expect(root.querySelector("dialog")).toBeNull();
  });
});

async function drawWith(name: string, extra: Record<string, unknown>) {
  const { config, hass } = scenarios()[name];
  const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
  card.setConfig({ ...config, ...extra });
  card.hass = hass;
  document.body.append(card);
  const settle = async () => {
    for (let i = 0; i < 6; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      await card.updateComplete;
    }
  };
  await settle();
  const root = card.shadowRoot!;
  const opened: string[] = [];
  card.addEventListener("hass-more-info", (e) => opened.push((e as CustomEvent).detail.entityId));
  /** The entities opened by clicking every match, in order. */
  const clickAll = (selector: string) => {
    opened.length = 0;
    root.querySelectorAll<HTMLElement>(selector).forEach((n) => n.click());
    return [...opened];
  };
  const text = () => root.querySelector(".card")!.textContent!.replace(/\s+/g, " ");
  return { card, root, text, clickAll, settle };
}

const only = (type: string, style: string) => ({ sections: [{ type, style }] });

describe("every section style", () => {
  const styles = [
    only("now", "instrument"),
    only("readings", "list"),
    only("readings", "gauges"),
    only("sun", "path"),
    only("forecast", "columns"),
    only("forecast", "lines"),
    only("forecast", "rows"),
  ];
  it.each(Object.keys(scenarios()).filter((n) => n !== "setup-error" && !scenarios()[n].then))(
    "%s draws every style with no raw value",
    async (name) => {
      for (const extra of styles) {
        const { root } = await drawWith(name, extra);
        expect(root.textContent).not.toMatch(RAW);
        for (const node of root.querySelectorAll("[style], line, polygon, polyline, rect, circle")) {
          expect(node.outerHTML).not.toMatch(/NaN|undefined|Infinity/);
        }
        document.body.innerHTML = "";
      }
    },
  );

  it("draws the instrument header and opens each wind value's own entity", async () => {
    const { text, clickAll } = await drawWith("card1", only("now", "instrument"));
    expect(text()).toContain("mph");
    expect(text()).toContain("gust 15");
    expect(text()).toContain("H 52°");
    expect(clickAll(".compass-ring")).toEqual([STATION_SENSORS.wind_direction]);
    expect(clickAll(".compass-speed")).toEqual([STATION_SENSORS.wind_speed]);
    expect(clickAll(".compass-sub .part")).toEqual([STATION_SENSORS.wind_speed, STATION_SENSORS.wind_gust]);
    expect(clickAll('[data-key="temperature"]')).toEqual([STATION_SENSORS.temperature]);
    expect(clickAll('[data-key="condition"]')).toEqual(["weather.home"]);
  });

  it("lists readings with their detail, rain rate and pressure change", async () => {
    const { text, root, clickAll } = await drawWith("wet", only("readings", "list"));
    for (const wanted of ["Dew point 38°", "8 mph WSW", "Gusts 15 mph", "30.18 inHg", "Falling", "-0.04 in 3 h", "Rate 0.04 in/h"]) {
      expect(text()).toContain(wanted);
    }
    expect(root.querySelector(".trend.falling")).not.toBeNull();
    expect(clickAll('[data-key="wind"] .cell-main')).toEqual([STATION_SENSORS.wind_speed]);
    expect(clickAll('[data-key="wind"] .part')).toEqual([STATION_SENSORS.wind_gust]);
    expect(clickAll('[data-key="rain_today"] .part')).toEqual([STATION_SENSORS.rain_rate]);
  });

  it("draws gauges, with the earlier pressure needle", async () => {
    const { root, text } = await drawWith("wet", only("readings", "gauges"));
    expect(root.querySelectorAll(".dial")).toHaveLength(4);
    expect(text()).toContain("Wind mph");
    expect(text()).toContain("-0.04 in 3 h");
    expect(root.querySelector(".g-needle-before")).not.toBeNull();
  });

  it("draws the sun path with five times", async () => {
    const { root, clickAll } = await drawWith("card1", only("sun", "path"));
    expect(root.querySelectorAll(".path-time")).toHaveLength(5);
    expect(clickAll('[data-key="sun"]')).toEqual(["sun.sun"]);
  });

  it.each(["columns", "lines", "rows"])("draws %s with rain only on qualifying days", async (style) => {
    const wet = await drawWith("card1", only("forecast", style));
    const marks = { columns: ".band", lines: ".line-rain", rows: ".row-rain" }[style]!;
    expect(wet.root.querySelectorAll(".day")).toHaveLength(7);
    expect(wet.root.querySelectorAll(marks)).toHaveLength(2);
    expect(wet.clickAll(".day")).toEqual(Array(7).fill("weather.home"));
    document.body.innerHTML = "";
    const dry = await drawWith("dry-week", only("forecast", style));
    expect(dry.root.querySelector(marks)).toBeNull();
    expect(dry.root.querySelector(".rain-chance, .rain-amount, .rain-zone")).toBeNull();
  });

  it.each(["columns", "lines"])("puts the rain below %s when asked", async (style) => {
    const { root } = await drawWith("card1", {
      ...only("forecast", style),
      forecast: { rain_position: "below" },
    });
    expect(root.querySelector(`.days.${style}`)!.classList.contains("below")).toBe(true);
    if (style === "columns") expect(root.querySelectorAll(".rain-zone .band")).toHaveLength(2);
  });
});

describe("hourly first", () => {
  const hourly = { forecast: { primary: "hourly" } };

  it("puts the hours on the card and the days, in the chosen style, in the popup", async () => {
    const { root, card, clickAll } = await drawWith("card1", {
      ...hourly,
      sections: [{ type: "forecast", style: "rows" }],
    });
    expect(root.querySelectorAll(".card .hour")).toHaveLength(24);
    expect(root.querySelector(".card .days")).toBeNull();
    root.querySelector<HTMLElement>('[data-key="daily"]')!.click();
    await card.updateComplete;
    expect(root.querySelectorAll("dialog .days.rows .day")).toHaveLength(7);
    expect(root.querySelector("dialog")!.textContent).toContain("Daily forecast");
    expect(clickAll("dialog .day").slice(0, 1)).toEqual(["weather.home"]);
    await card.updateComplete;
    expect(root.querySelector("dialog")).toBeNull();
  });

  it("falls back to days when the provider has no hours", async () => {
    const { config, hass } = scenarios().card1;
    const weather = hass.states["weather.home"]!;
    const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
    card.setConfig({ ...config, ...hourly });
    card.hass = {
      ...hass,
      states: { ...hass.states, "weather.home": { ...weather, attributes: { ...weather.attributes, supported_features: 1 } } },
    };
    document.body.append(card);
    for (let i = 0; i < 6; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      await card.updateComplete;
    }
    expect(card.shadowRoot!.querySelectorAll(".day")).toHaveLength(7);
    expect(card.shadowRoot!.querySelector(".toggle")).toBeNull();
  });
});

describe("icon families", () => {
  it.each(["flat", "line", "duotone", "ha"])("marks the card and popup for %s", async (family) => {
    const { root, card } = await drawWith("card1", { icons: family });
    expect(root.querySelector(".card")!.classList.contains(`icons-${family}`)).toBe(true);
    root.querySelector<HTMLElement>('[data-key="hourly"]')!.click();
    await card.updateComplete;
    expect(root.querySelector("dialog")!.classList.contains(`icons-${family}`)).toBe(true);
  });
});

describe("alerts section", () => {
  it("shows both pills while something is happening, each value opening its source", async () => {
    const { text, clickAll } = await drawWith("wet", {});
    for (const wanted of ["Lightning 6 mi away", "3 strikes", "2 min ago", "Rain started", "0.04 in/h"]) {
      expect(text()).toContain(wanted);
    }
    expect(clickAll('[data-key="lightning"] button')).toEqual([
      "sensor.strike_distance",
      "sensor.strike_count",
      "sensor.strike_time",
    ]);
    expect(clickAll('[data-key="rain-started"] button')).toEqual([STATION_SENSORS.rain_rate, STATION_SENSORS.rain_rate]);
  });

  it("removes the section when nothing is happening", async () => {
    const { root } = await drawWith("card1", { sections: [{ type: "alerts" }, { type: "sun" }] });
    expect([...root.querySelectorAll<HTMLElement>("[data-section]")].map((n) => n.dataset.section)).toEqual(["sun"]);
  });
});

describe("missing and old data", () => {
  it("fades a quiet station, keeps its values and says how long", async () => {
    const { text, root } = await draw("stale");
    expect(text()).toContain("Station not reporting · last update 2 h ago");
    expect(text()).toContain("71%");
    expect(root.querySelector(".big")!.classList.contains("faded")).toBe(true);
    expect(root.querySelectorAll(".cell-main.faded")).toHaveLength(4);
    expect(root.querySelector(".days")!.classList.contains("faded")).toBe(false);
  });

  it.each([
    ["one-unavailable", "wind", "Wind unavailable"],
    ["missing-entity", "humidity", "Humidity unavailable"],
  ])("%s keeps the slot with a faded dash", async (name, key, label) => {
    const { root, text } = await draw(name);
    expect(root.querySelectorAll(".cell")).toHaveLength(4);
    const cell = root.querySelector(`[data-key="${key}"]`)!;
    expect(cell.querySelector(".cell-value")!.textContent).toBe("—");
    expect(cell.querySelector(".cell-main")!.classList.contains("faded")).toBe(true);
    expect(text()).toContain(label);
    expect(text()).not.toContain("Station not reporting");
  });

  it("keeps an old forecast, faded, with the time", async () => {
    const { root, text } = await draw("forecast-outrun");
    expect(text()).toContain("Forecast not updated since");
    expect(root.querySelector(".days")!.classList.contains("faded")).toBe(true);
  });

  it("holds the last forecast when the weather entity drops out", async () => {
    const { root, text } = await draw("forecast-old");
    expect(text()).toContain("Forecast not updated since 3:10");
    expect(root.querySelectorAll(".day")).toHaveLength(7);
    expect(root.querySelector(".days")!.classList.contains("faded")).toBe(true);
    expect(text()).toContain("0.05 in");
    // sensor readings are unaffected
    expect(root.querySelector(".big")!.textContent).toBe("47°");
  });

  it("shows a quiet empty state with no forecast", async () => {
    const { text, root } = await draw("no-forecast");
    expect(text()).toContain("Forecast unavailable");
    expect(text()).toContain("hasn’t answered since 3:10");
    expect(root.querySelector(".days")).toBeNull();
  });

  it("names a missing weather entity", async () => {
    const { text, root } = await draw("setup-error");
    expect(text()).toContain("weather.home was not found");
    expect(root.querySelector('[role="alert"]')).not.toBeNull();
  });
});

describe("review regressions", () => {
  it("keeps long unavailable wording able to wrap", async () => {
    const { root, text } = await draw("all-unavailable");
    expect(root.querySelectorAll(".part.wrap")).toHaveLength(4);
    expect(text()).toContain("Rain today unavailable");
  });

  it("keeps direction and gust clickable beside an unavailable speed, with dashes faded", async () => {
    const { root, click } = await draw("wind-speed-unavailable");
    const wind = '[data-key="wind"] .part';
    expect(click(wind, "WSW")).toBe(STATION_SENSORS.wind_direction);
    expect(click(wind, "gust 15")).toBe(STATION_SENSORS.wind_gust);
    const dew = [...root.querySelectorAll(".part")].find((n) => n.textContent === "dew —")!;
    expect(dew.classList.contains("faded")).toBe(true);
  });

  it("shows a dash for a missing direction or gust", async () => {
    const card = await draw("card1");
    const hass = card.card.hass!;
    card.card.hass = {
      ...hass,
      states: { ...hass.states, [STATION_SENSORS.wind_direction]: undefined, [STATION_SENSORS.wind_gust]: undefined },
    };
    await card.card.updateComplete;
    const parts = [...card.root.querySelectorAll('[data-key="wind"] .part.faded')].map((n) => n.textContent);
    expect(parts).toEqual(["Wind —", "gust —"]);
  });

  it("does not warn about a rarely changing sensor that is still reporting", async () => {
    const { text } = await draw("slow-healthy");
    expect(text()).not.toContain("Station not reporting");
  });

  it("asks again for last_reported some time after repeated failures", async () => {
    const { config } = scenarios().card1;
    const options = {
      entities: [weatherEntity(), sunEntity(), ...stationEntities(false, 3600000)],
      noTemplates: true,
      reported: {} as Record<string, number>,
    };
    const hass = fakeHass(options);
    const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
    card.setConfig(config);
    card.hass = hass;
    document.body.append(card);
    const at = async (ms: number) => {
      vi.setSystemTime(NOW + ms);
      card.hass = { ...hass };
      for (let i = 0; i < 4; i++) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        await card.updateComplete;
      }
      return card.shadowRoot!.textContent!;
    };
    for (const ms of [0, 31000, 62000, 93000]) await at(ms);
    expect(await at(124000)).toContain("Station not reporting");
    options.noTemplates = false;
    const later = 20 * 60000;
    for (const id of Object.values(STATION_SENSORS)) options.reported[id] = NOW + later;
    await at(later);
    expect(await at(later + 1000)).not.toContain("Station not reporting");
  });

  it("does not fade fresh hours because the daily forecast is stuck", async () => {
    const { config } = scenarios().card1;
    const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
    card.setConfig(config);
    card.hass = fakeHass({
      entities: [weatherEntity(), sunEntity(), ...stationEntities()],
      daily: dailyForecast(WEEK_DRY_START).map((e) => ({
        ...e,
        datetime: new Date(Date.parse(e.datetime) - 48 * 3600000).toISOString(),
      })),
      hourly: hourlyForecast(WEEK_DRY_START),
    });
    document.body.append(card);
    for (let i = 0; i < 6; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      await card.updateComplete;
    }
    expect(card.shadowRoot!.textContent).toContain("Forecast not updated since");
    card.shadowRoot!.querySelector<HTMLElement>('[data-key="hourly"]')!.click();
    await card.updateComplete;
    expect(card.shadowRoot!.querySelector("dialog")!.textContent).not.toContain("Forecast not updated since");
    expect(card.shadowRoot!.querySelector(".pop-rows")!.classList.contains("faded")).toBe(false);
  });

  it("keeps subscribing while the weather condition is unknown", async () => {
    const { config, hass } = scenarios().card1;
    const unknown = { ...hass.states["weather.home"]!, state: "unknown" };
    const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
    card.setConfig(config);
    card.hass = { ...hass, states: { ...hass.states, "weather.home": unknown } };
    document.body.append(card);
    for (let i = 0; i < 6; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      await card.updateComplete;
    }
    expect(card.shadowRoot!.querySelectorAll(".day")).toHaveLength(7);
    expect(card.shadowRoot!.textContent).toContain("Conditions unavailable");
  });

  it("marks a held hourly forecast as old in the popup", async () => {
    const { card, root } = await draw("forecast-old");
    root.querySelector<HTMLElement>('[data-key="hourly"]')!.click();
    await card.updateComplete;
    expect(root.querySelector("dialog")!.textContent).toContain("Forecast not updated since 3:10");
    expect(root.querySelector(".pop-rows")!.classList.contains("faded")).toBe(true);
  });

  it("names only the day when it cannot know when updates stopped", async () => {
    const { text } = await draw("forecast-outrun");
    expect(text()).toMatch(/Forecast not updated since Tue(?! \d)/);
  });

  it("shows only the chance and the minimum band for an hour with nothing expected", async () => {
    const { config } = scenarios().card1;
    const hourly = hourlyForecast(WEEK_DRY_START).map((e) => ({ ...e, precipitation: 0, precipitation_probability: 40 }));
    const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
    card.setConfig(config);
    card.hass = fakeHass({
      entities: [weatherEntity(), sunEntity(), ...stationEntities()],
      daily: dailyForecast(WEEK_DRY_START),
      hourly,
    });
    document.body.append(card);
    for (let i = 0; i < 6; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      await card.updateComplete;
    }
    card.shadowRoot!.querySelector<HTMLElement>('[data-key="hourly"]')!.click();
    await card.updateComplete;
    expect(card.shadowRoot!.querySelector(".hour .rain-amount")).toBeNull();
    expect(card.shadowRoot!.querySelector(".hour .rain-chance")!.textContent).toBe("40%");
    expect(card.shadowRoot!.querySelector(".hour")!.getAttribute("aria-label")).toMatch(/°, 40%$/);
    expect(card.shadowRoot!.querySelector(".hour .side-band")!.getAttribute("style")).toBe("--_share:0.000");
  });

  it("themes every size, weight, spacing, radius and shadow", () => {
    const css = String((customElements.get("isobar-weather-card") as unknown as { styles: { cssText: string } }).styles.cssText);
    const fixed = [...css.matchAll(/(?:^|[;{\s])(font-size|font-weight|letter-spacing|line-height|gap|column-gap|border-radius|box-shadow)\s*:\s*([^;}]+)/g)]
      .filter(([, , value]) => !value.includes("--isobar-") && value.trim() !== "50%")
      .map(([, property, value]) => `${property}: ${value.trim()}`);
    expect(fixed).toEqual([]);
  });

  it("retries a failed pressure history read on a later tick", async () => {
    const { config } = scenarios().card1;
    const hass = fakeHass({ entities: [weatherEntity(), sunEntity(), ...stationEntities()], historyFailures: 1 });
    const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
    card.setConfig(config);
    card.hass = hass;
    document.body.append(card);
    const settle = async () => {
      for (let i = 0; i < 4; i++) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        await card.updateComplete;
      }
    };
    await settle();
    expect(card.shadowRoot!.textContent).not.toContain("steady");
    vi.setSystemTime(NOW + 31000);
    card.hass = { ...hass };
    await settle();
    expect(card.shadowRoot!.textContent).toContain("steady");
  });
});

describe("fewer sensors", () => {
  it("spreads three readings from a weather entity alone", async () => {
    const { root, text } = await draw("weather-only");
    expect(root.querySelectorAll(".cell")).toHaveLength(3);
    expect(text()).not.toContain("Feels");
    expect(text()).not.toContain("Rain today");
  });

  it("moves a single reading into the header and drops the strip", async () => {
    const { sections, text } = await draw("one-sensor");
    expect(sections()).toEqual(["now", "sun", "forecast"]);
    expect(text()).toContain("Humidity 71%");
  });

  it("leaves out the forecast and H/L without a forecast entity", async () => {
    const { sections, text } = await draw("no-forecast-entity");
    expect(sections()).toEqual(["now", "readings", "sun"]);
    expect(text()).not.toMatch(/H \d/);
    expect(text()).toContain("Feels 44°");
  });

  it("removes the rain space in a dry week", async () => {
    const { root } = await draw("dry-week");
    expect(root.querySelector(".rain-zone")).toBeNull();
    expect(root.querySelector(".band")).toBeNull();
  });

  it("uses metric units and 24-hour times", async () => {
    const { text, root } = await draw("metric");
    // Checked on its own element: a forecast high shows the same number.
    expect(root.querySelector(".big")!.textContent).toBe("8°");
    for (const wanted of ["13 km/h", "1022", "hPa", "0.0 mm", "11 mm", "29 mm", "07:41", "16:27", "00:00"]) {
      expect(text()).toContain(wanted);
    }
    expect(text()).not.toMatch(/\b[AP]M\b/);
  });
});
