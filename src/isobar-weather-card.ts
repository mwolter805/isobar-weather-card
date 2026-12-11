import { html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { normalizeConfig, SENSOR_KEYS, type CardConfig, type SectionConfig, type Target } from "./config";
import {
  buildDays,
  buildHours,
  forecastAge,
  FEATURE_DAILY,
  FEATURE_HOURLY,
  FEATURE_TWICE_DAILY,
} from "./data/forecast";
import { activeAlerts } from "./data/alerts";
import { timeContext } from "./data/format";
import { isReachable, isUsable, resolveReadings, stationStatus, type ReportCheck } from "./data/readings";
import { fetchLastReported } from "./data/reported";
import { fetchPressureTrend, type Trend } from "./data/trend";
import { EDITOR_TAG } from "./editor/editor";
import { stubConfig } from "./editor/model";
import { glyph } from "./icons/glyphs";
import { renderAlerts } from "./sections/alerts";
import type { ForecastView, SectionContext } from "./sections/context";
import { dailyPopupBody, hourlyOnCard, renderForecast } from "./sections/forecast";
import { forecastStyle, renderDailyPopup, renderHourly } from "./sections/hourly";
import { renderNow } from "./sections/now";
import { renderReadings } from "./sections/readings";
import { renderSun } from "./sections/sun";
import { S } from "./strings";
import { styles } from "./styles";
import type { ForecastEntry, ForecastMessage, HassEntity, HomeAssistant } from "./types";

const TAG = "isobar-weather-card";
const TICK = 30000;
const TREND_EVERY = 10 * 60000;
const ASK_AGAIN_AFTER = 10 * 60000;
const NARROW_BELOW = 421;

type ForecastType = "daily" | "hourly" | "twice_daily";

interface Feed {
  entries: ForecastEntry[];
  received: boolean;
  /** When the forecast was last seen to change; the first delivery does not count. */
  changedAt?: number;
  /** Set when the provider stops sending a forecast that had been received. */
  lostSince?: number;
  failed: boolean;
}

const emptyFeed = (): Feed => ({ entries: [], received: false, failed: false });

type Renderer = (ctx: SectionContext, style: string) => TemplateResult | typeof nothing;

const RENDERERS: Record<SectionConfig["type"], Renderer> = {
  now: renderNow,
  readings: renderReadings,
  sun: renderSun,
  forecast: renderForecast,
  alerts: renderAlerts,
};

export class IsobarWeatherCard extends LitElement {
  static override styles = styles;

  static override properties = {
    hass: { attribute: false },
    layout: { attribute: false },
    _config: { state: true },
    _daily: { state: true },
    _hourly: { state: true },
    _trend: { state: true },
    _report: { state: true },
    _wide: { state: true },
    _popup: { state: true },
    _now: { state: true },
  };

  declare hass?: HomeAssistant;
  /** Set by Home Assistant; "grid" in a sections view. */
  declare layout?: string;
  declare _config?: CardConfig;
  declare _daily: Feed;
  declare _hourly: Feed;
  declare _trend?: Trend;
  declare _report?: ReportCheck;
  private _asking = false;
  private _reportAt = 0;
  private _reportFailures = 0;
  declare _wide: boolean;
  declare _popup: boolean;
  declare _now: number;

  private _unsubscribe: (() => void)[] = [];
  private _subscriptionKey = "";
  private _generation = 0;
  private _lastWeather?: { entity: string; attributes: Record<string, unknown> };
  private _trendKey = "";
  private _trendAt = 0;
  private _timer?: number;
  private _resize?: ResizeObserver;

  constructor() {
    super();
    this._daily = emptyFeed();
    this._hourly = emptyFeed();
    this._wide = true;
    this._popup = false;
    this._now = Date.now();
  }

  static getConfigElement(): HTMLElement {
    return document.createElement(EDITOR_TAG);
  }

  /** What a newly added card starts with. */
  static getStubConfig(hass?: HomeAssistant): { entity?: string } {
    return stubConfig(hass);
  }

  setConfig(config: unknown): void {
    this._config = normalizeConfig(config);
  }

  getCardSize(): number {
    return 9;
  }

  getGridOptions() {
    // Without max_rows the Layout tab's height bar stops at 8, shorter than the full card.
    return { columns: 12, min_columns: 9, rows: "auto" as const, max_rows: 24 };
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._now = Date.now();
    this._timer = window.setInterval(() => (this._now = Date.now()), TICK);
    if (typeof ResizeObserver !== "undefined") {
      this._resize = new ResizeObserver(([entry]) => {
        const width = entry.contentRect.width;
        if (width > 0) this._wide = width >= NARROW_BELOW;
      });
      this._resize.observe(this);
    }
    // Subscriptions are dropped on disconnect and rebuilt by the next update.
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.clearInterval(this._timer);
    this._resize?.disconnect();
    this._dropSubscriptions();
    this._popup = false;
  }

  protected override willUpdate(): void {
    // Fill only a grid cell of set height. Elsewhere the card is as tall as its content,
    // and filling would shrink the scrolling lists to their smallest size.
    this.toggleAttribute("fill", this.layout === "grid" && this._config?.fixed_rows === true);
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has("hass") || changed.has("_config") || changed.has("_now") || !this._subscriptionKey) {
      this._syncSubscriptions(changed.has("_now"));
      this._syncTrend();
      this._syncReport();
    }
    const dialog = this.renderRoot.querySelector("dialog");
    if (dialog && this._popup && !dialog.open) dialog.showModal();
  }

  private _weather(): HassEntity | undefined {
    const id = this._config?.entity;
    return id ? this.hass?.states[id] : undefined;
  }

  private _forecastTypes(weather: HassEntity): ForecastType[] {
    const features = Number(weather.attributes.supported_features ?? 0);
    const types: ForecastType[] = [];
    if (features & FEATURE_DAILY) types.push("daily");
    else if (features & FEATURE_TWICE_DAILY) types.push("twice_daily");
    if (features & FEATURE_HOURLY) types.push("hourly");
    return types;
  }

  private _dropSubscriptions(): void {
    this._generation += 1;
    this._unsubscribe.forEach((stop) => stop());
    this._unsubscribe = [];
    this._subscriptionKey = "";
  }

  private _syncSubscriptions(tick: boolean): void {
    const weather = this._weather();
    if (!this.isConnected || !this.hass) return;
    // While the entity is unavailable it reports no features; keep what we already have.
    if (!weather || !isReachable(weather)) {
      // Only when re-pointed: resetting with nothing subscribed would loop the update cycle.
      if (this._subscriptionKey && !this._subscriptionKey.startsWith(`${this._config?.entity}|`)) {
        this._dropSubscriptions();
        this._daily = emptyFeed();
        this._hourly = emptyFeed();
      }
      return;
    }
    const types = this._forecastTypes(weather);
    const key = `${weather.entity_id}|${types.join(",")}`;
    const failed = this._daily.failed || this._hourly.failed;
    // A failed subscription is retried on the next tick, not on every state change.
    if (key === this._subscriptionKey && !(failed && tick)) return;
    const sameEntity = this._subscriptionKey.startsWith(`${weather.entity_id}|`);
    this._dropSubscriptions();
    this._subscriptionKey = key;
    if (!sameEntity) {
      this._daily = emptyFeed();
      this._hourly = emptyFeed();
    } else {
      this._daily = { ...this._daily, failed: false };
      this._hourly = { ...this._hourly, failed: false };
    }
    for (const type of types) void this._subscribe(weather.entity_id, type);
  }

  private async _subscribe(entityId: string, type: ForecastType): Promise<void> {
    const generation = this._generation;
    const slot = type === "hourly" ? "_hourly" : "_daily";
    try {
      const stop = await this.hass!.connection.subscribeMessage<ForecastMessage>(
        (message) => {
          if (generation !== this._generation) return;
          const previous = this[slot];
          const entries = message.forecast ?? [];
          const changed =
            previous.entries.length > 0 && JSON.stringify(previous.entries) !== JSON.stringify(entries);
          this[slot] = entries.length
            ? { entries, received: true, failed: false, changedAt: changed ? Date.now() : previous.changedAt }
            : {
                changedAt: previous.changedAt,
                entries: previous.entries,
                received: true,
                failed: false,
                lostSince: previous.entries.length ? (previous.lostSince ?? Date.now()) : undefined,
              };
        },
        { type: "weather/subscribe_forecast", entity_id: entityId, forecast_type: type },
      );
      // The card may have been removed or re-pointed while waiting.
      // Unsubscribing can reject if the connection already dropped it.
      const release = () => void Promise.resolve(stop()).catch(() => undefined);
      if (generation !== this._generation) release();
      else this._unsubscribe.push(release);
    } catch {
      // Shown to the user as "Forecast unavailable"; retried on the next tick.
      if (generation === this._generation) this[slot] = { ...this[slot], received: true, failed: true };
    }
  }

  private _syncTrend(): void {
    const config = this._config;
    if (!this.hass || !config || !this.isConnected) return;
    // History is read for a pressure sensor only; a weather entity has no pressure history of its own.
    const id = config.sensors.pressure;
    const entity = id ? this.hass.states[id] : undefined;
    if (!id || !entity || !isUsable(entity)) {
      if (this._trend !== undefined) this._trend = undefined;
      this._trendKey = "";
      return;
    }
    const now = Date.now();
    if (id === this._trendKey && now - this._trendAt < TREND_EVERY) return;
    if (id !== this._trendKey) this._trend = undefined;
    this._trendKey = id;
    this._trendAt = now;
    fetchPressureTrend(this.hass, id, String(entity.attributes.unit_of_measurement ?? ""), now).then(
      (trend) => {
        if (this._trendKey === id) this._trend = trend;
      },
      () => {
        // Keep the wording already shown and ask again on the next tick.
        if (this._trendKey === id) this._trendAt = now - TREND_EVERY + TICK;
      },
    );
  }

  private _forecastView(weather: HassEntity | undefined, now: number, time: SectionContext["time"]): ForecastView {
    if (!weather) return { kind: "none" };
    const down = !isReachable(weather);
    const downSince = down ? Date.parse(weather.last_changed) : undefined;
    const types = this._forecastTypes(weather);
    const daily = this._daily;

    if (daily.entries.length) {
      const age = forecastAge({
        entries: daily.entries,
        entityDownSince: downSince,
        lostSince: daily.lostSince,
        changedAt: daily.changedAt,
        now,
      });
      // Daily-forecast providers send is_daytime as null; only day/night halves set it.
      const twice = daily.entries.some((e) => typeof e.is_daytime === "boolean");
      const days = buildDays(daily.entries, this._hourly.entries, time, now, twice, this._config?.forecast.days);
      return { kind: "ok", days, ...age };
    }
    if (down) return { kind: "unavailable", since: downSince };
    if (!types.length) return { kind: "none" };
    if (types.length === 1 && types[0] === "hourly") return { kind: "hourly-only" };
    return daily.received ? { kind: "unavailable" } : { kind: "loading" };
  }

  private _context(hass: HomeAssistant, config: CardConfig): SectionContext {
    const now = Math.max(this._now, Date.now());
    const weather = this._weather();
    const time = timeContext(hass.locale, hass.config.time_zone);
    const hours = buildHours(this._hourly.entries, now, config.forecast.hours);
    if (weather && isReachable(weather)) this._lastWeather = { entity: weather.entity_id, attributes: weather.attributes };
    const remembered = this._lastWeather?.entity === weather?.entity_id ? this._lastWeather?.attributes : undefined;
    const readings = resolveReadings(hass, config, remembered);
    const station = stationStatus(hass, config, now, this._report);
    if (station.pressureQuiet && readings.pressure) readings.pressure = { ...readings.pressure, quiet: true };
    return {
      config,
      readings,
      station,
      alerts: activeAlerts(hass, config, readings, station, now),
      // Judged on the hourly feed alone: a stuck daily feed says nothing about the hours.
      hoursAge: forecastAge({
        entries: this._hourly.entries,
        entityDownSince: weather && !isReachable(weather) ? Date.parse(weather.last_changed) : undefined,
        lostSince: this._hourly.lostSince,
        changedAt: this._hourly.changedAt,
        now,
        hourly: true,
      }),
      weather,
      sun: hass.states["sun.sun"],
      time,
      now,
      wide: this._wide,
      forecast: this._forecastView(weather, now, time),
      hours,
      hasHourly: hours.length > 0,
      // An unavailable entity drops its attributes, but a held forecast still needs its unit.
      precipitationUnit: String(weather?.attributes.precipitation_unit ?? remembered?.precipitation_unit ?? ""),
      // A quiet station's history only says that nothing was heard, not that pressure held.
      trend: station.stale || station.pressureQuiet ? undefined : this._trend,
      moreInfo: (entityId) => this._moreInfo(entityId),
      // No item is drawn in the popup, so a tap action never has to close it first.
      tap: (target) => this._tap(target),
      openPopup: () => (this._popup = true),
    };
  }

  /** Whichever forecast is not on the card. */
  private _popupBody(ctx: SectionContext): TemplateResult {
    if (!hourlyOnCard(ctx)) return renderHourly(ctx, this._closePopup);
    const closing: SectionContext = {
      ...ctx,
      // The popup is modal, so it has to close before Home Assistant's dialog can show.
      moreInfo: (entityId) => {
        this._closePopup();
        ctx.moreInfo(entityId);
      },
    };
    return renderDailyPopup(dailyPopupBody(closing, forecastStyle(ctx)), this._closePopup);
  }

  /** Ask for live last_reported times while the station looks quiet, at most once a tick. */
  private _syncReport(): void {
    const hass = this.hass;
    const config = this._config;
    if (!hass || !config || !this.isConnected || this._asking) return;
    const now = Date.now();
    const gaveUp = this._report === "unsupported";
    if (now - this._reportAt < (gaveUp ? ASK_AGAIN_AFTER : TICK - 1000)) return;
    const known = typeof this._report === "object" ? this._report : undefined;
    const ids = stationStatus(hass, config, now, known).check;
    if (!ids) {
      // Values are moving again, so an old answer must not be reused later.
      if (known) this._report = undefined;
      return;
    }
    if (known && now - known.at < TICK - 1000 && ids.every((id) => known.times.has(id))) return;
    this._asking = true;
    fetchLastReported(hass, ids).then(
      (times) => {
        this._asking = false;
        this._reportFailures = 0;
        this._report = { at: now, times };
      },
      () => {
        this._asking = false;
        // Fall back after repeated failures, and ask again much later.
        this._reportAt = now;
        if (++this._reportFailures >= 3) this._report = "unsupported";
      },
    );
  }

  private _moreInfo(entityId: string): void {
    if (!entityId) return;
    this.dispatchEvent(
      new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }),
    );
  }

  private _tap({ item, entity }: Target): void {
    const tap = this._config?.actions[item];
    if (!tap) {
      this._moreInfo(entity);
      return;
    }
    // Home Assistant runs it. "toggle" reads only config.entity, so another entity goes there.
    this.dispatchEvent(
      new CustomEvent("hass-action", {
        detail: { config: { entity: tap.entity || entity, tap_action: tap }, action: "tap" },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _closePopup = (): void => {
    this.renderRoot.querySelector("dialog")?.close();
    this._popup = false;
  };

  override render() {
    const config = this._config;
    const hass = this.hass;
    if (!config || !hass) return nothing;
    const dark = `${hass.themes?.darkMode ? "dark" : ""} icons-${config.icons}`;

    if (config.entity && !hass.states[config.entity]) {
      return html`<ha-card>
        <div class="card ${dark}">
          <div class="section">
            <div class="error" role="alert">
              ${glyph("bolt", 22)}
              <span class="error-text">
                <span class="error-title">${S.notFound(config.entity)}</span>
                <span class="muted error-detail">${S.notFoundDetail}</span>
              </span>
            </div>
          </div>
        </div>
      </ha-card>`;
    }

    const ctx = this._context(hass, config);
    const sections = config.sections
      .map((section) => ({ section, body: RENDERERS[section.type](ctx, section.style) }))
      // A section with nothing to show is removed along with its divider.
      .filter((s) => s.body !== nothing);

    return html`<ha-card>
      <div class="card ${dark} ${this._wide ? "wide" : "narrow"}">
        ${config.unknown.length
          ? html`<div class="status config-note" role="status">
              <span class="dot"></span>${S.unknownSettings(config.unknown.join(", "))}
            </div>`
          : nothing}
        ${sections.map((s) => html`<div class="section" data-section=${s.section.type}>${s.body}</div>`)}
      </div>
      ${this._popup
        ? html`<dialog
            class="${dark} ${this._wide ? "wide" : "narrow"}"
            aria-label=${hourlyOnCard(ctx) ? S.dailyTitle : S.hourlyTitle}
            @close=${() => (this._popup = false)}
            @click=${(event: MouseEvent) => {
              // A click on the backdrop lands on the dialog element itself, outside its box.
              const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
              const outside =
                event.target === event.currentTarget &&
                (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
              if (outside) this._closePopup();
            }}
          >
            ${this._popupBody(ctx)}
          </dialog>`
        : nothing}
    </ha-card>`;
  }
}

/** Reading names accepted under `sensors`, exposed for tests and tooling. */
export const READINGS = SENSOR_KEYS;

if (!customElements.get(TAG)) {
  customElements.define(TAG, IsobarWeatherCard);
  const registry = window as unknown as { customCards?: Record<string, unknown>[] };
  registry.customCards ??= [];
  registry.customCards.push({
    type: TAG,
    name: "Isobar Weather Card",
    description: "A calm, themeable summary of current weather and the forecast.",
    preview: true,
  });
}
