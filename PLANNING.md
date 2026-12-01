# Planning

A wall-mounted, input-less family dashboard: a calendar filling most of the screen
plus clock, date, current weather and a forecast. It's built as **custom Home
Assistant dashboard cards**, replacing a dashboard assembled from community cards
(week-planner-card, clock-weather-card, layout-card, card-mod,
config-template-card) whose styling and portrait scaling couldn't be fixed well.

## Target

- **Display:** Raspberry Pi 4 Model B, Chromium in kiosk mode, portrait 1080×1920 monitor.
- **Data:** Home Assistant. Calendars come from `calendar.*` entities (currently 7
  iCloud calendars through HA's CalDAV integration). Weather comes from any
  `weather.*` entity (currently Met.no `weather.forecast_home`; Open-Meteo is worth
  trying because of its longer forecast).
- **Interaction:** none. It's display-only. Configuration lives in the card YAML,
  and HA's own dashboard editor serves as the settings menu.

## Decisions

### Architecture
- **Naming:** the project is **Slate** (decided 2026-10-22, replacing the
  working name "wall cards"). A slate is both a stone slab and the board you
  chalk the day's plans on, and the docked design is a tall dark panel with
  the week written on it. The repo, bundle (`slate.js`) and card prefix match:
  `custom:slate-layout`, `slate-clock`, `slate-weather`, `slate-calendar`,
  `slate-background`.
- **Custom HA cards, not a standalone app.** Data comes through the `hass` object
  using the logged-in session, so there are no tokens or backend of our own.
  Weather arrives as a live subscription (`weather/subscribe_forecast`).
  Calendar events have no push API in HA. They're fetched with
  `GET /api/calendars/<entity>?start=&end=` (the same call week-planner-card
  uses), refreshed every few minutes and whenever a calendar entity's state
  changes.
- **Separate content cards plus our own layout card.** The clock, weather, calendar
  and background cards each work alone anywhere in HA. A thin layout card arranges
  them full-screen in a `panel: true` view. It replaces layout-card, card-mod and
  config-template-card for this dashboard.
- **Stack:** Lit + TypeScript, built by Vite into a single JS bundle, with pnpm.
  Storybook shows each card with mocked `hass` data, including portrait 1080×1920
  stories. Vitest tests the pure logic (layout and collapse, time formatting, event
  merging, forecast mapping).
- **Distribution:** a HACS-compatible repo (`hacs.json` + GitHub releases). The
  kiosk runs the HACS-installed release.
- **Environment:** HA OS on a home server, opened over plain `http://` on
  the LAN.
- **Development, step by step:**
  1. **Storybook** shows each card on its own with fake HA data.
  2. **Live dev dashboard:** a separate HA dashboard whose resource points at the
     Vite dev server on the dev PC (`http://<pc-ip>:5173/...`). Save, refresh, and
     the change shows against real HA data. This works because HA is plain HTTP.
     It needs Vite's `--host` option and a Windows Firewall rule for the port.
  3. **Pre-release check:** `pnpm deploy:dev` builds and copies the bundle to
     `\\homeassistant\config\www` through the **Samba share** add-on, with a
     content hash in the resource URL so Chromium on the Pi doesn't keep an old
     copy.

### Sizing (the original pain point)
- All sizing comes from the card's own dimensions, using container-query units,
  so text grows with the screen and enlarging it never breaks the layout.
- **Text size can be set per element.** Each piece of text has a named role, and
  its final size is `global scale × card scale × role scale`, so you can enlarge
  everything, one card, or a single element. Roles:
  - **clock:** `time`, `date`
  - **weather:** `temperature`, `condition`, `high_low`, `details`,
    `forecast_day`, `forecast_temp`
  - **calendar:** `legend`, `weekday`, `date_number`, `event_time`,
    `event_title`, `all_day`, `more`
- Spacing and icon sizes follow their related text role, so a larger
  `event_title` also makes the event row taller.
- **Shared unit:** sizes are in `--slate-unit`, which slate-layout sets to 1% of
  the dashboard width, so a half-width card's text matches a full-width card's.
  A card used outside slate-layout falls back to 1% of its container or the
  viewport.

### Screen layout
- **One block, anchored to the bottom** (changed 2026-10-19; it was originally
  top area pinned to the top and calendar to the bottom, with the photo in
  between). The clock, date and weather sit directly on top of the calendar,
  separated by `gap` (default 24px), and the whole block is only as tall as its
  content.
- **Top rows:** clock and date on the left, current conditions on the right
  (icon, temperature, condition, high/low), and a full-width forecast strip
  underneath (N days, configurable, limited to what the entity provides).
- **Calendar:** full width at the bottom, growing upward and pushing the top
  rows up with it.
- **Above the block:** the background photo. A quiet week leaves a big window
  onto the photo, a busy week a small one.
- **`bottom_style`** (slate-layout, added 2026-10-19):
  - `docked` (default): the calendar runs edge to edge and down to the bottom
    edge on solid black, with no rounded corners or blur. The photo fills only
    the area above it, behind the clock and weather. Outer padding and column
    gaps tighten to 0.4% of the width (about 4px), since the monitor bezel is
    the margin. That makes columns about 149px wide instead of 142px. Days are
    always 7 equal columns.
  - `floating`: the earlier look. The photo fills the whole screen and the
    calendar is a translucent rounded card inset by `padding`.
- **Forecast placement** (added 2026-10-19): each `top:` row has a `placement`.
  `top` pins it to the top of the screen over the photo, `stack` sits it on the
  calendar, and `hidden` leaves it out. A row holding only the forecast strip
  defaults to `top`; every other row defaults to `stack`. When there are rows
  in both places, at least `gap` of photo stays between them.
- When everything would outgrow the screen, collapsible rows (the forecast
  strip) fold away first, wherever they're placed, then calendar overflow
  kicks in (below).

### Calendar
- **Rows:** `weeks` (default 3) rows of 7 days, starting on `firstDay` (`sunday` |
  `monday`). Row 1 is always the week containing today.
- **Past days:** `pastEvents: dim | hide` (default `dim`). This also applies to
  events earlier today that have already ended.
- **Today:** a filled circle behind today's date number (configurable colour).
  Every date has the same fixed-size circle (filled only for today), so
  today's number never shifts relative to its neighbours or the weekday name.
  Optical centring (2026-10-19): the digits' box is trimmed to cap height and
  baseline (`text-box: trim-both cap alphabetic`) so the visible digits are
  centred, rather than the font's line box. The line box was about 0.7px high
  in Roboto and 1.3px low in Segoe UI, so no fixed offset could work for both.
  Digits are proportional, because Roboto's default full-width digits pulled
  "21"/"31" about 3px left. Older browsers without `text-box` fall back to
  line-box centring.
- **Day headers:** the weekday name appears only on the first row; every row shows
  a large date number. On the 1st of a month the number is replaced by the
  month's short name ("Nov"), at the same size (`month_on_first`, default
  on; off shows "1"). The highlight has a fixed
  height, so header rows never grow; a month label just widens today's
  circle into a pill (about 85px at default size in a ~149px column). Real weekday names by default. An optional
  `relative_day_names: true` shows "Today" and "Tomorrow" instead.
