# Isobar weather card

A weather card for Home Assistant dashboards. It shows the current weather, readings from your own weather station, the sun's day and the forecast. Tap any value to open its details.

![The card with its default look, on a dark theme](images/card-dark.png)

The name is just a weather word: the card draws no isobars and no weather maps.

## Features

- Works with only a weather entity. Add your own sensors and the card uses them first.
- Warns when your station stops reporting, instead of showing old numbers as current.
- Daily forecast on the card with an hourly pop-up, or the other way round.
- Several looks for each part of the card, and four icon styles.
- Follows your Home Assistant theme, units and 12 or 24 hour clock.
- A visual editor, so you do not have to write YAML.

Limits: English only, no history graphs.

Tested on Home Assistant 2026.11.3 and 2026.12.2, on a Mac (including Safari), an iPhone and Android tablets. Not tested: Home Assistant releases before 2026.11.

## Screenshots

These use made-up weather data.

| Light theme | Hourly pop-up |
|---|---|
| ![The default card on a light theme](images/card-light.png) | ![Hourly forecast in a pop-up window](images/hourly-popup.png) |

| Compass header, gauges, sun path, forecast lines and alerts | List readings, forecast rows and line icons |
|---|---|
| ![A compass header, gauge readings, a sun path and forecast lines](images/styles-compass-gauges.png) | ![List readings and a forecast in rows](images/styles-list-rows.png) |

When the station stops reporting, the card says so:

![The card showing "Station not reporting"](images/station-quiet.png)

## Installation

### Marketplace

The Marketplace is what HACS became in Home Assistant 2026.11. Isobar is not in its default list yet, so add it by its link:

1. Go to **Settings → Marketplace**. You need to be an administrator.
2. Choose **Add from link** (top right).
3. Enter `https://github.com/mwolter805/isobar-weather-card` as the **GitHub link** and choose **Add**. If asked for a type, choose **Dashboard**.
4. Open **Isobar Weather Card** and choose **Install**, then **Install** again in the dialog.
5. Reload your browser.

### Manual

