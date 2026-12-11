// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/isobar-weather-card";
import type { IsobarWeatherCard } from "../src/isobar-weather-card";
import { normalizeConfig, SECTION_STYLES } from "../src/config";
import type { HomeAssistant } from "../src/types";
import { dailyForecast, fakeHass, hourlyForecast, NOW, WEEK_WET, weatherEntity } from "./fixtures";

/** Two made-up weeks: more days and hours than the card shows by default. */
const FORTNIGHT = [...WEEK_WET, ...WEEK_WET];
const hass = () =>
  fakeHass({ entities: [weatherEntity()], daily: dailyForecast(FORTNIGHT), hourly: hourlyForecast(FORTNIGHT) });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  // happy-dom has no modal dialogs.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

async function draw(forecast: Record<string, unknown>, style = "columns", from: HomeAssistant = hass()) {
  const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
  card.setConfig({ entity: "weather.home", sections: [{ type: "forecast", style }], forecast });
  card.hass = from;
  document.body.append(card);
  const settle = async () => {
    for (let i = 0; i < 6; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      await card.updateComplete;
    }
  };
  await settle();
  const root = card.shadowRoot!;
  const all = (selector: string) => root.querySelectorAll(selector);
  const openPopup = async () => {
    root.querySelector<HTMLElement>(".fc-head button")!.click();
    await settle();
  };
  return { root, all, openPopup };
}

describe("forecast.days and forecast.hours", () => {
  it("default to 7 days and 24 hours", async () => {
    const daily = await draw({});
    expect(daily.all(".days .day")).toHaveLength(7);
    await daily.openPopup();
    expect(daily.all("dialog .turn-row")).toHaveLength(24);
  });

  it.each(SECTION_STYLES.forecast)("limit the card and the popup, %s style", async (style) => {
    for (const days of [3, 10]) {
      const card = await draw({ days, hours: 30 }, style);
      expect(card.all(".days .day")).toHaveLength(days);
      await card.openPopup();
      expect(card.all("dialog .turn-row")).toHaveLength(30);

      const hourly = await draw({ primary: "hourly", days, hours: 5 }, style);
      expect(hourly.all(".hour-list.on-card .turn-row")).toHaveLength(5);
      await hourly.openPopup();
      expect(hourly.all(style === "rows" ? "dialog .days .day" : "dialog .turn-row")).toHaveLength(days);
      document.body.innerHTML = "";
    }
  });

  it("show no more than the provider sends", async () => {
    const card = await draw({ days: 99, hours: 999 });
    expect(card.all(".days .day")).toHaveLength(14);
    await card.openPopup();
    // The fixture starts at midnight, a few hours before "now".
    expect(card.all("dialog .turn-row").length).toBeGreaterThan(300);
    expect(card.all("dialog .turn-row").length).toBeLessThanOrEqual(14 * 24);
  });

  it("keep that many of the latest hours once all are past", async () => {
    vi.setSystemTime(NOW + 60 * 24 * 3600000);
    const card = await draw({ primary: "hourly", hours: 6 });
    expect(card.all(".hour-list.on-card .turn-row")).toHaveLength(6);
  });

  it("refuse anything but a whole number above 0", () => {
    for (const key of ["days", "hours"] as const) {
      for (const value of [0, -1, 2.5, "x", "", true, Infinity]) {
        expect(() => normalizeConfig({ entity: "weather.home", forecast: { [key]: value } }), `${key} ${value}`).toThrow(
          `forecast.${key}`,
        );
      }
      expect(normalizeConfig({ entity: "weather.home", forecast: { [key]: "5" } }).forecast[key]).toBe(5);
    }
  });
});

describe("forecast.visible_hours", () => {
  const list = async (forecast: Record<string, unknown>) =>
    (await draw({ primary: "hourly", ...forecast })).root.querySelector<HTMLElement>(".hour-list.on-card")!;

  it("is passed to the on-card list only when written", async () => {
    const unset = await list({});
    expect(unset.classList.contains("set")).toBe(false);
    expect(unset.hasAttribute("style")).toBe(false);
    const set = await list({ visible_hours: 4 });
    expect(set.classList.contains("set")).toBe(true);
    expect(set.getAttribute("style")).toBe("--_visible-hours:4");
    // It changes how many are seen, not how many are listed.
    expect(set.querySelectorAll(".turn-row.hour")).toHaveLength(24);
  });

  it("must be a whole number above 0", () => {
    for (const value of [0, -1, 1.5, "x", true]) {
      expect(() => normalizeConfig({ entity: "weather.home", forecast: { visible_hours: value } })).toThrow(
        "forecast.visible_hours",
      );
    }
  });
});

describe("forecast.show_header", () => {
  it.each(["daily", "hourly"])("removes the heading and switch with %s on the card", async (primary) => {
    expect((await draw({ primary })).all(".fc-head button")).toHaveLength(1);
    document.body.innerHTML = "";
    const card = await draw({ primary, show_header: false });
    expect(card.all(".fc-head, .fc-title, .toggle")).toHaveLength(0);
    expect(card.all(primary === "daily" ? ".days .day" : ".hour-list.on-card .turn-row").length).toBeGreaterThan(0);
  });

  it.each([
    ["loading", fakeHass({ entities: [weatherEntity()] }), ".fc-loading, .fc-empty"],
    [
      "no daily forecast",
      fakeHass({ entities: [weatherEntity(false, { supported_features: 2 })], hourly: hourlyForecast(WEEK_WET) }),
      ".fc-empty",
    ],
    ["old", fakeHass({ entities: [weatherEntity()], daily: dailyForecast(WEEK_WET) }), ".fc-note"],
  ] as const)("is removed in the %s state too", async (name, from, kept) => {
    if (name === "old") vi.setSystemTime(NOW + 3 * 24 * 3600000);
    const withHeader = await draw({}, "columns", from);
    expect(withHeader.all(".fc-head")).toHaveLength(1);
    expect(withHeader.all(kept).length).toBeGreaterThan(0);
    document.body.innerHTML = "";
    const without = await draw({ show_header: false }, "columns", from);
    expect(without.all(".fc-head")).toHaveLength(0);
    expect(without.all(kept).length).toBeGreaterThan(0);
  });

  it("must be true or false", () => {
    for (const key of ["show_header", "show_icons"]) {
      for (const value of ["false", 0, "no"]) {
        expect(() => normalizeConfig({ entity: "weather.home", forecast: { [key]: value } })).toThrow(`forecast.${key}`);
      }
    }
  });
});

describe("forecast.show_icons", () => {
  const ICONS = ".day .icon, .turn-row .icon, .over, .turn-icon";

  it.each(SECTION_STYLES.forecast)("hides every forecast icon, %s style", async (style) => {
    for (const primary of ["daily", "hourly"]) {
      // The header is kept, so the popup can be opened and checked too.
      const on = await draw({ primary }, style);
      expect(on.all(ICONS).length).toBeGreaterThan(0);
      await on.openPopup();
      expect(on.root.querySelector("dialog")!.querySelectorAll(ICONS).length).toBeGreaterThan(0);
      document.body.innerHTML = "";

      const off = await draw({ primary, show_icons: false }, style);
      expect(off.all(ICONS)).toHaveLength(0);
      await off.openPopup();
      expect(off.root.querySelector("dialog")!.querySelectorAll("button").length).toBeGreaterThan(1);
      expect(off.all(ICONS)).toHaveLength(0);
      document.body.innerHTML = "";
    }
  });
});
