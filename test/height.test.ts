// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import "../src/isobar-weather-card";
import type { IsobarWeatherCard } from "../src/isobar-weather-card";
import { scenarios } from "./scenarios";

afterEach(() => (document.body.innerHTML = ""));

async function draw(layout: string | undefined, grid: unknown) {
  const { config, hass } = scenarios().card1;
  const card = document.createElement("isobar-weather-card") as IsobarWeatherCard;
  card.setConfig({ ...config, ...(grid === undefined ? {} : { grid_options: grid }) });
  card.hass = hass;
  card.layout = layout;
  document.body.append(card);
  await card.updateComplete;
  return card;
}

// These tests cover only when the card fills. The test DOM does no layout, so how a
// filled card looks is checked by hand in a browser, on the demo page with ?rows=.
describe("card height", () => {
  it("offers the Layout tab up to 24 rows and still recommends fitting the content", async () => {
    const card = await draw("grid", undefined);
    expect(card.getGridOptions()).toEqual({ columns: 12, min_columns: 9, rows: "auto", max_rows: 24 });
  });

  it("honours the older layout_options.grid_rows", async () => {
    const { config } = scenarios().card1;
    const card = await draw("grid", undefined);
    card.setConfig({ ...config, layout_options: { grid_rows: 8 } });
    await card.updateComplete;
    expect(card.hasAttribute("fill")).toBe(true);
    card.setConfig({ ...config, layout_options: { grid_rows: 8 }, grid_options: { rows: "auto" } });
    await card.updateComplete;
    expect(card.hasAttribute("fill")).toBe(false);
    // Once grid_options exists, Home Assistant no longer reads the older form at all.
    card.setConfig({ ...config, layout_options: { grid_rows: 8 }, grid_options: { columns: 9 } });
    await card.updateComplete;
    expect(card.hasAttribute("fill")).toBe(false);
  });

  it("fills a sections grid cell that has a set number of rows", async () => {
    expect((await draw("grid", { rows: 8 })).hasAttribute("fill")).toBe(true);
  });

  it.each([
    ["recommended size", "grid", undefined],
    ["fit height to content", "grid", { rows: "auto", columns: 12 }],
    ["only a width set", "grid", { columns: 9 }],
    ["rows left over on a masonry view", undefined, { rows: 8 }],
    ["rows left over on a panel view", "panel", { rows: 8 }],
  ])("stays as tall as its content: %s", async (_name, layout, grid) => {
    expect((await draw(layout, grid)).hasAttribute("fill")).toBe(false);
  });

  it("follows the Layout tab while the card is open", async () => {
    const card = await draw("grid", undefined);
    const { config } = scenarios().card1;
    card.setConfig({ ...config, grid_options: { rows: 6 } });
    await card.updateComplete;
    expect(card.hasAttribute("fill")).toBe(true);
    card.setConfig(config);
    await card.updateComplete;
    expect(card.hasAttribute("fill")).toBe(false);
  });

  it("does not report the Layout tab's setting as unknown", async () => {
    const card = await draw("grid", { rows: 8 });
    expect(card.shadowRoot!.querySelector(".config-note")).toBeNull();
  });
});
