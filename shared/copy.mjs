/**
 * Shared copy, lookup, and export helpers for the API, loopback server, and prerender.
 * Wording here is the public study note: people listed are not endorsing the site.
 */

export const VERSION = '2.0.0';
export const TEXT_UPDATED = '2026-12-31';
export const OG_IMAGE = '/og-card.png';
export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export const STUDY_NOTICE =
  'CreatorPlaybooks is an independent study by Neal Frazier Tech of historical archives, published papers, talks, and primary writings. The people listed are not affiliated with it and have not reviewed or endorsed it.';

export function personNotice(name) {
  return `CreatorPlaybooks is an independent study by Neal Frazier Tech of published works and primary records. ${name} is not affiliated with it and has not reviewed or endorsed it.`;
}

const STAMP_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Format a YYYY-MM-DD already stored on the profile. Returns null if the value is not that shape. */
export function formatStamp(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!match) return null;
  const month = STAMP_MONTHS[Number(match[2]) - 1];
  if (!month) return null;
  return `${Number(match[3])} ${month} ${match[1]}`;
}

export function lastVerified(creator) {
  const dates = [creator.notesRevised, creator.followersAsOf, ...(creator.sources || []).map((source) => source.checked)]
    .filter((value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || '')))
    .sort();
  return dates.length ? dates[dates.length - 1] : null;
}

export function playTitle(play, creator) {
  return `${play.title} — ${creator.name} | CreatorPlaybooks`;
}

export function playDescription(play, creator) {
  const clean = String(play.description || '').replace(/\s+/g, ' ').trim();
  const clip = clean.length > 160 ? `${clean.slice(0, 157)}...` : clean;
  return `${clip} Operational framework notes based on documented work by ${creator.name}. ${creator.name} has not reviewed or endorsed CreatorPlaybooks.`.replace(/\s+/g, ' ').trim();
}

export function relatedCreators(creator, creators, places, limit = 4) {
  const mine = new Set(creator.tags || []);
  const myPlace = placeFor(creator, places);
  return creators
    .filter((other) => other.id !== creator.id)
    .map((other) => {
      let score = 0;
      if (other.category && other.category === creator.category) score += 3;
      for (const tag of other.tags || []) if (mine.has(tag)) score += 1;
      const otherPlace = placeFor(other, places);
      if (myPlace && otherPlace && otherPlace === myPlace) score += 2;
      return { other, score };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.other.name.localeCompare(b.other.name))
    .slice(0, limit)
    .map((row) => row.other);
}

export function homeTitle() {
  return 'CreatorPlaybooks — Timeless Innovator Playbooks & AI Agent Packs';
}

export function homeDescription() {
  return 'CreatorPlaybooks by Neal Frazier Tech. Operational playbooks, mental models, decision heuristics, and pipeable AI agent packs from 28 historical and modern innovators (112 structured plays). Pipe into Claude, Hermes, Cursor, or Zoth AutoBot.';
}

export function mentorTitle(name, domainOrHandle) {
  return `${name} (${domainOrHandle}) — AI Agent Playbook & Mental Models | CreatorPlaybooks`;
}

export function mentorDescription(name, text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  const clip = clean.length > 180 ? `${clean.slice(0, 177)}...` : clean;
  return `${name} operational playbook and pipeable AI agent pack. ${clip} Independent study by Neal Frazier Tech; not an endorsement.`.replace(/\s+/g, ' ').trim();
}

export function viewTitle(label) {
  return `${label} | CreatorPlaybooks`;
}

export function viewDescription(label) {
  return `${label} on CreatorPlaybooks, an open-access catalog of timeless creator playbooks and pipeable AI agent frameworks by Neal Frazier Tech.`;
}

export function placeFor(creator, places) {
  if (creator && typeof creator.place === 'string' && creator.place.trim()) {
    return creator.place.trim();
  }
  for (const place of places || []) {
    const who = String(place.who || '');
    const parts = who.split(/\s+and\s+/i).map((part) => part.trim()).filter(Boolean);
    if (parts.includes(creator.name)) return place.label;
  }
  const milestone = (creator.milestones || []).find((item) => /^(location|base|primary archive)$/i.test(item.label));
  return milestone ? milestone.value : null;
}

/** `creator` and `id` are aliases. Missing is 400. Disagreeing values are 400. */
export function resolveCreatorId(searchParams) {
  const creator = (searchParams.get('creator') || '').trim();
  const id = (searchParams.get('id') || '').trim();
  if (creator && id && creator.toLowerCase() !== id.toLowerCase()) {
    return {
      ok: false,
      status: 400,
      body: { error: 'creator and id disagree', creator, id },
    };
  }
  const value = creator || id;
  if (!value) {
    return {
      ok: false,
      status: 400,
      body: { error: 'Missing creator id', hint: 'Pass creator or id. Unknown ids return 404.' },
    };
  }
  return { ok: true, id: value.toLowerCase() };
}

export const EXPORT_FORMATS = ['json', 'md', 'markdown', 'skill', 'prompt', 'txt', 'autobot', 'csv', 'zip'];

export function unsupportedFormat(format) {
  return {
    error: 'Unsupported export format',
    format,
    supported: EXPORT_FORMATS,
  };
}

function csvCell(value) {
  const text = String(value ?? '');
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function playsToCsv(creator) {
  const headers = ['id', 'title', 'frequency', 'description', 'action', 'example', 'sourceUrl'];
  const lines = [headers.join(',')];
  for (const play of creator.plays || []) {
    lines.push(headers.map((key) => csvCell(play[key])).join(','));
  }
  return `${lines.join('\n')}\n`;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Stored (uncompressed) ZIP so export stays dependency-free. */
export function zipStore(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name);
    const data = Buffer.isBuffer(file.data) ? file.data : Buffer.from(String(file.data));
    const crc = crc32(data) >>> 0;
    const local = Buffer.alloc(30 + name.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    name.copy(local, 30);
    locals.push(local, data);

    const central = Buffer.alloc(46 + name.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    name.copy(central, 46);
    centrals.push(central);
    offset += local.length + data.length;
  }
  const centralBuf = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, centralBuf, end]);
}

export function webAppNode(origin) {
  return {
    '@type': 'WebApplication',
    name: 'CreatorPlaybooks',
    url: origin,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web, Linux, macOS, Windows',
    softwareVersion: VERSION,
    description: homeDescription(),
    offers: {
      '@type': 'Offer',
      price: '0.00',
      priceCurrency: 'USD',
      url: 'https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X',
    },
    creator: [
      {
        '@type': 'Person',
        name: 'Neal Frazier',
        url: 'https://nealfrazier.tech',
        sameAs: 'https://github.com/1nc0gn30',
      },
      {
        '@type': 'Organization',
        name: 'Neal Frazier Tech',
        url: 'https://nullai.tech',
      },
    ],
  };
}

export function faqNode() {
  return {
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What is CreatorPlaybooks?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'CreatorPlaybooks is an open-access library by Neal Frazier Tech containing operational playbooks, mental models, decision heuristics, critique checklists, and pipeable AI agent packs distilled from 28 historical and modern innovators (112 structured plays) with zero social-media platform dependencies.',
        },
      },
      {
        '@type': 'Question',
        name: 'How do I pipe a Creator Playbook into an AI agent or Zoth AutoBot?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Every creator has static edge-cached files at /packs/<slug>.txt (raw system prompt), /packs/<slug>.md (universal SKILL.md), and /packs/<slug>.autobot.json (Zoth AutoBot forge blueprint), plus CLI commands `creatorplaybooks pipe <slug>` and `creatorplaybooks forge <slug>` for Claude Code, Hermes, Cursor, Grok, and Zoth AutoBot.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is CreatorPlaybooks free and does it work offline?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. All 28 playbooks, static agent packs, API endpoints, exports, and the local loopback server (`creatorplaybooks serve` on 127.0.0.1:5185) are 100% free, unlocked, and run completely offline with zero external trackers.',
        },
      },
    ],
  };
}