1. Download `isobar-weather-card.js` from the [latest release](https://github.com/mwolter805/isobar-weather-card/releases/latest).
2. Copy it into the `www` folder of your Home Assistant configuration folder. If there is no `www` folder, create it and restart Home Assistant.
3. Go to **Settings → Dashboards**, open the three-dot menu and choose **Resources**.
4. Choose **Add resource**, enter `/local/isobar-weather-card.js` and select **JavaScript module**.
5. Reload your browser.

To update, replace the file and change the resource address to something new, such as `/local/isobar-weather-card.js?v=2`, so the browser fetches the new file.

## Adding the card

Edit a dashboard, choose **Add card** and search for **Isobar**. The card picks a weather entity for you; change anything in the visual editor.

The shortest YAML is:

```yaml
type: custom:isobar-weather-card
entity: weather.home
```

A fuller example. Use your own entity names:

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

## Configuration

You need a weather entity or at least one sensor. Everything else is optional. A misspelled top-level setting is reported on the card.

| Setting | Description | Default |
|---|---|---|
| `entity` | Weather entity. Provides the forecast and any reading you have no sensor for. | Only your sensors are shown |
| `name` | Place name shown at the top | The weather entity's name (the compass header shows no name) |
| `sensors` | Your own sensors; see [Sensors](#sensors) | Readings come from the weather entity |
| `sections` | Which parts to show, their order and look; see [Sections](#sections) | Header, readings, sun, forecast |
| `forecast` | Forecast options; see [Forecast](#forecast) | Daily on the card, rain behind |
| `icons` | `flat`, `line`, `duotone` or `ha` (Home Assistant's own icons) | `flat` |
| `stale_after` | Minutes without an update before the station counts as not reporting | `30` |
| `actions` | What a tap on each item does; see [Tap actions](#tap-actions) | A tap opens the item's details |

### Sensors

Set these under `sensors:`.

| Name | Reading |
|---|---|
| `temperature` | Air temperature |
| `feels_like` | Apparent temperature |
| `humidity` | Relative humidity |
| `dew_point` | Dew point |
| `wind_speed` | Wind speed |
| `wind_gust` | Wind gust |
| `wind_direction` | Direction the wind comes from, in degrees |
| `pressure` | Air pressure |
| `rain_today` | Rain so far today |
| `rain_rate` | Current rain rate |
| `lightning_distance` | Distance of the last strike |
| `lightning_strikes` | Number of strikes |
| `lightning_time` | Time of the last strike |

Use a sea-level pressure sensor if you have one. Many stations also report the pressure where they sit, which is a different number and will not match the forecast.

The rising, steady or falling note needs a `pressure` sensor. It compares against the last 3 hours of Home Assistant history.

### Sections

Each item under `sections:` has a `type` and a `style`. The first style listed is the default.

| `type` | Shows | `style` |
|---|---|---|
| `now` | The current weather | `almanac`, `instrument` (with a wind compass) |
| `readings` | Station readings | `strip`, `list`, `gauges` |
| `sun` | Sunrise and sunset, from `sun.sun` | `bar`, `path` |
| `forecast` | The forecast | `columns`, `lines`, `rows` |
| `alerts` | Lightning and "rain started" notes, shown only while something is happening | `pills` |

`alerts` is not shown unless you add it. A section with nothing to show is hidden.

### Forecast

Set these under `forecast:`.

| Name | Description | Default |
|---|---|---|
| `primary` | `daily` or `hourly` on the card; the other opens in a pop-up | `daily` |
| `rain_position` | `behind` or `below`, for the `columns` and `lines` styles | `behind` |
| `daily_full_rain` | Daily rain that fills the rain shading completely | 1 in or 25 mm |
| `hourly_full_rain` | Hourly rain that fills the rain shading completely | 0.25 in or 6 mm |
| `days` | Number of days shown, on the card and in the pop-up | `7` |
| `hours` | Number of hours listed, on the card and in the pop-up | `24` |
| `visible_hours` | Hours visible before scrolling, when hours are on the card | `8` |
| `show_header` | `false` hides the "Forecast" heading and the Daily and Hourly buttons | `true` |
| `show_icons` | `false` hides the weather icons in the forecast | `true` |

Notes:

- The two rain amounts use the weather entity's rain unit. If a day or hour in view is wetter than the full amount, the scale stretches to fit it.
- `days`, `hours` and `visible_hours` are whole numbers above 0. Your weather service decides how far ahead it forecasts: if you ask for 10 days and it sends 7, you see 7.
- With `columns` or `lines`, text can overlap from about 10 days on a 360 px wide card and about 12 days on a 480 px wide card. Use `rows` for more.
- Hiding the heading also hides the Daily and Hourly buttons, which are the only way to open the pop-up.
- Without icons, the forecast no longer shows whether a day or hour is sunny or cloudy. Rain chances still show. The icon in the "No daily forecast" and "Forecast unavailable" messages stays.

For example, five days and twelve hours without icons:

```yaml
type: custom:isobar-weather-card
entity: weather.home
forecast:
  days: 5
  hours: 12
  show_icons: false
```

## Tap actions

By default a tap opens Home Assistant's "more info" dialog. Which entity it shows depends on the item:

- **Readings such as temperature or pressure:** your sensor if you set one, otherwise the weather entity.
- **Condition, today's high and low:** the weather entity.
- **Rain today and rain rate:** your sensor. The weather entity does not fill these in.
- **Sun:** `sun.sun`.
- **Lightning:** your lightning sensors only, never the weather entity. The title opens the first one that has a value: distance, then time of the last strike, then number of strikes.

You can change this per item. In the visual editor, open **Tap actions**; the line under each item says what it opens now. In YAML, use `actions:`:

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

A setting applies everywhere its item appears. An unknown item name shows an error on the card. Forecast days and hours always open the weather entity and cannot be changed.

| Item | What it is |
|---|---|
| `temperature` | The large temperature |
| `feels_like` | The "Feels" temperature |
| `condition` | The weather icon and words, such as "Sunny" |
| `high`, `low` | Today's high and low |
| `humidity`, `dew_point` | Moisture readings |
| `wind_speed`, `wind_direction`, `wind_gust` | Wind readings. The compass ring is the direction. |
| `pressure` | Air pressure |
| `rain_today` | Rain so far today |
| `rain_rate` | Rain rate, including the "Rain started" note |
| `sun` | The sunrise and sunset part |
| `lightning` | The lightning note's title, which shows the distance |
| `lightning_strikes`, `lightning_time` | Number of strikes; time of the last one |

| `action` | What a tap does | Also set |
|---|---|---|
| `more-info` | Opens the details dialog | `entity`, for a different one |
| `toggle` | Switches something on or off | `entity`: something that can be switched, such as a light or switch. Sensors and weather entities cannot. |
| `navigate` | Goes to another dashboard page | `navigation_path` |
| `url` | Opens a web page | `url_path` |
| `perform-action` | Runs a Home Assistant action, such as a script. The old name `call-service` also works. | `perform_action`, plus `target` or `data` if needed |
| `assist` | Opens Assist | Nothing |
| `none` | Does nothing | Nothing |
| `fire-dom-event` | Sends an event that some custom cards and frontend plugins listen for. YAML only. | Whatever the listener expects |

To ask "are you sure?" first, add `confirmation:` under `tap_action:`:

```yaml
actions:
  humidity:
    tap_action:
      action: toggle
      entity: switch.bathroom_fan
      confirmation:
        text: Switch the fan?
```

The actions and `confirmation` work as in Home Assistant's own cards. There are no hold or double-tap actions, you cannot run several actions from one tap, and you cannot write JavaScript.

## Card height

On a Sections dashboard you can give the card a set height:

1. Open the card's editor and go to the **Layout** tab.
2. Turn off **Use recommended size** and **Fit height to content**.
3. Drag the height bar. One step is one row.

Home Assistant's height bar stops at 8 rows, but the card accepts up to 24. To go higher, either click the bar and press the up or right arrow key (each press adds a row; touching the bar again drops the height back to 8 rows or less), or use **Show code editor** and set:

```yaml
grid_options:
  rows: 14
```

If `grid_options:` is already there, change only its `rows:` line. A number above 24 shows as 24 rows.

The forecast fills the space that is left:

- A list of hours, or days in the `rows` style, shows as many lines as fit and scrolls for the rest. It always keeps room for about 3 lines. `visible_hours` and `--isobar-hourly-card-height` are ignored.
- With few lines, empty space shows under them.
- The day icons in `columns` and `lines` get taller but never shorter than usual.
- If the card is too short for everything in it, the whole card scrolls, and a list inside it may scroll too. Make the card taller to fix this.

A card inside a container such as a vertical stack, or in a pop-up, cannot be given a height this way. For hours there, use `visible_hours` instead:

```yaml
forecast:
  primary: hourly
  visible_hours: 5
```

You can also set the height in a theme with `--isobar-hourly-card-height`; `visible_hours` wins over it. Turn **Use recommended size** back on to fit the content again.

If Home Assistant says "This card does not fully support resizing yet", you are probably editing the stack or pop-up that holds the card, not the card itself.

## Theming

Colors, sizes and spacing can be changed with `--isobar-` theme variables. See [docs/theming.md](docs/theming.md) for how to set them and the full list.

## Troubleshooting

- **A dash instead of a number:** the sensor you chose is missing or has no value.
- **Faded numbers and "Station not reporting":** the station has been silent for longer than `stale_after`.
- **Only the pressure is faded, with no message:** the pressure sensor has not reported for 3 hours, and its trend note disappears too. This can happen to a working sensor that only reports when its value changes.
- **A rain box with only a percentage:** rain is possible but no amount is expected. A very small amount shows as "<0.01 in" or "<0.1 mm".
- **"Forecast not updated since":** your weather service has stopped sending new data.
- **No rain amounts:** some weather services do not send them, so the card shows only the chance.
- **The card does not appear after an update:** reload the page or clear your browser's cache.

## Development

Requires Node.js 22.13 or a later 22.x, or Node.js 24 (CI uses 24).

```sh
npm ci
npm run check        # types, lint, tests and build
npm run build:demo   # then open dev/index.html to try made-up data
```

The automated tests do not check layout. After changing sizes or styles, look at the demo page in a browser; add `?rows=10` to draw the card at a set height.

The built card is `dist/isobar-weather-card.js`. To release, change the version in `package.json` and `package-lock.json`, then push a matching tag such as `v0.1.0`.

## License

[MIT](LICENSE). The card includes [Lit](https://lit.dev), which is under the BSD 3-Clause license.
