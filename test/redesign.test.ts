// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/isobar-weather-card";
import type { IsobarWeatherCard } from "../src/isobar-weather-card";
import { normalizeConfig } from "../src/config";
import { stationStatus } from "../src/data/readings";
import type { ForecastEntry, HomeAssistant } from "../src/types";
import {
  dailyForecast,
  entity,
  fakeHass,
  NOW,
  STATION_SENSORS,
  stationEntities,
  sunEntity,
  WEEK_WET,
  weatherEntity,
} from "./fixtures";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

const HOUR = 3600000;
/** temperature, chance, amount */
const HOURS: [number, number, number][] = [
  [63, 10, 0],
  [63, 40, 0],
  [61, 50, 0.08],
  [58, 90, 0.32],
];
const hourly: ForecastEntry[] = HOURS.map(([temperature, chance, amount], i) => ({
  datetime: new Date(NOW + i * HOUR).toISOString(),
  condition: "rainy",
  temperature,
  precipitation_probability: chance,
  precipitation: amount,
}));

const wet = () => fakeHass({ entities: [weatherEntity(), sunEntity()], daily: dailyForecast(WEEK_WET, false, true), hourly });

async function draw(extra: Record<string, unknown> = {}, hass: HomeAssistant = wet()) {
  const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
  card.setConfig({ entity: "weather.home", ...extra });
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
  const popup = async (key: "hourly" | "daily") => {
    root.querySelector<HTMLElement>(`[data-key="${key}"]`)!.click();
    await card.updateComplete;
    return root.querySelector("dialog")!;
  };
  return { card, root, popup, settle };
}

const style = (name: string, forecast: Record<string, unknown> = {}) => ({
  sections: [{ type: "forecast", style: name }],
  forecast,
});

const cell = (row: Element) => [...row.querySelectorAll(".rain-cell .num")].map((n) => n.textContent);

describe("hourly popup follows the forecast style", () => {
  it.each(["columns", "lines", "rows"])("draws %s as rows with amount over chance", async (name) => {
    const { popup } = await draw(style(name));
    const dialog = await popup("hourly");
    expect(dialog.querySelector(`.turned.hourly.${name}`)).not.toBeNull();
    const rows = [...dialog.querySelectorAll(".turn-row")];
    expect(rows).toHaveLength(4);
    expect(cell(rows[0])).toEqual([]);
    expect(cell(rows[1])).toEqual(["40%"]);
    expect(cell(rows[2])).toEqual(["0.08 in", "50%"]);
  });

  it("draws the change since the hour before in the columns style", async () => {
    const { popup } = await draw(style("columns"));
    const bars = [...(await popup("hourly")).querySelectorAll<HTMLElement>(".turn-fill")].map((n) => n.getAttribute("style")!);
    // 58..63 with room: 56 to 64
    expect(bars[0]).toContain("87.50%");
    expect(bars[0]).toContain("width:0.00%");
    expect(bars[1]).toContain("width:0.00%");
    expect(bars[2]).toContain("62.50%");
    expect(bars[2]).toContain("width:25.00%");
  });

  it("runs one line downward in the lines style", async () => {
    const { popup } = await draw(style("lines"));
    const dialog = await popup("hourly");
    expect(dialog.querySelectorAll(".turn-line.high")).toHaveLength(4);
    expect(dialog.querySelector(".turn-line.low")).toBeNull();
    expect(dialog.querySelector(".turn-track")).toBeNull();
  });

  // Hourly amounts 0, 0.08 and 0.32 in: the wettest is above the 0.25 in default.
  it("sizes rows and side bands by amount, a dry chance keeping a stub", async () => {
    const rows = await draw(style("rows"));
    const fills = [...(await rows.popup("hourly")).querySelectorAll<HTMLElement>(".row-rain")];
    expect(fills.map((n) => n.style.width)).toEqual(["8.0%", "31.0%", "100.0%"]);
    document.body.innerHTML = "";
    const columns = await draw(style("columns"));
    const bands = [...(await columns.popup("hourly")).querySelectorAll<HTMLElement>(".side-band")];
    expect(bands.map((n) => n.getAttribute("style"))).toEqual(["--_share:0.000", "--_share:0.250", "--_share:1.000"]);
  });

  it("uses the hourly setting for hours and the daily one for days, wherever shown", async () => {
    const settings = { hourly_full_rain: 0.64, daily_full_rain: 4.6 };
    const shares = (root: ParentNode, selector: string) =>
      [...root.querySelectorAll(selector)].map((n) => n.getAttribute("style"));

    const popup = await draw(style("columns", settings));
    expect(shares(popup.root, ".day .band")[0]).toBe("--_share:0.091"); // 0.42 of 4.6
    expect(shares(await popup.popup("hourly"), ".side-band").at(-1)).toBe("--_share:0.500");
    document.body.innerHTML = "";

    const swapped = await draw(style("columns", { ...settings, primary: "hourly" }));
    expect(shares(swapped.root, ".card .side-band").at(-1)).toBe("--_share:0.500");
    expect(shares(await swapped.popup("daily"), ".side-band")[0]).toBe("--_share:0.091");
  });

  // Daily amounts 0.42 and 1.15 in against the 1 in default: the wettest sets the scale.
  it.each([
    ["columns", ".band"],
    ["lines", ".line-rain"],
    ["rows", ".row-rain"],
  ])("fills the %s band completely for a day above the full amount", async (name, selector) => {
    const { root } = await draw(style(name));
    const bands = [...root.querySelectorAll<HTMLElement>(selector)];
    const full = name === "rows" ? "width:100.0%" : "--_share:1.000";
    expect(bands[1].getAttribute("style")).toContain(full);
    expect(bands[0].getAttribute("style")).not.toContain(full);
  });

  it("lets every band style use its whole space", () => {
    const css = String((customElements.get("isobar-weather-card") as unknown as { styles: { cssText: string } }).styles.cssText);
    expect(css).toContain("var(--isobar-rain-band-max, 100%)");
    expect(css).toContain("var(--isobar-rain-below-max, 100%)");
    expect(css).toContain("var(--isobar-rain-band-max, calc(100% - 8px))");
    expect(css).not.toMatch(/var\(--_share, 0\) \* 0\.\d/);
  });

  it("refuses a full rain amount that is not above 0", () => {
    for (const value of [0, -1, "x", true]) {
      expect(() => normalizeConfig({ entity: "weather.home", forecast: { daily_full_rain: value } })).toThrow("daily_full_rain");
    }
    expect(normalizeConfig({ entity: "weather.home", forecast: { hourly_full_rain: 3 } }).forecast.hourly_full_rain).toBe(3);
  });

  it.each(["columns", "lines"])("puts the %s rain in the end cell when set below", async (name) => {
    const { popup } = await draw(style(name, { rain_position: "below" }));
    const dialog = await popup("hourly");
    expect(dialog.querySelector(".turned.below .rain-cell .side-band")).not.toBeNull();
    expect(dialog.querySelector(".turn-row > .side-band")).toBeNull();
  });

  it.each(["columns", "lines", "rows"])("puts the same %s rows on the card when hourly comes first", async (name) => {
    const { root } = await draw(style(name, { primary: "hourly" }));
    expect(root.querySelectorAll(`.card .turned.${name} .hour`)).toHaveLength(4);
  });
});

