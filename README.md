# CreatorPlaybooks v2.0.0

**Operational playbooks from history's sharpest minds — pipeable into any AI agent.**

Live Web Workstation: [https://creatorplaybooks.netlify.app](https://creatorplaybooks.netlify.app)  
Agent Discovery Index: [https://creatorplaybooks.netlify.app/llms.txt](https://creatorplaybooks.netlify.app/llms.txt)  
Engineered by **Neal Frazier Tech (`@1nc0gn30`) • NullAI Platform**

---

## What It Does

CreatorPlaybooks v2.0.0 removes all X/Twitter scraping and influencer dependencies and replaces the roster with **28 historical and modern innovators** (**112 structured plays** across **27 places**) whose work genuinely reshaped science, computing, security, product design, and strategy — including **Albert Einstein**, **Steve Jobs**, **Walter O'Brien**, **Richard Feynman**, **Nikola Tesla**, **Leonardo da Vinci**, **Marie Curie**, **Ada Lovelace**, **Claude Shannon**, **Alan Turing**, **Grace Hopper**, **John Carmack**, **Linus Torvalds**, **Stafford Beer**, **Ken Thompson & Dennis Ritchie**, **Dieter Rams**, **Donella Meadows**, **Alan Kay**, **Edward Tufte**, **Walt Disney**, **David Ogilvy**, **Charlie Munger**, **Marcus Aurelius**, **Paul Graham**, **Seth Godin**, **Derek Sivers**, **Benjamin Franklin**, and **Sun Tzu**.

Every innovator compiles into four operational agent formats (mental models, decision heuristics, critique checklists, and anti-patterns — **never theatrical persona cosplay**):

1. **Raw System Prompt** (`/packs/<slug>.txt` or `creatorplaybooks pipe <slug>`) — ready to pipe directly into Claude Code, Codex, Hermes, Grok, Gemini CLI, or Cursor.
2. **Universal `SKILL.md` / `AGENTS.md`** (`/packs/<slug>.md`) — YAML frontmatter + structured methodology + verified primary sources.
3. **Zoth AutoBot Forge Blueprint** (`/packs/<slug>.autobot.json` or `creatorplaybooks forge <slug>`) — exact `autobot_forge_bot` / `POST :8192/api/forge` payload synced directly into Zoth Bot OS (`:8190/api/bots`).
4. **Full JSON Agent Kit** (`/packs/<slug>.json` & `/api/export?creator=<slug>&format=zip`).

*(The legacy v1.2 X creator dataset remains archived in git branch `legacy/x-creators`.)*

---

## How It Works

- **Single Source of Truth**: All 28 innovators and 112 plays live in [`shared/creators.json`](shared/creators.json) and compile through [`shared/agentPack.mjs`](shared/agentPack.mjs).
- **Zero External Image or Social Dependencies**: `scripts/prepare-public.mjs` generates self-hosted SVG + WebP editorial portraits (`public/creators/thumbs/`), static edge-cached agent packs (`public/packs/`), `public/llms.txt`, OpenGraph cards, Atom feed, and sitemap.
- **Loopback & Cloud Parity**: `server.mjs` (local hardened `127.0.0.1:5185` production server) and `netlify/functions/` expose identical `/health`, `/api/creators`, `/api/creator`, `/api/pipe`, `/api/playbook`, `/api/ideas`, and `/api/export` contracts.

---

## ZothOS CLI, Agent Pipe & Zoth AutoBot Commands

```bash
# List all 28 innovators and slugs
creatorplaybooks list
creatorplaybooks list --category first-principles --json

# Pipe any mind directly into any AI CLI agent
creatorplaybooks pipe einstein
creatorplaybooks pipe jobs --format skill > SKILL.md
creatorplaybooks pipe walter-obrien --format autobot

# Pipe straight over HTTPS from anywhere (zero install required)
curl -sL https://creatorplaybooks.netlify.app/packs/einstein.txt

# Forge a dedicated specialist advisor bot into Zoth AutoBot (:8192 -> Zoth Bot OS :8190)
creatorplaybooks forge einstein
creatorplaybooks forge walter-obrien --dry-run

# Run hardened offline loopback server (:5185) or Braille TUI
creatorplaybooks serve
creatorplaybooks desktop
creatorplaybooks-tui --once
```

### Hermes Agent Plugin Compatibility (`hermes-creatorplaybooks`)
All 5 read-only Hermes plugin tools (`creatorplaybooks_mentors`, `creatorplaybooks_mentor`, `creatorplaybooks_playbook`, `creatorplaybooks_ideas`, `creatorplaybooks_goal_plan`) continue to work seamlessly against both `https://creatorplaybooks.netlify.app` and `http://127.0.0.1:5185`.

---

## Local Build & Verification

```bash
npm install
npm run lint
npm run build
npm test
```

---

## Open Access & Attribution

100% free and open access. Optional voluntary support: [Buy Us a Coffee](https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X) · Solana: `GG2eQbVh8ut1BK6j1A2tz7pSySdLpD38BgyEhGcxdXoK`.

CreatorPlaybooks is an independent study by Neal Frazier Tech (`@1nc0gn30`) • NullAI Platform. The historical and modern thinkers studied are not affiliated with this site and have not endorsed it.
