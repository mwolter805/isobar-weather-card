// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import "../src/isobar-weather-card";
import { IsobarWeatherCard } from "../src/isobar-weather-card";
import { ALERT_KEYS, normalizeConfig, SECTION_STYLES, SENSOR_KEYS } from "../src/config";
import { EDITOR_TAG, type IsobarWeatherCardEditor } from "../src/editor/editor";
import {
  addSection,
  applyForm,
  checkShape,
  formData,
  moveSection,
  removeSection,
  setStyle,
  stubConfig,
  type FormData,
  type RawConfig,
} from "../src/editor/model";
import { E } from "../src/strings";
import { entity, fakeHass, weatherEntity } from "./fixtures";

const BASE: RawConfig = { type: "custom:isobar-weather-card", entity: "weather.home" };
const types = (config: RawConfig) => (config.sections as { type: string }[]).map((s) => s.type);
const change = (config: RawConfig, patch: Partial<FormData>) => applyForm(config, { ...formData(config), ...patch });

describe("settings the form changes", () => {
  it("leaves the settings alone when nothing differs", () => {
    expect(applyForm(BASE, formData(BASE))).toEqual(BASE);
  });

  it("writes only what is not a default, and removes it again", () => {
    const changed = change(BASE, {
      icons: "line",
      stale_after: 5,
      forecast: { primary: "hourly", rain_position: "below" },
      sensors: { temperature: "sensor.outdoor_temperature" },
      name: "Garden",
    });
    expect(changed).toEqual({
      ...BASE,
      name: "Garden",
      icons: "line",
      stale_after: 5,
      sensors: { temperature: "sensor.outdoor_temperature" },
      forecast: { primary: "hourly", rain_position: "below" },
    });
    const back = change(changed, {
      icons: "flat",
      stale_after: undefined,
      forecast: { primary: "daily", rain_position: "behind" },
      sensors: {},
      name: "",
    });
    expect(back).toEqual(BASE);
  });

  it("keeps keys it does not manage, and defaults the user wrote", () => {
    const raw: RawConfig = {
      ...BASE,
      icons: "flat",
      grid_options: { columns: 12 },
      visibility: [{ condition: "screen" }],
      card_mod: { style: "x" },
      typo: 1,
    };
    expect(change(raw, { name: "Garden" })).toEqual({ ...raw, name: "Garden" });
  });

  it("clears one sensor and keeps the others", () => {
    const raw = { ...BASE, sensors: { humidity: "sensor.h", lightning_time: "sensor.l" } };
    expect(change(raw, { sensors: { lightning_time: "sensor.l", humidity: "" } }).sensors).toEqual({
      lightning_time: "sensor.l",
    });
  });
});

describe("sections", () => {
  it("reorders, and drops the list again once it is the default", () => {
    const moved = moveSection(BASE, 0, 1);
    expect(types(moved)).toEqual(["readings", "now", "sun", "forecast"]);
    expect(moveSection(moved, 1, -1)).toEqual(BASE);
    expect(moveSection(BASE, 0, -1)).toBe(BASE);
  });

  it("picks styles, adds and removes", () => {
    const styled = setStyle(BASE, 3, "rows");
    expect((styled.sections as unknown[])[3]).toEqual({ type: "forecast", style: "rows" });
    expect(types(addSection(styled, "alerts"))).toEqual(["now", "readings", "sun", "forecast", "alerts"]);
    expect(types(removeSection(styled, 2))).toEqual(["now", "readings", "forecast"]);
    expect(setStyle(styled, 3, "columns")).toEqual(BASE);
    const one = { ...BASE, sections: [{ type: "sun" }] };
    expect(removeSection(one, 0)).toBe(one);
  });

  it("produces settings the card accepts for every style", () => {
    for (const [type, styles] of Object.entries(SECTION_STYLES)) {
      for (const style of styles) {
        const config = { ...BASE, sections: [{ type, style }] };
        expect(normalizeConfig(config).sections).toEqual([{ type, style }]);
        expect(E.options[style]).toBeTruthy();
      }
    }
  });

  it("refuses shapes the form could damage", () => {
    expect(() => checkShape({ ...BASE, sections: [{ type: "moon" }] })).toThrow("sections");
    expect(() => checkShape({ ...BASE, sensors: ["sensor.a"] })).toThrow("sensors");
    expect(() => checkShape({ type: "custom:isobar-weather-card" })).not.toThrow();
  });
});

