# Isobar weather card

A calm weather card for your Home Assistant dashboard. A "card" is one box on a dashboard.

It shows the weather now, the readings from your weather station (if you have one), the sun's day, and the forecast. Tap any number to see more about it.

![The card with its default look, on a dark theme](images/card-dark.png)

## About the name

An isobar is a line on a weather map that joins places with the same air pressure. **This card does not draw isobars, or any weather map.** We chose the name because it is a weather word that sounds good.

## What you get

- Works with just a weather entity. An "entity" is one thing Home Assistant knows about, such as a sensor.
- Add your own sensors and the card uses them first.
- Tells you when your station stops sending data, instead of showing old numbers as if they were new.
- A daily forecast on the card, with hourly in a pop-up window. You can swap them.
- Several looks for each part of the card, and four icon styles.
- Follows your Home Assistant theme, units and clock (12 or 24 hour).
- A settings screen, so you do not have to write any code.

The card is in English only. It has no history graphs. It has been tried on Home Assistant 2026.11.3 in a desktop browser. It has not been tried in Safari or in the Home Assistant phone app.

## Pictures

These pictures use made-up weather data.

| Light theme | The hourly pop-up |
|---|---|
| ![The default card on a light theme](images/card-light.png) | ![Hourly forecast in a pop-up window](images/hourly-popup.png) |

| Compass, gauges, sun path, forecast lines and alerts | List readings, forecast rows and line icons |
|---|---|
| ![A compass header, gauge readings, a sun path and forecast lines](images/styles-compass-gauges.png) | ![List readings and a forecast in rows](images/styles-list-rows.png) |

When your station stops sending data, the card says so:

![The card showing "Station not reporting"](images/station-quiet.png)

## Install with HACS

HACS is the Home Assistant Community Store. It installs add-ons made by other people. You need HACS set up first.

Isobar is not in the HACS list yet, so you add it by its web address:

1. Open **HACS** in Home Assistant.
2. Open the menu with three dots (top right) and choose **Custom repositories**.
3. In **Repository**, paste `https://github.com/mwolter805/isobar-weather-card`.
4. For **Type**, choose **Dashboard**. Then choose **Add**.
5. Find **Isobar Weather Card** in HACS and choose **Download**.
6. Reload the page in your web browser.

## Install by hand

