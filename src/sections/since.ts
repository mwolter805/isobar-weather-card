/** Wording for when a forecast stopped updating. */
import { html, type TemplateResult } from "lit";
import { dayKey, formatTime, formatWeekday } from "../data/format";
import type { ForecastAge } from "../data/forecast";
import { S } from "../strings";
import type { SectionContext } from "./context";

/** The time alone today, with the weekday before that. */
export function sinceText(since: number, ctx: SectionContext): string {
  const date = new Date(since);
  const time = formatTime(date, ctx.time);
  return dayKey(date, ctx.time) === dayKey(new Date(ctx.now), ctx.time) ? time : `${formatWeekday(date, ctx.time)} ${time}`;
}

/** "Forecast not updated since …", or undefined for a current forecast. */
export function oldNote(age: ForecastAge, ctx: SectionContext): string | undefined {
  if (!age.old) return undefined;
  if (age.since !== undefined) return S.forecastOld(sinceText(age.since, ctx));
  if (age.sinceDay !== undefined) return S.forecastOld(formatWeekday(new Date(age.sinceDay), ctx.time));
  return undefined;
}

export function note(text: string): TemplateResult {
  return html`<div class="status fc-note"><span class="dot"></span>${text}</div>`;
}