describe("daily popup when swapped", () => {
  it.each(["columns", "lines"])("turns the %s style into rows", async (name) => {
    const { popup } = await draw(style(name, { primary: "hourly" }));
    const dialog = await popup("daily");
    expect(dialog.querySelectorAll(`.turned.daily.${name} .turn-row`)).toHaveLength(7);
    expect(cell(dialog.querySelector(".turn-row")!)).toEqual(["0.42 in", "80%"]);
    expect(dialog.querySelector(".days")).toBeNull();
    expect(dialog.querySelectorAll(".turn-line.low")).toHaveLength(name === "lines" ? 7 : 0);
  });

  it("stacks amount over chance in the rows style, on the card too", async () => {
    const { root } = await draw(style("rows"));
    const row = root.querySelector(".card .days.rows .day")!;
    expect(cell(row)).toEqual(["0.42 in", "80%"]);
    expect(row.querySelectorAll(".rain-chance, .rain-amount")).toHaveLength(2);
  });
});

describe("a day with a chance of rain and nothing expected", () => {
  const chanceOf = (amount: number) =>
    fakeHass({
      entities: [weatherEntity(), sunEntity()],
      daily: dailyForecast(WEEK_WET.map(([c, hi, lo]) => [c, hi, lo, 40, amount]), false, true),
      hourly,
    });

  it.each(["columns", "lines", "rows"])("shows only the chance in %s, on the card and in the popup", async (name) => {
    const onCard = await draw(style(name), chanceOf(0));
    const card = onCard.root.querySelector(".card .day")!;
    expect(card.querySelector(".rain-amount")).toBeNull();
    expect(card.querySelector(".rain-chance")!.textContent).toBe("40%");
    expect(card.getAttribute("aria-label")).toMatch(/Low \d+°, 40%$/);
    document.body.innerHTML = "";
    const swapped = await draw(style(name, { primary: "hourly" }), chanceOf(0));
    const dialog = await swapped.popup("daily");
    expect(dialog.querySelector(".rain-amount")).toBeNull();
    expect(dialog.querySelector(".rain-chance")!.textContent).toBe("40%");
    expect(dialog.textContent).not.toContain("0 in");
  });

  it.each([
    [0.004, "<0.01 in"],
    [0.12, "0.12 in"],
  ])("still shows %s as %s", async (amount, text) => {
    const { root } = await draw(style("columns"), chanceOf(amount));
    expect(root.querySelector(".card .day .rain-amount")!.textContent).toBe(text);
  });
});

