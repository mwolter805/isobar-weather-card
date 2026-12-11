// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/isobar-weather-card";
import type { IsobarWeatherCard } from "../src/isobar-weather-card";
import { normalizeConfig } from "../src/config";
import { activeAlerts } from "../src/data/alerts";
import { resolveReadings } from "../src/data/readings";
import { pressureTrend } from "../src/data/trend";
import type { HomeAssistant } from "../src/types";
import { entity, fakeHass, hourlyForecast, NOW, STATION_SENSORS, sunEntity, WEEK_DRY_START, weatherEntity } from "./fixtures";
import { scenarios } from "./scenarios";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

async function draw(config: unknown, hass: HomeAssistant) {
  const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
  card.setConfig(config);
  card.hass = hass;
  document.body.append(card);
  for (let i = 0; i < 6; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    await card.updateComplete;
  }
  const root = card.shadowRoot!;
  const text = () => root.querySelector(".card")!.textContent!.replace(/\s+/g, " ");
  return { card, root, text };
}

describe("quiet station and the pressure trend", () => {
  it.each(["strip", "list", "gauges"])("shows no trend in the %s style", async (style) => {
    const { config, hass } = scenarios().stale;
    const { root, text } = await draw({ ...config, sections: [{ type: "now" }, { type: "readings", style }] }, hass);
    expect(text()).toContain("Station not reporting");
    expect(text()).not.toMatch(/steady|rising|falling|in 3 h/i);
    expect(root.querySelector(".trend, .g-needle-before")).toBeNull();
  });
});

describe("hourly forecast that has run out less than 36 hours ago", () => {
  const stuck = () =>
    fakeHass({
      entities: [weatherEntity(), sunEntity()],
      // thirty past hours, the first of them 31 hours ago
      hourly: hourlyForecast(WEEK_DRY_START)
        .slice(0, 28)
        .map((e, i) => ({ ...e, datetime: new Date(NOW - (31 - i) * 3600000).toISOString() })),
    });

  it("is marked old on the card, without claiming to be the next hours", async () => {
    const { root, text } = await draw({ entity: "weather.home", forecast: { primary: "hourly" } }, stuck());
    expect(root.querySelectorAll(".card .hour")).toHaveLength(24);
    expect(root.querySelector(".card .hour-list")!.classList.contains("faded")).toBe(true);
    expect(text()).toContain("Forecast not updated since");
  });

  it("is marked old in the popup", async () => {
    const { root, card } = await draw({ entity: "weather.home" }, stuck());
    root.querySelector<HTMLElement>('[data-key="hourly"]')!.click();
    await card.updateComplete;
    const dialog = root.querySelector("dialog")!;
    expect(dialog.querySelector(".pop-rows")!.classList.contains("faded")).toBe(true);
    expect(dialog.textContent).toContain("Forecast not updated since");
    expect(dialog.textContent).not.toMatch(/next \d+ h/i);
  });
});

describe("lightning without a strike time", () => {
  const strikes = (changedAgo: number) => {
    const config = normalizeConfig({ sensors: { lightning_strikes: "sensor.count" } });
    const hass = fakeHass({ entities: [entity("sensor.count", "3", {}, changedAgo)] });
    return activeAlerts(hass, config, resolveReadings(hass, config), { stale: false }, NOW).lightning;
  };
  it("needs the count to have changed recently", () => {
    expect(strikes(60000)).toBeDefined();
    expect(strikes(3 * 24 * 3600000)).toBeUndefined();
  });
});

describe("instrument header", () => {
  const instrument = [{ type: "now", style: "instrument" }, { type: "readings" }];

  it("leaves no stray separator when the wind sensors give nothing, not even a unit", async () => {
    const ids = [STATION_SENSORS.wind_speed, STATION_SENSORS.wind_gust];
    const { root } = await draw(
      { entity: "weather.home", sensors: { wind_speed: ids[0], wind_gust: ids[1] }, sections: instrument },
      fakeHass({ entities: [weatherEntity(), ...ids.map((id) => entity(id, "unavailable"))] }),
    );
    expect(root.querySelector(".compass-sub .sep")).toBeNull();
  });

  it("does not repeat a lone wind reading under the compass", async () => {
    const { root } = await draw(
      { sensors: { wind_speed: STATION_SENSORS.wind_speed }, sections: instrument },
      fakeHass({ entities: [entity(STATION_SENSORS.wind_speed, 5, { unit_of_measurement: "mph" })] }),
    );
    expect(root.querySelector(".compass")).not.toBeNull();
    expect(root.querySelector(".inst-side")!.textContent).not.toContain("Wind");
  });
});

describe("configuration mistakes are reported", () => {
  const base = { entity: "weather.home" };
  it.each([
    [{ forecast: "hourly" }, /forecast/],
    [{ forecast: { rain_positon: "below" } }, /rain_positon/],
    [{ sections: [{ type: "sun", stlye: "path" }] }, /stlye/],
    [{ sections: [] }, /sections/],
    [{ stale_after: true }, /stale_after/],
  ])("%j", (extra, message) => {
    expect(() => normalizeConfig({ ...base, ...extra })).toThrow(message);
  });
  it("still accepts empty settings and the keys Home Assistant adds", () => {
    expect(() => normalizeConfig({ ...base, forecast: null, grid_options: {}, type: "custom:x", stale_after: "15" })).not.toThrow();
  });
});

describe("dial sizes", () => {
  it("can be themed", () => {
    const css = String((customElements.get("isobar-weather-card") as unknown as { styles: { cssText: string } }).styles.cssText);
    expect(css).toContain("--isobar-compass-size");
    expect(css).toContain("--isobar-gauge-dial-size");
  });
});

describe("rows rain fill", () => {
  it("follows the amount, not the chance", async () => {
    const { config, hass } = scenarios().card1;
    const { root } = await draw({ ...config, sections: [{ type: "forecast", style: "rows" }] }, hass);
    // 40 % chance with 0 in, then 35 % with 0.05 in against 1 in: the lower chance fills more.
    expect([...root.querySelectorAll<HTMLElement>(".row-rain")].map((n) => n.style.width)).toEqual(["8.0%", "12.6%"]);
  });
});

describe("pressure trend at the threshold", () => {
  it("never calls a change steady while showing it as the threshold or more", () => {
    expect(pressureTrend([30.0, 30.02], "inHg")?.direction).toBe("rising");
    expect(pressureTrend([30.02, 30.0], "inHg")?.direction).toBe("falling");
    expect(pressureTrend([30.0, 30.0196], "inHg")?.direction).toBe("rising");
    expect(pressureTrend([30.0, 30.012], "inHg")?.direction).toBe("steady");
  });
});
