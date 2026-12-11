/**
 * Weather condition drawings. One set of shapes serves all four icon families
 * (flat colour, line, duotone, HA style): the stylesheet sets fill and stroke.
 */
import { html, svg, type SVGTemplateResult, type TemplateResult } from "lit";

const CLOUD = "M7 19 H17.5 A4 4 0 0 0 17.8 11.01 A5.5 5.5 0 0 0 7.3 9.5 A4.75 4.75 0 0 0 7 19 Z";
const MOON = "M14.5 3.5 A8 8 0 1 0 20.5 15.5 A6.2 6.2 0 0 1 14.5 3.5 Z";
const BOLT = "12.6,13 9.6,18 12,18 10.6,22.5 15.2,16.2 12.7,16.2 14.3,13";
const RAYS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4);

function sun(cx = 12, cy = 12, s = 1): SVGTemplateResult {
  return svg`<circle class="i-sun" cx=${cx} cy=${cy} r=${4.2 * s}></circle>${RAYS.map(
    (a) => svg`<line class="i-ray"
      x1=${(cx + 7.2 * s * Math.cos(a)).toFixed(2)} y1=${(cy + 7.2 * s * Math.sin(a)).toFixed(2)}
      x2=${(cx + 9.6 * s * Math.cos(a)).toFixed(2)} y2=${(cy + 9.6 * s * Math.sin(a)).toFixed(2)}></line>`,
  )}`;
}

const moon = (transform = "") => svg`<path class="i-moon" d=${MOON} transform=${transform}></path>`;
const cloud = (transform = "translate(0 0)") => svg`<path class="i-cloud" d=${CLOUD} transform=${transform}></path>`;
const raised = () => cloud("translate(0 -4)");
const bolt = () => svg`<polygon class="i-bolt" points=${BOLT}></polygon>`;
const drops = (xs: number[]) =>
  xs.map((x) => svg`<line class="i-drop" x1=${x} y1="17.2" x2=${x - 1.2} y2="20.2"></line>`);
const flakes = (xs: number[]) => xs.map((x) => svg`<circle class="i-snow" cx=${x} cy="19" r="1.3"></circle>`);
const strokes = (rows: [number, number, number][]) =>
  rows.map(([x1, x2, y]) => svg`<line class="i-haze" x1=${x1} y1=${y} x2=${x2} y2=${y}></line>`);

function drawing(condition: string, night: boolean): unknown {
  switch (condition) {
    case "sunny":
      return night ? moon() : sun();
    case "clear-night":
      return moon();
    case "partlycloudy":
      return [
        night ? moon("translate(1.5 0.5) scale(0.55)") : sun(8, 8, 0.62),
        cloud("translate(3.2 3.4) scale(0.86)"),
      ];
    case "cloudy":
      return cloud();
    case "rainy":
      return [raised(), drops([8.5, 12.5, 16.5])];
    case "pouring":
      return [raised(), drops([7.5, 10.5, 13.5, 16.5, 19.5])];
    case "lightning":
    case "lightning-rainy":
      // Marked so the HA style can lift this cloud clear of its bigger bolt.
      return [svg`<path class="i-cloud over-bolt" d=${CLOUD} transform="translate(0 -4)"></path>`, bolt()];
    case "snowy":
      return [raised(), flakes([8, 12, 16])];
    case "snowy-rainy":
      return [raised(), drops([9, 17]), flakes([12])];
    case "hail":
      return [raised(), flakes([8, 12, 16])];
    case "fog":
      return [raised(), strokes([[5, 19, 18], [7, 17, 21.5]])];
    case "windy":
    case "windy-variant":
      return strokes([[3, 17, 8], [3, 21, 12], [3, 14, 16]]);
    case "exceptional":
      return [svg`<path class="i-bolt" d="M12 3 L22 20 H2 Z"></path>`, svg`<rect class="i-mark" x="11" y="9" width="2" height="6" rx="1"></rect><circle class="i-mark" cx="12" cy="17.5" r="1.2"></circle>`];
    default:
      return undefined;
  }
}

export function conditionIcon(condition: string | undefined, size: number, night = false): TemplateResult {
  return html`<svg class="icon" width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true">
    ${condition ? drawing(condition, night) : undefined}
  </svg>`;
}
