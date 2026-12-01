# Configuring Slate

Below, you'll find every option of every card, with its default. Defaults
are what applies when an option is left out, so a working dashboard needs
very little; see the [setup guide](setup.md#3-create-the-dashboard) for
the smallest one.

Checked against the source (`src/cards/*.ts`, `src/calendar/config.ts`,
`src/background/sources.ts`). If this page and the source disagree, the
source wins.

- [A full example](#a-full-example)
- [`custom:slate-layout`](#customslate-layout)
- [`background`](#background-under-the-layout-or-customslate-background)
- [`custom:slate-calendar`](#customslate-calendar)
- [`custom:slate-clock`](#customslate-clock)
- [`custom:slate-weather`](#customslate-weather)
- [Text sizes](#text-sizes-scale-and-text)
- [Error messages](#error-messages)

## A full example

A dashboard with one panel view holding `slate-layout`, with several
calendars, an Unsplash background sensor and Met.no weather:

```yaml
kiosk_mode:
  kiosk: true            # Kiosk Mode (HACS) hides the header and sidebar
views:
  - title: Wall
    type: panel
    cards:
      - type: custom:slate-layout
        scale: 1                       # global text size
        background:
          entity: sensor.unsplash_background
        night:
          start: "22:00"
          end: "06:00"
          brightness: 0.3
        reload_after: 300              # seconds offline before reloading the page
        reload_on_update: true         # reload when a new Slate version is installed
        gap: 24                        # px between the weather and the calendar
        bottom_style: docked           # or floating: translucent card over a full-screen photo
        inset: { left: 8, right: 8 }   # move content in from the edges (cropping monitors); backgrounds stay full-bleed
        scrim: 0.2                     # soft gradient behind text on the photo (0 = off, up to 1)
        text_shadow: true              # layered shadow on clock and weather text
        icon_shadow:                   # soft glow behind weather icons (false = none; true = defaults)
          radius: 0.65                 # fraction of the icon's width (0.1–1)
          opacity: 0.22                # darkness at the centre (0–1); always fades to 0 at the radius
        top:
          - - type: custom:slate-clock
              time_format: 12
            - type: custom:slate-weather
              entity: weather.forecast_home
              show: current
              current: [feels_like, precipitation]
          - cards:
              - type: custom:slate-weather
                entity: weather.forecast_home
                show: forecast
                forecast_days: 5
            collapsible: true          # folds away first when the calendar needs room
            placement: top             # top of screen (default for the forecast), stack (on the calendar), or hidden
        bottom:
          type: custom:slate-calendar
          weeks: 3
          first_day: sunday
          min_events_per_day: 2
          past_events: dim             # or hide
          calendars:
            - { entity: calendar.alex, name: Alex, color: dodgerblue }
            - { entity: calendar.sam, name: Sam, color: tomato }
            - { entity: calendar.jamie, name: Jamie, color: chartreuse }
            - { entity: calendar.family, name: Family, color: gold }
            - { entity: calendar.kids, name: Kids, color: indigo }
            - { entity: calendar.school, name: School, color: darkorange }
            - { entity: calendar.garden, name: Garden, color: darkgreen }
```

## `custom:slate-layout`

| Option | Type | Default | Notes |
| --- | --- | --- | --- |
| `top` | list of rows | `[]` | A row is a list of cards (side by side), or `{ cards, collapsible, placement }` |
| `top[].collapsible` | boolean | `false` | Folded away first when the calendar needs room (use for the forecast row) |
| `top[].placement` | `top` \| `stack` \| `hidden` | `top` for a forecast-only row, else `stack` | `top` pins to the screen top; `stack` sits on the calendar |
| `bottom` | card | none | Normally `custom:slate-calendar`; any card type works |
| `bottom_style` | `docked` \| `floating` | `docked` | `docked`: calendar edge to edge on black. `floating`: translucent card over a full-screen photo |
| `background` | object | none | See below |
| `scale` | number | `1` | Multiplies all text in every Slate card |
| `padding` | px | `16` | Outer padding |
| `inset` | px, or `{ top, right, bottom, left }` | `0` | Moves content in from cropped monitor edges; photo stays full-bleed |
| `gap` | px | `24` | Space between the top rows and the calendar |
| `scrim` | 0–1 | `0.2` | Darkening gradient behind text on the photo; `0` = off |
| `text_shadow` | boolean | `true` | Shadow behind clock and weather text |
| `icon_shadow` | `true` \| `false` \| `{ radius, opacity }` | `true` | Glow behind weather icons. `radius`: fraction of icon width, 0.1–1, default 0.65. `opacity`: centre darkness 0–1, default 0.22; always fades to 0 at the radius |
| `night` | `{ start, end, brightness }` | none | `"HH:MM"` strings; `brightness` 0–1, default `0.3`. Animations pause while dimmed |
| `reload_after` | seconds \| `false` | `300` | Reloads the page after HA's connection has been down this long |
| `reload_on_update` | boolean | `true` | Every 15 min and on reconnect, fetches its own `slate.js` and reloads the page if the file holds a different version. Once per version, so a cache that keeps the old copy can't cause a reload loop. From 0.1.0-alpha.5 |

## `background` (under the layout, or `custom:slate-background`)

Exactly one of `entity`, `url`, `urls`.

| Option | Type | Notes |
| --- | --- | --- |
| `entity` | entity ID | Uses `entity_picture`, or the state if it's an `http(s)://` URL |
| `url` | URL | One image. With `interval`, re-requested each time (for random-image URLs) |
| `urls` | list of URLs | Shown in turn every `interval` minutes. Local files: `/config/www/x.jpg` → `/local/x.jpg` |
| `interval` | minutes | Must be > 0 |
| `fade_seconds` | seconds | Cross-fade length, default `2`. New images fade in only once loaded |

## `custom:slate-calendar`

| Option | Type | Default | Notes |
| --- | --- | --- | --- |
| `calendars` | list | required | Each `{ entity, name, color }`, or just the entity ID string. `name` defaults from the ID; `color` from a built-in palette (any CSS colour) |
| `weeks` | integer ≥ 1 | `3` | Row 1 is always the current week |
| `first_day` | `sunday` \| `monday` | `sunday` | |
| `time_format` | `12` \| `24` | `12` | |
| `min_events_per_day` | integer ≥ 0 | `2` | Collapse never goes below this; hidden events show as "+N more" |
| `past_events` | `dim` \| `hide` | `dim` | Also applies to today's finished events |
| `title_lines` | `1` \| `2` \| `3` | `2` | Lines before a title is cut with an ellipsis |
| `color_bar` | `left` \| `right`, or `{ events, all_day }` | `left` | Which edge of an event carries its calendar's colour bar. One value sets both kinds; `{ events: left, all_day: right }` sets timed events and all-day bars separately (a kind left out stays `left`) |
| `month_on_first` | boolean | `true` | Shows "Nov" instead of "1" on the 1st |
| `relative_day_names` | boolean | `false` | "Today"/"Tomorrow" instead of weekday names |
| `show_legend` | boolean | `true` | Calendar names with colour dots |
| `today_color` | CSS colour | `brown` | Circle behind today's date |
| `refresh_interval` | minutes ≥ 1 | `5` | Also refetches whenever a calendar entity changes |
| `scale`, `text` | | | See [Text sizes](#text-sizes-scale-and-text) |

Text roles: `legend`, `weekday`, `date_number`, `event_time`, `event_title`,
`all_day`, `more`.

## `custom:slate-clock`

| Option | Type | Default |
| --- | --- | --- |
| `time_format` | `12` \| `24` | `12` |
| `show_seconds` | boolean | `false` |
| `show_meridiem` | boolean | `true` (12-hour only) |
| `show_date` | boolean | `true` |
| `date_format` | `Intl.DateTimeFormat` options | `{ weekday: long, month: long, day: numeric }` |

Text roles: `time`, `date`.

## `custom:slate-weather`

| Option | Type | Default | Notes |
| --- | --- | --- | --- |
| `entity` | `weather.*` | required | |
| `show` | `both` \| `current` \| `forecast` | `both` | In the layout, use one card per part |
| `forecast_days` | integer | `5` | |
| `current` | list of `feels_like`, `humidity`, `wind`, `precipitation` | `[]` | Extra details beside current conditions, in order. `precipitation` is today's chance ("40% rain") or, without one, amount ("0.2 in rain"); left out on dry days |
| `forecast_precipitation` | boolean | `false` | Chance of rain under each day, or the amount when the source has no chance (Met.no); blank on dry days |
| `unit` | `F` \| `C` | the entity's | |
| `animations` | boolean | `true` | Icons also stay still during night dimming and with reduced motion |
| `sun_entity` | entity ID | `sun.sun` | Switches current-conditions icons to night versions |

Text roles: `temperature`, `condition`, `high_low`, `details`,
`forecast_day`, `forecast_temp`.

## Text sizes: `scale` and `text`

Every card takes `scale` (whole card) and `text` (per role, e.g.
`text: { event_title: 1.2 }`). Final size = layout `scale` × card `scale` ×
role. Sizes also follow the screen width, so judge them on the real display,
not a desktop browser window.

For example:

```yaml
type: custom:slate-calendar
scale: 1.1
text: { event_title: 1.2, event_time: 0.9 }
```

## Error messages

Cards show these in a red error card when their config is invalid.

| Message (from the source) | Cause |
| --- | --- |
| `` slate-calendar: `calendars` must list at least one calendar entity `` | `calendars` missing or empty |
| `slate-calendar: "<id>" is not a calendar entity` | An entry doesn't start with `calendar.` |
| `` slate-calendar: `weeks` must be a whole number ≥ 1 `` | |
| `` slate-calendar: `first_day` must be sunday or monday `` | |
| `` slate-calendar: `title_lines` must be 1, 2 or 3 `` | |
| `` slate-calendar: `color_bar` must be left or right `` | |
| `` background: set exactly one of `entity`, `url`, or `urls` `` | None or several given |
| `` background: `urls` is empty `` | |
| `` background: `interval` must be positive minutes `` | |
| `Custom element doesn't exist: slate-…` (from HA) | Slate's resource isn't loaded: not installed, or the browser hasn't reloaded since |