describe("a newly added card", () => {
  it("takes the first weather entity that works", () => {
    const hass = fakeHass({
      entities: [
        entity("sensor.a", 1),
        { ...weatherEntity(), entity_id: "weather.off", state: "unavailable" },
        { ...weatherEntity(), entity_id: "weather.home" },
      ],
    });
    expect(stubConfig(hass)).toEqual({ entity: "weather.home" });
    expect(IsobarWeatherCard.getStubConfig(hass)).toEqual({ entity: "weather.home" });
    expect(() => normalizeConfig(stubConfig(hass))).not.toThrow();
    expect(stubConfig(fakeHass({ entities: [] }))).toEqual({});
  });
});

describe("the editor element", () => {
  afterEach(() => (document.body.innerHTML = ""));

  async function open(config: RawConfig) {
    const editor = IsobarWeatherCard.getConfigElement() as IsobarWeatherCardEditor;
    const seen: RawConfig[] = [];
    editor.addEventListener("config-changed", (e) => seen.push((e as CustomEvent).detail.config));
    editor.hass = fakeHass({ entities: [weatherEntity()] });
    editor.setConfig(config);
    document.body.append(editor);
    await editor.updateComplete;
    const root = editor.shadowRoot!;
    const emit = async (selector: string, value: unknown) => {
      root
        .querySelector(selector)!
        .dispatchEvent(new CustomEvent("value-changed", { detail: { value }, bubbles: true, composed: true }));
      await editor.updateComplete;
    };
    const click = async (selector: string) => {
      root.querySelector<HTMLElement>(selector)!.click();
      await editor.updateComplete;
    };
    return { editor, root, seen, emit, click };
  }

  it("is the element the card asks for", () => {
    expect(IsobarWeatherCard.getConfigElement().tagName.toLowerCase()).toBe(EDITOR_TAG);
  });

  it("reports each change with the whole settings", async () => {
    const { seen, emit, click } = await open(BASE);
    await emit("ha-form.main", { entity: "weather.home", sensors: { humidity: "sensor.h" } });
    await emit("ha-form.options", { icons: "ha", forecast: { primary: "daily" } });
    await click('[data-section="now"] .down');
    await emit('[data-section="forecast"] ha-form', { style: "lines" });
    await click('[data-add="alerts"]');
    await click('[data-section="sun"] .remove');
    expect(seen.at(-1)).toEqual({
      ...BASE,
      sensors: { humidity: "sensor.h" },
      icons: "ha",
      sections: [
        { type: "readings", style: "strip" },
        { type: "now", style: "almanac" },
        { type: "forecast", style: "lines" },
        { type: "alerts", style: "pills" },
      ],
    });
    expect(seen).toHaveLength(6);
  });

  type Field = { name: string; required?: boolean; selector?: Record<string, Record<string, unknown>>; schema?: Field[] };
  type Form = HTMLElement & { schema: Field[]; data: Record<string, unknown> };

  /** Every field of every form, as "group.name". */
  function fields(root: ShadowRoot): Map<string, Field> {
    const found = new Map<string, Field>();
    const walk = (list: Field[], prefix: string) => {
      for (const field of list) {
        if (field.schema) walk(field.schema, `${prefix}${field.name}.`);
        else found.set(`${prefix}${field.name}`, field);
      }
    };
    root.querySelectorAll<Form>("ha-form").forEach((form) => walk(form.schema, ""));
    return found;
  }

  it("offers a field for every setting, with a picker for every sensor", async () => {
    const { root } = await open(BASE);
    const found = fields(root);
    const sensors = [...SENSOR_KEYS, ...ALERT_KEYS].map((key) => `sensors.${key}`);
    expect([...found.keys()].sort()).toEqual(
      [
        "entity",
        "name",
        ...sensors,
        "style",
        "icons",
        "forecast.primary",
        "forecast.rain_position",
        "forecast.daily_full_rain",
        "forecast.hourly_full_rain",
        "forecast.days",
        "forecast.hours",
        "forecast.visible_hours",
        "forecast.show_header",
        "forecast.show_icons",
        "stale_after",
      ].sort(),
    );
    for (const key of ["forecast.days", "forecast.hours", "forecast.visible_hours"])expect(found.get(key)!.selector).toHaveProperty("text");
    for (const key of ["forecast.show_header", "forecast.show_icons"]) {
      expect(found.get(key)!.selector).toHaveProperty("boolean");
    }
    for (const key of ["entity", ...sensors]) expect(found.get(key)!.selector).toHaveProperty("entity");
    for (const key of ["stale_after", "forecast.daily_full_rain", "forecast.hourly_full_rain"]) {
      // Text, not number: Home Assistant's number box rewrites a part-typed "0.05".
      expect(found.get(key)!.selector).toHaveProperty("text");
    }
    // A choice that always has a value must not offer a clear button.
    for (const key of ["style", "icons", "forecast.primary", "forecast.rain_position"]) {
      expect(found.get(key)!.required, key).toBe(true);
    }
    expect(root.querySelectorAll(".section ha-form")).toHaveLength(4);
    expect([...root.querySelectorAll<Form>(".section ha-form")].every((f) => f.schema[0].required)).toBe(true);
  });

  it("names the rain amounts in the weather entity's unit", async () => {
    const { root } = await open(BASE);
    expect(fields(root).get("forecast.hourly_full_rain")!.selector!.text.suffix).toBe("in");
    const options = root.querySelector("ha-form.options") as HTMLElement & { computeHelper: (f: { name: string }) => string };
    expect(options.computeHelper({ name: "daily_full_rain" })).toContain("1 in");
    expect(options.computeHelper({ name: "hourly_full_rain" })).toContain("0.25 in");
    expect(options.computeHelper({ name: "stale_after" })).toContain("30 min");
  });

  /** A box as the user sees it: what it shows, and what typing in it sends. */
  function box(opened: Awaited<ReturnType<typeof open>>, group: "forecast" | undefined, key: string) {
    const form = () => opened.root.querySelector<Form>("ha-form.options")!;
    const holder = () => (group ? (form().data[group] as Record<string, unknown>) : form().data);
    const shown = () => (holder()[key] as string | undefined) ?? "";
    const set = (value: string) =>
      opened.emit(
        "ha-form.options",
        group ? { ...form().data, [group]: { ...holder(), [key]: value } } : { ...form().data, [key]: value },
      );
    /** Each key adds to what the box shows then, even after Home Assistant redraws. */
    const type = async (keys: string) => {
      for (const character of keys) {
        await set(shown() + character);
        const last = opened.seen.at(-1);
        if (last) opened.editor.setConfig(last);
        opened.editor.hass = { ...opened.editor.hass! };
        await opened.editor.updateComplete;
      }
    };
    return { shown, set, type };
  }

  it.each([
    [undefined, "stale_after"],
    ["forecast", "daily_full_rain"],
    ["forecast", "hourly_full_rain"],
  ] as const)("lets %s %s be cleared and retyped, and never writes 0", async (group, key) => {
    const start = group ? { ...BASE, [group]: { [key]: 30 } } : { ...BASE, [key]: 30 };
    const opened = await open(start);
    const field = box(opened, group, key);
    const written = () => {
      const config = opened.seen.at(-1)!;
      return (group ? (config[group] as Record<string, unknown> | undefined) : config)?.[key];
    };

    await field.set("");
    expect(field.shown()).toBe("");
    await field.type("5");
    expect(written()).toBe(5);

    for (const text of ["0.05", "0,5", "10"]) {
      await field.set("");
      await field.type(text);
      expect(field.shown()).toBe(text);
      expect(written()).toBe(Number(text.replace(",", ".")));
    }

    // "1,440" may mean a thousand: it must not be saved as 1.44.
    for (const bad of ["0", "-3", "x", "1,440"]) {
      await field.set("");
      await field.type(bad);
      expect(field.shown()).toBe(bad);
      expect(written()).toBeUndefined();
      expect(() => normalizeConfig(opened.seen.at(-1))).not.toThrow();
      expect(opened.root.querySelector(".problem")!.textContent).toContain("number above 0");
    }
  });

  it.each(["days", "hours", "visible_hours"])("writes %s only as a whole number above 0", async (key) => {
    const opened = await open(BASE);
    const field = box(opened, "forecast", key);
    const written = () => (opened.seen.at(-1)!.forecast as Record<string, unknown> | undefined)?.[key];

    expect(field.shown()).toBe("");
    await field.type("12");
    expect(written()).toBe(12);

    for (const bad of ["0", "-3", "1.5", "x", "1,440"]) {
      await field.set("");
      await field.type(bad);
      expect(field.shown()).toBe(bad);
      expect(written()).toBeUndefined();
      expect(() => normalizeConfig(opened.seen.at(-1))).not.toThrow();
      expect(opened.root.querySelector(".problem")!.textContent).toContain("whole number above 0");
    }
    await field.set("");
    expect(opened.seen.at(-1)).toEqual(BASE);
    expect(opened.root.querySelector(".problem")).toBeNull();
  });

  it("writes a hidden part as false and drops it when shown again", async () => {
    const opened = await open(BASE);
    const data = () => opened.root.querySelector<Form>("ha-form.options")!.data.forecast as Record<string, unknown>;
    expect(data()).toMatchObject({ show_header: true, show_icons: true });
    for (const key of ["show_header", "show_icons"]) {
      await opened.emit("ha-form.options", { forecast: { ...data(), [key]: false } });
      expect(opened.seen.at(-1)).toEqual({ ...BASE, forecast: { [key]: false } });
      expect(data()[key]).toBe(false);
      await opened.emit("ha-form.options", { forecast: { ...data(), [key]: true } });
      expect(opened.seen.at(-1)).toEqual(BASE);
    }
  });

  it("names the default counts", async () => {
    const { root } = await open(BASE);
    const options = root.querySelector("ha-form.options") as HTMLElement & { computeHelper: (f: { name: string }) => string };
    expect(options.computeHelper({ name: "days" })).toContain("Leave empty for 7.");
    expect(options.computeHelper({ name: "hours" })).toContain("Leave empty for 24.");
    expect(options.computeHelper({ name: "visible_hours" })).toContain("Leave empty for 8.");
  });

  it("follows a value changed outside the form rather than old typing", async () => {
    const opened = await open(BASE);
    const field = box(opened, undefined, "stale_after");
    await field.type("45");
    opened.editor.setConfig({ ...BASE, stale_after: 7 });
    await opened.editor.updateComplete;
    expect(field.shown()).toBe("7");
  });

  it("keeps the forms' own events inside the editor", async () => {
    const { editor, emit } = await open(BASE);
    const escaped: Event[] = [];
    editor.addEventListener("value-changed", (e) => escaped.push(e));
    await emit("ha-form.main", { entity: "weather.home", name: "x", sensors: {} });
    await emit("ha-form.options", { icons: "line", forecast: {} });
    await emit('[data-section="now"] ha-form', { style: "instrument" });
    expect(escaped).toEqual([]);
  });

  it("refuses to open settings it could damage", () => {
    const editor = IsobarWeatherCard.getConfigElement() as IsobarWeatherCardEditor;
    for (const bad of [{ sections: [{ type: "moon" }] }, { sensors: ["sensor.a"] }, { forecast: "hourly" }]) {
      expect(() => editor.setConfig({ ...BASE, ...bad })).toThrow();
    }
  });

  it("shows what the card would say about the settings", async () => {
    const bad = await open({ type: "custom:isobar-weather-card" });
    expect(bad.root.querySelector(".problem")!.textContent).toContain("Set entity");
    const typo = await open({ ...BASE, stail_after: 4 });
    expect(typo.root.querySelector(".problem")!.textContent).toContain("stail_after");
    const fine = await open(BASE);
    expect(fine.root.querySelector(".problem")).toBeNull();
  });
});
