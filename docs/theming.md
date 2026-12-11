# Theming Isobar

Most colors, sizes and spaces in the card are CSS variables whose names start with `--isobar-`. If you set none of them, the card follows your Home Assistant theme. A few values that line parts up are fixed and have no variable.

Set them in a Home Assistant theme, without the two leading dashes:

```yaml
frontend:
  themes:
    My weather theme:
      isobar-accent: "#e5744b"
      isobar-radius: "20px"
      isobar-temperature-size: "96px"
```

Restart Home Assistant (or run **Reload themes**) and pick the theme.

## All theme variables

"Theme `--name`" means the card takes that value from your theme. Where several defaults are listed, the card uses a different one for each layout; setting the variable changes all of them.

<!-- theme-table:start -->

#### Colors

| Name | What it colors | If you set nothing |
|---|---|---|
| `--isobar-accent` | Main highlight color | theme `--primary-color` |
| `--isobar-background` | Card background | theme `--ha-card-background` |
| `--isobar-compass-tick` | Small marks on the compass | 20% of the text color |
| `--isobar-cool` | Low temperatures | theme `--info-color` |
| `--isobar-divider` | Lines between parts | theme `--divider-color` |
| `--isobar-gauge-track` | Empty part of a gauge | 10% of the text color, 14% of the text color |
| `--isobar-hover` | Shade when you point at a value | 6% of the text color |
| `--isobar-popup-backdrop` | Screen behind the pop-up | `rgba(0, 0, 0, 0.5)` |
| `--isobar-popup-shadow` | Shadow around the pop-up | `0 12px 40px rgba(0, 0, 0, 0.35)` |
| `--isobar-rain` | Rain shading | same as `--isobar-cool` |
| `--isobar-rain-edge` | Edge of the rain shading (hidden unless you set it) | `transparent` |
| `--isobar-surface` | Soft boxes and buttons | theme `--secondary-background-color` |
| `--isobar-text` | Main text | theme `--primary-text-color` |
| `--isobar-text-secondary` | Quieter text | theme `--secondary-text-color` |
| `--isobar-track` | Empty part of every bar | a faint line made from your theme's divider and text colors |
| `--isobar-warm` | High temperatures | theme `--warning-color` |
| `--isobar-warning` | Warning dot and text | theme `--warning-color` |

#### Icons

| Name | What it changes | If you set nothing |
|---|---|---|
| `--isobar-icon-bolt` | Lightning bolt color | `#ffc21a`, same as `--isobar-icon-color`, `#ffd23f` |
| `--isobar-icon-bolt-line` | Bolt outline color, duotone icons | `#d79b00` |
| `--isobar-icon-cloud` | Cloud color | `#dfe4ea`, `#c3cad4`, `#9aa7b8`, same as `--isobar-icon-color` |
| `--isobar-icon-cloud-line` | Cloud outline color, duotone icons | `#8d96a3` |
| `--isobar-icon-color` | The one color of line and Home Assistant style icons | same as `--isobar-text` |
| `--isobar-icon-line-width` | Line thickness in line and duotone icons (weather and reading icons, rays and drops), and around the Home Assistant style bolt | `1.6`, `1.2`, `1.5`, `1.8` |
| `--isobar-icon-moon` | Moon color | `#aab8ff`, same as `--isobar-icon-color`, `#c9d2ff` |
| `--isobar-icon-moon-line` | Moon outline color, duotone icons | `#7f8fe0` |
| `--isobar-icon-rain` | Rain drop color | `#3d8fe0`, same as `--isobar-icon-color` |
| `--isobar-icon-snow` | Snow color | `#7cc4ff`, same as `--isobar-icon-color` |
| `--isobar-icon-stroke-width` | Thickness of sun rays, rain drops and haze | `2` |
| `--isobar-icon-sun` | Sun color | `#ffb21e`, same as `--isobar-icon-color`, `#ffd36b` |
| `--isobar-icon-sun-line` | Sun outline color, duotone icons | `#e39a00` |
| `--isobar-reading-icon-opacity` | How solid the filled part of reading icons is | `0.28`, `1`, `0.9` |
| `--isobar-reading-icon-size` | Size of reading icons | `18px` |

#### Header and compass

