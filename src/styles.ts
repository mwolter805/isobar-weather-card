/**
 * Colours, fonts, type sizes and weights, gaps, visible padding, thicknesses,
 * radii and shadows are --isobar-* custom properties with a default behind them
 * (a Home Assistant theme variable where one fits). Left fixed are layout
 * mechanics: the padding and negative margin pairs that enlarge click areas,
 * offsets that line rows up, and grid column widths. The private --_ names let
 * an override set anywhere above the card win over the default.
 */
import { css } from "lit";

export const styles = css`
  :host {
    display: block;
  }
  ha-card {
    display: block;
    overflow: hidden;
    background: var(--isobar-background, var(--ha-card-background, var(--card-background-color, #1c1c1c)));
    border-radius: var(--isobar-radius, var(--ha-card-border-radius, 12px));
  }
  .card,
  dialog {
    --_bg: var(--isobar-background, var(--ha-card-background, var(--card-background-color, #1c1c1c)));
    --_text: var(--isobar-text, var(--primary-text-color, #e1e1e1));
    --_text2: var(--isobar-text-secondary, var(--secondary-text-color, #9b9b9b));
    --_divider: var(--isobar-divider, var(--divider-color, rgba(127, 127, 127, 0.2)));
    --_accent: var(--isobar-accent, var(--primary-color, #03a9f4));
    --_warm: var(--isobar-warm, var(--warning-color, #ffa600));
    --_cool: var(--isobar-cool, var(--info-color, #4fb3f0));
    --_surface: var(--isobar-surface, var(--secondary-background-color, rgba(127, 127, 127, 0.1)));
    /* Some themes make --divider-color fully transparent, which would hide the empty
       part of every bar, so a faint layer of the text colour sits underneath it. */
    --_track: var(
      --isobar-track,
      linear-gradient(var(--divider-color, transparent), var(--divider-color, transparent)),
      color-mix(in srgb, var(--primary-text-color, #888) 8%, transparent)
    );
    --_icon-sun: var(--isobar-icon-sun, #ffb21e);
    --_icon-cloud: var(--isobar-icon-cloud, #dfe4ea);
    --_icon-rain: var(--isobar-icon-rain, #3d8fe0);
    --_icon-bolt: var(--isobar-icon-bolt, #ffc21a);
    --_rain: var(--isobar-rain, var(--_cool));
    --_warning: var(--isobar-warning, var(--warning-color, var(--_warm)));
    --_stale: var(--isobar-stale-opacity, 0.45);
    color: var(--_text);
    font-family: var(--isobar-font, var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, Noto, sans-serif)));
    line-height: var(--isobar-line-height, normal);
  }
  .dark {
    --_icon-cloud: var(--isobar-icon-cloud, #c3cad4);
  }
  /* a pale cloud disappears into a light card */
  .icons-flat:not(.dark) {
    --_icon-cloud: var(--isobar-icon-cloud, #9aa7b8);
  }
  /* Line and HA style draw in one colour. */
  .icons-line,
  .icons-ha {
    --_icon: var(--isobar-icon-color, var(--_text));
    --_icon-sun: var(--isobar-icon-sun, var(--_icon));
    --_icon-cloud: var(--isobar-icon-cloud, var(--_icon));
    --_icon-rain: var(--isobar-icon-rain, var(--_icon));
    --_icon-bolt: var(--isobar-icon-bolt, var(--_icon));
  }
  .icons-duotone {
    --_icon-sun: var(--isobar-icon-sun, #ffd36b);
    --_icon-bolt: var(--isobar-icon-bolt, #ffd23f);
  }
  .section {
    padding: var(--isobar-section-padding, 18px 20px);
  }
  .section + .section {
    border-top: var(--isobar-divider-width, 1px) solid var(--_divider);
  }
  .f {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    border-radius: var(--isobar-button-radius, 10px);
    transition: background 0.15s;
    -webkit-tap-highlight-color: transparent;
  }
  .f:hover {
    background: var(--isobar-hover, color-mix(in srgb, var(--_text) 6%, transparent));
  }
  .f:focus-visible {
    outline: var(--isobar-focus-width, 2px) solid var(--_accent);
    outline-offset: 2px;
  }
  .num {
    font-variant-numeric: tabular-nums;
  }
  .muted {
    color: var(--_text2);
  }
  .faded {
    opacity: var(--_stale);
  }

  /* icons */
  .icon {
    flex: none;
    display: block;
  }
  .i-sun { fill: var(--_icon-sun); }
  .i-ray { stroke: var(--_icon-sun); stroke-width: var(--isobar-icon-stroke-width, 2); stroke-linecap: round; }
  .i-moon { fill: var(--isobar-icon-moon, #aab8ff); }
  .i-cloud { fill: var(--_icon-cloud); }
  .i-bolt { fill: var(--_icon-bolt); }
  .i-drop { stroke: var(--_icon-rain); stroke-width: var(--isobar-icon-stroke-width, 2); stroke-linecap: round; }
  .i-snow { fill: var(--isobar-icon-snow, #7cc4ff); }
  .i-haze { stroke: var(--_icon-cloud); stroke-width: var(--isobar-icon-stroke-width, 2); stroke-linecap: round; }
  .i-mark { fill: var(--_bg); }

  /* line family: outlines; the cloud is filled with the background so it hides the sun behind it */
  .icons-line .icon :is(.i-sun, .i-moon, .i-bolt) {
    fill: none;
    stroke: var(--_icon-sun);
    stroke-width: var(--isobar-icon-line-width, 1.6);
    stroke-linejoin: round;
  }
  .icons-line .icon .i-bolt { stroke: var(--_icon-bolt); }
  .icons-line .icon .i-moon { stroke: var(--isobar-icon-moon, var(--_icon)); }
  .icons-line .icon .i-cloud {
    fill: var(--_bg);
    stroke: var(--_icon-cloud);
    stroke-width: var(--isobar-icon-line-width, 1.6);
    stroke-linejoin: round;
  }
  .icons-line .icon :is(.i-ray, .i-drop, .i-haze) { stroke-width: var(--isobar-icon-line-width, 1.6); }
  .icons-line .icon .i-snow { fill: var(--isobar-icon-snow, var(--_icon)); }
  .icons-line .icon .i-mark { fill: var(--_icon); }
  /* HA style: solid single colour, with a background outline between overlapping shapes */
  .icons-ha .icon .i-moon { fill: var(--isobar-icon-moon, var(--_icon)); }
  .icons-ha .icon .i-sun { stroke: none; }
  .icons-ha .icon :is(.i-cloud, .i-bolt) {
    stroke: var(--_bg);
    stroke-width: var(--isobar-icon-stroke-width, 2);
    stroke-linejoin: round;
  }
  .icons-ha .icon .i-bolt { stroke-width: var(--isobar-icon-line-width, 1.2); }
  /* a bigger bolt hanging clear of a higher cloud, so it still reads at forecast size */
  /* the gap is drawn under the fill, so it no longer eats into the bolt */
  .icons-ha .icon polygon.i-bolt { paint-order: stroke; transform: translateY(-1.2px) scale(1.25); transform-origin: 12.4px 13px; }
  .icons-ha .icon .i-cloud.over-bolt { transform: translate(0, -5.5px); }
  .icons-ha .icon .i-snow { fill: var(--isobar-icon-snow, var(--_icon)); }
  /* duotone: a light fill inside a darker outline */
  .icons-duotone .icon :is(.i-sun, .i-moon, .i-cloud, .i-bolt) {
    stroke-width: var(--isobar-icon-line-width, 1.5);
    stroke-linejoin: round;
  }
  .icons-duotone .icon .i-sun { stroke: var(--isobar-icon-sun-line, #e39a00); }
  .icons-duotone .icon .i-ray { stroke: var(--isobar-icon-sun-line, #e39a00); stroke-width: var(--isobar-icon-line-width, 1.5); }
  .icons-duotone .icon .i-moon { fill: var(--isobar-icon-moon, #c9d2ff); stroke: var(--isobar-icon-moon-line, #7f8fe0); }
  .icons-duotone .icon .i-cloud { stroke: var(--isobar-icon-cloud-line, #8d96a3); }
  .icons-duotone .icon .i-bolt { stroke: var(--isobar-icon-bolt-line, #d79b00); }
  .icons-duotone .icon .i-drop { stroke-width: var(--isobar-icon-line-width, 1.5); }

  /* section icons in the same four families; flat colour is the base .g-fill rule */
  .icons-line .glyph .g-fill {
    fill: none;
    stroke: var(--_accent);
    stroke-width: var(--isobar-icon-line-width, 1.8);
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .icons-line .glyph .g-needle { stroke: var(--_accent); }
  .icons-duotone .glyph .g-fill {
    stroke: var(--_accent);
    stroke-width: var(--isobar-icon-line-width, 1.6);
    fill-opacity: var(--isobar-reading-icon-opacity, 0.28);
    stroke-linejoin: round;
  }
  .icons-duotone .glyph .g-needle { stroke: var(--_accent); }
  .icons-ha .glyph .g-fill { fill-opacity: var(--isobar-reading-icon-opacity, 1); }
  .trend {
    flex: none;
    fill: none;
    stroke: var(--_text2);
    stroke-width: var(--isobar-icon-stroke-width, 2);
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .glyph {
    flex: none;
    display: block;
    width: var(--isobar-reading-icon-size, 18px);
    height: var(--isobar-reading-icon-size, 18px);
  }
  .g-fill { fill: var(--_accent); fill-opacity: var(--isobar-reading-icon-opacity, 0.9); }
  .g-needle { stroke: var(--_bg); stroke-width: 1.8; stroke-linecap: round; }

  /* status line and warning dot */
  .status {
    display: flex;
    align-items: center;
    gap: var(--isobar-status-gap, 6px);
    font-size: var(--isobar-status-size, 12px);
    color: var(--_warning);
  }
  .dot {
    flex: none;
    width: var(--isobar-dot-size, 7px);
    height: var(--isobar-dot-size, 7px);
    border-radius: 50%;
    background: var(--_warning);
  }

  /* header */
  .now {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: var(--isobar-header-gap, 12px);
  }
  .now-temp {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--isobar-header-row-gap, 6px);
    padding: 4px 8px;
    margin: -4px -8px;
    min-width: 0;
  }
  .place {
    font-size: var(--isobar-location-size, 12px);
    font-weight: var(--isobar-location-weight, 400);
    letter-spacing: var(--isobar-location-spacing, 0.12em);
    text-transform: uppercase;
    color: var(--_text2);
  }
  .big {
    font-size: var(--isobar-temperature-size, 80px);
    font-weight: var(--isobar-temperature-weight, 300);
    line-height: var(--isobar-temperature-line-height, 0.95);
    letter-spacing: var(--isobar-temperature-spacing, -0.03em);
  }
  .narrow .big {
    font-size: var(--isobar-temperature-size, 64px);
  }
  .now-side {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--isobar-header-row-gap, 6px);
    text-align: right;
    /* keeps feels / H / L on one line; a long status line on the left wraps instead */
    flex-shrink: 0;
    max-width: 70%;
  }
  .condition {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--isobar-header-row-gap, 6px);
    padding: 2px 6px;
    margin: -2px -6px;
  }
  .condition .icon {
    width: var(--isobar-condition-icon-size, 44px);
    height: var(--isobar-condition-icon-size, 44px);
  }
  .narrow .condition .icon {
    width: var(--isobar-condition-icon-size, 38px);
    height: var(--isobar-condition-icon-size, 38px);
  }
  .condition-text {
    font-size: var(--isobar-condition-size, 17px);
    font-weight: var(--isobar-condition-weight, 500);
  }
  .line {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    column-gap: var(--isobar-line-gap, 4px);
    font-size: var(--isobar-summary-size, 14px);
    color: var(--_text2);
  }
  .part {
    border-radius: var(--isobar-part-radius, 4px);
    white-space: nowrap;
  }

  /* instrument header */
  .instrument {
    display: flex;
    align-items: center;
    gap: var(--isobar-instrument-gap, 20px);
  }
  .narrow .instrument {
    gap: var(--isobar-instrument-gap, 14px);
  }
  .compass {
    position: relative;
    flex: none;
  }
  .compass-ring {
    display: block;
    border-radius: 50%;
  }
  .compass-face {
    display: block;
    width: var(--isobar-compass-size, 160px);
    height: var(--isobar-compass-size, 160px);
  }
  .narrow .compass-face {
    width: var(--isobar-compass-size, 124px);
    height: var(--isobar-compass-size, 124px);
  }
  .c-major { stroke: var(--_text2); stroke-width: var(--isobar-compass-major-width, 2); }
  .c-minor { stroke: var(--isobar-compass-tick, color-mix(in srgb, var(--_text) 20%, transparent)); stroke-width: var(--isobar-compass-minor-width, 1.2); }
  .c-letter { fill: var(--_text2); font-size: var(--isobar-compass-letter-size, 12px); font-weight: var(--isobar-compass-letter-weight, 600); }
  .c-pointer { fill: var(--_accent); }
  .compass-centre {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -40%);
    display: flex;
    flex-direction: column;
    align-items: center;
    white-space: nowrap;
  }
  .compass-speed {
    font-size: var(--isobar-compass-speed-size, 34px);
    font-weight: var(--isobar-compass-speed-weight, 600);
    line-height: var(--isobar-compass-line-height, 1.1);
  }
  .narrow .compass-speed {
    font-size: var(--isobar-compass-speed-size, 28px);
  }
  .compass-sub {
    display: flex;
    column-gap: var(--isobar-label-gap, 3px);
    font-size: var(--isobar-compass-label-size, 12px);
    color: var(--_text2);
  }
  .narrow .compass-sub {
    font-size: var(--isobar-compass-label-size, 11px);
  }
  .inst-side {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--isobar-header-row-gap, 6px);
  }
  .inst-side .line {
    justify-content: flex-start;
  }
  .inst-condition {
    display: flex;
    align-items: center;
    gap: var(--isobar-instrument-condition-gap, 8px);
    padding: 2px 6px;
    margin: -2px -6px;
  }
  .inst-condition .icon {
    width: var(--isobar-instrument-icon-size, 24px);
    height: var(--isobar-instrument-icon-size, 24px);
  }
  .inst-condition-text {
    font-size: var(--isobar-condition-size, 15px);
  }
  .inst-temp {
    padding: 2px 6px;
    margin: -2px -6px;
  }
  .inst-big {
    font-size: var(--isobar-temperature-size, 72px);
    font-weight: var(--isobar-temperature-weight, 600);
    line-height: var(--isobar-temperature-line-height, 1);
    letter-spacing: var(--isobar-temperature-spacing, -0.03em);
  }
  .narrow .inst-big {
    font-size: var(--isobar-temperature-size, 56px);
  }
  .hl {
    display: flex;
    flex-wrap: wrap;
    gap: var(--isobar-hl-gap, 14px);
    font-size: var(--isobar-hl-size, 15px);
    font-weight: var(--isobar-hl-weight, 600);
  }
  .hl .part {
    display: flex;
    align-items: center;
    gap: var(--isobar-status-gap, 6px);
  }
  .hl-dot {
    width: var(--isobar-hl-dot-size, 8px);
    height: var(--isobar-hl-dot-size, 8px);
    border-radius: 50%;
    background: var(--_warm);
  }
  .hl-dot.low {
    background: var(--_cool);
  }

  /* readings list */
  .list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--isobar-list-gap, 4px);
    margin: -6px -12px;
  }
  .row {
    display: flex;
    gap: var(--isobar-list-icon-gap, 12px);
    align-items: center;
    padding: var(--isobar-list-padding, 10px 12px);
    min-width: 0;
  }
  .row-icon .glyph {
    width: var(--isobar-list-icon-size, 22px);
    height: var(--isobar-list-icon-size, 22px);
  }
  .row-text {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--isobar-list-row-gap, 2px);
    min-width: 0;
  }
  .row .cell-main {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--isobar-list-row-gap, 2px);
    width: auto;
    padding: 0;
  }
  .row-name {
    font-size: var(--isobar-label-size, 12px);
    color: var(--_text2);
  }
  .row-value {
    font-size: var(--isobar-reading-size, 19px);
    font-weight: var(--isobar-reading-weight, 500);
  }
  .narrow .row-value {
    font-size: var(--isobar-reading-size, 17px);
  }
  .row-detail,
  .gauge-detail {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: var(--isobar-label-gap, 4px);
    font-size: var(--isobar-detail-size, 12px);
    color: var(--_text2);
  }
  .row-detail .part.wrap {
    text-align: left;
  }

  /* gauges */
  .gauges {
    display: grid;
    gap: var(--isobar-gauge-gap, 4px);
    margin: -6px -4px;
  }
  .gauge {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 0;
    text-align: center;
  }
  .gauge .cell-main {
    padding: var(--isobar-reading-padding, 8px 2px 2px);
  }
  .gauge-name {
    font-size: var(--isobar-label-size, 12px);
    color: var(--_text2);
  }
  .gauge-detail {
    justify-content: center;
    padding-bottom: var(--isobar-label-padding, 8px);
  }
  .dial {
    display: block;
    flex: none;
    width: var(--isobar-gauge-dial-size, 64px);
    height: var(--isobar-gauge-dial-size, 64px);
  }
  .narrow .dial {
    width: var(--isobar-gauge-dial-size, 54px);
    height: var(--isobar-gauge-dial-size, 54px);
  }
  .g-track { fill: none; stroke: var(--isobar-gauge-track, color-mix(in srgb, var(--_text) 10%, transparent)); stroke-width: var(--isobar-gauge-thickness, 6); stroke-linecap: round; }
  .g-tube { fill: none; stroke: var(--isobar-gauge-track, color-mix(in srgb, var(--_text) 10%, transparent)); stroke-width: var(--isobar-gauge-tube-width, 4); }
  .g-value { fill: none; stroke: var(--_accent); stroke-width: var(--isobar-gauge-thickness, 6); stroke-linecap: round; }
  .g-pointer { fill: var(--_accent); }
  .g-needle-before, .g-needle-now { stroke: var(--_text); stroke-width: var(--isobar-gauge-needle-width, 2.4); stroke-linecap: round; }
  .g-needle-before { stroke: var(--_text2); opacity: var(--isobar-gauge-before-opacity, 0.45); }
  .g-hub { fill: var(--_text); }
  .g-text { fill: var(--_text); font-size: var(--isobar-gauge-size, 14px); font-weight: var(--isobar-gauge-weight, 600); }
  .g-text.small { font-size: var(--isobar-gauge-size, 12px); }
  .compact .g-text { font-size: var(--isobar-gauge-size, 12px); }
  .compact .g-text.small { font-size: var(--isobar-gauge-size, 11px); }

  /* alerts */
  .pills {
    display: flex;
    flex-direction: column;
    gap: var(--isobar-pill-gap, 8px);
  }
  .pill {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--isobar-pill-row-gap, 4px 10px);
    padding: var(--isobar-pill-padding, 10px 12px);
    border-radius: var(--isobar-button-radius, 10px);
    background: var(--_surface);
  }
  .pill-main {
    display: flex;
    align-items: center;
    gap: var(--isobar-pill-icon-gap, 10px);
  }
  .pill .g-fill { fill: var(--_warm); stroke: none; }
  .icons-line .pill .g-fill { fill: none; stroke: var(--_warm); }
  .icons-duotone .pill .g-fill { fill: var(--_warm); stroke: var(--_warm); }
  .pill-title {
    font-size: var(--isobar-pill-size, 14px);
    font-weight: var(--isobar-pill-weight, 500);
  }
  .pill-detail {
    display: flex;
    column-gap: var(--isobar-label-gap, 4px);
    margin-left: auto;
    font-size: var(--isobar-pill-detail-size, 13px);
  }

  /* strip */
  .strip {
    display: flex;
    margin: -6px -8px;
  }
  .rule {
    width: var(--isobar-divider-width, 1px);
    background: var(--_divider);
    margin: var(--isobar-divider-inset, 10px 0);
  }
  .cell {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--isobar-reading-gap, 4px);
    padding: 0 2px;
    min-width: 0;
  }
  .cell-main {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--isobar-reading-gap, 4px);
    padding: var(--isobar-reading-padding, 8px 4px 2px);
    width: 100%;
  }
  .cell-value {
    font-size: var(--isobar-reading-size, 17px);
    font-weight: var(--isobar-reading-weight, 600);
    white-space: nowrap;
  }
  .narrow .cell-value {
    font-size: var(--isobar-reading-size, 15px);
  }
  .cell-label {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    column-gap: var(--isobar-label-gap, 3px);
    max-width: 100%;
    padding-bottom: var(--isobar-label-padding, 8px);
    font-size: var(--isobar-label-size, 11px);
    color: var(--_text2);
    text-align: center;
  }
  /* The long wording takes its own line, so no separator is left starting the next one. */
  .part.wrap + .sep {
    display: none;
  }
  .part.wrap {
    flex-basis: 100%;
    white-space: normal;
    text-align: center;
    min-width: 0;
    max-width: 100%;
    overflow-wrap: anywhere;
  }

  /* sun bar */
  .sun {
    display: flex;
    flex-direction: column;
    gap: var(--isobar-sun-gap, 10px);
    padding: 10px 12px;
    margin: -10px -12px;
    width: calc(100% + 24px);
  }
  .sun-head {
    display: flex;
    justify-content: space-between;
    width: 100%;
    gap: var(--isobar-sun-head-gap, 8px);
    font-size: var(--isobar-sun-size, 13px);
  }
  .sun-head b {
    font-weight: var(--isobar-sun-weight, 600);
  }
  .sun-track {
    position: relative;
    display: block;
    width: 100%;
    height: var(--isobar-sun-bar-thickness, 8px);
    border-radius: var(--isobar-bar-radius, 99px);
    background: var(--_track);
  }
  .sun-twilight,
  .sun-day {
    position: absolute;
    top: 0;
    bottom: 0;
    border-radius: var(--isobar-bar-radius, 99px);
    background: var(--_warm);
  }
  .sun-twilight {
    opacity: var(--isobar-twilight-opacity, 0.35);
  }
  .sun-now {
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
    width: var(--isobar-sun-marker-size, 12px);
    height: var(--isobar-sun-marker-size, 12px);
    border-radius: 50%;
    background: var(--_text);
    box-shadow: var(--isobar-sun-marker-ring, 0 0 0 3px var(--_bg));
  }
  .sun-axis {
    display: flex;
    justify-content: space-between;
    width: 100%;
    font-size: var(--isobar-sun-axis-size, 11px);
    color: var(--_text2);
  }

  /* sun path */
  .sun-path {
    gap: var(--isobar-sun-gap, 8px);
  }
  .path-sky {
    position: relative;
    display: block;
    width: 100%;
    height: var(--isobar-sun-path-height, 84px);
  }
  .path-sky svg {
    display: block;
    width: 100%;
    height: 100%;
  }
  .path-ground { fill: var(--_surface); }
  .path-horizon,
  .path-curve {
    fill: none;
    stroke-width: var(--isobar-sun-path-line-width, 1.5);
    vector-effect: non-scaling-stroke;
  }
  .path-horizon { stroke: var(--isobar-gauge-track, color-mix(in srgb, var(--_text) 14%, transparent)); }
  .path-curve { stroke: var(--_text2); }
  .path-sun {
    position: absolute;
    transform: translate(-50%, -50%);
    width: var(--isobar-sun-path-marker-size, 14px);
    height: var(--isobar-sun-path-marker-size, 14px);
    border-radius: 50%;
    background: var(--_warm);
  }
  .path-times {
    display: grid;
    width: 100%;
  }
  .path-time {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .path-name {
    font-size: var(--isobar-sun-axis-size, 12px);
  }
  .path-time b {
    font-size: var(--isobar-sun-size, 14px);
    font-weight: var(--isobar-sun-weight, 600);
  }

  /* forecast */
  .fc-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: var(--isobar-forecast-head-gap, 8px);
  }
  .fc-title {
    font-size: var(--isobar-heading-size, 15px);
    font-weight: var(--isobar-heading-weight, 600);
  }
  .toggle {
    display: flex;
    padding: var(--isobar-toggle-padding, 3px);
    border-radius: var(--isobar-button-radius, 10px);
    background: var(--_surface);
  }
  .seg {
    display: block;
    padding: var(--isobar-toggle-button-padding, 6px 14px);
    border-radius: var(--isobar-toggle-radius, 8px);
    font-size: var(--isobar-toggle-size, 13px);
    color: var(--_text2);
  }
  .seg.on {
    background: var(--_bg);
    color: var(--_text);
    font-weight: var(--isobar-toggle-weight, 600);
  }
  .fc-note {
    margin: -2px 0 var(--isobar-note-gap, 8px);
  }
  .days {
    display: grid;
    margin: 0 -8px;
  }
  .days.columns.wet {
    margin-bottom: -6px;
  }
  .day {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--isobar-forecast-gap, 6px);
    padding: var(--isobar-day-padding, 8px 0);
    min-width: 0;
  }
  .columns.wet .day {
    padding-bottom: 0;
  }
  .day > span:not(.band):not(.row-rain):not(.line-rain) {
    position: relative;
  }
  .day .icon {
    width: var(--isobar-forecast-icon-size, 30px);
    height: var(--isobar-forecast-icon-size, 30px);
  }
  .narrow .day .icon {
    width: var(--isobar-forecast-icon-size, 26px);
    height: var(--isobar-forecast-icon-size, 26px);
  }
  .band {
    position: absolute;
    left: var(--isobar-rain-band-inset, 4px);
    right: var(--isobar-rain-band-inset, 4px);
    bottom: 0;
    height: calc(
      var(--isobar-rain-band-min, 40px) +
        (var(--isobar-rain-band-max, 100%) - var(--isobar-rain-band-min, 40px)) * var(--_share, 0)
    );
  }
  .band-fill {
    position: absolute;
    inset: 0;
    border-radius: var(--isobar-rain-band-radius, 10px 10px 4px 4px);
    background: var(--_rain);
    opacity: var(--isobar-rain-opacity, 0.16);
  }
  .band-edge {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: var(--isobar-rain-edge-width, 2px);
    border-radius: var(--isobar-bar-radius, 99px);
    background: var(--isobar-rain-edge, transparent);
  }
  .day-name {
    font-size: var(--isobar-day-size, 12px);
    font-weight: var(--isobar-day-weight, 500);
    color: var(--_text2);
  }
  .today .day-name {
    font-weight: var(--isobar-today-weight, 700);
  }
  .high {
    font-size: var(--isobar-high-size, 15px);
    font-weight: var(--isobar-high-weight, 600);
  }
  .low {
    font-size: var(--isobar-low-size, 14px);
    color: var(--_text2);
  }
  .range {
    width: var(--isobar-range-thickness, 6px);
    height: var(--isobar-range-height, 64px);
    border-radius: var(--isobar-bar-radius, 99px);
    background: var(--_track);
  }
  .range-fill {
    position: absolute;
    left: 0;
    right: 0;
    min-height: var(--isobar-range-thickness, 6px);
    border-radius: var(--isobar-bar-radius, 99px);
    background: linear-gradient(180deg, var(--_warm), var(--_cool));
  }
  .rain-zone {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-height: 34px;
    font-size: var(--isobar-rain-size, 11px);
    line-height: var(--isobar-rain-line-height, 1.25);
    white-space: nowrap;
  }
  .rain-amount {
    font-weight: var(--isobar-rain-weight, 600);
  }
  .rain-chance {
    color: var(--_text2);
    padding-bottom: var(--isobar-rain-band-padding, 4px);
  }
  .narrow .rain-zone {
    font-size: var(--isobar-rain-size, 10px);
  }
  /* columns with the rain below */
  .columns.below .rain-zone {
    justify-content: flex-end;
    width: 100%;
    min-height: var(--isobar-rain-below-height, 52px);
  }
  .columns.below .rain-zone > .num {
    position: relative;
  }
  .columns.below .band {
    left: var(--isobar-rain-band-inset, 3px);
    right: var(--isobar-rain-band-inset, 3px);
    height: calc(
      var(--isobar-rain-below-min, 6px) +
        (var(--isobar-rain-below-max, 100%) - var(--isobar-rain-below-min, 6px)) * var(--_share, 0)
    );
  }
  .columns.below .band-fill {
    border-radius: var(--isobar-rain-band-radius, 6px 6px 3px 3px);
  }

  /* lines */
  .days.lines {
    position: relative;
    margin: 0;
    --_plot: var(--isobar-lines-height, 104px);
  }
  .days.lines.behind { --_plot: var(--isobar-lines-height, 136px); }
  .days.lines.below { --_plot: var(--isobar-lines-height, 176px); }
  .lines .day {
    padding: var(--isobar-day-padding, 4px 0);
    gap: var(--isobar-lines-gap, 4px);
    border-radius: var(--isobar-lines-radius, 0);
  }
  .lines .day + .day {
    border-left: var(--isobar-divider-width, 1px) solid var(--_divider);
  }
  .lines .day .icon,
  .rows .day .icon {
    width: var(--isobar-forecast-icon-size, 24px);
    height: var(--isobar-forecast-icon-size, 24px);
  }
  .lines .day-name {
    line-height: var(--isobar-lines-line-height, 16px);
  }
  .plot {
    display: block;
    width: 100%;
    height: var(--_plot);
  }
  .line-rain {
    position: absolute;
    left: var(--isobar-rain-band-inset, 3px);
    right: var(--isobar-rain-band-inset, 3px);
    bottom: 6px;
    z-index: 0;
  }
  /* a full band takes the whole column */
  .lines.behind .line-rain {
    height: calc(
      var(--isobar-rain-band-min, 40px) +
        (var(--isobar-rain-band-max, calc(100% - 8px)) - var(--isobar-rain-band-min, 40px)) * var(--_share, 0)
    );
  }
  /* below: the whole space under the temperatures, leaving room for the text above the band */
  .lines.below .line-rain {
    height: calc(
      var(--isobar-rain-below-min, 5px) +
        (var(--isobar-rain-below-max, 42px) - var(--isobar-rain-below-min, 5px)) * var(--_share, 0)
    );
  }
  .line-rain .band-fill {
    border-radius: var(--isobar-rain-band-radius, 8px);
  }
  .lines.below .line-rain .band-fill {
    border-radius: var(--isobar-rain-band-radius, 4px);
  }
  .line-rain-text {
    position: absolute;
    left: -4px;
    right: -4px;
    bottom: 2px;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    font-size: var(--isobar-rain-size, 11px);
    line-height: var(--isobar-rain-line-height, 1.25);
    white-space: nowrap;
  }
  .lines.below .line-rain-text {
    bottom: calc(100% + 2px);
  }
  .line-rain .rain-chance {
    padding-bottom: 0;
  }
  .narrow .line-rain-text {
    font-size: var(--isobar-rain-size, 10px);
  }
  .chart {
    position: absolute;
    left: 0;
    bottom: var(--isobar-lines-bottom, 4px);
    width: 100%;
    height: var(--_plot);
    z-index: 1;
    pointer-events: none;
    overflow: visible;
  }
  .line-high,
  .line-low {
    fill: none;
    stroke: var(--_warm);
    stroke-width: var(--isobar-chart-line-width, 2);
    vector-effect: non-scaling-stroke;
  }
  .line-low { stroke: var(--_cool); }
  .point {
    position: absolute;
    left: 50%;
    z-index: 2;
  }
  .point-dot {
    position: absolute;
    transform: translate(-50%, -50%);
    width: var(--isobar-chart-dot-size, 7px);
    height: var(--isobar-chart-dot-size, 7px);
    border-radius: 50%;
    background: var(--_warm);
  }
  .point.low .point-dot { background: var(--_cool); }
  .point-text {
    position: absolute;
    transform: translateX(-50%);
    bottom: 5px;
    font-size: var(--isobar-high-size, 13px);
    font-weight: var(--isobar-high-weight, 600);
    line-height: var(--isobar-rain-line-height, 1.25);
  }
  .point-text.low {
    bottom: auto;
    top: 5px;
    color: var(--_text2);
    font-size: var(--isobar-low-size, 13px);
    font-weight: var(--isobar-low-weight, 400);
  }

  /* rows */
  .days.rows {
    display: flex;
    flex-direction: column;
    gap: var(--isobar-row-gap, 2px);
    margin: 0 -12px;
  }
  .rows .day {
    flex-direction: row;
    gap: var(--isobar-row-cell-gap, 10px);
    padding: var(--isobar-day-padding, 8px 12px);
  }
  .narrow .rows .day {
    gap: var(--isobar-row-cell-gap, 6px);
  }
  .rows .day-name {
    width: 46px;
    flex: none;
    text-align: left;
    font-size: var(--isobar-day-size, 15px);
    font-weight: var(--isobar-day-weight, 400);
    color: var(--_text);
  }
  .rows .today .day-name {
    font-weight: var(--isobar-today-weight, 600);
  }
  .rows .over {
    display: flex;
    flex: none;
  }
  /* with no icon to hold them up, dry rows must stay as tall as the two lines of rain text */
  .rows.no-icons.wet .day-name {
    line-height: calc(2 * var(--isobar-rain-size, 11px) * var(--isobar-rain-line-height, 1.25));
  }
  .low.num,
  .high.num {
    white-space: nowrap;
  }
  .rows .low,
  .rows .high {
    width: 28px;
    flex: none;
    font-size: var(--isobar-high-size, 15px);
  }
  .rows .low {
    text-align: right;
  }
  .row-range {
    flex: 1;
    min-width: 0;
    height: var(--isobar-range-thickness, 6px);
    border-radius: var(--isobar-bar-radius, 99px);
    background: var(--_track);
  }
  .rows .row-range .range-fill {
    top: 0;
    bottom: 0;
    right: auto;
    min-width: var(--isobar-range-thickness, 6px);
    background: linear-gradient(90deg, var(--_cool), var(--_warm));
  }
  /* amount over chance in one cell, as under the card's columns */
  .rain-cell {
    position: relative;
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: var(--isobar-rain-cell-width, 50px);
    font-size: var(--isobar-rain-size, 11px);
    line-height: var(--isobar-rain-line-height, 1.25);
    white-space: nowrap;
  }
  .rain-cell .num {
    position: relative;
  }
  .rain-cell .rain-chance {
    padding: 0;
  }
  /* narrower columns on a phone leave the temperature bar room */
  .narrow .rows .day {
    padding: var(--isobar-day-padding, 8px 10px);
  }
  .narrow .rows .day-name {
    width: 42px;
  }
  .row-rain {
    position: absolute;
    left: 0;
    top: 2px;
    bottom: 2px;
  }
  .row-rain .band-fill {
    border-radius: var(--isobar-rain-band-radius, 10px);
  }
  .row-rain .band-edge {
    display: none;
  }

  /* hours on the card, and days in the popup */
  .hour-list.on-card {
    /* eight hours, the rest by scrolling */
    max-height: var(--isobar-hourly-card-height, calc(8 * var(--isobar-hourly-row-height, 40px)));
    overflow-y: auto;
    scrollbar-gutter: stable;
    margin: 0 -8px;
  }
  /* A number of hours written on the card wins over the theme's height. */
  .hour-list.on-card.set {
    max-height: calc(var(--_visible-hours) * var(--isobar-hourly-row-height, 40px));
  }
  /* outranks the edge-to-edge margins, which would make the popup scroll */
  dialog .pop-daily .days.days {
    margin: 0;
  }

  /* time running down in rows */
  .turned {
    display: flex;
    flex-direction: column;
  }
  .turn-row {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--isobar-hourly-gap, 8px);
    width: 100%;
    height: var(--isobar-hourly-row-height, 40px);
    padding: var(--isobar-hourly-row-padding, 0 8px);
  }
  .turn-row.f:focus-visible {
    outline-offset: -2px;
  }
  .turn-day {
    height: var(--isobar-daily-row-height, 46px);
  }
  .narrow .turn-row {
    gap: var(--isobar-hourly-gap, 6px);
  }
  .turn-when {
    position: relative;
    flex: none;
    width: 46px;
    font-size: var(--isobar-hourly-time-size, 13px);
    color: var(--_text2);
    white-space: nowrap;
  }
  .turn-day .turn-when {
    width: 42px;
  }
  .turn-row.today .turn-when {
    font-weight: var(--isobar-today-weight, 600);
  }
  .turn-icon {
    position: relative;
    display: flex;
    flex: none;
  }
  .turn-row .icon {
    width: var(--isobar-hourly-icon-size, 24px);
    height: var(--isobar-hourly-icon-size, 24px);
  }
  .turn-temp {
    position: relative;
    flex: none;
    width: 30px;
    text-align: right;
    font-size: var(--isobar-hourly-temperature-size, 15px);
    font-weight: var(--isobar-hourly-temperature-weight, 600);
  }
  .turn-temp.low {
    font-size: var(--isobar-low-size, 14px);
    font-weight: var(--isobar-low-weight, 400);
    color: var(--_text2);
  }
  .turn-track {
    position: relative;
    flex: 1;
    min-width: 0;
    height: var(--isobar-hourly-bar-thickness, 6px);
    border-radius: var(--isobar-bar-radius, 99px);
    background: var(--_track);
  }
  .turn-fill {
    position: absolute;
    top: 0;
    bottom: 0;
    min-width: var(--isobar-range-thickness, 6px);
    border-radius: var(--isobar-bar-radius, 99px);
    background: linear-gradient(90deg, var(--_cool), var(--_warm));
  }
  /* rain behind the row grows from its end; the length is the amount */
  .turn-row .rain-cell {
    align-self: stretch;
  }
  .side-band {
    position: absolute;
    right: 0;
    top: 2px;
    bottom: 2px;
    width: calc(
      var(--isobar-rain-cell-width, 50px) + 8px +
        (100% - var(--isobar-rain-cell-width, 50px) - 8px) * var(--_share, 0)
    );
  }
  .side-band .band-fill {
    border-radius: var(--isobar-rain-band-radius, 10px 4px 4px 10px);
  }
  .side-band .band-edge {
    right: auto;
    bottom: 0;
    width: var(--isobar-rain-edge-width, 2px);
    height: auto;
  }
  /* "below" turned: a strip of its own at the row's end */
  .turned.below .rain-cell {
    width: calc(var(--isobar-rain-cell-width, 50px) + 14px);
  }
  .turned.below .side-band {
    width: calc(5px + (var(--isobar-rain-cell-width, 50px) + 9px) * var(--_share, 0));
  }
  /* lines: each row draws its own piece of the line */
  .turn-plot {
    position: relative;
    align-self: stretch;
    flex: 1;
    min-width: 0;
  }
  .turn-row + .turn-row .turn-plot {
    border-top: var(--isobar-divider-width, 1px) solid var(--_divider);
  }
  .turn-series {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 34px;
    right: 34px;
  }
  .turn-line {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .turn-line polyline {
    fill: none;
    stroke: var(--_warm);
    stroke-width: var(--isobar-chart-line-width, 2);
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }
  .turn-line.low polyline {
    stroke: var(--_cool);
  }
  .turn-point {
    position: absolute;
    top: 50%;
    z-index: 1;
  }
  .turn-point.low .point-dot {
    background: var(--_cool);
  }
  .turn-text {
    position: absolute;
    top: 0;
    left: 9px;
    transform: translateY(-50%);
    font-size: var(--isobar-high-size, 13px);
    font-weight: var(--isobar-high-weight, 600);
  }
  .turn-text.low {
    left: auto;
    right: 9px;
    font-size: var(--isobar-low-size, 13px);
    font-weight: var(--isobar-low-weight, 400);
    color: var(--_text2);
  }
  .config-note {
    padding: var(--isobar-note-gap, 8px) 20px 0;
    overflow-wrap: anywhere;
  }

  .fc-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--isobar-empty-gap, 8px);
    width: 100%;
    padding: var(--isobar-empty-padding, 26px 12px);
    background: var(--_surface);
    text-align: center;
  }
  .fc-empty-icon {
    display: flex;
    opacity: var(--isobar-empty-icon-opacity, 0.5);
  }
  .fc-empty-icon .icon {
    width: var(--isobar-empty-icon-size, 36px);
    height: var(--isobar-empty-icon-size, 36px);
  }
  .fc-empty-title {
    font-size: var(--isobar-empty-title-size, 15px);
    font-weight: var(--isobar-empty-title-weight, 500);
  }
  .fc-empty-detail {
    display: flex;
    flex-direction: column;
    font-size: var(--isobar-empty-detail-size, 13px);
  }
  .fc-loading {
    height: 190px;
  }

  /* setup error */
  .error {
    display: flex;
    gap: var(--isobar-error-gap, 12px);
    align-items: flex-start;
    padding: var(--isobar-error-padding, 14px);
    border-radius: var(--isobar-button-radius, 10px);
    background: var(--_surface);
  }
  .error .glyph {
    width: var(--isobar-error-icon-size, 22px);
    height: var(--isobar-error-icon-size, 22px);
  }
  .error .g-fill {
    fill: var(--_warning);
  }
  .error-text {
    display: flex;
    flex-direction: column;
    gap: var(--isobar-error-row-gap, 4px);
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .error-title {
    font-size: var(--isobar-error-title-size, 15px);
    font-weight: var(--isobar-error-title-weight, 500);
  }
  .error-detail {
    font-size: var(--isobar-error-detail-size, 13px);
    line-height: var(--isobar-error-line-height, 1.4);
  }

  /* hourly popup */
  dialog {
    box-sizing: border-box;
    width: min(var(--isobar-popup-width, 460px), calc(100vw - 24px));
    max-height: min(var(--isobar-popup-height, 720px), calc(100vh - 48px));
    padding: var(--isobar-popup-padding, 18px 12px 14px);
    border: none;
    border-radius: var(--isobar-popup-radius, 24px);
    background: var(--_bg);
    box-shadow: var(--isobar-popup-shadow, 0 12px 40px rgba(0, 0, 0, 0.35));
    overflow: hidden;
  }
  dialog[open] {
    display: flex;
    flex-direction: column;
    gap: var(--isobar-popup-gap, 4px);
  }
  dialog::backdrop {
    background: var(--isobar-popup-backdrop, rgba(0, 0, 0, 0.5));
  }
  .pop-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 8px var(--isobar-popup-head-gap, 8px);
  }
  .pop-titles {
    display: flex;
    flex-direction: column;
  }
  .pop-title {
    font-size: var(--isobar-popup-title-size, 18px);
    font-weight: var(--isobar-popup-title-weight, 600);
  }
  .pop-sub {
    font-size: var(--isobar-popup-subtitle-size, 13px);
  }
  .pop-close {
    display: flex;
    width: var(--isobar-close-size, 40px);
    height: var(--isobar-close-size, 40px);
    align-items: center;
    justify-content: center;
    border-radius: 50%;
  }
  .pop-close line {
    stroke: var(--_text);
    stroke-width: var(--isobar-icon-stroke-width, 2);
    stroke-linecap: round;
  }
  .pop-rows {
    overflow-y: auto;
    min-height: 0;
    /* room for a scrollbar beside the last column */
    scrollbar-gutter: stable;
  }

  /* A set number of rows on Home Assistant's Layout tab: fill that height. The forecast
     takes the space left over. Everything starts from its smallest size and only grows,
     so a height too small for the card scrolls the card instead of squashing text. */
  :host([fill]) {
    height: 100%;
  }
  :host([fill]) ha-card {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  :host([fill]) .card {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  :host([fill]) .card > * {
    flex: none;
  }
  :host([fill]) .card > [data-section="forecast"] {
    display: flex;
    flex-direction: column;
    flex: 1 0 auto;
  }
  :host([fill]) [data-section="forecast"] > * {
    flex: none;
  }
  /* The lists start at three rows and scroll for what does not fit. */
  :host([fill]) [data-section="forecast"] > :is(.hour-list.on-card, .days.rows) {
    flex: 1 0 calc(3 * var(--isobar-hourly-row-height, 40px));
    height: calc(3 * var(--isobar-hourly-row-height, 40px));
    max-height: none;
    overflow-y: auto;
    scrollbar-gutter: stable;
  }
  :host([fill]) .days.rows > * {
    flex: none;
  }
  :host([fill]) .days.rows .day:focus-visible {
    outline-offset: -2px;
  }
  /* The day charts stretch; their usual height is the smallest. */
  :host([fill]) [data-section="forecast"] > :is(.days.columns, .days.lines) {
    flex: 1 0 auto;
  }
  :host([fill]) .columns .range {
    flex: 1 0 var(--isobar-range-height, 64px);
    height: auto;
  }
  /* Lines: the days share rows, so the drawing can sit exactly over the stretched plots.
     Every part is given its row, so hiding one with a style moves none of the others. */
  :host([fill]) .days.lines {
    grid-template-rows: auto auto 1fr;
    row-gap: var(--isobar-lines-gap, 4px);
  }
  :host([fill]) .days.lines.no-icons {
    grid-template-rows: auto 1fr;
  }
  :host([fill]) .lines .over {
    grid-row: 1;
  }
  :host([fill]) .lines .day-name {
    grid-row: -3 / -2;
  }
  :host([fill]) .lines .day {
    display: grid;
    grid-row: 1 / -1;
    grid-template-rows: subgrid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
  }
  :host([fill]) .lines .plot {
    grid-row: -2 / -1;
    height: auto;
    min-height: var(--_plot);
    align-self: stretch;
  }
  :host([fill]) .lines .chart {
    grid-column: 1 / -1;
    grid-row: -2 / -1;
    height: calc(100% - var(--isobar-lines-bottom, 4px));
  }
`;
