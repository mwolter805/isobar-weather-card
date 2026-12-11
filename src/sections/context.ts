/** What every section needs in order to draw itself. */
import type { CardConfig, Target } from "../config";
import type { Alerts } from "../data/alerts";
import type { Day, ForecastAge, Hour } from "../data/forecast";
import type { TimeContext } from "../data/format";
import type { Readings, StationStatus } from "../data/readings";
import type { Trend } from "../data/trend";
import type { HassEntity } from "../types";

export type ForecastView =
  /** No weather entity, or it offers no forecast at all: the section is removed. */
  | { kind: "none" }
  | { kind: "loading" }
  | { kind: "unavailable"; since?: number }
  | { kind: "hourly-only" }
  | { kind: "ok"; days: Day[]; old: boolean; since?: number; sinceDay?: number };

export interface SectionContext {
  config: CardConfig;
  readings: Readings;
  station: StationStatus;
  weather?: HassEntity;
  sun?: HassEntity;
  time: TimeContext;
  now: number;
  wide: boolean;
  forecast: ForecastView;
  hours: Hour[];
  hasHourly: boolean;
  /** Set when the held hourly forecast is no longer being updated. */
  hoursAge: ForecastAge;
  precipitationUnit: string;
  trend?: Trend;
  alerts: Alerts;
  /** Forecast days, hours and messages, whose tap is fixed. */
  moreInfo: (entityId: string) => void;
  /** Runs the configured tap of an item, or opens its entity. */
  tap: (target: Target) => void;
  /** Opens the popup with whichever forecast is not on the card. */
  openPopup: () => void;
}

export const isNight = (ctx: SectionContext): boolean => ctx.sun?.state === "below_horizon";