| Name | What it changes | If you set nothing |
|---|---|---|
| `--isobar-compass-label-size` | Size of the words inside the compass | `12px`, `11px` |
| `--isobar-compass-letter-size` | Size of N, E, S and W | `12px` |
| `--isobar-compass-letter-weight` | Boldness of N, E, S and W | `600` |
| `--isobar-compass-line-height` | Spacing of the text lines inside the compass | `1.1` |
| `--isobar-compass-major-width` | Thickness of the large compass marks | `2` |
| `--isobar-compass-minor-width` | Thickness of the small compass marks | `1.2` |
| `--isobar-compass-size` | Width of the compass | `160px`, `124px` |
| `--isobar-compass-speed-size` | Size of the wind speed in the compass | `34px`, `28px` |
| `--isobar-compass-speed-weight` | Boldness of the wind speed in the compass | `600` |
| `--isobar-condition-icon-size` | Size of the large weather icon | `44px`, `38px` |
| `--isobar-condition-size` | Size of the weather words, such as "Cloudy" | `17px`, `15px` |
| `--isobar-condition-weight` | Boldness of the weather words | `500` |
| `--isobar-dot-size` | Size of the warning dot | `7px` |
| `--isobar-header-gap` | Space between the two sides of the header | `12px` |
| `--isobar-header-row-gap` | Space between rows in the header | `6px` |
| `--isobar-hl-dot-size` | Size of the high and low dots (compass header) | `8px` |
| `--isobar-hl-gap` | Space between high and low (compass header) | `14px` |
| `--isobar-hl-size` | Text size of high and low (compass header) | `15px` |
| `--isobar-hl-weight` | Boldness of high and low (compass header) | `600` |
| `--isobar-instrument-condition-gap` | Space between icon and words (compass header) | `8px` |
| `--isobar-instrument-gap` | Space between the compass and the text | `20px`, `14px` |
| `--isobar-instrument-icon-size` | Weather icon size (compass header) | `24px` |
| `--isobar-line-gap` | Space between items on the "Feels, H, L" line | `4px` |
| `--isobar-location-size` | Place name size | `12px` |
| `--isobar-location-spacing` | Space between letters of the place name | `0.12em` |
| `--isobar-location-weight` | Place name boldness | `400` |
| `--isobar-status-gap` | Space beside the warning dot | `6px` |
| `--isobar-status-size` | Warning message size | `12px` |
| `--isobar-summary-size` | Size of the "Feels, H, L" line | `14px` |
| `--isobar-temperature-line-height` | Height of the line holding the big temperature | `0.95`, `1` |
| `--isobar-temperature-size` | Size of the big temperature | `80px`, `64px`, `72px`, `56px` |
| `--isobar-temperature-spacing` | Space between digits of the big temperature | `-0.03em` |
| `--isobar-temperature-weight` | Boldness of the big temperature | `300`, `600` |

#### Readings and gauges

| Name | What it changes | If you set nothing |
|---|---|---|
| `--isobar-detail-size` | Size of small detail text under list and gauge readings | `12px` |
| `--isobar-gauge-before-opacity` | How solid the needle for the earlier pressure is | `0.45` |
| `--isobar-gauge-dial-size` | Width of the round gauges | `64px`, `54px` |
| `--isobar-gauge-gap` | Space between gauges | `4px` |
| `--isobar-gauge-needle-width` | Thickness of the pressure needle | `2.4` |
| `--isobar-gauge-size` | Size of the number in a gauge | `14px`, `12px`, `11px` |
| `--isobar-gauge-thickness` | Thickness of gauge rings | `6` |
| `--isobar-gauge-tube-width` | Thickness of the rain gauge tube outline | `4` |
| `--isobar-gauge-weight` | Boldness of the number in a gauge | `600` |
| `--isobar-label-gap` | Space between the words under a reading | `3px`, `4px` |
| `--isobar-label-padding` | Space below the words under a reading | `8px` |
| `--isobar-label-size` | Size of the words under a reading | `12px`, `11px` |
| `--isobar-list-gap` | Space between readings in the list | `4px` |
| `--isobar-list-icon-gap` | Space between icon and text in the list | `12px` |
| `--isobar-list-icon-size` | Icon size in the list | `22px` |
| `--isobar-list-padding` | Space inside each list reading | `10px 12px` |
| `--isobar-list-row-gap` | Space between lines of a list reading | `2px` |
| `--isobar-reading-gap` | Space between parts of a reading | `4px` |
| `--isobar-reading-padding` | Space inside each reading | `8px 2px 2px`, `8px 4px 2px` |
| `--isobar-reading-size` | Size of reading numbers | `19px`, `17px`, `15px` |
| `--isobar-reading-weight` | Boldness of reading numbers | `500`, `600` |
| `--isobar-stale-opacity` | How faded old values look | `0.45` |

#### Sun