describe("eight hours on the card", () => {
  it("sizes the scrolling list from the row height", () => {
    const css = String((customElements.get("isobar-weather-card") as unknown as { styles: { cssText: string } }).styles.cssText);
    expect(css).toContain("max-height: var(--isobar-hourly-card-height, calc(8 * var(--isobar-hourly-row-height, 40px)))");
    expect(css).toMatch(/\.turn-row\s*{[^}]*height: var\(--isobar-hourly-row-height, 40px\)/);
  });
});

describe("a pressure sensor that has stopped reporting", () => {
  const config = normalizeConfig({ sensors: STATION_SENSORS });
  const old = () =>
    stationEntities().map((e) =>
      e.entity_id === STATION_SENSORS.pressure ? entity(e.entity_id, e.state, e.attributes, 4 * HOUR) : e,
    );
  const hass = () => fakeHass({ entities: [weatherEntity(), sunEntity(), ...old()], pressureHistory: [30.22, 30.18] });
  const answer = (pressureAge: number) => ({
    at: NOW,
    times: new Map(old().map((e) => [e.entity_id, e.entity_id === STATION_SENSORS.pressure ? NOW - pressureAge : NOW])),
  });

  it("asks before judging, then marks only the pressure sensor", () => {
    const asked = stationStatus(hass(), config, NOW);
    expect(asked.check).toContain(STATION_SENSORS.pressure);
    expect(asked.pressureQuiet).toBeUndefined();
    const dead = stationStatus(hass(), config, NOW, answer(4 * HOUR));
    expect(dead).toMatchObject({ stale: false, pressureQuiet: true });
  });

  it("waits three hours before fading a sensor that only reports changes", () => {
    // For such a system last_reported is no newer than last_updated.
    const silent = (age: number) => {
      const entities = stationEntities().map((e) =>
        e.entity_id === STATION_SENSORS.pressure ? entity(e.entity_id, e.state, e.attributes, age) : e,
      );
      const times = new Map(entities.map((e) => [e.entity_id, Date.parse(e.last_updated)]));
      return stationStatus(fakeHass({ entities }), config, NOW, { at: NOW, times });
    };
    expect(silent(2.9 * HOUR).pressureQuiet).toBeUndefined();
    expect(silent(3.1 * HOUR).pressureQuiet).toBe(true);
  });

  it("raises no station warning when it cannot ask and only a total is fresh", () => {
    const entities = stationEntities().map((e) =>
      entity(e.entity_id, e.state, e.attributes, e.entity_id === STATION_SENSORS.rain_today ? 20000 : 4 * HOUR),
    );
    expect(stationStatus(fakeHass({ entities }), config, NOW, "unsupported")).toEqual({ stale: false });
  });

  it("leaves an unchanged sensor that still reports alone", () => {
    expect(stationStatus(hass(), config, NOW, answer(20000)).pressureQuiet).toBeUndefined();
    expect(stationStatus(hass(), config, NOW, "unsupported")).toEqual({ stale: false });
  });

  it("fades the value and drops the trend on the card", async () => {
    const dead = hass();
    const times = answer(4 * HOUR).times;
    const subscribe = dead.connection.subscribeMessage.bind(dead.connection);
    dead.connection.subscribeMessage = (async (callback: (m: unknown) => void, message: Record<string, unknown>) => {
      if (message.type !== "render_template") return subscribe(callback, message as never);
      const ids = (message.variables as { ids: string[] }).ids;
      callback({ result: ids.map((id) => times.get(id)! / 1000) });
      return () => undefined;
    }) as HomeAssistant["connection"]["subscribeMessage"];
    const { root, settle } = await draw({ sensors: STATION_SENSORS }, dead);
    await settle();
    const pressure = root.querySelector('[data-key="pressure"]')!;
    expect(pressure.querySelector(".cell-main")!.classList.contains("faded")).toBe(true);
    expect(pressure.textContent).not.toMatch(/steady|rising|falling/);
    expect(root.querySelector('[data-key="humidity"] .cell-main')!.classList.contains("faded")).toBe(false);
  });
});

describe("misspelt top-level settings", () => {
  it("are named on the card without breaking it", async () => {
    const { root } = await draw({ icon: "line", stale_afer: 5 });
    expect(root.querySelector(".config-note")!.textContent).toContain("icon, stale_afer");
    expect(root.querySelectorAll(".day").length).toBeGreaterThan(0);
  });

  it("do not include what Home Assistant or add-ons put there", async () => {
    const { root } = await draw({
      type: "custom:isobar-weather-card",
      grid_options: {},
      layout_options: {},
      view_layout: {},
      visibility: [],
      card_mod: {},
      uix: {},
      column_span: 2,
    });
    expect(root.querySelector(".config-note")).toBeNull();
  });
});

describe("faint icons", () => {
  const css = () =>
    String((customElements.get("isobar-weather-card") as unknown as { styles: { cssText: string } }).styles.cssText);
  it("darkens the flat cloud on light themes and enlarges the HA bolt", () => {
    expect(css()).toMatch(/\.icons-flat:not\(\.dark\)\s*{\s*--_icon-cloud/);
    expect(css()).toMatch(/\.icons-ha \.icon polygon\.i-bolt\s*{[^}]*scale\(/);
  });
});
