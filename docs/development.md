# Developing Slate

Design decisions and their reasons are in [PLANNING.md](../PLANNING.md);
conventions for changes are in [CLAUDE.md](../CLAUDE.md).

```bash
pnpm install
git config core.hooksPath .githooks   # privacy check on every commit (see below)
pnpm test          # unit + component tests
pnpm storybook     # every card, plus the full 1080×1920 kiosk, with fake HA data
pnpm build         # dist/slate.js
```

**Privacy check:** this repo is public, so commits are scanned for personal
data (email addresses, private IPs, Windows user folders, and a non-noreply
author). Put your own names, usernames, entity names and IDs in a local
`.privacy-denylist` file, one per line. It's git-ignored, and commits
containing any of them are blocked too.

**Against your real HA, live:** run `pnpm dev`, allow port 5173 through
Windows Firewall (private networks only):

```powershell
New-NetFirewallRule -DisplayName "Vite dev (slate)" -Direction Inbound -Protocol TCP -LocalPort 5173 -Profile Private -Action Allow
```

then add a JavaScript module resource `http://<this-pc-ip>:5173/src/index.ts`
and build the layout in a test dashboard. Save a file, refresh, see the change
with real calendars and weather. (Works because HA is served over plain
`http://`.) Resources are global to HA, not per dashboard, so remove the dev
resource when you're done, and never keep it alongside a HACS-installed copy
(both would register the same card names). If a VPN is running on the dev PC,
it may need LAN connections allowed.

**A real build on the kiosk:** `pnpm deploy:dev` builds and copies the bundle
to `\\homeassistant.local\config\www\slate` through the Samba share
add-on (override with `SLATE_DEPLOY_DIR`), then prints the resource URL with a
`?v=` stamp so the Pi doesn't keep a cached copy.

**Screenshots for the README:** with Storybook running, `pnpm screenshots`
re-takes the images in `docs/images/` from the stories, which use made-up
calendars. Never commit a screenshot of a real dashboard.

**Releasing:** see "Releases" in [PLANNING.md](../PLANNING.md).
