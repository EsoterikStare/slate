# Slate

**A family calendar for the wall, built for Home Assistant.** Slate is a set
of custom dashboard cards for a portrait, wall-mounted, display-only screen:
the weeks ahead along the bottom, the clock and weather above them, and a
rotating photo behind.

<p align="center">
  <img src="docs/images/kiosk-docked.png" width="270" alt="Slate on a portrait screen: forecast across the top, a large clock and current weather over a photo, and three weeks of colour-coded family events on black below">
  <img src="docs/images/kiosk-floating.png" width="270" alt="The floating style: the same calendar as a translucent card over a full-screen photo">
  <img src="docs/images/kiosk-busy.png" width="270" alt="A very busy month: the calendar has grown to fill the screen, the forecast has folded away, and far weeks show fewer events with a count of the rest">
</p>
<p align="center"><sub>Docked (the default) · floating · a very busy month</sub></p>

> **Status: alpha.** Versions are numbered `0.1.0-alpha.N`. Expect rough
> edges and breaking config changes between releases.

## What it does

- **Readable from across the room.** Big type that scales with the screen,
  with a soft scrim and shadows so it stays legible over any photo.
- **A calendar that makes its own room.** Week rows grow with the busiest
  day. When the screen runs out, the forecast folds away first, then the
  furthest weeks shrink to "+N more", never the current one.
- **Every calendar in one view.** Any Home Assistant `calendar.*` entity,
  colour-coded, with multi-day bars and events shared between calendars
  shown once.
- **Weather at a glance.** Current conditions and a daily forecast from any
  `weather.*` entity, with Slate's own animated icons, drawn to stay smooth
  on a Raspberry Pi.
- **Made for a screen nobody touches.** Night dimming, automatic recovery
  when Home Assistant restarts, and a page that reloads itself when Slate is
  updated.
- **A Raspberry Pi kiosk in one command.** A setup script turns a fresh Pi
  into a dashboard that starts straight to full screen: no desktop, no
  cursor, no login.

<p align="center">
  <img src="docs/images/weather-icons.png" width="820" alt="Slate's weather icons: sunny, clear night, partly cloudy, cloudy, fog, rain, heavy rain, thunderstorms, lightning, snow, sleet, hail, windy and exceptional">
</p>

## The cards

| Card | What it does |
| --- | --- |
| `custom:slate-layout` | The full-screen composition: photo, top rows, the calendar, night dimming, self-reload |
| `custom:slate-calendar` | Week rows that grow with the busiest day and collapse far weeks to fit |
| `custom:slate-clock` | Large time and date |
| `custom:slate-weather` | Current conditions and/or a daily forecast strip, with animated icons |

Each card also works by itself in any dashboard.

## Install

[![Open in Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=EsoterikStare&repository=slate&category=plugin)

Slate isn't in the catalog yet, so add it by its address: in **Settings →
Marketplace** (Home Assistant 2026.11 and later) or **HACS** (earlier), add
`https://github.com/EsoterikStare/slate` as a *Dashboard* repository, then
install **Slate**. The button above opens the right screen. Updates are
offered there like any other, and the dashboard reloads itself to pick them
up.

## Quick start

Create a dashboard, open its raw configuration editor, and paste this with
your own entities:

```yaml
views:
  - title: Wall
    type: panel
    cards:
      - type: custom:slate-layout
        top:
          - - type: custom:slate-clock
            - type: custom:slate-weather
              entity: weather.forecast_home
              show: current
          - cards:
              - type: custom:slate-weather
                entity: weather.forecast_home
                show: forecast
            collapsible: true
        bottom:
          type: custom:slate-calendar
          calendars:
            - { entity: calendar.alex, name: Alex, color: dodgerblue }
            - { entity: calendar.family, name: Family, color: gold }
```

## Guides

| | |
| --- | --- |
| **[Setup, step by step](docs/setup.md)** | From installing to a Raspberry Pi on the wall, with a check after each step |
| **[Configuration](docs/configuration.md)** | Every option of every card, with defaults, and a full example |
| **[Troubleshooting](docs/troubleshooting.md)** | Missing events, a missing forecast, kiosk login pages and more |
| **[Setup with an AI assistant](docs/setup-for-agents.md)** | Give this to your assistant so it asks the right questions and doesn't guess |
| **[Developing](docs/development.md)** | Building, testing, Storybook, and trying changes on a real kiosk |
| **[Design decisions](PLANNING.md)** | What was decided and why |

## Credits

Weather icons: Slate's own, redrawn from
[Meteocons](https://github.com/basmilius/weather-icons) by Bas Milius (MIT
licence, see `src/icons/METEOCONS-LICENSE.txt`).

Screenshots show made-up calendars over photos from
[Unsplash](https://unsplash.com) by
[Massimiliano Morosinotto](https://unsplash.com/@therawhunter),
[Zhi Xuan Hew](https://unsplash.com/@zhixuanhew) and
[David Becker](https://unsplash.com/@beckerworks).

Licence: [MIT](LICENSE).
