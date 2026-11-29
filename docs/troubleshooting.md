# Troubleshooting

Problems people have hit, and what fixed them. The browser console (F12) on
the dashboard is often the quickest clue: Slate prints its version there on
load (`SLATE 0.1.0-alpha.5`) and a warning when something fails.

- [A card shows a red error box](#a-card-shows-a-red-error-box)
- [Calendar](#calendar)
- [Weather](#weather)
- [The kiosk](#the-kiosk)
- [Looks](#looks)

## A card shows a red error box

The message names the setting that's wrong. The
[configuration reference](configuration.md#error-messages) lists every
message. `Custom element doesn't exist: slate-…` means Slate itself isn't
loaded: install it ([setup, step 1](setup.md#1-install-slate)) and reload the
browser.

## Calendar

**An event is missing or late.** First look at Home Assistant's own Calendar
page.

- *Missing there too:* Home Assistant hasn't got it. Calendars added from a
  share link are fetched only once a day, and CalDAV every 15 minutes; the
  refresh automation in [setup, step 5](setup.md#5-make-calendar-changes-show-up-quickly)
  fixes that. If it never arrives, check that the event is in the calendar
  Home Assistant is reading (two calendars with similar names are easy to
  mix up), and that the share link still works.
- *Present there:* Slate asks again every `refresh_interval` minutes
  (default 5). An event that's in two calendars is shown once, with its
  colour bar split between them.

**A calendar's name in the legend is dimmed.** Home Assistant refused that
calendar's events, usually because the entity is `unavailable` or was
renamed. Check it in Developer tools → States.

**"+N more" on many days.** There isn't room for every event. Use fewer
`weeks`, smaller text (`scale`, or `text: { event_title: 0.9 }`), or
`title_lines: 1`.

## Weather

**The forecast strip is missing.** It's `collapsible`, so it folds away
first when the calendar needs the room. Use fewer `weeks`, a smaller
calendar `scale`, or set `collapsible: false` on the forecast row.

**"Forecast unavailable" where the forecast should be.** Home Assistant
refused the forecast, usually because it was still starting up. Slate tries
again by itself (after 30 seconds, then less often, up to every 5 minutes),
and keeps showing the last forecast it had. If it never comes back, check
the weather integration under Settings → Devices & services, and that the
entity has a daily forecast (Developer tools → Actions →
`weather.get_forecasts` with `type: daily`).

**No chance of rain, only an amount, or nothing.** Slate shows the chance
when the forecast has one. Met.no has none, so Slate shows the expected
amount, and nothing on dry days. See
[setup, step 2](setup.md#weather).

## The kiosk

**It shows a login page.** Usually the Pi's address changed (check the DHCP
reservation), or Home Assistant sits behind a reverse proxy, so it sees the
proxy's address instead of the Pi's; connect the Pi to Home Assistant
directly. Also check that Home Assistant was restarted after adding the
`trusted_networks` block, and that `configuration.yaml` has only one
`homeassistant:` section.

**It says "connection lost" and stays that way.** Slate reloads the page
after 5 minutes without a connection (`reload_after`, in seconds). If it
doesn't recover, Home Assistant itself is probably down.

**It still shows the old version after an update.** Give it 15 minutes.
Slate reloads only once per new version, so if the reload didn't bring the
new version (an old copy stuck in the browser's cache), it stays put rather
than reloading over and over; restart the Pi. Versions before 0.1.0-alpha.5
don't reload by themselves at all.

**The header and sidebar are in the way while editing.** Add `?disable_km`
to the dashboard's address to switch Kiosk Mode off for that visit.

## Looks

**Text is hard to read over bright photos.** Raise `scrim` (default `0.2`,
up to `1`) and keep `text_shadow` on.

**The monitor cuts off the edges.** `inset: { left: 8, right: 8 }` moves the
content in; the photo still fills the screen.

**Animations are choppy in Firefox.** A known Firefox limitation with slowly
sliding layers; Chromium (which the kiosk uses) is smooth.
