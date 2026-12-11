/** The visual editor, built from Home Assistant's own form selectors. */
import { css, html, LitElement, nothing } from "lit";
import {
  ACTION_ITEMS,
  ALERT_KEYS,
  COUNT_KEYS,
  DEFAULT_COUNTS,
  DEFAULT_STALE_AFTER,
  FORECAST_PRIMARY,
  FULL_RAIN_KEYS,
  ICON_FAMILIES,
  normalizeConfig,
  RAIN_POSITIONS,
  SECTION_STYLES,
  SENSOR_KEYS,
  SHOW_KEYS,
  type ActionItem,
  type SectionType,
} from "../config";
import { defaultFullRain } from "../data/forecast";
import { E, S } from "../strings";
import type { HomeAssistant } from "../types";
import {
  addSection,
  applyForm,
  checkShape,
  defaultTarget,
  formCanShow,
  formData,
  moveSection,
  parseAmount,
  parseCount,
  removeSection,
  sectionsOf,
  setStyle,
  setTap,
  styleOf,
  takesEntity,
  tapOf,
  type FormData,
  type RawConfig,
} from "./model";

export const EDITOR_TAG = "isobar-weather-card-editor";

const ICON_UP = "M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z";
const ICON_DOWN = "M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z";
const ICON_REMOVE = "M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z";

const select = (values: readonly string[]) => ({
  select: {
    mode: "dropdown",
    options: values.map((value) => ({ value, label: E.options[value] ?? value })),
  },
});

const entityField = (name: string) => ({
  name,
  selector: { entity: { filter: { domain: ["sensor", "number", "input_number"] } } },
});

const MAIN_SCHEMA = [
  { name: "entity", selector: { entity: { filter: { domain: "weather" } } } },
  { name: "name", selector: { text: {} } },
  { name: "sensors", type: "expandable", title: E.stationSensors, schema: SENSOR_KEYS.map(entityField) },
  { name: "sensors", type: "expandable", title: E.lightningSensors, schema: ALERT_KEYS.map(entityField) },
];

// A text box on purpose: Home Assistant's number box rewrites a part-typed "0.05".
const amountBox = (unit: string) => ({ text: { suffix: unit } });

/** Every number typed into a text box. */
const AMOUNT_KEYS = [...FULL_RAIN_KEYS, ...COUNT_KEYS, "stale_after"] as const;
type AmountKey = (typeof AMOUNT_KEYS)[number];

const isCount = (key: AmountKey): key is (typeof COUNT_KEYS)[number] =>
  (COUNT_KEYS as readonly string[]).includes(key);

const parserFor = (key: AmountKey) => (isCount(key) ? parseCount : parseAmount);

/** Where an amount sits in the form's data. */
const amountHolder = (data: FormData, key: AmountKey): Record<string, unknown> =>
  key === "stale_after" ? (data as unknown as Record<string, unknown>) : data.forecast;

/** The rain fields are in the forecast's own unit, so the form follows the weather entity. */
const optionSchema = (rainUnit: string) => [
  { name: "icons", required: true, selector: select(ICON_FAMILIES) },
  {
    name: "forecast",
    type: "expandable",
    title: E.forecastOptions,
    expanded: true,
    schema: [
      { name: "primary", required: true, selector: select(FORECAST_PRIMARY) },
      { name: "rain_position", required: true, selector: select(RAIN_POSITIONS) },
      ...COUNT_KEYS.map((name) => ({ name, selector: { text: {} } })),
      ...SHOW_KEYS.map((name) => ({ name, selector: { boolean: {} } })),
      ...FULL_RAIN_KEYS.map((name) => ({ name, selector: amountBox(rainUnit) })),
    ],
  },
  { name: "stale_after", selector: amountBox(E.minutes) },
];

const label = (field: { name: string }) => E.fields[field.name] ?? field.name;

const ACTION_SCHEMA = [{ name: "tap_action", selector: { ui_action: { default_action: "more-info" } } }];
const ACTION_ENTITY_SCHEMA = [...ACTION_SCHEMA, { name: "entity", selector: { entity: {} } }];

const actionLabel = (field: { name: string }) => (field.name === "entity" ? E.otherEntity : E.tapAction);
const actionHelper = (field: { name: string }) => (field.name === "entity" ? E.otherEntityHelp : undefined);

function opens(config: RawConfig, item: ActionItem): string {
  const target = defaultTarget(config, item);
  if (target.kind === "nothing") return E.opensNothing;
  if (target.kind === "weather") return E.opensWeather(target.entity);
  if (target.kind === "weather-fallback") return E.opensWeatherFallback(target.entity);
  return E.opensSensor(target.entity);
}

