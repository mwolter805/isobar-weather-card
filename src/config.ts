import { FORECAST_DAYS, FORECAST_HOURS } from "./data/forecast";

export const SENSOR_KEYS = [
  "temperature",
  "feels_like",
  "humidity",
  "dew_point",
  "wind_speed",
  "wind_gust",
  "wind_direction",
  "pressure",
  "rain_today",
  "rain_rate",
] as const;

export type SensorKey = (typeof SENSOR_KEYS)[number];

/**
 * Sensors only the alerts section reads. They are not station readings: they may
 * stay unchanged for days, so they play no part in judging whether a station is alive.
 */
export const ALERT_KEYS = ["lightning_distance", "lightning_strikes", "lightning_time"] as const;

export type AlertKey = (typeof ALERT_KEYS)[number];

/**
 * Everything on the card whose tap can be set. Forecast days and hours are not
 * items. `lightning` is the lightning pill's title, which also holds the distance.
 */
export const ACTION_ITEMS = [
  "temperature",
  "feels_like",
  "condition",
  "high",
  "low",
  "humidity",
  "dew_point",
  "wind_speed",
  "wind_direction",
  "wind_gust",
  "pressure",
  "rain_today",
  "rain_rate",
  "sun",
  "lightning",
  "lightning_strikes",
  "lightning_time",
] as const;

export type ActionItem = (typeof ACTION_ITEMS)[number];

/** The actions Home Assistant runs; "call-service" is its older name for "perform-action". */
export const ACTIONS = [
  "more-info",
  "toggle",
  "navigate",
  "url",
  "perform-action",
  "call-service",
  "assist",
  "none",
  "fire-dom-event",
] as const;

/** Kept as written, so that everything Home Assistant reads (data, target, confirmation) reaches it. */
export interface TapAction {
  action: (typeof ACTIONS)[number];
  entity?: string;
  [key: string]: unknown;
}

/** What a tap landed on: the item, and the entity it opens by default. */
export interface Target {
  item: ActionItem;
  entity: string;
}

export type SectionType = "now" | "readings" | "sun" | "forecast" | "alerts";

export interface SectionConfig {
  type: SectionType;
  style: string;
}

/** The styles of each section; the first of each is its default. */
export const SECTION_STYLES: Record<SectionType, readonly string[]> = {
  now: ["almanac", "instrument"],
  readings: ["strip", "list", "gauges"],
  sun: ["bar", "path"],
  forecast: ["columns", "lines", "rows"],
  alerts: ["pills"],
};

export const DEFAULT_SECTIONS: readonly SectionConfig[] = [
  { type: "now", style: "almanac" },
  { type: "readings", style: "strip" },
  { type: "sun", style: "bar" },
  { type: "forecast", style: "columns" },
];

export const FORECAST_PRIMARY = ["daily", "hourly"] as const;
export const RAIN_POSITIONS = ["behind", "below"] as const;
export const FULL_RAIN_KEYS = ["daily_full_rain", "hourly_full_rain"] as const;
/** How many days and hours to show; whole numbers. */
export const COUNT_KEYS = ["days", "hours", "visible_hours"] as const;
export const DEFAULT_COUNTS: Record<(typeof COUNT_KEYS)[number], number> = {
  days: FORECAST_DAYS,
  hours: FORECAST_HOURS,
  // The styles hold this default too; the card only passes on a number that was written.
  visible_hours: 8,
};
/** Parts of the forecast that can be hidden; all are shown unless set to false. */
export const SHOW_KEYS = ["show_header", "show_icons"] as const;
export const ICON_FAMILIES = ["flat", "line", "duotone", "ha"] as const;

export type IconFamily = (typeof ICON_FAMILIES)[number];

/** Minutes without a station report before its values are faded. */
export const DEFAULT_STALE_AFTER = 30;

