# Slate setup: guide for AI agents

You are helping someone set up **Slate**, a set of custom Home Assistant (HA)
dashboard cards for a wall-mounted, display-only screen (usually a portrait
1080×1920 monitor on a Raspberry Pi). This file is the procedure for doing
that; option names and defaults are in [configuration.md](configuration.md). The human-facing version of the same steps is
[setup.md](setup.md); link the user to its sections when they need to click
through HA's UI themselves.

Everything here was checked against the source in this repository
(`src/cards/*.ts`, `src/calendar/config.ts`, `src/background/sources.ts`,
`scripts/pi/setup-kiosk.sh`). If a detail here and the source disagree, the
source wins; please tell the user.

## Ground rules

- **Never guess entity IDs.** Every `calendar.*`, `weather.*` and `sensor.*`
  ID must come from the user's HA. If you have a tool connected to HA (for
  example HA's *Model Context Protocol Server* integration), list entities
  with it. Otherwise ask the user to read them from **Settings → Developer
  tools → States**, filtered by `calendar.` / `weather.`.
- **Don't handle secrets.** Never ask the user to paste passwords,
  app-specific passwords, long-lived access tokens or API keys into the chat.
  Tell them where to enter these (an integration's form, `secrets.yaml`).
- **Ask before changing their system.** Editing `configuration.yaml`,
  restarting HA, and running the Pi script change things that are awkward to
  undo. Show the change and get a yes first. Replacing a new dashboard's YAML
  is low risk; an existing dashboard's YAML is worth copying somewhere first.
- **One step at a time, verified.** Each step below ends with a check. Don't
  move on until the user confirms it (or you've confirmed it with a tool).
- **Placeholders in examples.** Values like `<ha-ip>`, `<pi-ip>`,
  `calendar.alex` in this file are placeholders. Replace them with the user's
  real values in what you give the user, and never write the user's real
  values back into this repository (it's public).

## Facts to collect

Collect these before writing config. The step that needs each is in brackets.

| Fact | How to get it |
| --- | --- |
| HA version | Settings → About. 2026.11+ has the Marketplace built in; older needs HACS [1] |
| HA address | What the user types to open HA, e.g. `http://<ha-ip>:8123` [7] |
| Calendar entity IDs, and a display name + colour for each | Developer tools → States, filter `calendar.` [3] |
| Which integration provides each calendar | Settings → Devices & services. Decides refresh speed [5] |
| Weather entity ID | Developer tools → States, filter `weather.` [3] |
| Background source | Entity with a picture, image URLs, or none [2] |
| Screen orientation and resolution | Ask. Portrait 1080×1920 is the design target [7, 8] |
| Kiosk hardware | Raspberry Pi model and OS; whether they can SSH to it [7] |
| Whether a reverse proxy sits in front of HA | Ask. Breaks trusted-network login [6] |

## Procedure

### 1. Install

HACS custom repository (pre-2026.11) or Marketplace repository (2026.11+):
`https://github.com/EsoterikStare/slate`, category **Dashboard**. Install,
then reload the browser. The resource (`/hacsfiles/slate/slate.js` or
`/local/community/slate/slate.js`) is registered automatically; do not add it
by hand as well, or the cards register twice.

**Verify:** the browser console prints `SLATE <version>` on any HA page.

### 2. Data sources

- **Calendars:** any `calendar.*` entity. To add one: *Remote Calendar*
  integration for a shared/public `.ics` link (`webcal://` → `https://`), or
  *CalDAV* for an account (iCloud: server `https://caldav.icloud.com`, Apple
  app-specific password), or *Google Calendar*.
- **Weather:** any `weather.*` entity that supports daily forecasts (Slate
  subscribes with `weather/subscribe_forecast`, type `daily`). Met.no's
  `weather.forecast_home` exists on most installs. Rain shows as the
  forecast's `precipitation_probability` when present, otherwise its
  `precipitation` amount in the entity's `precipitation_unit`. Met.no gives
  only the amount. If the user wants a chance of rain, check their source
  with the `weather.get_forecasts` action (`type: daily`); in the US, the NWS
  integration provides one.
- **Background:** see the [`background` options](configuration.md#background-under-the-layout-or-customslate-background). For Unsplash, a REST
  sensor whose `picture` is the photo URL works; [setup.md](setup.md#background-photo-optional)
  has an example. Unsplash's free tier allows 50 requests an hour,
  so keep `scan_interval` at 1800 or more.

**Verify:** you have every ID from the facts table.

### 3. Dashboard

Create a dashboard (Settings → Dashboards → Add dashboard → from scratch) and
replace its raw configuration (✏️ → ⋮ → Raw configuration editor). Minimal
working config:

```yaml
views:
  - title: Wall
    type: panel                       # required: gives the layout the whole screen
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
```

Build on it with the [configuration reference](configuration.md). Only include options the user
wants changed from the defaults.

**Verify:** no red error cards (see [error messages](configuration.md#error-messages)), events
visible, forecast visible (unless it was folded away for lack of room).

### 4. Kiosk Mode (hide HA's header and sidebar)

Requires the separate **Kiosk Mode** plugin (HACS/Marketplace, Dashboard
category). Then, at the top level of the dashboard YAML, above `views:`:

```yaml
kiosk_mode:
  kiosk: true
```

Appending `?disable_km` to the dashboard URL bypasses it for editing.

### 5. Calendar refresh automation

Slate re-requests events every `refresh_interval` minutes (default 5, min 1)
and also whenever a calendar entity's state changes. It can only show what HA
has fetched:

| Integration | HA fetches |
| --- | --- |
| Remote Calendar | every 24 hours |
| CalDAV | at most every 15 minutes |
| Google Calendar | about every 15 minutes |

If any calendar comes from Remote Calendar or CalDAV, propose this
automation. The action must be `homeassistant.update_entity`; `calendar.get_events`
only reads HA's cache and does not fetch.

```yaml
alias: Refresh calendars
triggers:
  - trigger: time_pattern
    minutes: /10                      # not more often than /5
actions:
  - action: homeassistant.update_entity
    target:
      entity_id:
        - calendar.alex
mode: single
```

**Verify:** run it by hand, then check its trace (⋮ → Traces): the
`update_entity` step should succeed for every listed entity.

### 6. Trusted-network login for the kiosk

Needs: a DHCP reservation for the Pi (the user does this on their router), a
dedicated **non-administrator** HA user, and that user's ID (Settings → People
→ Users → open the user; needs *Advanced mode* in the user's profile).

Proposed `configuration.yaml` change (merge into an existing `homeassistant:`
key; YAML does not allow two):

```yaml
homeassistant:
  auth_providers:
    - type: trusted_networks
      trusted_networks:
        - <pi-ip>/32
      trusted_users:
        <pi-ip>/32: <kiosk user id>
      allow_bypass_login: true
    - type: homeassistant           # must stay, or password logins stop working
```

Then restart HA. Have the user run *Developer tools → YAML → Check
configuration* first. Behind a reverse proxy, HA sees the proxy's IP, not
the Pi's, so this won't work; the Pi should reach HA directly.

### 7. Raspberry Pi

Target: Raspberry Pi OS (64-bit, desktop; the labwc/Wayland desktop on
Trixie, or Bookworm from late 2024). Run on the Pi, as the desktop user, not
root (it uses `sudo` itself and prompts for the password, so the user must
run it in an interactive terminal):

```bash
curl -fsSLO https://raw.githubusercontent.com/EsoterikStare/slate/main/scripts/pi/setup-kiosk.sh
chmod +x setup-kiosk.sh
./setup-kiosk.sh --url "http://<ha-ip>:8123/<dashboard-path>/0" --rotate 90 --boot silent
sudo reboot
```

| Option | Meaning |
| --- | --- |
| `--url URL` | Dashboard to show. Required, except with `--desktop` |
| `--rotate 0\|90\|180\|270` | Wayland transform (counter-clockwise). Portrait is 90 or 270, depending on how the monitor is mounted. Default: unchanged |
| `--output NAME` | Display to rotate, e.g. `HDMI-A-1`. Default: the connected one |
| `--boot splash\|text\|silent` | Boot screen: Pi logo, scrolling text, or black. Default: unchanged |
| `--show-cursor` | Keep the mouse pointer visible |
| `--no-upgrade` | Skip `apt full-upgrade` |
| `--desktop` | Switch back to the normal desktop session (maintenance) |

The script is idempotent: re-running replaces what it wrote before. It sets
up autologin into a minimal "Slate kiosk" session running Chromium in kiosk
mode (restarted if it exits), disables screen blanking and Wi-Fi power
saving, and enables unattended security updates.

**Verify:** after reboot the Pi shows the dashboard with no login page,
desktop or cursor.

### 8. Tuning

Ask the user what looks wrong on the real screen, then map it to the
options in [configuration.md](configuration.md). Common mappings: everything small → layout `scale`; edges cut
off → `inset`; text hard to read on bright photos → `scrim` up; too many
weeks → calendar `weeks`.

## Reference

- **Options, defaults and error messages:** [configuration.md](configuration.md).
  Use it for every option name and value; don't guess. Only include options
  the user wants changed from the defaults.
- **Symptoms and fixes:** [troubleshooting.md](troubleshooting.md).