| Name | What it changes | If you set nothing |
|---|---|---|
| `--isobar-sun-axis-size` | Size of the small times under the sun bar | `11px`, `12px` |
| `--isobar-sun-bar-thickness` | Thickness of the sun bar | `8px` |
| `--isobar-sun-gap` | Space between rows of the sun part | `10px`, `8px` |
| `--isobar-sun-head-gap` | Space between sunrise, day length and sunset | `8px` |
| `--isobar-sun-marker-ring` | Ring around the "now" dot | `0 0 0 3px var(--isobar-background)` |
| `--isobar-sun-marker-size` | Size of the "now" dot on the sun bar | `12px` |
| `--isobar-sun-path-height` | Height of the sun path drawing | `84px` |
| `--isobar-sun-path-line-width` | Thickness of the sun path line | `1.5` |
| `--isobar-sun-path-marker-size` | Size of the dot on the sun path | `14px` |
| `--isobar-sun-size` | Size of sun times | `13px`, `14px` |
| `--isobar-sun-weight` | Boldness of sun times | `600` |
| `--isobar-twilight-opacity` | How solid the dawn and dusk parts are | `0.35` |

#### Rain shading

| Name | What it changes | If you set nothing |
|---|---|---|
| `--isobar-rain-band-inset` | Space at the sides of the rain shading | `4px`, `3px` |
| `--isobar-rain-band-max` | Tallest the shading behind a day can be | `100%`, `calc(100% - 8px)` |
| `--isobar-rain-band-min` | Shortest the shading behind a day can be | `40px` |
| `--isobar-rain-band-padding` | Space below the rain chance | `4px` |
| `--isobar-rain-band-radius` | Corner rounding of the shading | `10px 10px 4px 4px`, `6px 6px 3px 3px`, `8px`, `4px`, `10px`, `10px 4px 4px 10px` |
| `--isobar-rain-below-height` | Height of the rain area under a column | `52px` |
| `--isobar-rain-below-max` | Largest rain bar in the "below" position | `100%`, `42px` |
| `--isobar-rain-below-min` | Smallest rain bar in the "below" position | `6px`, `5px` |
| `--isobar-rain-cell-width` | Width of the rain box in hourly rows | `50px` |
| `--isobar-rain-edge-width` | Thickness of the shading's edge | `2px` |
| `--isobar-rain-line-height` | Spacing of the rain text lines | `1.25` |
| `--isobar-rain-opacity` | How solid the shading is | `0.16` |
| `--isobar-rain-size` | Rain text size | `11px`, `10px` |
| `--isobar-rain-weight` | Rain amount boldness | `600` |

#### Forecast, hourly list and pop-up

