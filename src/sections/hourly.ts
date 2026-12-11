/** The hourly forecast, one row per hour in the card's forecast style, and the forecast popup. */
import { html, nothing, svg, type TemplateResult } from "lit";
import { defaultFullRain, rainShares, showsRain } from "../data/forecast";
import { formatDegrees, formatHour, formatRainAmount, DASH } from "../data/format";
import { conditionIcon } from "../icons/weather";
import { CONDITIONS, S } from "../strings";
import type { SectionContext } from "./context";
import { note, oldNote } from "./since";
import { turned, type TurnedRow } from "./turned";

/** The chosen style of the forecast section, which the hours follow. */
export const forecastStyle = (ctx: SectionContext): string =>
  ctx.config.sections.find((s) => s.type === "forecast")?.style ?? "columns";

export function hourList(ctx: SectionContext, style: string, open: (entityId: string) => void): TemplateResult {
  const { hours, time, precipitationUnit } = ctx;
  const shares = rainShares(
    hours.map((h) => h.amount),
    ctx.config.forecast.hourly_full_rain ?? defaultFullRain(precipitationUnit, "hourly"),
  );
  const entity = ctx.weather?.entity_id ?? "";
  const temps = hours.map((h) => h.temperature).filter((t): t is number => t !== undefined);
  const rows: TurnedRow[] = hours.map((h, i) => {
    const rain = showsRain(h.chance, h.amount);
    // Night icons follow the hour shown, not the time now.
    const night = h.condition === "partlycloudy" && isDark(h.date, ctx);
    const when = formatHour(h.date, time);
    // With nothing expected the chance stands alone.
    const amount = rain && h.amount !== undefined && h.amount > 0 ? formatRainAmount(h.amount, precipitationUnit) : undefined;
    const chance = rain && h.chance !== undefined ? `${Math.round(h.chance)}%` : undefined;
    return {
      when,
      icon: ctx.config.forecast.show_icons ? conditionIcon(h.condition, 24, night) : undefined,
      high: h.temperature,
      rain,
      amount,
      chance,
      share: shares[i],
      label: [
        when,
        h.condition ? (CONDITIONS[h.condition] ?? h.condition) : "",
        h.temperature === undefined ? DASH : formatDegrees(h.temperature),
        amount,
        chance,
      ]
        .filter(Boolean)
        .join(", "),
    };
  });
  return turned(rows, {
    kind: "hourly",
    style,
    below: ctx.config.forecast.rain_position === "below",
    lowest: Math.min(...temps) - 2,
    highest: Math.max(...temps) + 1,
    open: () => open(entity),
  });
}

function popupHead(title: string, summary: string, close: () => void): TemplateResult {
  return html`<div class="pop-head">
    <span class="pop-titles">
      <span class="pop-title">${title}</span>
      ${summary ? html`<span class="muted pop-sub">${summary}</span>` : nothing}
    </span>
    <button class="f pop-close" aria-label=${S.close} @click=${close}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        ${svg`<line x1="6" y1="6" x2="18" y2="18"></line><line x1="18" y1="6" x2="6" y2="18"></line>`}
      </svg>
    </button>
  </div>`;
}

export function renderHourly(ctx: SectionContext, close: () => void): TemplateResult {
  const { hours, precipitationUnit } = ctx;
  const total = hours.reduce((sum, h) => sum + (h.amount ?? 0), 0);
  const summary = !hours.length
    ? S.hourlyEmpty
    : ctx.hoursAge.exhausted
      ? ""
      : total > 0
      ? S.hourlyTotal(formatRainAmount(total, precipitationUnit), hours.length)
      : S.hourlyNext(hours.length);

  const old = oldNote(ctx.hoursAge, ctx);
  return html`${popupHead(S.hourlyTitle, summary, close)}
    ${old ? note(old) : nothing}
    <div class="pop-rows hour-list ${ctx.hoursAge.old ? "faded" : ""}">
      ${hourList(ctx, forecastStyle(ctx), (entity) => {
        // The popup is modal, so it has to close before Home Assistant's dialog can show.
        close();
        ctx.moreInfo(entity);
      })}
    </div>`;
}

/** The popup holding the daily forecast, for cards that show the hours. */
export function renderDailyPopup(body: unknown, close: () => void): TemplateResult {
  return html`${popupHead(S.dailyTitle, "", close)}
    <div class="pop-rows pop-daily">${body}</div>`;
}

function isDark(date: Date, ctx: SectionContext): boolean {
  const rise = ctx.sun?.attributes.next_rising;
  const set = ctx.sun?.attributes.next_setting;
  if (typeof rise !== "string" || typeof set !== "string") return false;
  const day = 24 * 3600000;
  const sinceRise = (((date.getTime() - Date.parse(rise)) % day) + day) % day;
  const daylight = (((Date.parse(set) - Date.parse(rise)) % day) + day) % day;
  return sinceRise > daylight;
}
