#!/usr/bin/env node
/**
 * CreatorPlaybooks v2.0.0 — Hardened Zero-Dependency Loopback Production Server
 *
 * Serves built dist/ static assets, edge agent packs (/packs/*, /llms.txt), and
 * full local JSON/Markdown/AutoBot API endpoints strictly on loopback (127.0.0.1:5185).
 *
 * Security controls:
 *  - Strict loopback Host header allowlist (403 JSON on untrusted Host)
 *  - Strict exact-port local Origin CORS allowlist (403 JSON on untrusted Origin / port-suffix spoofing)
 *  - Canonical path traversal & symlink containment (403 JSON on /../, /%2e%2e/, /@fs/, symlink escapes)
 *  - All 4 baseline security headers on every response (X-Frame-Options, X-Content-Type-Options, Referrer-Policy, CSP)
 *  - MAX_BODY_BYTES = 1 MiB (413 JSON) & strict JSON object parsing (400 JSON)
 *  - Clean HEAD handling on /, /health, /api/health, /robots.txt, /sitemap.xml, and static assets
 */

import http from 'node:http';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EXPORT_FORMATS,
  VERSION,
  personNotice,
  placeFor,
  playsToCsv,
  resolveCreatorId,
  STUDY_NOTICE,
  unsupportedFormat,
  zipStore,
} from './shared/copy.mjs';
import {
  buildAgentKitJson,
  buildAutoBotBlueprint,
  buildPipePrompt,
  buildSkillMarkdown,
} from './shared/agentPack.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = __dirname;
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const SHARED_CREATORS_PATH = path.resolve(ROOT_DIR, 'shared', 'creators.json');
const MAX_BODY_BYTES = 1_048_576; // 1 MiB
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' http://127.0.0.1:* http://localhost:*",
  "frame-ancestors 'self' http://127.0.0.1:* http://localhost:*",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');

function loadDataset() {
  const raw = fs.readFileSync(SHARED_CREATORS_PATH, 'utf8');
  const data = JSON.parse(raw);
  const creators = Array.isArray(data.creators) ? data.creators : [];
  const places = Array.isArray(data.places) ? data.places : [];
  const categories = Array.isArray(data.categories) ? data.categories : [];
  const totalPlays = creators.reduce((sum, c) => sum + (Array.isArray(c.plays) ? c.plays.length : 0), 0);
  return {
    version: data.version || VERSION,
    checkedDate: data.checkedDate || '2026-12-31',
    creators,
    places,
    categories,
    stats: {
      creators: creators.length,
      plays: totalPlays,
      places: places.length,
    },
  };
}

export function isAllowedHost(hostHeader) {
  if (!hostHeader || typeof hostHeader !== 'string') return false;
  const trimmed = hostHeader.trim().toLowerCase();
  if (!trimmed) return false;
  if (trimmed.startsWith('[')) {
    const match = trimmed.match(/^(\[::1\])(?::(\d+))?$/);
    if (!match) return false;
    if (match[2] !== undefined) {
      const p = Number(match[2]);
      return Number.isInteger(p) && p >= 1 && p <= 65535;
    }
    return true;
  }
  const parts = trimmed.split(':');
  if (parts.length > 2) return false;
  const hostname = parts[0];
  if (hostname !== '127.0.0.1' && hostname !== 'localhost') return false;
  if (parts.length === 2) {
    if (!/^\d+$/.test(parts[1])) return false;
    const p = Number(parts[1]);
    return Number.isInteger(p) && p >= 1 && p <= 65535;
  }
  return true;
}

export function isAllowedOrigin(originHeader, serverPort) {
  if (!originHeader || typeof originHeader !== 'string') return false;
  let parsed;
  try {
    parsed = new URL(originHeader.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  if (!LOOPBACK_HOSTS.has(host)) return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.pathname !== '/' || parsed.search || parsed.hash) return false;
  const port = parsed.port ? Number(parsed.port) : (parsed.protocol === 'https:' ? 443 : 80);
  if (!Number.isInteger(port)) return false;
  const allowedPorts = new Set([Number(serverPort), 3000]);
  return allowedPorts.has(port);
}

function buildSecurityHeaders(originHeader, serverPort) {
  const headers = {
    'X-Frame-Options': 'SAMEORIGIN',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': CSP_HEADER,
    'Vary': 'Origin',
  };
  if (originHeader && isAllowedOrigin(originHeader, serverPort)) {
    headers['Access-Control-Allow-Origin'] = originHeader.trim();
    headers['Access-Control-Allow-Methods'] = 'GET, POST, HEAD, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
  }
  return headers;
}

function sendJson(res, statusCode, payload, extraHeaders = {}, isHead = false) {
  const body = JSON.stringify(payload, null, 2);
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...extraHeaders,
  };
  res.writeHead(statusCode, headers);
  if (isHead) res.end();
  else res.end(body);
}

