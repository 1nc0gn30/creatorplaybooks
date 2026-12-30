<h1 align="center">CreatorPlaybooks</h1>

<p align="center">Local directory of 35 builders and 115 repeatable plays, served from loopback <code>127.0.0.1:5185</code> with a JSON API and a Unicode Braille TUI.</p>

<p align="center">
  <a href="https://creatorplaybooks.netlify.app"><img src="https://img.shields.io/badge/version-1.2.0-0A0A0F?style=flat-square" alt="version 1.2.0"></a>
  <a href="#mit-license"><img src="https://img.shields.io/badge/license-MIT-10B981?style=flat-square" alt="license MIT"></a>
  <a href="#verified-loopback-api-endpoints-httplocalhost"><img src="https://img.shields.io/badge/loopback-127.0.0.1:5185-06B6D4?style=flat-square" alt="loopback 127.0.0.1:5185"></a>
  <a href="https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X"><img src="https://img.shields.io/badge/access-free-D4AF37?style=flat-square" alt="access free"></a>
</p>

| 35 public builders | 115 plays | 20 places | `127.0.0.1:5185` loopback |
| :---: | :---: | :---: | :---: |
| `shared/creators.json` | counted from dataset | counted from dataset | `server.mjs`, `vite.config.ts` |

> Engineered by **Neal Frazier Tech** ([@1nc0gn30](https://github.com/1nc0gn30)) · [NullAI Platform](https://nullai.tech). Inspired by [@buildwithmaya](https://x.com/buildwithmaya).

---

## 30-Second Quickstart

```bash
npm install
npm run build        # tsc -b && vite build -> dist/
npm start            # node server.mjs on http://127.0.0.1:5185
curl -s http://127.0.0.1:5185/health
creatorplaybooks-tui --once
```

Open [http://127.0.0.1:5185](http://127.0.0.1:5185) in a browser, or run `creatorplaybooks desktop` to start the server and open it. Append `?tab=creators|flow|dashboard|members|me|docs` to replay a tab on open.

```mermaid
graph LR
  B["browser :5185"] --> S["server.mjs<br/>127.0.0.1:5185"]
  T["creatorplaybooks-tui<br/>U+2800 Braille"] --> D[("shared/creators.json<br/>35 mentors · 115 plays · 20 cities")]
  S --> D
  S --> H["/health · /api/*"]
  H --> E["/api/export → JSON agent-kit / Markdown"]
```

---

## What It Does

- **35-mentor directory (`115` plays, `20` cities)**: client-side search, category/tag filtering, Saved Queue bookmarks, relationship flow graph, and sourced playbooks backed by `shared/creators.json`.
- **Dual-theme workstation**: Editorial Ivory light mode (`#FAF8F3`) and Obsidian dark mode (`#0A0A0F`) with persistent preference, `?theme=light|dark` sync, and WCAG `>= 4.5:1` contrast.
- **Local dashboard and builder hub**: weekly post scheduler, XP/streak tracker, local builder profile card, creator signal voting, nomination queue, and one-click JSON/Markdown/`.ics`/`.zip` exports stored in browser `localStorage`.
- **Shareable tab links**: the nav-bar copy control serializes the active tab (`creators|flow|dashboard|members|me|docs`) into a `?tab=` URL that replays on open (allowlist-validated in `src/lib/tabLinks.ts`, one-shot read at boot in `src/App.tsx`).
- **Loopback server (`server.mjs` on `127.0.0.1:5185`)**: serves built `dist/` static assets plus `/health` and `/api/*` endpoints from `shared/creators.json`; binds loopback only and refuses non-loopback `--host` values.
- **Unicode U+2800 Braille TUI (`bin/creatorplaybooks-tui`)**: interactive terminal browser plus `--once` / `--json` views reading `shared/creators.json` and live `:5185/health` without leaking home paths.

---

## Verified Loopback API Endpoints (`http://127.0.0.1:5185`)

| Method | Endpoint | Response |
| :---: | :--- | :--- |
| `GET` / `HEAD` | `/health` & `/api/health` | `200 JSON` — `version 1.2.0`, `creators: 35`, `plays: 115`, `places: 20` |
| `GET` | `/api/creators?q=&category=&tag=` | `200 JSON` — filtered mentor index |
| `GET` | `/api/creator?id=<slug>&expand=all` | `200 JSON` (`404 JSON` for unknown slug) — dossier, plays, hooks, angles, sources |
| `GET` | `/api/playbook?creator=<slug>` | `200 JSON` — repeatable plays only |
| `GET` | `/api/ideas?creator=<slug>&count=6` | `200 JSON` — post ideas from hooks and angles (`count` clamped 1–20) |
| `GET` | `/api/export?creator=<slug>&format=json\|md` | `200` download — JSON agent-kit bundle or Markdown pack (`Content-Disposition: attachment`) |
| `GET` / `POST` | `/api/members?action=votes\|vote` | `200 JSON` — loopback vote tally (`POST` body: `creatorId`, `direction: up\|down\|null`) |
| `GET` | `/api/x?handle=<name>` | `200 JSON` — offline stub (`unavailable: true`); `400 JSON` for missing handle |

### Security guarantees (`server.mjs`, `netlify.toml`)

- **Loopback-only bind and Host guard**: binds `127.0.0.1:5185` by default (`PORT` / `--port` / `--host` flags; non-loopback hosts refused); returns `403 JSON` on untrusted `Host` headers.
- **Exact-port Origin allowlist**: validates `new URL(origin)` hostname and numeric port (rejects suffix spoofing such as `:51850`) with `403 JSON` on `OPTIONS` and `/api/*` routes; emits `Vary: Origin`.
- **Path-traversal containment**: blocks `/../`, `/%2e%2e/`, `/@fs/`, and symlink escapes with `403 JSON`.
- **Security headers**: `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and loopback-safe `Content-Security-Policy` on every response (mirrored in `netlify.toml [[headers]]`).
- **Bounded JSON parsing**: `1 MiB` max body (`413 JSON`), strict plain-object parsing (`400 JSON`), `404 JSON` for unknown `/api/*` routes.

---

## CLI, Braille TUI & Agent Tools

| Command | Effect |
| :--- | :--- |
| `creatorplaybooks serve` | Start loopback server on `http://127.0.0.1:5185` (`CREATORPLAYBOOKS_PORT` / `CREATORPLAYBOOKS_HOST` override) |
| `creatorplaybooks desktop` | Ensure `:5185` server is running and open it in a browser |
| `creatorplaybooks --status` | Human-readable status (`ONLINE` / `IDLE`) and install root |
| `creatorplaybooks --json` | Machine-readable JSON telemetry (service, version, URL, dataset counts) |
| `creatorplaybooks --version` | Print version (`1.2.0`) |
| `creatorplaybooks-tui` | Interactive Unicode U+2800 Braille terminal browser (`q` quit, `/` search, `c` clear) |
| `creatorplaybooks-tui --once` | One non-interactive Braille snapshot |
| `creatorplaybooks-tui --search maya --json` | Filtered mentors (`--search`/`-s`, `--category`/`-c`) as JSON |

### Hermes agent plugin (`hermes-creatorplaybooks`)

Five read-only tools (`github.com/1nc0gn30/hermes-creatorplaybooks`):

- `creatorplaybooks_mentors` — list mentors with optional filters
- `creatorplaybooks_mentor` — one mentor profile and verified sources
- `creatorplaybooks_playbook` — repeatable plays for a mentor
- `creatorplaybooks_ideas` — post ideas from hooks and angles
- `creatorplaybooks_goal_plan` — dated 7/14/30/60/90-day goal schedule

---

## Local Build, Lint & Test

```bash
npm install
npm run build        # TypeScript build + Vite production bundle -> dist/
npm test             # node --test tests/*.mjs (dataset, HTTP/API/security, tab links)
npm run lint         # oxlint src
npx tsc --noEmit     # strict typecheck
npm start            # node server.mjs on 127.0.0.1:5185
```

Dev server also uses port `5185` (`vite.config.ts`, `strictPort: true`). `netlify.toml` publishes `dist/`, sets security headers, and redirects `/api/*` to Netlify functions with an SPA catch-all (`/*` → `/index.html`, `200`).

<details>
<summary>Repository map</summary>

```
.
├── bin/
│   ├── creatorplaybooks        # serve | desktop | --status | --json | --version
│   └── creatorplaybooks-tui    # U+2800 Braille TUI (--once, --json, --search, --category)
├── server.mjs                  # loopback production server (127.0.0.1:5185, /health, /api/*)
├── shared/creators.json        # canonical dataset (35 mentors, 115 plays, 20 cities)
├── src/
│   ├── App.tsx                 # tab boot via ?tab= (resolveInitialTab, one-shot)
│   ├── components/Navbar.tsx   # copy-tab-link control (desktop + mobile), v1.2.0 pin
│   └── lib/tabLinks.ts         # tab allowlist (creators|flow|dashboard|members|me|docs)
├── netlify/functions/          # api, export, members, profile, sync, x-data (+ _security)
├── tests/                      # test_playbooks.mjs, test_server_security.mjs, test_tab_links.mjs
├── public/                     # brand_logo.png, brand-mark.webp, og-card.png, robots.txt, sitemap.xml
├── site.json                   # origin https://creatorplaybooks.netlify.app, publisher Neal Frazier Tech
├── vite.config.ts              # dev port 5185
└── netlify.toml                # dist publish, headers, redirects
```

</details>

---

## 100% Free & Open Access

Every playbook, API endpoint, local dashboard, and export is free and unlocked with zero paywalls. Voluntary support:

- **Buy Us a Coffee (Stripe)**: [buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X](https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X)
- **Solana tip address**: `GG2eQbVh8ut1BK6j1A2tz7pSySdLpD38BgyEhGcxdXoK`

Engineered by Neal Frazier Tech ([@1nc0gn30](https://github.com/1nc0gn30)) • [NullAI Platform](https://nullai.tech) · MIT License.
