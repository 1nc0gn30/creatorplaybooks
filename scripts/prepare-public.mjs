#!/usr/bin/env node
/**
 * Writes public/sitemap.xml and public/mentor-x-share-kit.html from shared/creators.json
 * so the static files cannot drift from the study notes.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dataset from '../shared/creators.json' with { type: 'json' };
import site from '../site.json' with { type: 'json' };
import { TEXT_UPDATED, STUDY_NOTICE, personNotice, placeFor } from '../shared/copy.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origin = site.origin.replace(/\/$/, '');

const VIEWS = [
  ['/', 'weekly', '1.0'],
  ['/flow', 'monthly', '0.4'],
  ['/dashboard', 'monthly', '0.4'],
  ['/members', 'monthly', '0.4'],
  ['/me', 'monthly', '0.3'],
  ['/docs', 'monthly', '0.6'],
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

const urls = [
  ...VIEWS.map(([loc, freq, priority]) => ({ loc, freq, priority })),
  ...dataset.creators.map((creator) => ({ loc: `/mentors/${creator.id}`, freq: 'monthly', priority: '0.8' })),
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

const cards = dataset.creators.map((creator) => {
  const place = placeFor(creator, dataset.places);
  const plays = (creator.plays || []).slice(0, 3).map((play) => (
    `<li><strong>${escapeHtml(play.title)}</strong> — ${escapeHtml(play.description)}</li>`
  )).join('');
  const products = (creator.products || []).slice(0, 4).map((product) => (
    `<a href="${escapeAttr(product.url)}">${escapeHtml(product.name)}</a>`
  )).join('');
  const shareText = `Notes on ${creator.name}'s public work, compiled independently by CreatorPlaybooks: ${(creator.plays[0] && creator.plays[0].title) || 'a public play'}.`;
  const intent = `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(`${origin}/mentors/${creator.id}`)}`;
  const hay = [creator.name, creator.handle, creator.bio, creator.currentFocus, place, ...(creator.tags || [])].join(' ').toLowerCase();
  return `<article class="card" data-builder="${escapeAttr(hay)}" id="${escapeAttr(creator.id)}">
    <header>
      <h2>${escapeHtml(creator.name)} <span>${escapeHtml(creator.handle)}</span></h2>
      ${creator.siteOwner ? '<p class="flag">Site owner</p>' : '<p class="flag">Curated playbook</p>'}
    </header>
    <p class="meta">${escapeHtml(creator.followersStr)} on X${creator.followersAsOf ? ` · ${escapeHtml(creator.followersAsOf)}` : ''}${place ? ` · ${escapeHtml(place)}` : ''}</p>
    <p>${escapeHtml(creator.bio)}</p>
    ${creator.currentFocus ? `<p class="focus">${escapeHtml(creator.currentFocus)}</p>` : ''}
    <ul>${plays}</ul>
    <p class="links">${products}</p>
    <p class="links">
      <a href="/mentors/${escapeAttr(creator.id)}">Playbook page</a>
      <a href="https://x.com/${escapeAttr(creator.xHandle)}">X profile</a>
      <a href="${escapeAttr(intent)}">Post a note about this page</a>
    </p>
    <p class="notice">${escapeHtml(personNotice(creator.name))}</p>
  </article>`;
}).join('\n');

const description = 'Shareable summaries of the 35 public builders on CreatorPlaybooks, generated from the current study notes. Not posts by those people, and not an endorsement.';

const shareKit = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Builder share kit | CreatorPlaybooks</title>
  <meta name="description" content="${escapeAttr(description)}" />
  <link rel="canonical" href="${origin}/mentor-x-share-kit.html" />
  <meta property="og:title" content="Builder share kit | CreatorPlaybooks" />
  <meta property="og:description" content="${escapeAttr(description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${origin}/mentor-x-share-kit.html" />
  <meta property="og:image" content="${origin}/og-card.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="CreatorPlaybooks — notes from 35 public builders" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@1nc0gn30" />
  <meta name="twitter:title" content="Builder share kit | CreatorPlaybooks" />
  <meta name="twitter:description" content="${escapeAttr(description)}" />
  <meta name="twitter:image" content="${origin}/og-card.png" />
  <meta name="twitter:image:alt" content="CreatorPlaybooks — notes from 35 public builders" />
  <link rel="icon" href="/favicon.ico" />
  <style>
    :root { color-scheme: dark; }
    body { margin: 0; background: #101018; color: #f4f1ea; font: 16px/1.5 Georgia, "Iowan Old Style", serif; }
    header.top, main { max-width: 880px; margin: 0 auto; padding: 28px 20px; }
    h1 { font-weight: 500; font-size: 2.2rem; line-height: 1.15; margin: 0 0 12px; }
    h2 { font-size: 1.45rem; margin: 0; font-weight: 500; }
    h2 span { color: #b7b3c7; font-size: 0.95rem; }
    a { color: #f0d7a4; }
    .card { border-top: 1px solid rgba(255,255,255,.12); padding: 28px 0; }
    .flag { display: inline-block; margin: 8px 0 0; padding: 2px 8px; border: 1px solid rgba(255,255,255,.2); border-radius: 999px; font: 12px/1.4 ui-sans-serif, system-ui, sans-serif; letter-spacing: .04em; text-transform: uppercase; }
    .meta, .focus, .notice { color: #c9c4d4; }
    .notice { font-size: 0.92rem; }
    .links { display: flex; flex-wrap: wrap; gap: 12px 16px; font: 14px/1.4 ui-sans-serif, system-ui, sans-serif; }
    label { display: block; margin: 18px 0; font: 14px/1.4 ui-sans-serif, system-ui, sans-serif; }
    input { width: min(100%, 420px); padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,.16); background: #181824; color: inherit; }
    ul { padding-left: 1.1rem; }
  </style>
</head>
<body>
  <header class="top">
    <p><a href="/">CreatorPlaybooks</a></p>
    <h1>Builder share kit</h1>
    <p>${escapeHtml(description)}</p>
    <p>${escapeHtml(STUDY_NOTICE)}</p>
    <p>Updated ${TEXT_UPDATED}. Follower figures are the dated counts stored with each profile, not a live scrape and not a tweet.</p>
    <label>Filter <input id="q" type="search" placeholder="Name, handle, or place" autocomplete="off" /></label>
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
fs.writeFileSync(path.join(root, 'public', 'mentor-x-share-kit.html'), shareKit);
console.log(`wrote sitemap (${urls.length} urls) and share kit (${dataset.creators.length} builders)`);
