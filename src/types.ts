/** The small part of Home Assistant's frontend interfaces this card uses. */

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
  last_changed: string;
  last_updated: string;
}

export interface HassLocale {
  language: string;
  time_format?: "language" | "system" | "12" | "24";
  time_zone?: "local" | "server";
}

export interface HomeAssistant {
  states: Record<string, HassEntity | undefined>;
  locale: HassLocale;
  config: { time_zone: string };
  themes?: { darkMode?: boolean };
  connection: {
    subscribeMessage<T>(
      callback: (message: T) => void,
      message: Record<string, unknown>,
    ): Promise<() => void | Promise<void>>;
  };
  callWS<T>(message: Record<string, unknown>): Promise<T>;
}

export interface ForecastEntry {
  datetime: string;
  condition?: string;
  temperature?: number | null;
  templow?: number | null;
  precipitation?: number | null;
  precipitation_probability?: number | null;
  is_daytime?: boolean | null;
}

export interface ForecastMessage {
  type: string;
  forecast: ForecastEntry[] | null;
}
