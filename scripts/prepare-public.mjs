#!/usr/bin/env node
/**
 * Builds all static artifacts from shared/creators.json so zero files drift:
 *  - public/creators/thumbs/<id>.svg + .webp (bespoke editorial vector portraits)
 *  - public/packs/<id>.md (universal SKILL.md / AGENTS.md)
 *  - public/packs/<id>.txt (raw pipeable operational system prompt)
 *  - public/packs/<id>.json (full creatorplaybooks.agent-kit/v2.0)
 *  - public/packs/<id>.autobot.json (Zoth AutoBot forge blueprint)
 *  - public/llms.txt (frontier agent discovery index)
 *  - public/og/mentors/<id>.png + public/og-card.png (1200x630 OpenGraph cards)
 *  - public/sitemap.xml, public/feed.xml, public/mentor-x-share-kit.html (non-X directory)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import dataset from '../shared/creators.json' with { type: 'json' };
import site from '../site.json' with { type: 'json' };
import { TEXT_UPDATED, STUDY_NOTICE, VERSION, personNotice, placeFor } from '../shared/copy.mjs';
import {
  buildAgentKitJson,
  buildAutoBotBlueprint,
  buildLlmsTxt,
  buildPipePrompt,
  buildSkillMarkdown,
} from '../shared/agentPack.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origin = site.origin.replace(/\/$/, '');

const VIEWS = [
  ['/', 'weekly', '1.0'],
  ['/flow', 'monthly', '0.5'],
  ['/dashboard', 'monthly', '0.4'],
  ['/members', 'monthly', '0.4'],
  ['/me', 'monthly', '0.3'],
  ['/docs', 'monthly', '0.7'],
  ['/llms.txt', 'weekly', '0.8'],
  ['/mentor-x-share-kit.html', 'monthly', '0.5'],
];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/'/g, '&#39;');
}

function initialsOf(name) {
  const parts = String(name || '')
    .replace(/&/g, ' ')
    .replace(/'/g, '')
    .split(/\s+/)
    .filter((w) => w && !/^(da|de|van|von)$/i.test(w));
  if (parts.length === 0) return 'CP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function portraitSvg(creator) {
  const primary = creator.theme?.primary || '#d4af37';
  const secondary = creator.theme?.secondary || '#64748b';
  const accent = creator.theme?.accent || '#f0d7a4';
  const initials = escapeHtml(initialsOf(creator.name));
  const eraShort = escapeHtml(String(creator.era || '').slice(0, 14));

  // Category-specific crisp geometric hairlines (no blobs, no clutter)
  let geo = '';
  if (creator.category === 'first-principles') {
    geo = `
      <ellipse cx="128" cy="128" rx="92" ry="38" fill="none" stroke="${primary}" stroke-opacity="0.28" stroke-width="1.25" transform="rotate(-28 128 128)"/>
      <ellipse cx="128" cy="128" rx="92" ry="38" fill="none" stroke="${secondary}" stroke-opacity="0.24" stroke-width="1.25" transform="rotate(28 128 128)"/>
      <circle cx="128" cy="128" r="64" fill="none" stroke="${accent}" stroke-opacity="0.16" stroke-width="1"/>
    `;
  } else if (creator.category === 'systems-engineering') {
    geo = `
      <rect x="28" y="28" width="200" height="200" rx="18" fill="none" stroke="${primary}" stroke-opacity="0.25" stroke-width="1.25"/>
      <line x1="28" y1="68" x2="228" y2="68" stroke="${secondary}" stroke-opacity="0.18" stroke-width="1"/>
      <line x1="28" y1="188" x2="228" y2="188" stroke="${secondary}" stroke-opacity="0.18" stroke-width="1"/>
      <line x1="68" y1="28" x2="68" y2="228" stroke="${secondary}" stroke-opacity="0.15" stroke-width="1"/>
      <line x1="188" y1="28" x2="188" y2="228" stroke="${secondary}" stroke-opacity="0.15" stroke-width="1"/>
      <circle cx="68" cy="68" r="3" fill="${primary}" fill-opacity="0.6"/>
      <circle cx="188" cy="188" r="3" fill="${accent}" fill-opacity="0.6"/>
    `;
  } else if (creator.category === 'product-design') {
    geo = `
      <circle cx="128" cy="128" r="90" fill="none" stroke="${primary}" stroke-opacity="0.26" stroke-width="1.25"/>
      <rect x="64" y="64" width="128" height="128" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="1"/>
      <line x1="128" y1="22" x2="128" y2="234" stroke="${secondary}" stroke-opacity="0.16" stroke-width="1"/>
      <line x1="22" y1="128" x2="234" y2="128" stroke="${secondary}" stroke-opacity="0.16" stroke-width="1"/>
    `;
  } else {
    geo = `
      <polygon points="128,24 222,78 222,178 128,232 34,178 34,78" fill="none" stroke="${primary}" stroke-opacity="0.28" stroke-width="1.25"/>
      <polygon points="128,48 200,90 200,166 128,208 56,166 56,90" fill="none" stroke="${secondary}" stroke-opacity="0.2" stroke-width="1"/>
      <line x1="34" y1="178" x2="222" y2="78" stroke="${accent}" stroke-opacity="0.14" stroke-width="1"/>
    `;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="256" height="256" viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(creator.name)} monogram">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b0d14"/>
      <stop offset="100%" stop-color="#141826"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="22%" r="72%">
      <stop offset="0%" stop-color="${primary}" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="${primary}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="256" height="256" fill="url(#bg)"/>
  <rect width="256" height="256" fill="url(#glow)"/>
  ${geo}
  <rect x="6" y="6" width="244" height="244" rx="14" fill="none" stroke="${primary}" stroke-opacity="0.35" stroke-width="1.25"/>
  <text x="128" y="144" text-anchor="middle" fill="#f8fafc" font-family="Georgia, 'Iowan Old Style', serif" font-size="82" font-weight="600" letter-spacing="-2">${initials}</text>
  <text x="128" y="216" text-anchor="middle" fill="${accent}" fill-opacity="0.82" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13" letter-spacing="1.2">${eraShort}</text>
</svg>`;
}

function ogSvg(creator) {
  const place = placeFor(creator, dataset.places) || '';
  const primary = creator.theme?.primary || '#d4af37';
  const accent = creator.theme?.accent || '#f0d7a4';
  const play = String((creator.plays[0] && creator.plays[0].title) || 'Operational Framework').slice(0, 72);
  const metaLine = [creator.era, creator.domain, place].filter(Boolean).join(' · ').slice(0, 82);
  const initials = escapeHtml(initialsOf(creator.name));
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#08090f"/>
  <rect x="44" y="44" width="1112" height="542" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
  <rect x="44" y="44" width="1112" height="4" fill="${primary}"/>
  <text x="84" y="112" fill="${accent}" font-family="sans-serif" font-size="24" letter-spacing="2">CREATORPLAYBOOKS v${escapeHtml(VERSION)} · AI AGENT PACK</text>
  <text x="84" y="152" fill="#94a3b8" font-family="sans-serif" font-size="20">Pipeable mental models, critique checklist &amp; Zoth AutoBot blueprint</text>
  <rect x="970" y="92" width="144" height="144" rx="14" fill="#10131f" stroke="${primary}" stroke-width="2"/>
  <text x="1042" y="184" text-anchor="middle" fill="#f8fafc" font-family="Georgia, serif" font-size="60" font-weight="600">${initials}</text>
  <text x="84" y="294" fill="#f8fafc" font-family="Georgia, serif" font-size="68" font-weight="600">${escapeHtml(creator.name)}</text>
  <text x="84" y="352" fill="#cbd5e1" font-family="sans-serif" font-size="28">${escapeHtml(metaLine)}</text>
  <line x1="84" y1="396" x2="1116" y2="396" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
  <text x="84" y="454" fill="#f8fafc" font-family="sans-serif" font-size="30">Signature Play: ${escapeHtml(play)}</text>
  <text x="84" y="516" fill="${accent}" font-family="monospace" font-size="22">creatorplaybooks pipe ${escapeHtml(creator.id)}  |  /packs/${escapeHtml(creator.id)}.md</text>
  <text x="84" y="556" fill="#64748b" font-family="sans-serif" font-size="18">Independent study by Neal Frazier Tech · Not an endorsement</text>
</svg>`;
}

function homeOgSvg() {
  const totalPlays = dataset.creators.reduce((sum, c) => sum + (c.plays?.length || 0), 0);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#08090f"/>
  <rect x="44" y="44" width="1112" height="542" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
  <rect x="44" y="44" width="1112" height="4" fill="#d4af37"/>
  <text x="84" y="122" fill="#f0d7a4" font-family="monospace" font-size="24" letter-spacing="2">CREATORPLAYBOOKS v${escapeHtml(VERSION)} · NEAL FRAZIER TECH</text>
  <text x="84" y="246" fill="#f8fafc" font-family="Georgia, serif" font-size="64" font-weight="600">Operational playbooks from</text>
  <text x="84" y="324" fill="#f0d7a4" font-family="Georgia, serif" font-size="64" font-style="italic">history's sharpest minds.</text>
  <text x="84" y="400" fill="#cbd5e1" font-family="sans-serif" font-size="28">${dataset.creators.length} Iconic Innovators · ${totalPlays} Structured Plays · Zero Social-Media Dependencies</text>
  <line x1="84" y1="448" x2="1116" y2="448" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
  <text x="84" y="502" fill="#94a3b8" font-family="monospace" font-size="22">Einstein · Steve Jobs · Walter O'Brien · Feynman · Tesla · Turing · Carmack · Munger</text>
  <text x="84" y="548" fill="#d4af37" font-family="monospace" font-size="21">Pipe into Claude, Hermes, Cursor, Grok, or Zoth AutoBot → creatorplaybooks.netlify.app/llms.txt</text>
</svg>`;
}

// 1. Generate portraits (.svg + .webp), static packs (.md, .txt, .json, .autobot.json), and OG PNGs
const thumbsDir = path.join(root, 'public', 'creators', 'thumbs');
const packsDir = path.join(root, 'public', 'packs');
const ogDir = path.join(root, 'public', 'og', 'mentors');
fs.mkdirSync(thumbsDir, { recursive: true });
fs.mkdirSync(packsDir, { recursive: true });
fs.mkdirSync(ogDir, { recursive: true });

// Remove stale files from packsDir & ogDir so old legacy X creator files don't linger
const activeIds = new Set(dataset.creators.map((c) => c.id));
for (const f of fs.readdirSync(ogDir)) {
  const stem = f.replace(/\.png$/, '');
  if (!activeIds.has(stem)) fs.rmSync(path.join(ogDir, f), { force: true });
}
for (const f of fs.readdirSync(packsDir)) {
  const stem = f.replace(/\.(autobot\.json|md|txt|json)$/, '');
  if (!activeIds.has(stem)) fs.rmSync(path.join(packsDir, f), { force: true });
}

for (const creator of dataset.creators) {
  // Preserve curated Nano Banana WebP avatars if present; generate SVG fallback cleanly
  const pSvg = portraitSvg(creator);
  fs.writeFileSync(path.join(thumbsDir, `${creator.id}.svg`), pSvg);
  const avatarWebpPath = path.join(root, 'public', 'creators', 'avatars', `${creator.id}.webp`);
  const thumbWebpPath = path.join(thumbsDir, `${creator.id}.webp`);
  if (fs.existsSync(avatarWebpPath)) {
    await sharp(avatarWebpPath).resize(224, 224, { fit: 'cover' }).webp({ quality: 86 }).toFile(thumbWebpPath);
  } else {
    const pWebp = await sharp(Buffer.from(pSvg)).resize(144, 144).webp({ quality: 90 }).toBuffer();
    fs.writeFileSync(thumbWebpPath, pWebp);
  }

  const skillMd = buildSkillMarkdown(creator, origin);
  const pipeTxt = buildPipePrompt(creator, origin);
  const autobotJson = buildAutoBotBlueprint(creator, origin);
  const kitJson = buildAgentKitJson(creator, origin, dataset.places);

  fs.writeFileSync(path.join(packsDir, `${creator.id}.md`), skillMd);
  fs.writeFileSync(path.join(packsDir, `${creator.id}.txt`), pipeTxt);
  fs.writeFileSync(path.join(packsDir, `${creator.id}.autobot.json`), `${JSON.stringify(autobotJson, null, 2)}\n`);
  fs.writeFileSync(path.join(packsDir, `${creator.id}.json`), `${JSON.stringify(kitJson, null, 2)}\n`);

  const baseOg = sharp(Buffer.from(ogSvg(creator)));
  const png = fs.existsSync(avatarWebpPath)
    ? await baseOg
        .composite([
          {
            input: await sharp(avatarWebpPath).resize(144, 144, { fit: 'cover' }).png().toBuffer(),
            left: 970,
            top: 92,
          },
        ])
        .png({ compressionLevel: 9 })
        .toBuffer()
    : await baseOg.png({ compressionLevel: 9 }).toBuffer();
  fs.writeFileSync(path.join(ogDir, `${creator.id}.png`), png);
}

const mainOgPng = await sharp(Buffer.from(homeOgSvg())).png({ compressionLevel: 9 }).toBuffer();
fs.writeFileSync(path.join(root, 'public', 'og-card.png'), mainOgPng);

// 2. Write /llms.txt
fs.writeFileSync(path.join(root, 'public', 'llms.txt'), buildLlmsTxt(dataset, origin));

// 3. Write sitemap.xml
const urls = [
  ...VIEWS.map(([loc, freq, priority]) => ({ loc, freq, priority })),
  { loc: '/feed.xml', freq: 'weekly', priority: '0.5' },
  ...dataset.creators.flatMap((creator) => [
    { loc: `/mentors/${creator.id}`, freq: 'monthly', priority: '0.8' },
    { loc: `/packs/${creator.id}.md`, freq: 'monthly', priority: '0.7' },
    ...(creator.plays || []).map((play) => ({ loc: `/plays/${play.id}`, freq: 'monthly', priority: '0.6' })),
  ]),
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((item) => `  <url>
    <loc>${origin}${item.loc}</loc>
    <lastmod>${TEXT_UPDATED}</lastmod>
    <changefreq>${item.freq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;

// 4. Write Atom feed.xml (zero X references)
function xml(value) {
  return escapeHtml(value);
}
function stampDate(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')) ? `${iso}T00:00:00Z` : `${TEXT_UPDATED}T00:00:00Z`;
}

const feedItems = [
  ...dataset.creators.map((creator) => ({
    id: `${origin}/mentors/${creator.id}`,
    title: `${creator.name} (${creator.era || creator.domain || creator.handle})`,
    updated: stampDate(creator.notesRevised || dataset.checkedDate),
    summary: `${creator.domain || creator.category}. ${creator.bio} Pipeable AI agent pack at ${origin}/packs/${creator.id}.md. ${personNotice(creator.name)}`,
  })),
  ...dataset.creators.flatMap((creator) => (creator.plays || []).map((play) => ({
    id: `${origin}/plays/${play.id}`,
    title: `${play.title} — ${creator.name}`,
    updated: stampDate(creator.notesRevised || dataset.checkedDate),
    summary: `${play.description} Cadence: ${play.frequency}. ${personNotice(creator.name)}`,
  }))),
];

const feed = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>CreatorPlaybooks</title>
  <subtitle>Operational playbooks and pipeable AI agent packs from 28 historical and modern innovators.</subtitle>
  <id>${origin}/feed.xml</id>
  <updated>${TEXT_UPDATED}T00:00:00Z</updated>
  <link rel="self" href="${origin}/feed.xml"/>
  <link rel="alternate" href="${origin}/"/>
  <author><name>Neal Frazier Tech</name></author>
${feedItems.map((item) => `  <entry>
    <title>${xml(item.title)}</title>
    <id>${xml(item.id)}</id>
    <updated>${item.updated}</updated>
    <link href="${xml(item.id)}"/>
    <summary>${xml(item.summary)}</summary>
  </entry>`).join('\n')}
</feed>
`;

// 5. Write clean non-X Agent Pack Directory (keeps /mentor-x-share-kit.html path alive with zero X links)
const cards = dataset.creators.map((creator) => {
  const place = placeFor(creator, dataset.places);
  const plays = (creator.plays || []).slice(0, 4).map((play) => (
    `<li><strong>${escapeHtml(play.title)}</strong> — ${escapeHtml(play.description)}</li>`
  )).join('');
  const hay = [creator.name, creator.id, creator.era, creator.domain, creator.bio, place, ...(creator.tags || [])].join(' ').toLowerCase();
  return `<article class="card" data-builder="${escapeAttr(hay)}" id="${escapeAttr(creator.id)}">
    <header>
      <h2>${escapeHtml(creator.name)} <span>${escapeHtml(creator.era || '')}</span></h2>
      <p class="flag">${escapeHtml(creator.domain || creator.category)}</p>
    </header>
    <p class="meta">${escapeHtml(creator.followersStr)}${place ? ` · ${escapeHtml(place)}` : ''}</p>
    <p>${escapeHtml(creator.bio)}</p>
    <ul>${plays}</ul>
    <p class="links">
      <a href="/mentors/${escapeAttr(creator.id)}">Playbook page</a>
      <a href="/packs/${escapeAttr(creator.id)}.md">SKILL.md pack</a>
      <a href="/packs/${escapeAttr(creator.id)}.txt">Raw prompt (.txt)</a>
      <a href="/packs/${escapeAttr(creator.id)}.autobot.json">Zoth AutoBot JSON</a>
    </p>
    <p class="notice">${escapeHtml(personNotice(creator.name))}</p>
  </article>`;
}).join('\n');

const dirDesc = `Pipeable AI agent packs, SKILL.md specs, and Zoth AutoBot blueprints for ${dataset.creators.length} historical and modern innovators on CreatorPlaybooks v${VERSION}.`;

const directoryHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AI Agent Pack Directory | CreatorPlaybooks</title>
  <meta name="description" content="${escapeAttr(dirDesc)}" />
  <link rel="canonical" href="${origin}/mentor-x-share-kit.html" />
  <meta property="og:title" content="AI Agent Pack Directory | CreatorPlaybooks" />
  <meta property="og:description" content="${escapeAttr(dirDesc)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${origin}/mentor-x-share-kit.html" />
  <meta property="og:image" content="${origin}/og-card.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="CreatorPlaybooks — 28 innovators and pipeable AI agent packs" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@1nc0gn30" />
  <meta name="twitter:title" content="AI Agent Pack Directory | CreatorPlaybooks" />
  <meta name="twitter:description" content="${escapeAttr(dirDesc)}" />
  <meta name="twitter:image" content="${origin}/og-card.png" />
  <link rel="icon" href="/favicon.ico" />
  <style>
    :root { color-scheme: dark; }
    body { margin: 0; background: #08090f; color: #f4f1ea; font: 16px/1.55 Georgia, "Iowan Old Style", serif; }
    header.top, main { max-width: 880px; margin: 0 auto; padding: 28px 20px; }
    h1 { font-weight: 500; font-size: 2.2rem; line-height: 1.15; margin: 0 0 12px; }
    h2 { font-size: 1.45rem; margin: 0; font-weight: 500; }
    h2 span { color: #b7b3c7; font-size: 0.95rem; font-family: ui-monospace, monospace; }
    a { color: #f0d7a4; }
    .card { border-top: 1px solid rgba(255,255,255,.12); padding: 28px 0; }
    .flag { display: inline-block; margin: 8px 0 0; font: 12px/1.4 ui-monospace, monospace; color: #cbd5e1; letter-spacing: .04em; text-transform: uppercase; }
    .meta, .notice { color: #94a3b8; }
    .notice { font-size: 0.9rem; }
    .links { display: flex; flex-wrap: wrap; gap: 12px 18px; align-items: center; font: 14px/1.4 ui-sans-serif, system-ui, sans-serif; }
    label { display: block; margin: 18px 0; font: 14px/1.4 ui-sans-serif, system-ui, sans-serif; }
    input { width: min(100%, 420px); padding: 10px 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,.16); background: #10131f; color: inherit; }
    ul { padding-left: 1.15rem; }
  </style>
</head>
<body>
  <header class="top">
    <p><a href="/">CreatorPlaybooks</a> · <a href="/llms.txt">llms.txt</a></p>
    <h1>AI Agent Pack Directory</h1>
    <p>${escapeHtml(dirDesc)}</p>
    <p>${escapeHtml(STUDY_NOTICE)}</p>
    <p>Updated ${TEXT_UPDATED}. Zero social-media dependencies.</p>
    <label>Filter <input id="q" type="search" placeholder="Name, domain, era, or tag" autocomplete="off" /></label>
  </header>
  <main id="list">
    ${cards}
  </main>
  <script>
    (function () {
      var input = document.getElementById('q');
      var cards = document.querySelectorAll('[data-builder]');
      input.addEventListener('input', function () {
        var query = input.value.trim().toLowerCase();
        cards.forEach(function (card) {
          card.hidden = query.length > 0 && card.getAttribute('data-builder').indexOf(query) === -1;
        });
      });
    })();
  </script>
</body>
</html>
`;

fs.writeFileSync(path.join(root, 'public', 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(root, 'public', 'feed.xml'), feed);
fs.writeFileSync(path.join(root, 'public', 'mentor-x-share-kit.html'), directoryHtml);
console.log(`prepared ${dataset.creators.length} portraits, ${dataset.creators.length * 4} static agent packs, llms.txt, sitemap (${urls.length} urls), feed, og cards, and directory`);
