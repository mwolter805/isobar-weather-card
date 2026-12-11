/**
 * Demo page: ?case=<scenario>&width=<px>&theme=dark|light
 * Options on top of the case: now=, readings=, sun=, forecast= (a section style),
 * rain=behind|below, primary=daily|hourly, icons=flat|line|duotone|ha, popup=1
 * rows=<n> draws the card in a sections grid cell of that many rows, as Home Assistant does.
 * days=, count= (hours listed), visible= (hours seen) and bare=1 (no forecast icons) set the forecast.
 * The clock is held at the fixtures' moment so ages and sun times are repeatable.
 */
import "../src/isobar-weather-card";
import { NOW, scenarios } from "../test/scenarios";

const RealDate = Date;
class FixedDate extends RealDate {
  constructor(...args: unknown[]) {
    super(...((args.length ? args : [NOW]) as [number]));
  }
  static override now() {
    return NOW;
  }
}
globalThis.Date = FixedDate as DateConstructor;

const params = new URLSearchParams(location.search);
const all = scenarios();
const name = params.get("case") ?? "card1";
const width = Number(params.get("width") ?? 480);
const light = params.get("theme") ? params.get("theme") === "light" : !all[name].hass.themes?.darkMode;

const theme: Record<string, string> = light
  ? {
      page: "#f0f0f0", "--ha-card-background": "#ffffff", "--primary-text-color": "#212121",
      "--secondary-text-color": "#6b6b6b", "--divider-color": "rgba(0,0,0,0.12)", "--primary-color": "#0288d1",
      "--warning-color": "#c66a00", "--info-color": "#0277bd", "--secondary-background-color": "rgba(0,0,0,0.05)",
    }
  : {
      page: "#111111", "--ha-card-background": "#1c1c1c", "--primary-text-color": "#e1e1e1",
      "--secondary-text-color": "#9b9b9b", "--divider-color": "rgba(225,225,225,0.12)", "--primary-color": "#03a9f4",
      "--warning-color": "#ffa600", "--info-color": "#4fb3f0", "--secondary-background-color": "rgba(255,255,255,0.06)",
    };
for (const [key, value] of Object.entries(theme)) {
  if (key !== "page") document.documentElement.style.setProperty(key, value);
}
document.body.style.cssText = `margin:0;padding:24px;background:${theme.page};font-family:Roboto,Helvetica,Arial,sans-serif`;

const log = document.getElementById("log")!;
const host = document.getElementById("host")!;
host.style.width = `${width}px`;
const card = document.createElement("isobar-weather-card") as HTMLElement & {
  setConfig(config: unknown): void;
  hass: unknown;
};
const base = all[name].config as { sections?: { type: string; style?: string }[] };
const sections = base.sections ?? ["now", "readings", "sun", "forecast"].map((type) => ({ type }));
const rows = Number(params.get("rows")) || undefined;
// ?only=forecast,sun keeps just those sections.
const only = params.get("only")?.split(",");
card.setConfig({
  ...base,
  grid_options: rows ? { rows } : undefined,
  sections: sections.filter((s) => !only || only.includes(s.type)).map((s) => ({ ...s, style: params.get(s.type) ?? undefined })),
  forecast: {
    primary: params.get("primary") ?? undefined,
    rain_position: params.get("rain") ?? undefined,
    days: params.get("days") ?? undefined,
    hours: params.get("count") ?? undefined,
    visible_hours: params.get("visible") ?? undefined,
    show_icons: params.get("bare") ? false : undefined,
  },
  icons: params.get("icons") ?? undefined,
});
const hass = all[name].hass;
card.hass = { ...hass, themes: { darkMode: !light } };
card.addEventListener("hass-more-info", (event) => {
  log.textContent = `more-info: ${(event as CustomEvent).detail.entityId}`;
});
// ?hours=<px> makes the on-card hour list taller than its usual eight rows.
const hours = params.get("hours");
if (hours) card.style.setProperty("--isobar-hourly-card-height", `${Number(hours)}px`);
if (rows) {
  // Home Assistant's row is 56 px with 8 px between rows.
  host.style.height = `${rows * 64 - 8}px`;
  host.style.outline = "1px dashed #f0f";
  (card as { layout?: string }).layout = "grid";
}
host.append(card);
// ?popup=1 opens the forecast popup once the data is in.
if (params.get("popup")) {
  setTimeout(() => card.shadowRoot!.querySelector<HTMLElement>('button[data-key="hourly"], button[data-key="daily"]')?.click(), 200);
}
const later = all[name].then;
if (later) setTimeout(() => (card.hass = { ...later, themes: { darkMode: !light } }), 50);
