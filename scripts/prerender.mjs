#!/usr/bin/env node
/**
 * Copies the built SPA shell onto real URLs with unique titles, social tags,
 * and a crawlable article. React removes #boot and #prerender after mount.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dataset from '../shared/creators.json' with { type: 'json' };
import site from '../site.json' with { type: 'json' };
import {
  OG_HEIGHT,
  OG_WIDTH,
  STUDY_NOTICE,
  homeDescription,
  homeGraph,
  formatStamp,
  graphLd,
  homeTitle,
  lastVerified,
  mentorDescription,
  mentorGraph,
  mentorTitle,
  personNotice,
  placeFor,
  playDescription,
  playTitle,
  relatedCreators,
  viewDescription,
  viewGraph,
  viewTitle,
  webAppNode,
} from '../shared/copy.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const origin = site.origin.replace(/\/$/, '');
const shellPath = path.join(dist, 'index.html');
const shell = fs.readFileSync(shellPath, 'utf8');

const VIEWS = [
  { path: '/flow', label: 'Playbook flow' },
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/members', label: 'Members workspace' },
  { path: '/me', label: 'Your notes' },
  { path: '/docs', label: 'API & Agent Pipe Protocol' },
];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ldScript(data) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}

function setMeta(html, attr, key, content) {
  const pattern = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`, 'i');
  const tag = `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`;
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace('</title>', `</title>\n    ${tag}`);
}

function render(html, meta) {
  let next = html;
  next = next.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(meta.title)}</title>`);
  next = setMeta(next, 'name', 'description', meta.description);
  next = setMeta(next, 'property', 'og:title', meta.title);
  next = setMeta(next, 'property', 'og:description', meta.description);
  next = setMeta(next, 'property', 'og:url', meta.url);
  next = setMeta(next, 'property', 'og:type', meta.type || 'website');
  const image = meta.image || `${origin}/og-card.png`;
  const alt = meta.imageAlt || `CreatorPlaybooks — ${dataset.creators.length} timeless innovators and pipeable AI agent packs`;
  next = setMeta(next, 'property', 'og:image', image);
  next = setMeta(next, 'property', 'og:image:width', String(OG_WIDTH));
  next = setMeta(next, 'property', 'og:image:height', String(OG_HEIGHT));
  next = setMeta(next, 'property', 'og:image:alt', alt);
  next = setMeta(next, 'property', 'og:locale', 'en_US');
  next = setMeta(next, 'name', 'twitter:title', meta.title);
  next = setMeta(next, 'name', 'twitter:description', meta.description);
  next = setMeta(next, 'name', 'twitter:image', image);
  next = setMeta(next, 'name', 'twitter:image:alt', alt);
  const canonical = `<link rel="canonical" href="${meta.url}" />`;
  if (/<link rel="canonical"/i.test(next)) {
    next = next.replace(/<link rel="canonical"[^>]*>/i, canonical);
  } else {
    next = next.replace('</title>', `</title>\n    ${canonical}`);
  }
  next = next.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, ldScript(meta.ld));
  next = next.replace(/<h1>[\s\S]*?<\/h1>/, `<h1>${meta.h1}</h1>`);
  next = next.replace(/<p>[\s\S]*?<\/p>/, `<p>${escapeHtml(meta.lead)}</p>`);
  const article = `<article id="prerender">${meta.body}</article>\n    `;
  if (next.includes('id="prerender"')) {
    next = next.replace(/<article id="prerender">[\s\S]*?<\/article>\s*/, article);
  } else {
    next = next.replace('<div id="root">', `${article}<div id="root">`);
  }
  return next;
}

function directoryBody() {
  const links = dataset.creators.map((creator) => {
    const place = placeFor(creator, dataset.places);
    return `<li><a href="/mentors/${creator.id}">${escapeHtml(creator.name)}</a> (${escapeHtml(creator.era || creator.handle)})${place ? ` — ${escapeHtml(place)}` : ''} · <a href="/packs/${creator.id}.md">SKILL.md</a> · <a href="/packs/${creator.id}.autobot.json">AutoBot JSON</a></li>`;
  }).join('');
  const sections = VIEWS.map((view) => `<li><a href="${view.path}">${escapeHtml(view.label)}</a></li>`).join('');
  return `<p>${escapeHtml(STUDY_NOTICE)}</p><h2>Innovators &amp; Creators</h2><ul>${links}</ul><h2>Sections</h2><ul>${sections}</ul><p><a href="/llms.txt">llms.txt agent index</a> · <a href="/mentor-x-share-kit.html">Agent Pack Directory</a></p>`;
}