function sendText(res, statusCode, body, contentType, extraHeaders = {}, isHead = false) {
  const headers = {
    'Content-Type': contentType,
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...extraHeaders,
  };
  res.writeHead(statusCode, headers);
  if (isHead) res.end();
  else res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    let aborted = false;

    const declared = req.headers['content-length'];
    if (declared !== undefined) {
      const len = Number(declared);
      if (Number.isFinite(len) && len > MAX_BODY_BYTES) {
        aborted = true;
        reject({ status: 413, error: `Payload exceeds maximum allowed size (${MAX_BODY_BYTES} bytes)` });
        return;
      }
    }

    req.on('data', (chunk) => {
      if (aborted) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        aborted = true;
        req.destroy();
        reject({ status: 413, error: `Payload exceeds maximum allowed size (${MAX_BODY_BYTES} bytes)` });
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (aborted) return;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        reject({ status: 400, error: 'Request body must be a valid JSON object' });
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        reject({ status: 400, error: 'Malformed JSON body' });
        return;
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        reject({ status: 400, error: 'JSON body must be a plain object' });
        return;
      }
      resolve(parsed);
    });

    req.on('error', () => {
      if (!aborted) reject({ status: 400, error: 'Failed to read request body' });
    });
  });
}

function generateIdeas(creator, count = 6) {
  const formats = ['essay', 'critique', 'brief', 'framework', 'essay', 'checklist'];
  const hooks = Array.isArray(creator.hooks) && creator.hooks.length ? creator.hooks : [creator.bio.split('\n')[0]];
  const angles = Array.isArray(creator.angles) && creator.angles.length ? creator.angles : ['Apply one concrete first-principles lens.'];
  const tags = Array.isArray(creator.tags) && creator.tags.length ? creator.tags : ['first-principles'];
  return Array.from({ length: count }, (_, i) => ({
    id: `${creator.id}-idea-${i + 1}`,
    format: formats[i % formats.length],
    hook: hooks[i % hooks.length],
    angle: angles[i % angles.length],
    tags: [tags[i % tags.length], tags[(i + 1) % tags.length]].filter((v, idx, arr) => arr.indexOf(v) === idx),
  }));
}

function isSuspiciousPath(rawPathname) {
  if (/^\/@(?:fs|id|vite)\b/i.test(rawPathname)) return true;
  if (rawPathname.includes('\0')) return true;
  let decoded = rawPathname;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return true;
  }
  if (decoded.includes('\0') || decoded.includes('\\')) return true;
  if (/^\/@(?:fs|id|vite)\b/i.test(decoded)) return true;
  const segments = decoded.split('/');
  if (segments.some((s) => s === '..')) return true;
  if (/%2e%2e/i.test(rawPathname) || /%252e/i.test(rawPathname)) return true;
  return false;
}

function resolveStaticFile(pathname) {
  if (!fs.existsSync(DIST_DIR)) return { error: 503, message: 'Build output dist/ not found. Run npm run build.' };
  const realDist = fs.realpathSync(DIST_DIR);
  const decoded = decodeURIComponent(pathname);
  const rel = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const candidate = path.resolve(realDist, rel);
  if (candidate !== realDist && !candidate.startsWith(realDist + path.sep)) {
    return { error: 403, message: 'Forbidden path' };
  }

  let target = candidate;
  if (fs.existsSync(target)) {
    let realTarget;
    try {
      realTarget = fs.realpathSync(target);
    } catch {
      return { error: 403, message: 'Forbidden path' };
    }
    if (realTarget !== realDist && !realTarget.startsWith(realDist + path.sep)) {
      return { error: 403, message: 'Forbidden symlink escape' };
    }
    const stat = fs.statSync(realTarget);
    if (stat.isDirectory()) {
      const idx = path.join(realTarget, 'index.html');
      if (fs.existsSync(idx)) return { filePath: idx };
      return { error: 404, message: 'Not found' };
    }
    return { filePath: realTarget };
  }

  const ext = path.extname(rel).toLowerCase();
  if (ext && ext !== '.html') {
    return { error: 404, message: 'Asset not found' };
  }
  const notFoundPage = path.join(realDist, '404.html');
  if (fs.existsSync(notFoundPage)) return { filePath: notFoundPage, status: 404 };
  return { error: 404, message: 'Not found' };
}

