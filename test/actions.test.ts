// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/isobar-weather-card";
import type { IsobarWeatherCard } from "../src/isobar-weather-card";
import { ACTION_ITEMS, normalizeConfig, type ActionItem } from "../src/config";
import { EDITOR_TAG, type IsobarWeatherCardEditor } from "../src/editor/editor";
import { checkShape, defaultTarget, formCanShow, setTap, tapOf, type RawConfig } from "../src/editor/model";
import {
  dailyForecast,
  entity,
  fakeHass,
  hourlyForecast,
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

const LIGHTNING = {
  lightning_distance: "sensor.lightning_distance",
  lightning_strikes: "sensor.lightning_strikes",
  lightning_time: "sensor.lightning_time",
};
const BASE: RawConfig = { type: "custom:isobar-weather-card", entity: "weather.home" };
const FULL: RawConfig = { ...BASE, sensors: { ...STATION_SENSORS, ...LIGHTNING } };

const hass = () =>
  fakeHass({
    entities: [
      weatherEntity(),
      sunEntity(),
      // Raining, so that the rain pill is drawn.
      ...stationEntities().map((e) => (e.entity_id === STATION_SENSORS.rain_rate ? { ...e, state: "0.04" } : e)),
      entity(LIGHTNING.lightning_distance, 6, { unit_of_measurement: "mi" }),
      entity(LIGHTNING.lightning_strikes, 3),
      entity(LIGHTNING.lightning_time, new Date(NOW - 5 * 60000).toISOString()),
    ],
    daily: dailyForecast(WEEK_WET),
    hourly: hourlyForecast(WEEK_WET),
  });

const SECTIONS = ["now", "readings", "sun", "alerts", "forecast"];
const LAYOUTS = [
  ["almanac", "strip"],
  ["instrument", "list"],
  ["almanac", "gauges"],
];

async function draw(extra: RawConfig, [now, readings]: string[] = LAYOUTS[0]) {
  const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
  const styles: Record<string, string | undefined> = { now, readings };
  card.setConfig({ ...FULL, sections: SECTIONS.map((type) => ({ type, style: styles[type] })), ...extra });
  card.hass = hass();
  document.body.append(card);
  for (let i = 0; i < 6; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    await card.updateComplete;
  }
  const opened: string[] = [];
  const actions: { config: { entity: string; tap_action: Record<string, unknown> }; action: string }[] = [];
  card.addEventListener("hass-more-info", (e) => opened.push((e as CustomEvent).detail.entityId));
  card.addEventListener("hass-action", (e) => {
    expect(e.bubbles && e.composed).toBe(true);
    actions.push((e as CustomEvent).detail);
  });
  /** Everything outside the forecast, which is where the items are. */
  const buttons = () => [...card.shadowRoot!.querySelectorAll<HTMLElement>('[data-section]:not([data-section="forecast"]) button')];
  return { card, root: card.shadowRoot!, opened, actions, buttons };
}

const everyItem = Object.fromEntries(ACTION_ITEMS.map((item) => [item, { tap_action: { action: "none", mark: item } }]));

describe("tap actions on the card", () => {
  it.each(LAYOUTS)("gives every button an item, and leaves its default alone (%s, %s)", async (...layout) => {
    const plain = await draw({}, layout);
    plain.buttons().forEach((b) => b.click());
    expect(plain.actions).toEqual([]);
    expect(plain.opened).toHaveLength(plain.buttons().length);
    document.body.innerHTML = "";

    const set = await draw({ actions: everyItem }, layout);
    set.buttons().forEach((b) => b.click());
    expect(set.opened).toEqual([]);
    // Same buttons, same order: each item still defaults to the entity it opened before.
    expect(set.actions.map((a) => a.config.entity)).toEqual(plain.opened);
    expect(set.actions.every((a) => a.action === "tap")).toBe(true);
  });

  it("names the item each button belongs to", async () => {
    const seen = new Set<string>();
    for (const layout of LAYOUTS) {
      const { buttons, actions } = await draw({ actions: everyItem }, layout);
      buttons().forEach((b) => b.click());
      for (const a of actions) {
        const item = a.config.tap_action.mark as ActionItem;
        seen.add(item);
        const sensors: Record<string, string> = { ...STATION_SENSORS, ...LIGHTNING };
        const expected =
          sensors[item] ?? { condition: "weather.home", high: "weather.home", low: "weather.home", sun: "sun.sun", lightning: LIGHTNING.lightning_distance }[item as string];
        expect(a.config.entity, item).toBe(expected);
      }
      document.body.innerHTML = "";
    }
    expect([...seen].sort()).toEqual([...ACTION_ITEMS].sort());
  });

  it("passes the action on as written, with another entity in its place", async () => {
    const tap = { action: "toggle", entity: "switch.fan", confirmation: { text: "Sure?" } };
    const { root, actions, opened } = await draw({ actions: { humidity: { tap_action: tap } } });
    root.querySelector<HTMLElement>('[data-key="humidity"] .cell-main')!.click();
    expect(actions).toEqual([{ config: { entity: "switch.fan", tap_action: tap }, action: "tap" }]);
    root.querySelector<HTMLElement>('[data-key="pressure"] .cell-main')!.click();
    expect(opened).toEqual([STATION_SENSORS.pressure]);
  });

  it("leaves forecast days alone", async () => {
    const { root, actions, opened } = await draw({ actions: everyItem });
    root.querySelector<HTMLElement>(".day")!.click();
    expect(actions).toEqual([]);
    expect(opened).toEqual(["weather.home"]);
  });
});

describe("the actions setting", () => {
  const read = (actions: unknown) => normalizeConfig({ ...BASE, actions }).actions;

  it("accepts every action, and nothing or an empty item", () => {
    for (const action of ["more-info", "toggle", "navigate", "url", "perform-action", "call-service", "assist", "none", "fire-dom-event"]) {
      expect(read({ sun: { tap_action: { action } } })).toEqual({ sun: { action } });
    }
    expect(read(undefined)).toEqual({});
    expect(read({ sun: {}, high: null, low: { tap_action: null } })).toEqual({});
    expect(normalizeConfig({ ...BASE, actions: {} }).unknown).toEqual([]);
  });

  it.each([
    [{ moon: { tap_action: { action: "none" } } }, 'Unknown item "moon"'],
    [{ sun: { tap_action: { action: "javascript" } } }, "actions.sun.tap_action.action must be one of"],
    [{ sun: { tap_action: "none" } }, "actions.sun.tap_action.action must be one of"],
    [{ sun: { hold_action: { action: "none" } } }, 'Unknown setting "hold_action"'],
    [{ sun: "none" }, "actions.sun must hold a tap_action"],
    [["sun"], "actions must be a list"],
  ])("refuses %j", (actions, message) => {
    expect(() => read(actions)).toThrow(message as string);
  });
});

describe("tap actions in the editor", () => {
  const written: RawConfig = {
    ...BASE,
    actions: {
      sun: { tap_action: { action: "fire-dom-event", browser_mod: { service: "x" } } },
      pressure: {
        tap_action: { action: "call-service", service: "script.turn_on", service_data: { a: 1 }, confirmation: true },
      },
      humidity: { tap_action: { action: "toggle", entity: "switch.fan", confirmation: { text: "Sure?" } } },
    },
  };

  it("changes one item and leaves the rest as written", () => {
    const changed = setTap(written, "low", { tap_action: { action: "navigate", navigation_path: "/lovelace/0" } });
    expect(changed).toEqual({
      ...written,
      actions: { ...(written.actions as object), low: { tap_action: { action: "navigate", navigation_path: "/lovelace/0" } } },
    });
  });

  it("reports no change when the form hands back what is there", () => {
    for (const item of ["pressure", "humidity"] as const) {
      const tap = tapOf(written, item) as { entity?: string };
      expect(setTap(written, item, { tap_action: tap, entity: tap.entity })).toBe(written);
    }
    expect(setTap(written, "low", { tap_action: undefined, entity: undefined })).toBe(written);
  });

  it("sets, keeps and clears the other entity", () => {
    const tap = { action: "toggle", entity: "switch.fan" };
    const raw = { ...BASE, actions: { humidity: { tap_action: tap } } };
    expect(tapOf(setTap(raw, "humidity", { tap_action: tap, entity: "switch.lamp" }), "humidity")).toEqual({ action: "toggle", entity: "switch.lamp" });
    expect(tapOf(setTap(raw, "humidity", { tap_action: tap, entity: "" }), "humidity")).toEqual({ action: "toggle" });
    // The selector hands back a bare action when the action is changed.
    expect(tapOf(setTap(raw, "humidity", { tap_action: { action: "more-info" }, entity: "switch.fan" }), "humidity")).toEqual({
      action: "more-info",
      entity: "switch.fan",
    });
    expect(tapOf(setTap(raw, "humidity", { tap_action: { action: "none" }, entity: "switch.fan" }), "humidity")).toEqual({ action: "none" });
  });

  it("removes the item, and then the group, on the default action", () => {
    const one = setTap(BASE, "sun", { tap_action: { action: "none" } });
    expect(setTap(one, "sun", { tap_action: undefined })).toEqual(BASE);
  });

  it("knows what it cannot show", () => {
    expect(formCanShow(tapOf(written, "sun"))).toBe(false);
    expect(formCanShow({ action: "javascript" })).toBe(false);
    expect(formCanShow("none")).toBe(false);
    expect(formCanShow(tapOf(written, "pressure"))).toBe(true);
    expect(formCanShow(undefined)).toBe(true);
  });

  it("refuses settings it could damage", () => {
    expect(() => checkShape({ ...BASE, actions: ["sun"] })).toThrow("actions");
    expect(() => checkShape({ ...BASE, actions: { sun: "none" } })).toThrow("actions");
    expect(() => checkShape(written)).not.toThrow();
  });

  it("names what each item opens", () => {
    const raw: RawConfig = { ...BASE, sensors: { pressure: "sensor.p", lightning_time: "sensor.t" } };
    expect(defaultTarget(raw, "pressure")).toEqual({ kind: "sensor", entity: "sensor.p" });
    expect(defaultTarget(raw, "humidity")).toEqual({ kind: "weather-fallback", entity: "weather.home" });
    expect(defaultTarget(raw, "high")).toEqual({ kind: "weather", entity: "weather.home" });
    expect(defaultTarget(raw, "sun")).toEqual({ kind: "sensor", entity: "sun.sun" });
    expect(defaultTarget(raw, "rain_today")).toEqual({ kind: "nothing" });
    expect(defaultTarget(raw, "lightning")).toEqual({ kind: "sensor", entity: "sensor.t" });
    expect(defaultTarget(raw, "lightning_strikes")).toEqual({ kind: "nothing" });
    expect(defaultTarget({ sensors: { temperature: "sensor.a" } }, "humidity")).toEqual({ kind: "nothing" });
  });

  it("builds the item forms once the panel is opened, and saves what they report", async () => {
    const editor = document.createElement(EDITOR_TAG) as IsobarWeatherCardEditor;
    editor.setConfig(written);
    editor.hass = hass();
    const saved: RawConfig[] = [];
    editor.addEventListener("config-changed", (e) => saved.push((e as CustomEvent).detail.config));
    document.body.append(editor);
    await editor.updateComplete;
    const root = editor.shadowRoot!;
    expect(root.querySelectorAll(".action")).toHaveLength(0);
    root.querySelector(".actions")!.dispatchEvent(new CustomEvent("expanded-changed", { detail: { expanded: true } }));
    await editor.updateComplete;
    expect(root.querySelectorAll(".action")).toHaveLength(ACTION_ITEMS.length);
    expect(root.querySelector('[data-item="sun"] ha-form')).toBeNull();
    expect(root.querySelector('[data-item="humidity"] .opens')!.textContent).toBe("Opens weather.home by default (weather entity, no sensor set).");
    const report = (item: string, tap_action: unknown) =>
      root
        .querySelector(`[data-item="${item}"] ha-form`)!
        .dispatchEvent(new CustomEvent("value-changed", { detail: { value: { tap_action } } }));
    const touch = (item: string, type: string) =>
      root.querySelector(`[data-item="${item}"] ha-form`)!.dispatchEvent(new Event(type, { bubbles: true, composed: true }));

    // As Home Assistant's service form does on loading hand-written YAML: nobody touched it.
    const filled = { action: "perform-action", perform_action: "script.turn_on", data: { a: 1, b: 2 }, target: {} };
    report("pressure", filled);
    touch("low", "pointerdown");
    report("pressure", filled);
    expect(saved).toHaveLength(0);

    report("low", { action: "assist" });
    expect(saved).toHaveLength(1);
    expect(saved[0].actions).toEqual({ ...(written.actions as object), low: { tap_action: { action: "assist" } } });

    // A keyboard user counts too.
    touch("pressure", "keydown");
    report("pressure", filled);
    expect(saved).toHaveLength(2);
    expect(tapOf(saved[1], "pressure")).toEqual(filled);

    // So does text that arrives with no click or key: dropped, autofilled or from an assistive tool.
    for (const [item, type] of [["high", "beforeinput"], ["feels_like", "input"]]) {
      const count = saved.length;
      report(item, { action: "assist" });
      expect(saved).toHaveLength(count);
      touch(item, type);
      report(item, { action: "assist" });
      expect(saved).toHaveLength(count + 1);
    }
  });
});