export function graphLd(nodes) {
  return {
    '@context': 'https://schema.org',
    '@graph': nodes,
  };
}

export function mentorGraph(creator, origin) {
  const pageUrl = `${origin}/mentors/${creator.id}`;
  const sameAs = [];
  for (const source of creator.sources || []) {
    if (source.url && /^https?:\/\//.test(source.url) && !sameAs.includes(source.url)) sameAs.push(source.url);
    if (sameAs.length >= 6) break;
  }
  for (const product of creator.products || []) {
    if (product.url && /^https?:\/\//.test(product.url) && !sameAs.includes(product.url)) sameAs.push(product.url);
    if (sameAs.length >= 10) break;
  }
  const primaryRef = sameAs[0] || pageUrl;
  return graphLd([
    webAppNode(origin),
    {
      '@type': 'ProfilePage',
      url: pageUrl,
      name: mentorTitle(creator.name, creator.domain || creator.handle),
      description: mentorDescription(creator.name, creator.currentFocus || creator.bio),
      dateModified: TEXT_UPDATED,
      mainEntity: { '@id': `${pageUrl}#person` },
    },
    {
      '@type': 'Person',
      '@id': `${pageUrl}#person`,
      name: creator.name,
      alternateName: creator.handle,
      description: creator.bio,
      url: primaryRef,
      sameAs,
    },
    {
      '@type': 'Article',
      headline: `${creator.name} — Operational Playbook & AI Agent Framework`,
      description: mentorDescription(creator.name, creator.currentFocus || creator.bio),
      dateModified: TEXT_UPDATED,
      url: pageUrl,
      author: {
        '@type': 'Organization',
        name: 'Neal Frazier Tech',
        url: 'https://nealfrazier.tech',
      },
      about: { '@id': `${pageUrl}#person` },
    },
  ]);
}

export function homeGraph(creators, origin) {
  return graphLd([
    webAppNode(origin),
    faqNode(),
    {
      '@type': 'CollectionPage',
      name: homeTitle(),
      url: `${origin}/`,
      description: homeDescription(),
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: creators.length,
        itemListElement: creators.map((creator, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: `${origin}/mentors/${creator.id}`,
          name: creator.name,
        })),
      },
    },
  ]);
}

export function viewGraph(label, path, origin) {
  return graphLd([
    webAppNode(origin),
    {
      '@type': 'WebPage',
      name: viewTitle(label),
      url: `${origin}${path}`,
      description: viewDescription(label),
    },
  ]);
}