export function createCreatorPlaybooksServer(options = {}) {
  const dataset = loadDataset();
  const votesStore = new Map();
  let activePort = Number(options.port || process.env.PORT || 5185);

  const server = http.createServer(async (req, res) => {
    const method = (req.method || 'GET').toUpperCase();
    const isHead = method === 'HEAD';
    const hostHeader = req.headers.host;
    const originHeader = req.headers.origin;
    const addr = server.address();
    if (addr && typeof addr === 'object' && addr.port) {
      activePort = addr.port;
    }

    const secHeaders = buildSecurityHeaders(originHeader, activePort);

    if (!isAllowedHost(hostHeader)) {
      sendJson(res, 403, { error: 'Forbidden host header' }, secHeaders, isHead);
      return;
    }

    const rawUrl = req.url || '/';
    const qIdx = rawUrl.indexOf('?');
    const rawPathname = qIdx === -1 ? rawUrl : rawUrl.slice(0, qIdx);

    if (isSuspiciousPath(rawPathname)) {
      sendJson(res, 403, { error: 'Forbidden path' }, secHeaders, isHead);
      return;
    }

    let url;
    try {
      url = new URL(rawUrl, `http://127.0.0.1:${activePort}`);
    } catch {
      sendJson(res, 400, { error: 'Malformed request URL' }, secHeaders, isHead);
      return;
    }

    const pathname = url.pathname;
    const isApiRoute = pathname === '/health' || pathname.startsWith('/api/');

    if (originHeader && !isAllowedOrigin(originHeader, activePort)) {
      if (method === 'OPTIONS' || isApiRoute) {
        sendJson(res, 403, { error: 'Forbidden origin' }, secHeaders, isHead);
        return;
      }
    }

    if (method === 'OPTIONS') {
      res.writeHead(204, { ...secHeaders, 'Content-Length': 0 });
      res.end();
      return;
    }

    if (pathname === '/health' || pathname === '/api/health') {
      if (method !== 'GET' && !isHead) {
        sendJson(res, 405, { error: 'Method not allowed' }, secHeaders, isHead);
        return;
      }
      sendJson(res, 200, {
        ok: true,
        service: 'creatorplaybooks',
        version: VERSION,
        mode: 'loopback-production',
        host: '127.0.0.1',
        port: activePort,
        creators: dataset.stats.creators,
        plays: dataset.stats.plays,
        places: dataset.stats.places,
        checkedDate: dataset.checkedDate,
        agentPipe: true,
        autobotReady: true,
        xDependencyRemoved: true,
        notice: STUDY_NOTICE,
        timestamp: new Date().toISOString(),
      }, secHeaders, isHead);
      return;
    }

    if (pathname.startsWith('/api/')) {
      const baseOrigin = `http://127.0.0.1:${activePort}`;

      if (pathname === '/api/creators') {
        if (method === 'POST') {
          try {
            const body = await readJsonBody(req);
            sendJson(res, 405, { error: 'Read-only directory endpoint', receivedKeys: Object.keys(body) }, secHeaders, isHead);
          } catch (err) {
            sendJson(res, err.status || 400, { error: err.error || 'Invalid JSON' }, secHeaders, isHead);
          }
          return;
        }
        if (method !== 'GET' && !isHead) {
          sendJson(res, 405, { error: 'Method not allowed' }, secHeaders, isHead);
          return;
        }
        const q = (url.searchParams.get('q') || '').trim().toLowerCase();
        const category = (url.searchParams.get('category') || '').trim().toLowerCase();
        const tag = (url.searchParams.get('tag') || '').trim().toLowerCase();

        let list = dataset.creators;
        if (category) list = list.filter((c) => (c.category || '').toLowerCase() === category);
        if (tag) list = list.filter((c) => (c.tags || []).some((t) => t.toLowerCase() === tag));
        if (q) {
          list = list.filter((c) =>
            (c.name || '').toLowerCase().includes(q) ||
            (c.handle || '').toLowerCase().includes(q) ||
            (c.domain || '').toLowerCase().includes(q) ||
            (c.era || '').toLowerCase().includes(q) ||
            (c.bio || '').toLowerCase().includes(q) ||
            (c.tags || []).some((t) => t.toLowerCase().includes(q)) ||
            (c.plays || []).some((p) => (p.title || '').toLowerCase().includes(q))
          );
        }

        sendJson(res, 200, {
          version: VERSION,
          count: list.length,
          notice: STUDY_NOTICE,
          totalCreators: dataset.stats.creators,
          totalPlays: dataset.stats.plays,
          totalPlaces: dataset.stats.places,
          creators: list.map((c) => ({
            id: c.id,
            handle: c.handle,
            name: c.name,
            era: c.era || '',
            domain: c.domain || '',
            emoji: c.emoji,
            status: c.status,
            category: c.category,
            followers: c.followers || 0,
            followersStr: c.followersStr,
            place: placeFor(c, dataset.places),
            bio: c.bio,
            tags: c.tags || [],
            productsCount: (c.products || []).length,
            playsCount: (c.plays || []).length,
            pipeUrl: `${baseOrigin}/api/pipe?creator=${c.id}`,
            skillPack: `${baseOrigin}/packs/${c.id}.md`,
            autobotBlueprint: `${baseOrigin}/packs/${c.id}.autobot.json`,
          })),
        }, secHeaders, isHead);
        return;
      }

      if (pathname === '/api/creator') {
        if (method !== 'GET' && !isHead) {
          sendJson(res, 405, { error: 'Method not allowed' }, secHeaders, isHead);
          return;
        }
        const resolved = resolveCreatorId(url.searchParams);
        if (!resolved.ok) {
          sendJson(res, resolved.status, resolved.body, secHeaders, isHead);
          return;
        }
        const creator = dataset.creators.find((c) => c.id.toLowerCase() === resolved.id);
        if (!creator) {
          sendJson(res, 404, { error: 'Creator not found', id: resolved.id }, secHeaders, isHead);
          return;
        }
        const expand = new Set((url.searchParams.get('expand') || '').split(',').map((s) => s.trim()).filter(Boolean));
        const expandAll = expand.has('all') || expand.has('playbook');
        const include = (k) => expandAll || expand.has(k);

        const payload = {
          profile: {
            id: creator.id,
            handle: creator.handle,
            name: creator.name,
            era: creator.era || '',
            domain: creator.domain || '',
            status: creator.status,
            emoji: creator.emoji,
            followers: creator.followers || 0,
            followersStr: creator.followersStr,
            bio: creator.bio,
            products: creator.products || [],
            pillars: creator.pillars || [],
            milestones: creator.milestones || [],
            mentalModels: creator.mentalModels || [],
            decisionHeuristics: creator.decisionHeuristics || [],
            critiqueChecklist: creator.critiqueChecklist || [],
            antiPatterns: creator.antiPatterns || [],
            agentPrompt: creator.agentPrompt || '',
            avatar: creator.avatar,
            currentFocus: creator.currentFocus || '',
            sources: creator.sources || [],
            place: placeFor(creator, dataset.places),
          },
          notice: personNotice(creator.name),
        };
        if (include('category') || include('theme')) {
          payload.category = creator.category;
          payload.theme = creator.theme;
        }
        if (include('tags')) payload.tags = creator.tags || [];
        if (include('plays')) payload.playbook = { count: (creator.plays || []).length, plays: creator.plays || [] };
        if (include('hooks')) payload.hooks = creator.hooks || [];
        if (include('angles')) payload.angles = creator.angles || [];
        if (include('autobot')) payload.autobotBlueprint = buildAutoBotBlueprint(creator, baseOrigin);
        if (include('resources')) {
          payload.resources = {
            self: `${baseOrigin}/api/creator?id=${creator.id}`,
            expanded: `${baseOrigin}/api/creator?id=${creator.id}&expand=all`,
            playbook: `${baseOrigin}/api/playbook?creator=${creator.id}`,
            pipe: `${baseOrigin}/api/pipe?creator=${creator.id}`,
            skillPack: `${baseOrigin}/packs/${creator.id}.md`,
            promptPack: `${baseOrigin}/packs/${creator.id}.txt`,
            autobotBlueprint: `${baseOrigin}/packs/${creator.id}.autobot.json`,
            ideas: `${baseOrigin}/api/ideas?creator=${creator.id}&count=6`,
            exportJson: `${baseOrigin}/api/export?creator=${creator.id}`,
            exportMarkdown: `${baseOrigin}/api/export?creator=${creator.id}&format=skill`,
          };
        }
        sendJson(res, 200, payload, secHeaders, isHead);
        return;
      }

      if (pathname === '/api/pipe') {
        if (method !== 'GET' && !isHead) {
          sendJson(res, 405, { error: 'Method not allowed' }, secHeaders, isHead);
          return;
        }
        const resolved = resolveCreatorId(url.searchParams);
        if (!resolved.ok) {
          sendJson(res, resolved.status, resolved.body, secHeaders, isHead);
          return;
        }
        const creator = dataset.creators.find((c) => c.id.toLowerCase() === resolved.id);
        if (!creator) {
          sendJson(res, 404, { error: 'Creator not found', creator: resolved.id }, secHeaders, isHead);
          return;
        }
        const fmt = (url.searchParams.get('format') || 'prompt').trim().toLowerCase();
        if (fmt === 'autobot') {
          sendJson(res, 200, buildAutoBotBlueprint(creator, baseOrigin), secHeaders, isHead);
          return;
        }
        if (fmt === 'json') {
          sendJson(res, 200, buildAgentKitJson(creator, baseOrigin, dataset.places), secHeaders, isHead);
          return;
        }
        if (fmt === 'md' || fmt === 'markdown' || fmt === 'skill') {
          sendText(res, 200, buildSkillMarkdown(creator, baseOrigin), 'text/markdown; charset=utf-8', secHeaders, isHead);
          return;
        }
        if (fmt === 'prompt' || fmt === 'txt') {
          sendText(res, 200, buildPipePrompt(creator, baseOrigin), 'text/plain; charset=utf-8', secHeaders, isHead);
          return;
        }
        sendJson(res, 400, { error: 'Unsupported pipe format', format: fmt, supported: ['prompt', 'txt', 'md', 'skill', 'autobot', 'json'] }, secHeaders, isHead);
        return;
      }

      if (pathname === '/api/playbook') {
        if (method !== 'GET' && !isHead) {
          sendJson(res, 405, { error: 'Method not allowed' }, secHeaders, isHead);
          return;
        }
        const resolved = resolveCreatorId(url.searchParams);
        if (!resolved.ok) {
          sendJson(res, resolved.status, resolved.body, secHeaders, isHead);
          return;
        }
        const creator = dataset.creators.find((c) => c.id.toLowerCase() === resolved.id);
        if (!creator) {
          sendJson(res, 404, { error: 'Creator not found', creator: resolved.id }, secHeaders, isHead);
          return;
        }
        sendJson(res, 200, {
          creatorId: creator.id,
          creator: creator.name,
          handle: creator.handle,
          era: creator.era || '',
          domain: creator.domain || '',
          status: creator.status,
          count: (creator.plays || []).length,
          plays: creator.plays || [],
          mentalModels: creator.mentalModels || [],
          decisionHeuristics: creator.decisionHeuristics || [],
          critiqueChecklist: creator.critiqueChecklist || [],
          antiPatterns: creator.antiPatterns || [],
          notice: personNotice(creator.name),
        }, secHeaders, isHead);
        return;
      }

      if (pathname === '/api/ideas') {
        if (method !== 'GET' && !isHead) {
          sendJson(res, 405, { error: 'Method not allowed' }, secHeaders, isHead);
          return;
        }
        const resolved = resolveCreatorId(url.searchParams);
        if (!resolved.ok) {
          sendJson(res, resolved.status, resolved.body, secHeaders, isHead);
          return;
        }
        const creator = dataset.creators.find((c) => c.id.toLowerCase() === resolved.id);
        if (!creator) {
          sendJson(res, 404, { error: 'Creator not found', creator: resolved.id }, secHeaders, isHead);
          return;
        }
        const parsedCount = Number.parseInt(url.searchParams.get('count') || '6', 10);
        const count = Number.isFinite(parsedCount) ? Math.min(20, Math.max(1, parsedCount)) : 6;
        sendJson(res, 200, {
          creatorId: creator.id,
          creator: creator.name,
          count,
          ideas: generateIdeas(creator, count),
        }, secHeaders, isHead);
        return;
      }

      if (pathname === '/api/export') {
        if (method !== 'GET' && !isHead) {
          sendJson(res, 405, { error: 'Method not allowed' }, secHeaders, isHead);
          return;
        }
        const resolved = resolveCreatorId(url.searchParams);
        if (!resolved.ok) {
          sendJson(res, resolved.status, resolved.body, secHeaders, isHead);
          return;
        }
        const format = (url.searchParams.get('format') || 'json').trim().toLowerCase();
        if (!EXPORT_FORMATS.includes(format)) {
          sendJson(res, 400, unsupportedFormat(format), secHeaders, isHead);
          return;
        }
        const creator = dataset.creators.find((c) => c.id.toLowerCase() === resolved.id);
        if (!creator) {
          sendJson(res, 404, { error: 'Creator not found', creator: resolved.id }, secHeaders, isHead);
          return;
        }
        const skillMd = buildSkillMarkdown(creator, baseOrigin);
        const pipeTxt = buildPipePrompt(creator, baseOrigin);
        const autobot = buildAutoBotBlueprint(creator, baseOrigin);
        if (format === 'csv') {
          const csv = playsToCsv(creator);
          sendText(res, 200, csv, 'text/csv; charset=utf-8', {
            ...secHeaders,
            'Content-Disposition': `attachment; filename="${creator.id}-plays.csv"`,
          }, isHead);
          return;
        }
        if (format === 'prompt' || format === 'txt') {
          sendText(res, 200, pipeTxt, 'text/plain; charset=utf-8', {
            ...secHeaders,
            'Content-Disposition': `attachment; filename="${creator.id}-prompt.txt"`,
          }, isHead);
          return;
        }
        if (format === 'md' || format === 'markdown' || format === 'skill') {
          sendText(res, 200, skillMd, 'text/markdown; charset=utf-8', {
            ...secHeaders,
            'Content-Disposition': `attachment; filename="${creator.id}-SKILL.md"`,
          }, isHead);
          return;
        }
        if (format === 'autobot') {
          sendJson(res, 200, autobot, {
            ...secHeaders,
            'Content-Disposition': `attachment; filename="${creator.id}-autobot.json"`,
          }, isHead);
          return;
        }
        const bundle = {
          ...buildAgentKitJson(creator, baseOrigin, dataset.places),
          ideas: generateIdeas(creator, 6),
        };
        if (format === 'zip') {
          const zip = zipStore([
            { name: `${creator.id}-SKILL.md`, data: skillMd },
            { name: `${creator.id}-prompt.txt`, data: pipeTxt },
            { name: `${creator.id}-autobot.json`, data: JSON.stringify(autobot, null, 2) },
            { name: `${creator.id}-agent-kit.json`, data: JSON.stringify(bundle, null, 2) },
          ]);
          const headers = {
            ...secHeaders,
            'Content-Type': 'application/zip',
            'Content-Disposition': `attachment; filename="${creator.id}-agent-kit.zip"`,
            'Content-Length': zip.length,
            'Cache-Control': 'no-store',
          };
          res.writeHead(200, headers);
          if (isHead) res.end();
          else res.end(zip);
          return;
        }
        sendJson(res, 200, bundle, {
          ...secHeaders,
          'Content-Disposition': `attachment; filename="${creator.id}-agent-kit.json"`,
        }, isHead);
        return;
      }

      if (pathname === '/api/members') {
        const action = (url.searchParams.get('action') || 'votes').trim().toLowerCase();
        if (method === 'GET' || isHead) {
          if (action === 'votes') {
            const out = {};
            for (const c of dataset.creators) {
              const entry = votesStore.get(c.id) || { creatorId: c.id, up: 0, down: 0, score: 0 };
              out[c.id] = entry;
            }
            sendJson(res, 200, out, secHeaders, isHead);
            return;
          }
          sendJson(res, 404, { error: 'Unknown members action', action }, secHeaders, isHead);
          return;
        }
        if (method === 'POST') {
          let body;
          try {
            body = await readJsonBody(req);
          } catch (err) {
            sendJson(res, err.status || 400, { error: err.error || 'Invalid JSON' }, secHeaders, isHead);
            return;
          }
          if (action === 'vote') {
            const creatorId = typeof body.creatorId === 'string' ? body.creatorId.trim() : '';
            const direction = body.direction;
            if (!dataset.creators.some((c) => c.id === creatorId) || !['up', 'down', null].includes(direction)) {
              sendJson(res, 400, { error: 'Invalid creatorId or direction' }, secHeaders, isHead);
              return;
            }
            const cur = votesStore.get(creatorId) || { creatorId, up: 0, down: 0, score: 0 };
            if (direction === 'up') cur.up += 1;
            if (direction === 'down') cur.down += 1;
            cur.score = cur.up - cur.down;
            votesStore.set(creatorId, cur);
            sendJson(res, 200, { ok: true, summary: cur }, secHeaders, isHead);
            return;
          }
          sendJson(res, 400, { error: 'Unsupported members POST action', action }, secHeaders, isHead);
          return;
        }
        sendJson(res, 405, { error: 'Method not allowed' }, secHeaders, isHead);
        return;
      }

      if (pathname === '/api/x') {
        if (method !== 'GET' && !isHead) {
          sendJson(res, 405, { error: 'Method not allowed' }, secHeaders, isHead);
          return;
        }
        sendJson(res, 200, {
          deprecated: true,
          unavailable: true,
          xDependencyRemoved: true,
          reason: 'CreatorPlaybooks v2.0.0 removed all X/Twitter dependencies. Use /api/creators, /api/pipe, or /packs/<slug>.md.',
        }, secHeaders, isHead);
        return;
      }

      sendJson(res, 404, {
        error: 'API endpoint not found',
        path: pathname,
        available: ['/health', '/api/health', '/api/creators', '/api/creator', '/api/pipe', '/api/playbook', '/api/ideas', '/api/export', '/api/members'],
      }, secHeaders, isHead);
      return;
    }

    if (method !== 'GET' && !isHead) {
      sendJson(res, 405, { error: 'Method not allowed' }, secHeaders, isHead);
      return;
    }

    const resolved = resolveStaticFile(pathname);
    if (resolved.error) {
      sendJson(res, resolved.error, { error: resolved.message }, secHeaders, isHead);
      return;
    }

    const filePath = resolved.filePath;
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const stat = fs.statSync(filePath);
    const immutableAsset = pathname.startsWith('/assets/');
    const cacheControl = ext === '.html'
      ? 'no-cache'
      : (immutableAsset ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
    const compressible = /\.(html|css|js|mjs|json|md|svg|xml|txt)$/i.test(ext);
    const acceptsGzip = compressible && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
    const body = acceptsGzip ? zlib.gzipSync(fs.readFileSync(filePath)) : null;

    res.writeHead(resolved.status || 200, {
      ...secHeaders,
      'Content-Type': contentType,
      'Content-Length': body ? body.length : stat.size,
      'Cache-Control': cacheControl,
      ...(body ? { 'Content-Encoding': 'gzip', Vary: 'Origin, Accept-Encoding' } : {}),
    });

    if (isHead) {
      res.end();
      return;
    }

    if (body) {
      res.end(body);
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        sendJson(res, 500, { error: 'Failed to read static file' }, secHeaders, false);
      } else {
        res.destroy();
      }
    });
    stream.pipe(res);
  });

  return server;
}

function parseCliArgs(argv) {
  let host = process.env.HOST || '127.0.0.1';
  let port = Number(process.env.PORT || 5185);
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--host' && argv[i + 1]) {
      host = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--port' && argv[i + 1]) {
      port = Number(argv[i + 1]);
      i += 1;
    }
  }
  return { host, port };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const { host, port } = parseCliArgs(process.argv.slice(2));
  const server = createCreatorPlaybooksServer({ port });
  server.listen(port, host, () => {
    const addr = server.address();
    const actualPort = addr && typeof addr === 'object' ? addr.port : port;
    console.log(`CreatorPlaybooks v${VERSION} listening on http://${host}:${actualPort}`);
  });
}