export interface CardConfig {
  entity?: string;
  name?: string;
  sensors: Partial<Record<SensorKey | AlertKey, string>>;
  sections: SectionConfig[];
  forecast: {
    primary: (typeof FORECAST_PRIMARY)[number];
    rain_position: (typeof RAIN_POSITIONS)[number];
    /** Amounts that fill a rain band, in the forecast's precipitation unit. Unset: by unit. */
    daily_full_rain?: number;
    hourly_full_rain?: number;
    /** At most this many are shown; the provider may send fewer. */
    days: number;
    hours: number;
    /** Hour rows seen on the card before its list scrolls. Unset: the theme's height, or 8. */
    visible_hours?: number;
    show_header: boolean;
    show_icons: boolean;
  };
  icons: IconFamily;
  stale_after: number;
  /** Taps the user changed. An item not listed opens its entity's more-info dialog. */
  actions: Partial<Record<ActionItem, TapAction>>;
  /** A number of rows is set on Home Assistant's Layout tab, so the card's height is fixed. */
  fixed_rows: boolean;
  /** Top-level settings the card does not know, shown on the card so a misspelling is noticed. */
  unknown: string[];
}

const SETTINGS = ["type", "entity", "name", "sensors", "sections", "forecast", "icons", "stale_after", "actions"];
/** Keys Home Assistant or common add-ons put in any card's settings. */
const PLATFORM_SETTINGS = ["grid_options", "layout_options", "view_layout", "visibility", "column_span", "card_mod", "uix", "disabled", "hidden"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A misspelt setting would otherwise be ignored without a word. */
function onlyKeys(record: Record<string, unknown>, known: readonly string[], where: string): void {
  const unknown = Object.keys(record).find((key) => !known.includes(key));
  if (unknown !== undefined) throw new Error(`Unknown setting "${unknown}" under ${where}`);
}

/** The first allowed value is the default. */
function choice<T extends string>(value: unknown, allowed: readonly T[], option: string): T {
  if (value === undefined) return allowed[0];
  if ((allowed as readonly unknown[]).includes(value)) return value as T;
  throw new Error(`${option} must be one of: ${allowed.join(", ")}`);
}

function count(value: unknown, fallback: number, option: string): number {
  if (value === undefined || value === null) return fallback;
  const number = Number(value);
  if (typeof value === "boolean" || !Number.isInteger(number) || number <= 0) {
    throw new Error(`${option} must be a whole number above 0`);
  }
  return number;
}

/** On unless switched off. */
function shown(value: unknown, option: string): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value !== "boolean") throw new Error(`${option} must be true or false`);
  return value;
}

function tapActions(raw: unknown): CardConfig["actions"] {
  const result: CardConfig["actions"] = {};
  if (raw === undefined || raw === null) return result;
  if (!isRecord(raw)) throw new Error("actions must be a list of item: tap_action pairs");
  for (const [item, value] of Object.entries(raw)) {
    if (!(ACTION_ITEMS as readonly string[]).includes(item)) throw new Error(`Unknown item "${item}" under actions`);
    if (value === undefined || value === null) continue;
    if (!isRecord(value)) throw new Error(`actions.${item} must hold a tap_action`);
    onlyKeys(value, ["tap_action"], `actions.${item}`);
    const tap = value.tap_action;
    if (tap === undefined || tap === null) continue;
    if (!isRecord(tap) || !(ACTIONS as readonly unknown[]).includes(tap.action)) {
      throw new Error(`actions.${item}.tap_action.action must be one of: ${ACTIONS.join(", ")}`);
    }
    result[item as ActionItem] = tap as TapAction;
  }
  return result;
}