1. Open the [latest release](https://github.com/mwolter805/isobar-weather-card/releases/latest). Download the file `isobar-weather-card.js`.
2. Put the file in the `www` folder inside your Home Assistant configuration folder. If there is no `www` folder, make one and then restart Home Assistant.
3. In Home Assistant, go to **Settings**, then **Dashboards**.
4. Open the menu with three dots and choose **Resources**. (A "resource" is an extra file that your dashboards load.)
5. Choose **Add resource**. Type `/local/isobar-weather-card.js` as the address. Choose **JavaScript module**.
6. Reload the page in your web browser.

To update later, replace the file. Then change the address to something new, such as `/local/isobar-weather-card.js?v=2`, so your browser fetches the new file.

## Add the card

1. Open a dashboard and choose to edit it.
2. Choose **Add card** and search for **Isobar**.
3. The card picks a weather entity for you. Change anything you like in the settings screen.

The shortest setup in YAML (the text form of the settings) is:

```yaml
type: custom:isobar-weather-card
entity: weather.home
```

A fuller example. Use the names of your own entities:

```yaml
type: custom:isobar-weather-card
entity: weather.home
name: Back patio
sensors:
  temperature: sensor.outdoor_temperature
  humidity: sensor.outdoor_humidity
  dew_point: sensor.outdoor_dew_point
  wind_speed: sensor.wind_speed
  wind_gust: sensor.wind_gust
  wind_direction: sensor.wind_direction
  pressure: sensor.sea_level_pressure
  rain_today: sensor.rain_today
sections:
  - type: now
    style: almanac
  - type: readings
    style: strip
  - type: sun
    style: bar
  - type: forecast
    style: columns
forecast:
  primary: daily
  rain_position: behind
icons: flat
stale_after: 30
```

## Settings

You need a weather entity, or at least one sensor. Everything else is optional.

| Setting | What it does | If you leave it out |
|---|---|---|
| `entity` | Your weather entity. It gives the forecast and fills any reading you have no sensor for. | Only your sensors are shown |
| `name` | The place name shown at the top | The weather entity's name (the compass header shows no name) |
| `sensors` | Your own sensors (see below) | Readings come from the weather entity |
| `sections` | Which parts to show, in what order, and how they look | Header, readings, sun, forecast |
| `forecast` | Forecast choices (see below) | Daily on the card, rain behind |
| `icons` | Icon style: `flat`, `line`, `duotone` or `ha` (like Home Assistant's own) | `flat` |
| `stale_after` | Minutes of silence before your station counts as not sending data | `30` |
| `actions` | What a tap on each item does (see [Choose what a tap does](#choose-what-a-tap-does)) | A tap shows the item's details |

If you misspell a setting at the top level, the card tells you.

### Sensors

Put these under `sensors:`.

| Name | Reading |
|---|---|
| `temperature` | Air temperature |
| `feels_like` | How warm it feels |
| `humidity` | Moisture in the air |
| `dew_point` | The temperature at which dew forms |
| `wind_speed` | Wind speed |
| `wind_gust` | Strongest short burst of wind |
| `wind_direction` | Where the wind comes from, in degrees |
| `pressure` | Air pressure |
| `rain_today` | Rain so far today |
| `rain_rate` | How hard it is raining now |
| `lightning_distance` | How far away lightning struck |
| `lightning_strikes` | Number of strikes |
| `lightning_time` | When lightning last struck |

**A tip about pressure.** Weather reports use "sea level" pressure. Many stations also give the pressure right where they sit, which is a different number. If your numbers do not match the forecast, pick the sea level sensor.

The rising, steady or falling pressure note needs a `pressure` sensor. It compares with the last 3 hours of Home Assistant history.

### Sections

Each item under `sections:` has a `type` and a `style`. The first style listed is the normal one.

| `type` | What it shows | `style` choices |
|---|---|---|
| `now` | The weather now | `almanac`, `instrument` (a wind compass) |
| `readings` | Station readings | `strip`, `list`, `gauges` |
| `sun` | Sunrise and sunset. Uses the `sun.sun` entity. | `bar`, `path` |
| `forecast` | The forecast | `columns`, `lines`, `rows` |
| `alerts` | Lightning and "rain started" notes. Shows only when something is happening. | `pills` |

`alerts` is not shown unless you add it. A section with nothing to show is hidden.

### Forecast choices

Put these under `forecast:`.

| Name | What it does | If you leave it out |
|---|---|---|
| `primary` | `daily` or `hourly` on the card. The other one opens in a pop-up. | `daily` |
| `rain_position` | `behind` or `below`, for the columns and lines styles | `behind` |
| `daily_full_rain` | The day's rain that fills the rain shading completely | 1 in, or 25 mm |
| `hourly_full_rain` | The hour's rain that fills the rain shading completely | 0.25 in, or 6 mm |
| `days` | How many days to show, on the card or in the pop-up | `7` |
| `hours` | How many hours to list, on the card or in the pop-up | `24` |
| `visible_hours` | When the hours are on the card, how many you see before you scroll | `8` |
| `show_header` | `false` hides the "Forecast" heading and the Daily and Hourly buttons | `true` |
| `show_icons` | `false` hides the weather pictures in the forecast | `true` |

The two rain amounts use your weather entity's rain unit. If one day or hour in view is wetter than the full amount, the scale stretches to fit it.

For example, this shows 5 days and 12 hours, with no weather pictures:

```yaml
type: custom:isobar-weather-card
entity: weather.home
forecast:
  days: 5
  hours: 12
  show_icons: false
```

About these settings:

- `days`, `hours` and `visible_hours` are whole numbers above 0.
- Your weather service decides how far ahead it looks. If you ask for 10 days and it sends 7, you see 7.
- Many days side by side get narrow. With `columns` or `lines`, text can overlap from about 10 days on a phone-sized card (360 pixels wide), or from about 12 days on a card 480 pixels wide. Use the `rows` style to show that many.
- When the hours are on the card, you see 8 at a time. Scroll to see the rest. Set `visible_hours` to see more or fewer. For example, `hours: 24` and `visible_hours: 5` lists 24 hours and shows 5 at once. This does not change the pop-up window that the card itself opens.
- **Hiding the heading also removes the way into the pop-up.** The Daily and Hourly buttons are the only way to open it. If you hide them, you only see what is on the card.
- Without weather pictures, the forecast does not show if a day or hour is sunny or cloudy. The top part of the card still shows the weather now, and rain chances still show.
- The picture in the "No daily forecast" and "Forecast unavailable" messages stays.

## Choose what a tap does

An "item" is one thing on the card that you can tap, such as the temperature or the pressure. A tap normally opens a details window. Home Assistant calls this "more info". What the window shows depends on the item:

- **Readings, such as temperature or pressure:** your sensor if you set one. If not, your weather entity.
- **Condition, today's high and today's low:** your weather entity.
- **Rain today and rain rate:** your sensor. The weather entity does not fill these in.
- **Sun:** Home Assistant's `sun.sun` entity.
- **Lightning:** your lightning sensors only, never the weather entity. The title opens the first one that has a value, in this order: distance, time of the last strike, number of strikes.

You can change what a tap does.

**In the settings screen:**

1. Open the card's editor.
2. Open **Tap actions**.
3. Find the item. The line under its name says what it opens now.
4. Pick a **Tap action**. For "more info" and "toggle" you can also pick **Another entity**.

**In YAML:** put the item under `actions:`.

```yaml
actions:
  pressure:
    tap_action:
      action: navigate
      navigation_path: /lovelace/weather
  humidity:
    tap_action:
      action: toggle
      entity: switch.bathroom_fan
```

Here a tap on the pressure goes to another dashboard page. A tap on the humidity turns a fan on or off.

### Items

| Item | What it is |
|---|---|
| `temperature` | The big temperature |
| `feels_like` | The "Feels" temperature |
| `condition` | The weather picture and words, such as "Sunny" |
| `high`, `low` | Today's highest and lowest temperature |
| `humidity`, `dew_point` | Moisture readings |
| `wind_speed`, `wind_direction`, `wind_gust` | Wind readings. The compass ring is the direction. |
| `pressure` | Air pressure |
| `rain_today` | Rain so far today |
| `rain_rate` | How hard it is raining, including the "Rain started" note |
| `sun` | The sunrise and sunset part |
| `lightning` | The title of the lightning note, which shows the distance |
| `lightning_strikes`, `lightning_time` | The number of strikes, and when the last one was |

One setting works everywhere that item appears. A wrong item name shows an error on the card.

The days and hours of the forecast cannot be changed. They always open your weather entity.

### Actions

| `action` | What a tap does | What else to write |
|---|---|---|
| `more-info` | Opens the details window | `entity`, if you want a different one |
| `toggle` | Turns something on or off | `entity`: a thing that can be switched, such as a light or a switch. A sensor or weather entity cannot be switched. |
| `navigate` | Goes to another dashboard page | `navigation_path` |
| `url` | Opens a web page | `url_path` |
| `perform-action` | Runs a Home Assistant action, such as running a script. The old name `call-service` also works. | `perform_action`, and `target` or `data` if it needs them |
| `assist` | Opens Assist, Home Assistant's voice and chat helper | Nothing |
| `none` | Does nothing | Nothing |
| `fire-dom-event` | Sends a signal that some custom cards and browser extras (called "frontend plugins") listen for. You can only set this in YAML. | What that card or plugin asks for |

To be asked "are you sure?" before the action runs, add `confirmation:` under `tap_action:`. For example:

```yaml
actions:
  humidity:
    tap_action:
      action: toggle
      entity: switch.bathroom_fan
      confirmation:
        text: Switch the fan?
```

The actions and `confirmation` are the same ones Home Assistant's own cards use.

There are no hold or double-tap actions. You cannot run several actions from one tap, and you cannot write JavaScript.

## Change the card's height

This works on a "Sections" dashboard (the kind where you drag cards into columns).

1. Open the card's editor.
2. Click the **Layout** tab.
3. Turn off **Use recommended size**.
4. Turn off **Fit height to content**.
5. Drag the height bar. One step is one "row". More rows make a taller card.

**Dragging stops at 8 rows.** That is how Home Assistant's height bar works. A card can be up to 24 rows tall. To go past 8, do one of these:

- Use the arrow keys. First click the height bar. The click sets the height to the spot you clicked (8 rows at most). Then press the up or right arrow key. Each press adds one row. If you touch the bar again, the height drops back to 8 rows or less.
- Click **Show code editor** and type the number:

```yaml
grid_options:
  rows: 14
```

If you already see `grid_options:` there, do not add it again. Add or change only the `rows:` line under it.

A number above 24 shows as 24 rows on the dashboard.

Above 8 rows, the blue box in Home Assistant's height drawing sticks out below its frame, near the switches under it. This is normal.

The forecast takes up the space that is left:

- A list of hours, or days in the `rows` style, shows as many lines as fit. Scroll to see the rest. It always keeps room for about 3 lines. `visible_hours` and `--isobar-hourly-card-height` are not used here.
- If there are only a few lines, you see empty space under them.
- The `columns` and `lines` day pictures get taller. They never get shorter than usual.
- If you make the card too short for everything in it, the whole card scrolls. A list inside it still scrolls too, so you may see two scroll bars. Make the card taller to fix this.

**A card inside a box or a pop-up cannot be given a height this way.** A "box" is a card that holds other cards, such as a vertical stack. For a list of hours there, use the `visible_hours` setting instead:

```yaml
forecast:
  primary: hourly
  visible_hours: 5
```

You can also set the height in a theme with `isobar-hourly-card-height`. If a card has `visible_hours`, that wins over the theme.

Turn **Use recommended size** back on to make the card fit its content again.

If Home Assistant says "This card does not fully support resizing yet", check which editor you have open. You may be editing a box that holds the card, such as a stack or a pop-up, and not the card itself.

## Change colors and sizes

Most colors, sizes and spaces have a name that starts with `--isobar-`. These are called "theme variables". A few things that line parts up are fixed. If you set nothing, the card follows your Home Assistant theme.

To change them, add them to a Home Assistant theme. Leave off the two dashes at the start:

```yaml
frontend:
  themes:
    My weather theme:
      isobar-accent: "#e5744b"
      isobar-radius: "20px"
      isobar-temperature-size: "96px"
```

Then restart Home Assistant (or run the **Reload themes** action) and pick the theme.

### All theme variables

"Theme `--name`" means the card copies that value from your theme. Where several sizes are listed, the card uses a different one for each layout. Setting the variable changes all of them.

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

## When something looks wrong

- **A dash instead of a number:** the sensor you picked is missing or has no value.
- **Faded numbers and "Station not reporting":** your station has been silent longer than `stale_after`.
- **Only the pressure is faded, with no message:** the pressure sensor has not reported for 3 hours. Its rising or falling note goes away too. This can happen to a working sensor that only reports when the number changes.
- **A rain box with only a percentage:** there is a chance of rain, but no amount is expected. A very small amount shows as "<0.01 in" or "<0.1 mm".
- **"Forecast not updated since":** your weather service has stopped sending new data.
- **No rain amounts:** some weather services do not send them. The card then shows the chance only.
- **The card does not appear after an update:** reload the page, or clear your browser's cache.

## For developers

You need Node.js 22.13 or a later version 22, or Node.js 24 (the automatic checks use 24).

```sh
npm ci
npm run check   # types, lint, tests and build
npm run build:demo   # then open dev/index.html to try made-up data
```

The automatic tests do not check how things are laid out. After a change to sizes or styles, look at the demo page in a browser. Add `?rows=10` to draw the card at a set height.

The built card is `dist/isobar-weather-card.js`. To publish a version, change the version in `package.json` and `package-lock.json`, then push a matching tag such as `v0.1.0`.

## License

[MIT license](https://github.com/mwolter805/isobar-weather-card/blob/main/LICENSE). The card includes [Lit](https://lit.dev), which has the BSD 3-Clause license.
