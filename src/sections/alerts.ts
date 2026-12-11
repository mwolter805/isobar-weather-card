/** Pills for lightning and for rain that has started. Nothing is drawn when neither is happening. */
import { html, nothing, type TemplateResult } from "lit";
import type { Target } from "../config";
import { formatAgo, formatRainAmount } from "../data/format";
import { glyph, type Glyph } from "../icons/glyphs";
import { S } from "../strings";
import type { SectionContext } from "./context";

interface Detail extends Target {
  text: string;
}

function pill(
  ctx: SectionContext,
  key: string,
  icon: Glyph,
  title: string,
  target: Target,
  details: Detail[],
): TemplateResult {
  return html`<div class="pill" data-key=${key}>
    <button class="f pill-main" @click=${() => ctx.tap(target)}>
      ${glyph(icon, 18)}<span class="pill-title">${title}</span>
    </button>
    ${details.length
      ? html`<span class="num muted pill-detail">
          ${details.map(
            (d, i) => html`${i ? html`<span class="sep">·</span>` : nothing}<button class="f part" @click=${() => ctx.tap(d)}>${d.text}</button>`,
          )}
        </span>`
      : nothing}
  </div>`;
}

export function renderAlerts(ctx: SectionContext): TemplateResult | typeof nothing {
  const { lightning, rain } = ctx.alerts;
  if (!lightning && !rain) return nothing;
  const pills: TemplateResult[] = [];
  if (lightning) {
    const { distance, strikes, last } = lightning;
    const title = distance
      ? S.lightningAway(`${Math.round(distance.value)} ${distance.unit}`.trim())
      : S.lightningNearby;
    const details: Detail[] = [];
    if (strikes) {
      details.push({ text: S.strikes(Math.round(strikes.value)), item: "lightning_strikes", entity: strikes.entity });
    }
    if (last) details.push({ text: formatAgo(last.age), item: "lightning_time", entity: last.entity });
    pills.push(pill(ctx, "lightning", "bolt", title, { item: "lightning", entity: lightning.entity }, details));
  }
  if (rain) {
    // Both halves of this pill show the rain rate.
    const target: Target = { item: "rain_rate", entity: rain.entity };
    pills.push(
      pill(ctx, "rain-started", "rain", S.rainStarted, target, [{ text: formatRainAmount(rain.rate, rain.unit), ...target }]),
    );
  }
  return html`<div class="pills">${pills}</div>`;
}