export function normalizeConfig(raw: unknown): CardConfig {
  if (!isRecord(raw)) throw new Error("Card configuration is missing");

  const sensors: CardConfig["sensors"] = {};
  if (raw.sensors !== undefined) {
    if (!isRecord(raw.sensors)) throw new Error("sensors must be a list of reading: entity pairs");
    const known: readonly string[] = [...SENSOR_KEYS, ...ALERT_KEYS];
    for (const [key, value] of Object.entries(raw.sensors)) {
      if (!known.includes(key)) throw new Error(`Unknown reading "${key}" under sensors`);
      if (value === undefined || value === null || value === "") continue;
      if (typeof value !== "string") throw new Error(`sensors.${key} must be an entity ID`);
      sensors[key as SensorKey | AlertKey] = value;
    }
  }

  const entity = typeof raw.entity === "string" && raw.entity !== "" ? raw.entity : undefined;
  if (entity !== undefined && !entity.startsWith("weather.")) {
    throw new Error("entity must be a weather entity (weather.…)");
  }
  if (entity === undefined && Object.keys(sensors).length === 0) {
    throw new Error("Set entity to a weather entity, or list at least one sensor");
  }

  let sections: SectionConfig[] = DEFAULT_SECTIONS.map((s) => ({ ...s }));
  if (raw.sections !== undefined) {
    if (!Array.isArray(raw.sections) || !raw.sections.length) {
      throw new Error("sections must be a list with at least one section");
    }
    sections = raw.sections.map((item: unknown) => {
      if (!isRecord(item) || typeof item.type !== "string" || !Object.hasOwn(SECTION_STYLES, item.type)) {
        throw new Error(`Each section needs a type: ${Object.keys(SECTION_STYLES).join(", ")}`);
      }
      const type = item.type as SectionType;
      onlyKeys(item, ["type", "style"], `section "${type}"`);
      return { type, style: choice(item.style, SECTION_STYLES[type], `Section "${type}" style`) };
    });
  }

  const forecast = raw.forecast ?? {};
  if (!isRecord(forecast)) throw new Error("forecast must hold settings such as primary or rain_position");
  onlyKeys(forecast, ["primary", "rain_position", ...FULL_RAIN_KEYS, ...COUNT_KEYS, ...SHOW_KEYS], "forecast");
  const fullRain: Partial<Record<(typeof FULL_RAIN_KEYS)[number], number>> = {};
  for (const key of FULL_RAIN_KEYS) {
    const value = forecast[key];
    if (value === undefined || value === null) continue;
    const amount = Number(value);
    if (typeof value === "boolean" || !Number.isFinite(amount) || amount <= 0) {
      throw new Error(`forecast.${key} must be a rain amount above 0`);
    }
    fullRain[key] = amount;
  }
  const staleAfter = raw.stale_after === undefined ? DEFAULT_STALE_AFTER :Number(raw.stale_after);
  if (typeof raw.stale_after === "boolean" || !Number.isFinite(staleAfter) || staleAfter <= 0) {
    throw new Error("stale_after must be a number of minutes above 0");
  }

  return {
    entity,
    name: typeof raw.name === "string" ? raw.name : undefined,
    sensors,
    sections,
    forecast: {
      primary: choice(forecast.primary, FORECAST_PRIMARY, "forecast.primary"),
      rain_position: choice(forecast.rain_position, RAIN_POSITIONS, "forecast.rain_position"),
      ...fullRain,
      days: count(forecast.days, DEFAULT_COUNTS.days, "forecast.days"),
      hours: count(forecast.hours, DEFAULT_COUNTS.hours, "forecast.hours"),
      ...(forecast.visible_hours === undefined || forecast.visible_hours === null
        ? {}
        : { visible_hours: count(forecast.visible_hours, DEFAULT_COUNTS.visible_hours, "forecast.visible_hours") }),
      show_header: shown(forecast.show_header, "forecast.show_header"),
      show_icons: shown(forecast.show_icons, "forecast.show_icons"),
    },
    icons: choice(raw.icons, ICON_FAMILIES, "icons"),
    stale_after: staleAfter,
    actions: tapActions(raw.actions),
    // Home Assistant's own setting, only read: "auto" and anything else leave the height to the content.
    // layout_options is the older form; Home Assistant ignores it once grid_options exists.
    fixed_rows:
      typeof (raw.grid_options !== undefined
        ? isRecord(raw.grid_options) ? raw.grid_options.rows : undefined
        : isRecord(raw.layout_options) ? raw.layout_options.grid_rows : undefined) === "number",
    // Reported rather than refused: an add-on's own key must never break the card.
    unknown: Object.keys(raw).filter((key) => !SETTINGS.includes(key) && !PLATFORM_SETTINGS.includes(key)),
  };
}
