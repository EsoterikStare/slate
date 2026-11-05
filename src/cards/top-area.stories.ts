// Clock + weather arranged the way slate-layout will place them: clock and
// current conditions side by side, the forecast strip full-width beneath.
// --slate-unit is set by hand here (1% of 1080px), as slate-layout will.

import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { createFakeHass } from '../ha/fake-hass';
import { forecast, weatherEntity } from '../stories/fixtures';
import { HA_CONDITIONS } from '../weather/conditions';
import './slate-clock';
import './slate-weather';

// Met.no forecasts an amount of rain but no chance, so Slate shows the amount.
const amounts = [0, 0.02, 0.35, 1.2, 0.6, 0, 0];
const metNoForecast = forecast.map(({ precipitation_probability: _, ...f }, i) => ({ ...f, precipitation: amounts[i] }));

const makeHass = (condition: string, night: boolean, rain: Args['rain']) => {
  const entity = weatherEntity(condition);
  return createFakeHass({
    entities: {
      'weather.forecast_home': { ...entity, attributes: { ...entity.attributes, precipitation_unit: 'in' } },
      'sun.sun': { state: night ? 'below_horizon' : 'above_horizon' },
    },
    forecasts: { 'weather.forecast_home': rain === 'amount' ? metNoForecast : forecast },
  });
};

interface Args {
  condition: string;
  night: boolean;
  forecast_days: number;
  unit: 'F' | 'C';
  time_format: 12 | 24;
  animations: boolean;
  scale: number;
  /** What the weather source forecasts: a chance of rain, or only an amount (Met.no). */
  rain: 'chance' | 'amount';
}

const meta: Meta<Args> = {
  title: 'Cards/Top area (clock + weather)',
  parameters: { layout: 'fullscreen' },
  argTypes: {
    condition: { control: 'select', options: [...HA_CONDITIONS] },
    forecast_days: { control: { type: 'range', min: 0, max: 7 } },
    unit: { control: 'inline-radio', options: ['F', 'C'] },
    time_format: { control: 'inline-radio', options: [12, 24] },
    scale: { control: { type: 'range', min: 0.6, max: 1.6, step: 0.05 } },
    rain: { control: 'inline-radio', options: ['chance', 'amount'] },
  },
  args: { condition: 'partlycloudy', night: false, forecast_days: 5, unit: 'F', time_format: 12, animations: true, scale: 1, rain: 'chance' },
  render: (args) => {
    const hass = makeHass(args.condition, args.night, args.rain);
    const clock = document.createElement('slate-clock');
    clock.setConfig({ type: 'custom:slate-clock', time_format: args.time_format });
    const current = document.createElement('slate-weather');
    current.setConfig({
      type: 'custom:slate-weather',
      entity: 'weather.forecast_home',
      show: 'current',
      unit: args.unit,
      current: ['feels_like', 'precipitation'],
      animations: args.animations,
    });
    current.hass = hass;
    const strip = document.createElement('slate-weather');
    strip.setConfig({
      type: 'custom:slate-weather',
      entity: 'weather.forecast_home',
      show: 'forecast',
      forecast_days: args.forecast_days,
      forecast_precipitation: true,
      unit: args.unit,
      animations: args.animations,
    });
    strip.hass = hass;
    return html`
      <div
        style="width: 1080px; padding: 32px; box-sizing: border-box; --slate-unit: 10.8px; --slate-scale: ${args.scale};
               background: linear-gradient(160deg, #3b5a40 0%, #2a3b2c 60%, #4a4235 100%); min-height: 760px"
      >
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 24px">
          <div>${clock}</div>
          <div>${current}</div>
        </div>
        ${strip}
      </div>
    `;
  },
};
export default meta;

export const Day: StoryObj<Args> = {};
export const Night: StoryObj<Args> = { args: { condition: 'clear-night', night: true } };
export const Celsius24h: StoryObj<Args> = { args: { unit: 'C', time_format: 24, condition: 'snowy' } };
export const Static: StoryObj<Args> = { args: { animations: false } };
export const RainAmounts: StoryObj<Args> = { args: { rain: 'amount', condition: 'rainy' } };
