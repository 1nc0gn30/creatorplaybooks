#!/usr/bin/env node
/**
 * Writes public/sitemap.xml and public/mentor-x-share-kit.html from shared/creators.json
 * so the static files cannot drift from the study notes.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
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
  { loc: '/feed.xml', freq: 'weekly', priority: '0.5' },
  ...dataset.creators.flatMap((creator) => [
    { loc: `/mentors/${creator.id}`, freq: 'monthly', priority: '0.8' },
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
      <button type="button" class="card-dl" data-name="${escapeAttr(creator.name)}" data-handle="${escapeAttr(creator.handle)}" data-place="${escapeAttr(place || 'Place not listed')}" data-play="${escapeAttr((creator.plays[0] && creator.plays[0].title) || 'Public notes')}" data-asof="${escapeAttr(creator.followersAsOf ? `Followers ${creator.followersStr} as of ${creator.followersAsOf}` : creator.followersStr)}">Download PNG card</button>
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
    .links { display: flex; flex-wrap: wrap; gap: 12px 16px; align-items: center; font: 14px/1.4 ui-sans-serif, system-ui, sans-serif; }
    button.card-dl { font: inherit; color: #101018; background: #f0d7a4; border: 0; border-radius: 999px; padding: 6px 12px; cursor: pointer; }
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
      function line(ctx, text, x, y, max) {
        var words = String(text || '').split(' ');
        var row = '';
        var yy = y;
        words.forEach(function (word) {
          var next = row ? row + ' ' + word : word;
          if (ctx.measureText(next).width > max && row) {
            ctx.fillText(row, x, yy);
            row = word;
            yy += 42;
          } else {
            row = next;
          }
        });
        if (row) ctx.fillText(row, x, yy);
      }
      document.querySelectorAll('.card-dl').forEach(function (button) {
        button.addEventListener('click', function () {
          var canvas = document.createElement('canvas');
          canvas.width = 1200;
          canvas.height = 630;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#101018';
          ctx.fillRect(0, 0, 1200, 630);
          ctx.fillStyle = '#f0d7a4';
          ctx.font = '28px sans-serif';
          ctx.fillText('CreatorPlaybooks', 72, 88);
          ctx.fillStyle = '#c9c4d4';
          ctx.font = '22px sans-serif';
          ctx.fillText('Independent notes · not an endorsement', 72, 132);
          ctx.fillStyle = '#f4f1ea';
          ctx.font = '64px sans-serif';
          line(ctx, button.getAttribute('data-name'), 72, 280, 1040);
          ctx.fillStyle = '#c9c4d4';
          ctx.font = '28px sans-serif';
          ctx.fillText(button.getAttribute('data-handle') + ' · ' + button.getAttribute('data-place'), 72, 360);
          ctx.fillStyle = '#f4f1ea';
          ctx.font = '32px sans-serif';
          line(ctx, button.getAttribute('data-play'), 72, 450, 1040);
          ctx.fillStyle = '#9b9bb0';
          ctx.font = '22px sans-serif';
          ctx.fillText(button.getAttribute('data-asof'), 72, 560);
          var link = document.createElement('a');
          link.href = canvas.toDataURL('image/png');
          link.download = (button.getAttribute('data-handle') || 'builder').replace('@', '') + '-notes.png';
          link.click();
        });
      });
    })();
  </script>
</body>
</html>
`;

function xml(value) {
  return escapeHtml(value);
}

function stampDate(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')) ? `${iso}T00:00:00Z` : `${TEXT_UPDATED}T00:00:00Z`;
}

const feedItems = [
  ...dataset.creators.map((creator) => ({
    id: `${origin}/mentors/${creator.id}`,
    title: `${creator.name} (${creator.handle})`,
    updated: stampDate(creator.notesRevised || creator.followersAsOf || dataset.checkedDate),
    summary: `${creator.followersStr} on X${creator.followersAsOf ? `, as of ${creator.followersAsOf}` : ''}. ${personNotice(creator.name)}`,
  })),
  ...dataset.creators.flatMap((creator) => (creator.plays || []).map((play) => ({
    id: `${origin}/plays/${play.id}`,
    title: `${play.title} — ${creator.name}`,
    updated: stampDate(creator.notesRevised || creator.followersAsOf || dataset.checkedDate),
    summary: `${play.description} Cadence: ${play.frequency}. ${personNotice(creator.name)}`,
  }))),
];

const feed = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>CreatorPlaybooks</title>
  <subtitle>Independent notes on public builders. Dates are when the notes were checked or revised, not when the person posted.</subtitle>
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

function ogSvg(creator) {
  const place = placeFor(creator, dataset.places) || 'Place not listed';
  const play = String((creator.plays[0] && creator.plays[0].title) || 'Public notes').slice(0, 80);
  const asof = creator.followersAsOf ? `Followers ${creator.followersStr} as of ${creator.followersAsOf}` : creator.followersStr;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#101018"/>
  <text x="72" y="88" fill="#f0d7a4" font-family="sans-serif" font-size="28">CreatorPlaybooks</text>
  <text x="72" y="132" fill="#c9c4d4" font-family="sans-serif" font-size="22">Independent notes · not an endorsement</text>
  <text x="72" y="290" fill="#f4f1ea" font-family="sans-serif" font-size="68">${escapeHtml(creator.name)}</text>
  <text x="72" y="350" fill="#c9c4d4" font-family="sans-serif" font-size="30">${escapeHtml(creator.handle)} · ${escapeHtml(place)}</text>
  <text x="72" y="470" fill="#f4f1ea" font-family="sans-serif" font-size="34">${escapeHtml(play)}</text>
  <text x="72" y="560" fill="#9b9bb0" font-family="sans-serif" font-size="22">${escapeHtml(asof)}</text>
</svg>`;
}

const ogDir = path.join(root, 'public', 'og', 'mentors');
fs.mkdirSync(ogDir, { recursive: true });
for (const creator of dataset.creators) {
  const png = await sharp(Buffer.from(ogSvg(creator))).png({ compressionLevel: 9 }).toBuffer();
  fs.writeFileSync(path.join(ogDir, `${creator.id}.png`), png);
}

fs.writeFileSync(path.join(root, 'public', 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(root, 'public', 'feed.xml'), feed);
fs.writeFileSync(path.join(root, 'public', 'mentor-x-share-kit.html'), shareKit);
console.log(`wrote sitemap (${urls.length} urls), feed, ${dataset.creators.length} og cards, and share kit`);