- **Legend:** coloured dots with calendar names across the top, wrapping as needed
  (7 calendars).
- **Timed events:** a calendar-coloured bar on the left, or on the right with
  `color_bar: right` (decided 2026-11-30; text stays left-aligned either
  way). One value sets timed events and all-day bars together;
  `color_bar: { events: left, all_day: right }` sets them separately. Line 1 is a compact
  time range in muted text (`11 – 11:50a`, `6 – 10p`, `11:30a – 1p`; a 24-hour
  option gives `18 – 22`). Below it, the title wraps to at most `title_lines`
  lines (default 2, decided 2026-10-19), then ends in an ellipsis.
  Each event sits on a dark translucent background.
- **All-day and multi-day events:** spanning bars in lanes at the top of each row,
  wrapping onto the next row when needed.
- **Duplicates across calendars:** shown once, with the bar split into each
  calendar's colour (like week-planner-card's `combineSimilarEvents`).
- **Empty days:** blank by default. A "No events" placeholder is optional.
- **Row height:** each week row is as tall as its busiest day needs.
- **Overflow** (when everything doesn't fit):
  1. Collapse the forecast strip.
  2. Collapse rows starting from the **furthest-future week** and working back
     toward the current week. Each day is cut down to what fits, but never below
     `minEventsPerDay` (default 2).
  3. Within a day, keep the earliest events and hide timed events before spanning
     bars. Hidden events show as "+N more".
  4. Text never shrinks below the configured size.
  5. If every row is at its minimum and it still doesn't fit, drop whole weeks
     from the far-future end (never the current week). The weeks that remain
     are then fitted again from scratch, so they can expand back if there's room.
- Bar lanes run across the whole row so bars line up. Each day's event budget
  only counts the bars that actually cover that day, so a day isn't penalised
  for another day's trip.
- The card measures a hidden copy of each building block (header, bar, "+N
  more") and of every timed event, laid out in a real week-row grid so column
  widths and title wrapping match. This gives real pixel heights for the
  current font and scale, including which titles wrap. It re-measures when its
  width or events change.
- Why measure at all: everything visible is plain responsive CSS, but CSS
  can't decide what to hide. It can't count clipped events for "+N more",
  collapse the furthest week first, or guarantee a per-day minimum. Those
  rules need heights before rendering. (Discussed 2026-10-19. The
  alternatives were reserving two lines for every event, or pure CSS
  clipping without those rules.)
- Implemented in `src/calendar/layout.ts` (pure functions, measured heights
  passed in). The Storybook story "Calendar/Layout plan (debug)" shows it as
  boxes, with a slider for the available height.

### Weather
- Works with any `weather.*` entity. Current conditions come from the entity's
  state and attributes, and daily forecasts from a live
  `weather/subscribe_forecast` subscription.
- Configurable: forecast days, °F/°C (defaults to HA's unit), and which current
  conditions to show (e.g. feels-like, humidity, wind, precipitation).
- **Rain (decided 2026-11-05):** today's detail and the strip show the
  forecast's chance of rain (`precipitation_probability`). Met.no forecasts
  no chance, only an amount, so without a chance Slate shows the amount in
  the entity's `precipitation_unit` (2 decimals for inches, 1 for mm), and
  nothing when it rounds to 0, so dry days stay quiet
  (`src/weather/forecast.ts`, `precipitationText`). In the strip a dry day
  keeps its empty line, so the strip doesn't change height as rain comes
  and goes. For a real chance in the US, the NWS integration provides one.
- **Icons (rebuilt 2026-10-26):** Slate's own layered icons
  (`src/icons/art.ts`), redrawn from Meteocons (Bas Milius, MIT; licence
  in `src/icons/METEOCONS-LICENSE.txt`). The Meteocons originals were SMIL
  animations: on the Pi they re-rasterise every frame, and with the full-size
  Unsplash photo behind them the kiosk managed 0.7 fps (animations paused:
  60 fps), so they ticked about once a second.
  - Each icon is a stack of static SVG layers. Animation only moves or fades
    whole layers with CSS `transform`/`opacity`, which the GPU composites
    without redrawing them.
  - Separation from the photo is one soft, dark radial glow behind each icon
    (a static CSS gradient), not a drop shadow. Per-shape drop shadows drew a
    dark rim that read as a heavy outline, and shaded parts of the icon onto
    each other (a cloud's shadow on the sun behind it, fog lines stacking
    into a grey band). The glow costs nothing per frame. Outline strokes are
    thin and close to each fill colour, so shapes stay soft.
  - Clouds (85%) and rain, fog and wind lines (90%) are slightly
    see-through, as Meteocons' were, so the sun or moon shows faintly through
    a cloud. The opacity is set on the shapes, so it's drawn into each layer
    once and costs nothing per frame.
  - One weight across the set: same cloud, 3.4–3.6 unit strokes for rain, fog
    and wind, larger outlined snowflakes and hail, precipitation resting fully
    below the cloud.
  - Rain is the classic cloud with slanted lines, never dots (the Meteocons
    "drizzle" drops read as a sprinkle and vanished at a distance). HA's two
    intensities: `rainy` → three lines; `pouring` → five longer, faster lines
    under a darker cloud. Storm rain falls either side of the bolt.
  - Known gap (2026-10-26, left for later): in Firefox-based browsers (seen
    in Zen) the slow slides (cloud drift, fog, wind) step instead of gliding,
    apparently because Firefox keeps moved layers on whole pixels. Chromium
    (the kiosk, the Claude app's browser) is smooth; fast rain and rotating
    sun/moon are smooth everywhere. The old SMIL Meteocons cloud glided in
    Firefox because it was redrawn every frame, the cost that made it under
    1 fps on the Pi. Tried and didn't help: a 0.01° or 0.2° rotation, no
    `will-change`, a 3D transform, a 4× layer scaled down. If it matters
    later: a Firefox-only fallback that animates the shape inside the SVG
    for the slow slides.
  - `animations: false` (and night dimming, and reduced-motion) drops the
    animation entirely, so a still icon shows every layer in place rather
    than a frozen frame with a raindrop mid-fade.
  - The Storybook story "Weather/Icons" shows every icon beside the Meteocons
    original it replaced.
- **Icon library, ready to split off (decided 2026-10-26):** the icons live
  in `src/icons` (entry point `index.ts`) and import nothing from the
  dashboard; `src/icons/boundary.test.ts` fails if they do (stories exempt).
  When it's wanted, it becomes a second package in this repo (a pnpm
  workspace) before any separate repo or npm publishing.
  - Services describe the weather rather than naming icons: a
    `WeatherDescription` (cloud cover, precipitation type and intensity,
    showers, thunder, reduced visibility, wind, night). Each service gets an
    adapter (`src/icons/adapters/`; Home Assistant so far), and
    `resolveIcon()` picks the closest icon with artwork, in priority order
    thunder → precipitation → visibility → wind → clouds. Detail with no
    artwork yet falls back (drizzle → rain, freezing rain → sleet, haze →
    fog), so any service works now and its icons sharpen as artwork is
    added (drizzle as thin lines, showers, light/heavy snow, haze, smoke,
    dust, tornado, …), without changing callers.
  - **Thunderstorms have no sun or moon (decided 2026-11-29).** Meteocons
    has day and night thunderstorm icons with the sun or moon peeking out,
    and the rebuild copied them. HA's `lightning` and `lightning-rainy`
    just mean a storm, and a thundercloud hides the sky, so the two icons
    (`thunderstorms`, `thunderstorms-rain`) are a storm cloud and bolt, the
    same day and night.
  - `<slate-weather-icon>` takes an `icon` name or a `description`; it no
    longer knows about HA. The weather card resolves the name itself
    (a string, so re-renders don't hand the icon a new object each time).
  - Internal ids and keyframes use a neutral `wi-` prefix; the glow is
    overridden with `--weather-icon-glow` (slate-layout sets it from
    `icon_shadow`). The tag is still `slate-weather-icon` until the split.
- **One card, two placements:** `show: current | forecast | both`, so
  slate-layout can put current conditions beside the clock and the forecast
  strip full-width underneath.
- **Forecast subscription recovery (decided 2026-11-29):** HA refuses
  `weather/subscribe_forecast` while the weather integration is still
  loading after a restart. The card used to subscribe once and give up, so
  a kiosk that reloaded mid-restart showed "Forecast unavailable" (and no
  high/low) until rebooted. It now retries after 30 s, 1, 2, then every
  5 min, keeps showing the last forecast meanwhile, and subscribes afresh
  whenever `hass.connected` goes from false back to true.
- Night icons for current conditions follow `sun.sun` (configurable via
  `sun_entity`). Forecast days always use day icons.

### Background
- The source is either an entity's `entity_picture` (the existing
  `sensor.unsplash_background` works unchanged) or a URL or list of URLs rotated on
  an interval.
- A new image cross-fades in only after it has fully loaded.
- Default panels: `rgba(0,0,0,0.45)` with `blur(4px)` and a 16px radius, all
  configurable.

### Content inset (decided 2026-10-26)
- `inset` (a number for all sides, or `{ top, right, bottom, left }`, px)
  moves the *content* in from the screen edges, for monitors that crop their
  edges. The photo and the docked calendar's black background still reach the
  edges. Docked, the inset is added inside the calendar's own padding (and
  its hidden measuring copy, so wrapping and collapse stay exact); floating,
  the whole card moves in. Top and bottom insets come out of the calendar's
  available height. A first attempt inset the whole screen (photo and black
  included), which wasn't what was wanted.

### Legibility over the photo (decided 2026-10-25)
- No card or blur behind the clock and weather. Instead:
  - **Scrim:** a soft dark gradient on the photo, only in a band behind the
    top-pinned rows and a band behind the rows stacked on the calendar
    (`src/layout/scrim.ts`). Each band is full strength at the screen edge,
    60% at the far edge of the text, and gone half a band later. Bands follow
    the measured rows and disappear when their rows fold away.
    `scrim: 0.2` by default (`0` turns it off).
  - **Text shadow:** layered (a tight dark edge plus a wide soft halo),
    declared per element so it scales with each font size. On by default
    (`text_shadow`).
  - **Icon shadow:** a soft dark glow behind each weather icon
    (`src/icons/glow.ts`); a static gradient, so it costs nothing per
    animation frame. `icon_shadow` is on by default, `false` omits it, or
    `{ radius, opacity }` sets its radius (fraction of the icon's width,
    default 0.65, up to 1) and centre darkness (default 0.22). It always
    fades to transparent at the radius, with a long eased tail so no edge
    shows.
- Compared over a bright sky, snow and busy foliage in the Storybook story
  "Dashboard/Legibility comparison". Shadows alone weren't enough on white
  areas. The gradient carries most of the load there, and the shadows help
  on busy photos.

### Night mode
- Scheduled dimming between configured hours, with animations paused while dimmed.
- No content shifting.
- Implemented as a black overlay at `1 − brightness` opacity (cheaper on the
  Pi's GPU than a CSS `filter` over the whole screen), fading over 3s.

### slate-layout (as built)
- `top:` is a list of rows; a row is either a list of cards (side by side,
  spread to the edges) or `{ cards, collapsible: true }`. `bottom:` is one
  card. `background:`, `night:`, `scale:`, `padding:`, `gap:` and
  `reload_after:` sit alongside them.
- Child cards are created with HA's own `loadCardHelpers()` inside HA, so any
  card type works in a row, not only ours.
- The calendar announces its uncollapsed height (`slate-natural-height`
  event). The layout runs `planScreen()` and hands the calendar its
  `availableHeight`.

### Kiosk
- The Pi logs in automatically through HA's `trusted_networks` auth provider
  (`allow_bypass_login`, a dedicated low-permission user, and a DHCP reservation for
  the Pi). Earlier attempts reportedly stopped working after a while. If that
  happens again, suspect a changed IP, a reverse proxy hiding the Pi's IP, or the
  frontend stuck on "connection lost" after an HA restart.
- **Watchdog:** slate-layout reloads the page once HA's `hass.connected` has
  been false for `reload_after` seconds (default 300, `false` disables),
  counted from the first disconnect.
- **Reload on update (decided 2026-11-29):** the Marketplace replaces
  `slate.js` on disk, but an open page keeps running the old copy, and the
  kiosk needed a restart after every release. slate-layout now fetches its
  own file (`import.meta.url` minus the `?v=` stamp, `cache: no-store`)
  every 15 minutes and when the HA connection comes back, reads the version
  marked inside (`slate-version:<v>;`, `src/layout/update-check.ts`), and
  reloads if it differs from the running one. The reload picks up HA's new
  resource stamp. It reloads at most once per version (remembered in
  sessionStorage), so a cache that keeps serving the old copy can't loop.
  `reload_on_update: false` turns it off. Rejected: Browser Mod (another
  integration just for this) and a nightly browser restart on the Pi
  (updates wait a day, and it restarts daily for nothing).
- HA's header and sidebar are hidden by the Kiosk Mode HACS add-on, which is
  already installed.

## Config sketch (illustrative, not final)

```yaml
type: custom:slate-layout
scale: 1                               # global text multiplier
night: { start: "22:00", end: "06:00", brightness: 0.25 }
background:
  entity: sensor.unsplash_background   # or: urls: [...], interval: 15m
cards:
  - type: custom:slate-clock
    time_format: 12
    text: { time: 1.4 }                # per-role multiplier
  - type: custom:slate-weather
    entity: weather.forecast_home
    forecast_days: 5
    current: [feels_like, humidity, wind]
  - type: custom:slate-calendar
    weeks: 3
    first_day: sunday
    min_events_per_day: 2
    past_events: dim
    scale: 1.1                         # whole-card multiplier
    text: { event_title: 1.2, event_time: 0.9 }
    calendars:
      - { entity: calendar.alex, name: Alex, color: dodgerblue }
      - { entity: calendar.sam, name: Sam, color: tomato }
      # ...
```

### Kiosk session (decided 2026-10-26)
- The Pi auto-logs into a dedicated "Slate kiosk" Wayland session (labwc
  with its own config folder) instead of the Raspberry Pi desktop, so the
  desktop never shows. It starts only kanshi (rotation), the cursor hide and
  the kiosk browser. An invisible cursor theme hides the pointer from the
  first frame. `setup-kiosk.sh --desktop` switches back for maintenance.
- `--boot silent` moves kernel messages to tty3 and adds `quiet loglevel=3
  logo.nologo vt.global_cursor_default=0`, disables the firmware rainbow and
  the tty1 login prompt. Confirmed in /proc/cmdline on the Pi.
- **Known gap:** some text still scrolls on screen during boot with
  `--boot silent`. It isn't the kernel or the login prompt; its source wasn't
  identified (possibly firmware/bootloader output). Accepted as cosmetic for
  now. Next step if revisited: `sudo cat /dev/vcs1` after boot to see what
  was printed on the screen's console.
- Lesson from the first `--boot` attempt, which emptied cmdline.txt: never
  read and rewrite a file in one pipeline, and remember cmdline.txt has no
  trailing newline. `set_boot_cmdline` now validates (`root=` must survive)
  and has regression tests.

### Documentation (decided 2026-10-27, split up 2026-11-29)
- The README is the shop window: what Slate is, screenshots, install, a
  minimal config, and a table of guides. Everything else lives in `docs/`,
  one page per job, so nothing is written twice:
  - `setup.md`: the walkthrough for people (UI steps, a check after each).
  - `setup-for-agents.md`: the same procedure for AI assistants (ground
    rules, facts to collect). `llms.txt` at the root points agents at it.
  - `configuration.md`: the one reference for every option, default and
    error message, with the full example. Both setup guides link to it.
  - `troubleshooting.md`: symptoms and fixes.
  - `development.md`: building, testing, trying builds on a kiosk.
- The agent guide's ground rules: never guess entity IDs, never take secrets
  in chat, ask before changing `configuration.yaml` or restarting, verify
  each step.
- When options, defaults or error messages change, update
  `docs/configuration.md` in the same change.
- **Screenshots** (`docs/images/`) come only from Storybook stories, whose
  calendars are made up; `pnpm screenshots` re-takes them with a headless
  Chromium-based browser. Never a capture of a real dashboard (privacy).
  Since 2026-11-29 the kiosk stories use three real photos instead of
  generated gradients: 1080×1920 crops from Unsplash (Unsplash License),
  kept in `src/stories/photos/` with credits there and in the README. They
  are story-only and never reach `slate.js`. The legibility stories keep
  their generated sky, snow and foliage, which are deliberately harsh.

## Open questions
- How time-zone and DST edge cases look in multi-day bars. Settle during
  implementation, with tests.

## Releases (decided 2026-10-22, updated 2026-10-24)

- **HACS is becoming the Marketplace**, built into Home Assistant from
  2026.11 (Settings → Marketplace), per
  https://contributors.home-assistant.io/marketplace/. It reads the same
  catalog (`hacs/default`) and the same `hacs.json`, so nothing here changes.
  Relevant details for this repo:
  - It installs to `www/community/slate/` and registers
    `/local/community/slate/slate.js?v=<id>-<version>` as a module resource.
    Users reload the browser after an update.
  - File search order is latest release assets, then repo root, then `dist/`.
    Building in a release workflow and attaching the file is the preferred
    approach (what we do). Lit must be bundled, since the frontend doesn't
    share its copy (it is).
  - The install folder is the repo name, and it refuses a second repo with
    the same name from another owner. On 2026-10-24 no catalog plugin or
    integration was named `slate`; some themes contain "slate" in their names
    but install elsewhere.
  - Pre-releases are opt-in per repository through a **Pre-release** switch
    (HACS: "Show beta versions"), and only if newer than the latest regular
    release.
  - Catalog submission is still a PR to `hacs/default` (plugin list,
    alphabetical), with a link to the latest full release and a passing HACS
    action run with nothing ignored. README images are required for
    dashboard repos.
- The README links to the `hacs_repository` My link, which opens HACS on
  older versions and the Marketplace on 2026.11+.
- Dependabot keeps the workflows' actions current. `hacs/action` stays on
  `@main`, because its last tagged release is from 2022.

- Distributed through **HACS as a custom repository** (type Dashboard),
  from the public GitHub repo `EsoterikStare/slate` (renamed from
  `Home-Assistant-Dashboard` so the file `slate.js` matches the repo
  name, as HACS's dashboard-card rules expect). MIT licence.
- **Alpha phase:** versions `0.1.0-alpha.N`, published as **regular**
  GitHub releases (changed 2026-10-24). The first plan was pre-releases, but
  HACS validates a custom repository when it's added, looking only at regular
  releases. With only a pre-release it fell back to `main`, found no
  `slate.js`, and refused to add the repo ("Repository structure for main is
  not compliant"). "Show beta versions" can't help, because it only exists
  once the repo has been added. HACS decides "beta" purely from GitHub's
  pre-release flag (`release.prerelease`), not the tag name, so an `-alpha`
  tag on a regular release is fine. Once a regular release exists,
  pre-releases can be used for opt-in testing builds on top of it. Exposure
  stays limited while Slate isn't in the catalog.
- **To release:** bump `version` in `package.json` in a pull request, merge it, then
  publish a GitHub release tagged `v<version>` on `main` (a regular release;
  use *pre-release* only for opt-in test builds). `.github/workflows/release.yml` builds and attaches
  `slate.js`, which HACS downloads (`dist/` is git-ignored, so HACS uses
  the release asset). The bundle prints its version to the console on load.
- `.github/workflows/validate.yml` runs HACS's validation (`hacs/action`,
  category `plugin`), with nothing ignored (strict since 2026-11-29, once
  the README had screenshots; before that it was advisory and skipped the
  `images` check).
- **`main` is protected (2026-11-29):** the `check` (CI) and
  `validate-hacs` checks must pass before anything reaches `main`, for
  admins too, and force pushes and deletion are off. So every change,
  release version bumps included, goes through a pull request.
- **Later, the HACS default store:** README screenshots, a full release (not a
  pre-release), validation passing with nothing ignored, then a PR adding the
  repo to the `plugin` list in `hacs/default`. Reviews can take months.