function mentorBody(creator) {
  const place = placeFor(creator, dataset.places);
  const verified = formatStamp(lastVerified(creator));
  const plays = (creator.plays || []).map((play) => (
    `<li><a href="/plays/${play.id}">${escapeHtml(play.title)}</a> — ${escapeHtml(play.description)}</li>`
  )).join('');
  const models = (creator.mentalModels || []).map((m) => `<li>${escapeHtml(m)}</li>`).join('');
  const related = relatedCreators(creator, dataset.creators, dataset.places).map((other) => (
    `<li><a href="/mentors/${other.id}">${escapeHtml(other.name)}</a></li>`
  )).join('');
  return `<p>${escapeHtml(personNotice(creator.name))}</p><p>${verified ? `Verified ${escapeHtml(verified)}. ` : ''}${escapeHtml(creator.followersStr)}${place ? ` · ${escapeHtml(place)}` : ''}.</p><p>${escapeHtml(creator.bio)}</p>${creator.currentFocus ? `<p>${escapeHtml(creator.currentFocus)}</p>` : ''}${models ? `<h2>Mental Models</h2><ul>${models}</ul>` : ''}<h2>Operational Plays</h2><ul>${plays}</ul><h2>Pipe to Any AI Agent</h2><ul><li><a href="/packs/${creator.id}.md">SKILL.md pack</a></li><li><a href="/packs/${creator.id}.txt">Raw system prompt (.txt)</a></li><li><a href="/packs/${creator.id}.autobot.json">Zoth AutoBot Forge Blueprint (.json)</a></li></ul>${related ? `<h2>Related thinkers</h2><ul>${related}</ul>` : ''}<p><a href="/">All innovators</a></p>`;
}

function viewBody(label) {
  const links = dataset.creators.map((creator) => `<li><a href="/mentors/${creator.id}">${escapeHtml(creator.name)}</a></li>`).join('');
  return `<p>${escapeHtml(viewDescription(label))}</p><p>${escapeHtml(STUDY_NOTICE)}</p><p><a href="/">Back to the directory</a></p><h2>Innovators</h2><ul>${links}</ul>`;
}

function writeRoute(routePath, html) {
  const dir = routePath === '/' ? dist : path.join(dist, routePath.replace(/^\//, ''));
  fs.mkdirSync(dir, { recursive: true });
  const file = routePath === '/' ? path.join(dist, 'index.html') : path.join(dir, 'index.html');
  fs.writeFileSync(file, html);
}

const playCount = dataset.creators.reduce((sum, creator) => sum + (creator.plays || []).length, 0);

const home = render(shell, {
  title: homeTitle(),
  description: homeDescription(),
  url: `${origin}/`,
  type: 'website',
  h1: `Operational playbooks from history's sharpest minds — <em>pipeable into any AI agent.</em>`,
  lead: `CreatorPlaybooks distills ${dataset.creators.length} historical and modern innovators across ${dataset.places.length} places into ${playCount} structured plays, mental models, and Zoth AutoBot blueprints.`,
  body: directoryBody(),
  ld: homeGraph(dataset.creators, origin),
});
writeRoute('/', home);

for (const creator of dataset.creators) {
  const summary = creator.currentFocus || creator.bio;
  const card = `${origin}/og/mentors/${creator.id}.png`;
  const primarySource = (creator.sources && creator.sources[0] && creator.sources[0].url) || `${origin}/mentors/${creator.id}`;
  writeRoute(`/mentors/${creator.id}`, render(shell, {
    title: mentorTitle(creator.name, creator.domain || creator.handle),
    description: mentorDescription(creator.name, summary),
    url: `${origin}/mentors/${creator.id}`,
    image: card,
    imageAlt: `${creator.name} — operational playbook and AI agent pack`,
    type: 'article',
    h1: `${escapeHtml(creator.name)} <em>${escapeHtml(creator.era || creator.domain || '')}</em>`,
    lead: personNotice(creator.name),
    body: mentorBody(creator),
    ld: mentorGraph(creator, origin),
  }));
  for (const play of creator.plays || []) {
    writeRoute(`/plays/${play.id}`, render(shell, {
      title: playTitle(play, creator),
      description: playDescription(play, creator),
      url: `${origin}/plays/${play.id}`,
      image: card,
      imageAlt: `${play.title} — ${creator.name} playbook`,
      type: 'article',
      h1: escapeHtml(play.title),
      lead: `${creator.name} (${creator.domain || creator.era || ''}). ${personNotice(creator.name)}`,
      body: `<p><a href="/mentors/${creator.id}">${escapeHtml(creator.name)}</a> · cadence ${escapeHtml(play.frequency)}</p><p>${escapeHtml(play.description)}</p>${play.example ? `<p>${escapeHtml(play.example)}</p>` : ''}<p>${escapeHtml(play.action)}</p><p><a href="/mentors/${creator.id}">All notes on ${escapeHtml(creator.name)}</a> · <a href="/packs/${creator.id}.md">Pipe as SKILL.md</a></p>`,
      ld: graphLd([
        webAppNode(origin),
        {
          '@type': 'Article',
          headline: play.title,
          description: playDescription(play, creator),
          dateModified: creator.notesRevised || dataset.checkedDate,
          url: `${origin}/plays/${play.id}`,
          author: { '@type': 'Organization', name: 'Neal Frazier Tech', url: 'https://nealfrazier.tech' },
          about: { '@type': 'Person', name: creator.name, url: primarySource },
        },
      ]),
    }));
  }
}

for (const view of VIEWS) {
  writeRoute(view.path, render(shell, {
    title: viewTitle(view.label),
    description: viewDescription(view.label),
    url: `${origin}${view.path}`,
    type: 'website',
    h1: escapeHtml(view.label),
    lead: viewDescription(view.label),
    body: viewBody(view.label),
    ld: viewGraph(view.label, view.path, origin),
  }));
}

console.log(`prerendered home, ${dataset.creators.length} creators, ${playCount} plays, and ${VIEWS.length} sections`);
