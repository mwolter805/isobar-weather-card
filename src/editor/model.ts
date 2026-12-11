/**
 * How the editor reads and changes the card's settings. Only the setting the user
 * changed is touched, so everything else in the YAML survives as written.
 */
import {
  ACTIONS,
  ALERT_KEYS,
  COUNT_KEYS,
  DEFAULT_SECTIONS,
  FORECAST_PRIMARY,
  FULL_RAIN_KEYS,
  ICON_FAMILIES,
  RAIN_POSITIONS,
  SECTION_STYLES,
  SENSOR_KEYS,
  SHOW_KEYS,
  type ActionItem,
  type SectionType,
  type SensorKey,
} from "../config";
import { lightningTitleEntity } from "../data/alerts";
import { weatherCanSupply } from "../data/readings";
import type { HomeAssistant } from "../types";

export type RawConfig = Record<string, unknown>;

export interface RawSection {
  type: SectionType;
  style?: string;
  [key: string]: unknown;
}

export interface FormData {
  entity?: string;
  name?: string;
  sensors: Record<string, unknown>;
  forecast: Record<string, unknown>;
  icons: unknown;
  stale_after: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Refuses settings whose shape the form could damage. Home Assistant then keeps
 * the user in the YAML editor and shows the message.
 */
export function checkShape(raw: unknown): asserts raw is RawConfig {
  if (!isRecord(raw)) throw new Error("Card configuration is missing");
  for (const key of ["sensors", "forecast"]) {
    if (raw[key] !== undefined && raw[key] !== null && !isRecord(raw[key])) {
      throw new Error(`${key} must be a group of settings`);
    }
  }
  const actions = raw.actions;
  if (actions !== undefined && actions !== null) {
    const entry = (value: unknown) => value === null || isRecord(value);
    if (!isRecord(actions) || !Object.values(actions).every(entry)) {
      throw new Error("actions must be a group of items, each holding a tap_action");
    }
  }
  const sections = raw.sections;
  if (sections === undefined) return;
  const known = (item: unknown) =>
    isRecord(item) && typeof item.type === "string" && Object.hasOwn(SECTION_STYLES, item.type);
  if (!Array.isArray(sections) || !sections.every(known)) {
    throw new Error(`sections must be a list of: ${Object.keys(SECTION_STYLES).join(", ")}`);
  }
}

/**
 * The number a typed amount stands for, if it is one the card accepts. A comma works
 * as a point, except in "1,440", which could as well mean a thousand and is refused.
 */
export function parseAmount(value: unknown): number | undefined {
  if (typeof value !== "number" && typeof value !== "string") return undefined;
  const text = String(value).trim();
  if (/,\d{3}$/.test(text) && !/^0,/.test(text)) return undefined;
  const amount = Number(text.replace(",", "."));
  return amount > 0 && Number.isFinite(amount) ? amount : undefined;
}

/** The same for a count of days or hours, which must be whole. */
export function parseCount(value: unknown): number | undefined {
  const amount = parseAmount(value);
  return Number.isInteger(amount) ? amount : undefined;
}

const asText = (value: unknown): string | undefined =>
  value === undefined || value === null ? undefined : String(value);

/**
 * The settings as the form shows them. Choices show their default. Number settings
 * are text boxes showing only what is written, so typing is never rewritten.
 */
export function formData(raw: RawConfig): FormData {
  const forecast = isRecord(raw.forecast) ? raw.forecast : {};
  return {
    entity: raw.entity as string | undefined,
    name: raw.name as string | undefined,
    sensors: { ...(isRecord(raw.sensors) ? raw.sensors : {}) },
    forecast: {
      primary: FORECAST_PRIMARY[0],
      rain_position: RAIN_POSITIONS[0],
      ...forecast,
      ...Object.fromEntries([...FULL_RAIN_KEYS, ...COUNT_KEYS].map((key) => [key, asText(forecast[key])])),
      ...Object.fromEntries(SHOW_KEYS.map((key) => [key, forecast[key] ?? true])),
    },
    icons: raw.icons ?? ICON_FAMILIES[0],
    stale_after: asText(raw.stale_after),
  };
}

const isEmpty = (value: unknown) => value === undefined || value === null || value === "";

function put(target: Record<string, unknown>, key: string, value: unknown, fallback?: unknown): void {
  if (isEmpty(value) || value === fallback) delete target[key];
  else target[key] = value;
}

/** Applies what differs between the form before and after a change. */
export function applyForm(raw: RawConfig, next: Partial<FormData>): RawConfig {
  const before = formData(raw);
  const config: RawConfig = { ...raw };
  const top: [key: "entity" | "name" | "icons" | "stale_after", fallback?: unknown][] = [
    ["entity"],
    ["name"],
    ["icons", ICON_FAMILIES[0]],
    ["stale_after"],
  ];
  for (const [key, fallback] of top) {
    if (next[key] === before[key]) continue;
    // An amount the card would refuse is left out, so the default applies.
    put(config, key, key === "stale_after" ? parseAmount(next[key]) : next[key], fallback);
  }

  const group = (key: "sensors" | "forecast", keys: readonly string[], fallbacks: Record<string, unknown>) => {
    const values = next[key] ?? {};
    const amounts: readonly string[] = FULL_RAIN_KEYS;
    const counts: readonly string[] = COUNT_KEYS;
    const changed = keys.filter((k) => values[k] !== before[key][k]);
    if (!changed.length) return;
    const result = { ...(isRecord(raw[key]) ? raw[key] : {}) };
    for (const k of changed) {
      const parse = amounts.includes(k) ? parseAmount : counts.includes(k) ? parseCount : undefined;
      put(result, k, parse ? parse(values[k]) : values[k], fallbacks[k]);
    }
    if (Object.keys(result).length) config[key] = result;
    else delete config[key];
  };
  group("sensors", [...SENSOR_KEYS, ...ALERT_KEYS], {});
  group("forecast", ["primary", "rain_position", ...FULL_RAIN_KEYS, ...COUNT_KEYS, ...SHOW_KEYS], {
    primary: FORECAST_PRIMARY[0],
    rain_position: RAIN_POSITIONS[0],
    show_header: true,
    show_icons: true,
  });
  // The same object when nothing differs, so no change is reported.
  return JSON.stringify(config) === JSON.stringify(raw) ? raw : config;
}

export function sectionsOf(raw: RawConfig): RawSection[] {
  const list = (raw.sections as RawSection[] | undefined) ?? DEFAULT_SECTIONS;
  return list.map((section) => ({ ...section }));
}

export const styleOf = (section: RawSection): string => section.style ?? SECTION_STYLES[section.type][0];

/** The default list is left out of the settings. */
export function withSections(raw: RawConfig, sections: RawSection[]): RawConfig {
  const isDefault =
    sections.length === DEFAULT_SECTIONS.length &&
    sections.every(
      (s, i) =>
        s.type === DEFAULT_SECTIONS[i].type &&
        styleOf(s) === DEFAULT_SECTIONS[i].style &&
        Object.keys(s).every((key) => key === "type" || key === "style"),
    );
  const config: RawConfig = { ...raw };
  if (isDefault) delete config.sections;
  else config.sections = sections;
  return config;
}

export function moveSection(raw: RawConfig, index: number, by: -1 | 1): RawConfig {
  const sections = sectionsOf(raw);
  const to = index + by;
  if (to < 0 || to >= sections.length || !sections[index]) return raw;
  [sections[index], sections[to]] = [sections[to], sections[index]];
  return withSections(raw, sections);
}

/** The card needs at least one section, so the last one stays. */
export function removeSection(raw: RawConfig, index: number): RawConfig {
  const sections = sectionsOf(raw);
  if (sections.length < 2) return raw;
  sections.splice(index, 1);
  return withSections(raw, sections);
}

export function addSection(raw: RawConfig, type: SectionType): RawConfig {
  return withSections(raw, [...sectionsOf(raw), { type, style: SECTION_STYLES[type][0] }]);
}

export function setStyle(raw: RawConfig, index: number, style: string): RawConfig {
  const sections = sectionsOf(raw);
  if (!sections[index] || !style || styleOf(sections[index]) === style) return raw;
  sections[index] = { ...sections[index], style };
  return withSections(raw, sections);
}

/** What an item opens when no action is set, as the card would choose it. */
export type DefaultTarget =
  | { kind: "sensor" | "weather" | "weather-fallback"; entity: string }
  | { kind: "nothing" };

export function defaultTarget(raw: RawConfig, item: ActionItem): DefaultTarget {
  const sensors = isRecord(raw.sensors) ? raw.sensors : {};
  const sensor = (key: string) => (typeof sensors[key] === "string" && sensors[key] ? sensors[key] : undefined);
  const weather = typeof raw.entity === "string" && raw.entity ? raw.entity : undefined;
  const nothing: DefaultTarget = { kind: "nothing" };
  const from = (entity: string | undefined, kind: "sensor" | "weather" | "weather-fallback" = "sensor"): DefaultTarget =>
    entity ? { kind, entity } : nothing;

  switch (item) {
    case "condition":
    case "high":
    case "low":
      return from(weather, "weather");
    case "sun":
      return { kind: "sensor", entity: "sun.sun" };
    case "lightning":
      return from(lightningTitleEntity(sensor("lightning_distance"), sensor("lightning_time"), sensor("lightning_strikes")));
    case "lightning_strikes":
    case "lightning_time":
      return from(sensor(item));
    default: {
      const own = sensor(item);
      if (own) return from(own);
      return weatherCanSupply(item satisfies SensorKey) ? from(weather, "weather-fallback") : nothing;
    }
  }
}

const entryOf = (raw: RawConfig, item: ActionItem): Record<string, unknown> => {
  const entry = isRecord(raw.actions) ? raw.actions[item] : undefined;
  return isRecord(entry) ? entry : {};
};

export const tapOf = (raw: RawConfig, item: ActionItem): unknown => entryOf(raw, item).tap_action ?? undefined;

/** Whether the form can show a tap action without losing any of it. fire-dom-event is YAML only. */
export function formCanShow(tap: unknown): tap is Record<string, unknown> | undefined {
  if (tap === undefined) return true;
  return isRecord(tap) && tap.action !== "fire-dom-event" && (ACTIONS as readonly unknown[]).includes(tap.action);
}

/** The actions for which the form offers another entity. */
export const takesEntity = (tap: unknown): boolean =>
  isRecord(tap) && (tap.action === "more-info" || tap.action === "toggle");

/**
 * Applies the form for one item: the action from Home Assistant's selector, and the
 * entity picker beside it. No action means the default, so the item is removed.
 */
export function setTap(raw: RawConfig, item: ActionItem, value: { tap_action?: unknown; entity?: unknown }): RawConfig {
  const before = tapOf(raw, item);
  const tap = isRecord(value.tap_action) && value.tap_action.action ? { ...value.tap_action } : undefined;
  // The picker is only on screen for these actions, so only then does it speak for the entity.
  // The selector drops the entity when the action changes; the picker's value carries it over.
  if (tap && takesEntity(tap) && takesEntity(before)) {
    if (isEmpty(value.entity)) delete tap.entity;
    else tap.entity = value.entity;
  }
  if (JSON.stringify(tap) === JSON.stringify(before)) return raw;

  const config: RawConfig = { ...raw };
  const actions: Record<string, unknown> = { ...(isRecord(raw.actions) ? raw.actions : {}) };
  const entry = { ...entryOf(raw, item) };
  if (tap) entry.tap_action = tap;
  else delete entry.tap_action;
  if (Object.keys(entry).length) actions[item] = entry;
  else delete actions[item];
  if (Object.keys(actions).length) config.actions = actions;
  else delete config.actions;
  return config;
}

/** The first weather entity, passing over unavailable ones when another works. */
export function stubConfig(hass: HomeAssistant | undefined): { entity?: string } {
  const weather = Object.keys(hass?.states ?? {}).filter((id) => id.startsWith("weather."));
  const entity = weather.find((id) => hass!.states[id]?.state !== "unavailable") ?? weather[0];
  return entity ? { entity } : {};
}