| Name | What it changes | If you set nothing |
|---|---|---|
| `--isobar-chart-dot-size` | Size of dots on the forecast lines | `7px` |
| `--isobar-chart-line-width` | Thickness of the forecast lines | `2` |
| `--isobar-close-size` | Size of the pop-up close button | `40px` |
| `--isobar-daily-row-height` | Height of a day row in the pop-up (columns and lines styles) | `46px` |
| `--isobar-day-padding` | Space inside each day | `8px 0`, `4px 0`, `8px 12px`, `8px 10px` |
| `--isobar-day-size` | Day name size | `12px`, `15px` |
| `--isobar-day-weight` | Day name boldness | `500`, `400` |
| `--isobar-forecast-gap` | Space between days | `6px` |
| `--isobar-forecast-head-gap` | Space under the forecast heading | `8px` |
| `--isobar-forecast-icon-size` | Forecast icon size | `30px`, `26px`, `24px` |
| `--isobar-heading-size` | "Forecast" heading size | `15px` |
| `--isobar-heading-weight` | "Forecast" heading boldness | `600` |
| `--isobar-high-size` | High temperature size | `15px`, `13px` |
| `--isobar-high-weight` | High temperature boldness | `600` |
| `--isobar-hourly-bar-thickness` | Thickness of the bar in an hour row | `6px` |
| `--isobar-hourly-card-height` | Height of the hourly list on the card (not used with `visible_hours`, or when you set the card's height) | `calc(8 * var(--isobar-hourly-row-height, 40px))` |
| `--isobar-hourly-gap` | Space between parts of an hour row | `8px`, `6px` |
| `--isobar-hourly-icon-size` | Icon size in an hour row | `24px` |
| `--isobar-hourly-row-height` | Height of an hour row | `40px` |
| `--isobar-hourly-row-padding` | Space inside an hour row | `0 8px` |
| `--isobar-hourly-temperature-size` | Temperature size in an hour row | `15px` |
| `--isobar-hourly-temperature-weight` | Temperature boldness in an hour row | `600` |
| `--isobar-hourly-time-size` | Time size in an hour row | `13px` |
| `--isobar-lines-bottom` | Space under the forecast lines | `4px` |
| `--isobar-lines-gap` | Space between parts of a day (lines style) | `4px` |
| `--isobar-lines-height` | Height of the forecast line drawing | `104px`, `136px`, `176px` |
| `--isobar-lines-line-height` | Height of the day name line (lines style) | `16px` |
| `--isobar-lines-radius` | Corner rounding of a day (lines style) | `0` |
| `--isobar-low-size` | Low temperature size | `14px`, `13px` |
| `--isobar-low-weight` | Low temperature boldness | `400` |
| `--isobar-popup-gap` | Space between parts of the pop-up | `4px` |
| `--isobar-popup-head-gap` | Space between the pop-up title and close button | `8px` |
| `--isobar-popup-height` | Tallest the pop-up can be | `720px` |
| `--isobar-popup-padding` | Space inside the pop-up | `18px 12px 14px` |
| `--isobar-popup-radius` | Pop-up corner rounding | `24px` |
| `--isobar-popup-subtitle-size` | Pop-up second line size | `13px` |
| `--isobar-popup-title-size` | Pop-up title size | `18px` |
| `--isobar-popup-title-weight` | Pop-up title boldness | `600` |
| `--isobar-popup-width` | Widest the pop-up can be | `460px` |
| `--isobar-range-height` | Height of the temperature range bar | `64px` |
| `--isobar-range-thickness` | Thickness of the temperature range bar | `6px` |
| `--isobar-row-cell-gap` | Space between parts of a day row | `10px`, `6px` |
| `--isobar-row-gap` | Space between day rows | `2px` |
| `--isobar-today-weight` | Boldness of "Today" | `700`, `600` |
| `--isobar-toggle-button-padding` | Space inside the Daily and Hourly buttons | `6px 14px` |
| `--isobar-toggle-padding` | Space around the Daily and Hourly buttons | `3px` |
| `--isobar-toggle-radius` | Corner rounding of those buttons | `8px` |
| `--isobar-toggle-size` | Their text size | `13px` |
| `--isobar-toggle-weight` | Their boldness | `600` |

#### Alerts

| Name | What it changes | If you set nothing |
|---|---|---|
| `--isobar-pill-detail-size` | Alert detail text size | `13px` |
| `--isobar-pill-gap` | Space between alerts | `8px` |
| `--isobar-pill-icon-gap` | Space between alert icon and text | `10px` |
| `--isobar-pill-padding` | Space inside an alert | `10px 12px` |
| `--isobar-pill-row-gap` | Space between wrapped lines of an alert | `4px 10px` |
| `--isobar-pill-size` | Alert text size | `14px` |
| `--isobar-pill-weight` | Alert text boldness | `500` |

#### Empty, error and note messages

| Name | What it changes | If you set nothing |
|---|---|---|
| `--isobar-empty-detail-size` | "No forecast" detail text size | `13px` |
| `--isobar-empty-gap` | Space between parts of the "no forecast" message | `8px` |
| `--isobar-empty-icon-opacity` | How solid its icon is | `0.5` |
| `--isobar-empty-icon-size` | Its icon size | `36px` |
| `--isobar-empty-padding` | Space inside it | `26px 12px` |
| `--isobar-empty-title-size` | Its title size | `15px` |
| `--isobar-empty-title-weight` | Its title boldness | `500` |
| `--isobar-error-detail-size` | Setup error detail text size | `13px` |
| `--isobar-error-gap` | Space between the error icon and text | `12px` |
| `--isobar-error-icon-size` | Error icon size | `22px` |
| `--isobar-error-line-height` | Spacing of error text lines | `1.4` |
| `--isobar-error-padding` | Space inside the error box | `14px` |
| `--isobar-error-row-gap` | Space between error title and detail | `4px` |
| `--isobar-error-title-size` | Error title size | `15px` |
| `--isobar-error-title-weight` | Error title boldness | `500` |
| `--isobar-note-gap` | Space around small notes | `8px` |

#### Overall shape and spacing

| Name | What it changes | If you set nothing |
|---|---|---|
| `--isobar-bar-radius` | Rounding of bars | `99px` |
| `--isobar-button-radius` | Corner rounding of clickable areas and boxes | `10px` |
| `--isobar-divider-inset` | Space around the thin lines between readings | `10px 0` |
| `--isobar-divider-width` | Thickness of dividing lines | `1px` |
| `--isobar-focus-width` | Thickness of the outline when using a keyboard | `2px` |
| `--isobar-font` | Font used by the card | theme `--ha-font-family-body` |
| `--isobar-line-height` | Spacing of text lines | `normal` |
| `--isobar-part-radius` | Corner rounding of small clickable words | `4px` |
| `--isobar-radius` | Card corner rounding | theme `--ha-card-border-radius` |
| `--isobar-section-padding` | Space inside each part of the card | `18px 20px` |

<!-- theme-table:end -->