export class IsobarWeatherCardEditor extends LitElement {
  static override properties = {
    hass: { attribute: false },
    _config: { state: true },
    _actionsOpened: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
    }
    h3 {
      margin: 24px 0 8px;
      font-size: 1rem;
      font-weight: 500;
    }
    ha-form {
      display: block;
    }
    ha-form + h3,
    .options {
      margin-top: 24px;
    }
    .section {
      display: flex;
      align-items: center;
      gap: 4px;
      margin-bottom: 8px;
    }
    .section ha-form {
      flex: 1;
      min-width: 0;
    }
    .add {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .add button {
      font: inherit;
      color: var(--primary-color);
      background: none;
      border: 1px solid var(--divider-color);
      border-radius: 18px;
      padding: 6px 14px;
      min-height: 36px;
      cursor: pointer;
    }
    .actions {
      display: block;
      margin-top: 24px;
    }
    .hint,
    .opens,
    .yaml {
      margin: 4px 0 8px;
      color: var(--secondary-text-color);
    }
    .action {
      padding: 12px 0;
      border-top: 1px solid var(--divider-color);
    }
    .action h4 {
      margin: 0;
      font-size: 1rem;
      font-weight: 500;
    }
    .problem {
      margin: 0 0 12px;
      color: var(--error-color);
    }
  `;

  declare hass?: HomeAssistant;
  declare _config?: RawConfig;
  /** The action forms are many, so they are built only once the panel has been opened. */
  declare _actionsOpened?: boolean;
  /**
   * Items whose form the user has clicked, typed or dropped text in. Home Assistant's action form can
   * report a change as it loads, filling in defaults, which must not rewrite the YAML.
   */
  private _touched = new Set<ActionItem>();
  /** What was last typed into each amount box, kept while it still means what is saved. */
  private _typed: Partial<Record<AmountKey, string>> = {};

  private _data(): FormData {
    const data = formData(this._config!);
    for (const key of AMOUNT_KEYS) {
      const typed = this._typed[key];
      const holder = amountHolder(data, key);
      if (typed !== undefined && parserFor(key)(typed) === parserFor(key)(holder[key])) holder[key] = typed;
    }
    return data;
  }

  setConfig(config: unknown): void {
    checkShape(config);
    this._config = config;
  }

  private _change(config: RawConfig): void {
    if (config === this._config) return;
    this._config = config;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  private _formChanged(event: CustomEvent<{ value: Partial<FormData> }>, keys: (keyof FormData)[]): void {
    event.stopPropagation();
    // Each form holds only some settings; the others keep their present values.
    const before = this._data();
    const next = { ...before } as unknown as Record<string, unknown>;
    for (const key of keys) next[key] = (event.detail.value as Record<string, unknown>)[key];
    const after = { ...next, forecast: next.forecast ?? {} } as unknown as FormData;
    for (const key of AMOUNT_KEYS) {
      const value = amountHolder(after, key)[key];
      if (value !== amountHolder(before, key)[key]) this._typed[key] = String(value ?? "");
    }
    this._change(applyForm(this._config!, next as Partial<FormData>));
    this.requestUpdate();
  }

  /** What the card itself would say about these settings. */
  private _problem(): string | undefined {
    const data = this._data();
    const bad = AMOUNT_KEYS.find((key) => {
      const value = amountHolder(data, key)[key];
      return value !== undefined && value !== "" && parserFor(key)(value) === undefined;
    });
    if (bad && this._typed[bad] !== undefined) return (isCount(bad) ? E.badCount : E.badAmount)(E.fields[bad]);
    try {
      const { unknown } = normalizeConfig(this._config);
      return unknown.length ? S.unknownSettings(unknown.join(", ")) : undefined;
    } catch (error) {
      return (error as Error).message;
    }
  }

  private _renderSections() {
    const sections = sectionsOf(this._config!);
    const missing = (Object.keys(SECTION_STYLES) as SectionType[]).filter(
      (type) => !sections.some((s) => s.type === type),
    );
    return html`<h3>${E.sections}</h3>
      ${sections.map((section, index) => {
        const name = E.sectionNames[section.type];
        const button = (cls: string, path: string, text: string, disabled: boolean, run: () => RawConfig) =>
          html`<ha-icon-button
            class=${cls}
            .path=${path}
            .label=${text}
            .disabled=${disabled}
            @click=${() => this._change(run())}
          ></ha-icon-button>`;
        return html`<div class="section" data-section=${section.type}>
          <ha-form
            .hass=${this.hass}
            .data=${{ style: styleOf(section) }}
            .schema=${[{ name: "style", required: true, selector: select(SECTION_STYLES[section.type]) }]}
            .computeLabel=${() => E.styleLabel(name)}
            @value-changed=${(event: CustomEvent<{ value: { style: string } }>) => {
              event.stopPropagation();
              this._change(setStyle(this._config!, index, event.detail.value.style));
            }}
          ></ha-form>
          ${button("up", ICON_UP, E.moveUp(name), index === 0, () => moveSection(this._config!, index, -1))}
          ${button("down", ICON_DOWN, E.moveDown(name), index === sections.length - 1, () =>
            moveSection(this._config!, index, 1),
          )}
          ${button("remove", ICON_REMOVE, E.remove(name), sections.length === 1, () =>
            removeSection(this._config!, index),
          )}
        </div>`;
      })}
      ${missing.length
        ? html`<div class="add">
            ${missing.map(
              (type) =>
                html`<button type="button" data-add=${type} @click=${() => this._change(addSection(this._config!, type))}>
                  ${E.add(E.sectionNames[type])}
                </button>`,
            )}
          </div>`
        : nothing}`;
  }

  private _renderAction(item: ActionItem) {
    const tap = tapOf(this._config!, item);
    // Heard on the way down, so a control that stops the event cannot hide it.
    const touch = { handleEvent: () => void this._touched.add(item), capture: true };
    // The input events cover dropped or autofilled text, which needs no click or key in the form.
    return html`<div
      class="action"
      data-item=${item}
      @pointerdown=${touch}
      @keydown=${touch}
      @click=${touch}
      @beforeinput=${touch}
      @input=${touch}
    >
      <h4>${E.items[item]}</h4>
      <p class="opens">${opens(this._config!, item)}</p>
      ${formCanShow(tap)
        ? html`<ha-form
            .hass=${this.hass}
            .data=${{ tap_action: tap, entity: tap?.entity }}
            .schema=${takesEntity(tap) ? ACTION_ENTITY_SCHEMA : ACTION_SCHEMA}
            .computeLabel=${actionLabel}
            .computeHelper=${actionHelper}
            @value-changed=${(event: CustomEvent<{ value: { tap_action?: unknown; entity?: unknown } }>) => {
              event.stopPropagation();
              if (this._touched.has(item)) this._change(setTap(this._config!, item, event.detail.value));
            }}
          ></ha-form>`
        : html`<p class="yaml">${E.writtenInYaml}</p>`}
    </div>`;
  }

  private _renderActions() {
    return html`<ha-expansion-panel
      class="actions"
      outlined
      .header=${E.actionsTitle}
      @expanded-changed=${(event: CustomEvent<{ expanded: boolean }>) => {
        if (event.detail.expanded) this._actionsOpened = true;
      }}
    >
      <p class="hint">${E.actionsHint}</p>
      ${this._actionsOpened ? ACTION_ITEMS.map((item) => this._renderAction(item)) : nothing}
    </ha-expansion-panel>`;
  }

  private _rainUnit(): string {
    const entity = this._config?.entity;
    const state = typeof entity === "string" ? this.hass?.states[entity] : undefined;
    return String(state?.attributes.precipitation_unit ?? "");
  }

  private _helper = (field: { name: string }): string | undefined => {
    const unit = this._rainUnit();
    // Without a known unit the default cannot be named.
    if (field.name === "daily_full_rain") return E.fullRain("day", unit && `${defaultFullRain(unit, "daily")} ${unit}`);
    if (field.name === "hourly_full_rain") return E.fullRain("hour", unit && `${defaultFullRain(unit, "hourly")} ${unit}`);
    if (field.name === "days" || field.name === "hours") return E.count(field.name, DEFAULT_COUNTS[field.name]);
    if (field.name === "visible_hours") return E.visibleHours(DEFAULT_COUNTS.visible_hours);
    if (field.name === "stale_after") return E.emptyFor(`${DEFAULT_STALE_AFTER} ${E.minutes}`);
    return E.helpers[field.name];
  };

  override render() {
    if (!this.hass || !this._config) return nothing;
    const data = this._data();
    const problem = this._problem();
    return html`${problem ? html`<p class="problem" role="alert">${problem}</p>` : nothing}
      <ha-form
        class="main"
        .hass=${this.hass}
        .data=${data}
        .schema=${MAIN_SCHEMA}
        .computeLabel=${label}
        .computeHelper=${this._helper}
        @value-changed=${(e: CustomEvent<{ value: Partial<FormData> }>) =>
          this._formChanged(e, ["entity", "name", "sensors"])}
      ></ha-form>
      ${this._renderSections()}
      <ha-form
        class="options"
        .hass=${this.hass}
        .data=${data}
        .schema=${optionSchema(this._rainUnit())}
        .computeLabel=${label}
        .computeHelper=${this._helper}
        @value-changed=${(e: CustomEvent<{ value: Partial<FormData> }>) =>
          this._formChanged(e, ["icons", "forecast", "stale_after"])}
      ></ha-form>
      ${this._renderActions()}`;
  }
}

if (!customElements.get(EDITOR_TAG)) customElements.define(EDITOR_TAG, IsobarWeatherCardEditor);
