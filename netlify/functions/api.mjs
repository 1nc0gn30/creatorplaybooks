import dataset from '../../shared/creators.json' with { type: 'json' };
import site from '../../site.json' with { type: 'json' };
import { VERSION, personNotice, placeFor, resolveCreatorId, STUDY_NOTICE } from '../../shared/copy.mjs';
import {
  buildAgentKitJson,
  buildAutoBotBlueprint,
  buildPipePrompt,
  buildSkillMarkdown,
} from '../../shared/agentPack.mjs';
import { buildCorsHeaders, isUntrustedOrigin, jsonResponse } from './_security.mjs';

const METHODS = 'GET, OPTIONS';

function generateIdeas(creator, count = 6) {
  const formats = ['essay', 'critique', 'brief', 'framework', 'essay', 'checklist'];
  const hooks = Array.isArray(creator.hooks) && creator.hooks.length ? creator.hooks : [creator.bio.split('\n')[0]];
  const angles = Array.isArray(creator.angles) && creator.angles.length ? creator.angles : ['Apply one first-principles lens.'];
  const tags = Array.isArray(creator.tags) && creator.tags.length ? creator.tags : ['first-principles'];
  return Array.from({ length: count }, (_, i) => ({
    id: `${creator.id}-idea-${i + 1}`,
    format: formats[i % formats.length],
    hook: hooks[i % hooks.length],
    angle: angles[i % angles.length],
    tags: [tags[i % tags.length], tags[(i + 1) % tags.length]].filter((v, idx, arr) => arr.indexOf(v) === idx),
  }));
}

export default async (req) => {
  if (isUntrustedOrigin(req)) {
    return jsonResponse(req, { error: 'Forbidden origin' }, 403, METHODS);
  }
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: buildCorsHeaders(req, METHODS) });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405, METHODS);
  }

  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\//, '').replace(/\/+$/, '');
  const origin = site.origin.replace(/\/$/, '');

  if (path === 'health') {
    return jsonResponse(req, {
      ok: true,
      service: 'creatorplaybooks',
      version: dataset.version || VERSION,
      creators: dataset.stats.creators,
      plays: dataset.stats.plays,
      places: dataset.stats.places,
      agentApi: true,
      agentPipe: true,
      autobotReady: true,
      xDependencyRemoved: true,
      notice: STUDY_NOTICE,
      time: new Date().toISOString(),
    }, 200, METHODS);
  }

  const creators = dataset.creators;

  if (path === 'creators') {
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const category = (url.searchParams.get('category') || '').trim().toLowerCase();
    const tag = (url.searchParams.get('tag') || '').trim().toLowerCase();
    let list = creators;
    if (category) list = list.filter((c) => (c.category || '').toLowerCase() === category);
    if (tag) list = list.filter((c) => (c.tags || []).some((t) => t.toLowerCase() === tag));
    if (q) {
      list = list.filter((c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.handle || '').toLowerCase().includes(q) ||
        (c.domain || '').toLowerCase().includes(q) ||
        (c.era || '').toLowerCase().includes(q) ||
        (c.bio || '').toLowerCase().includes(q) ||
        (c.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }
    return jsonResponse(req, {
      version: dataset.version || VERSION,
      count: list.length,
      notice: STUDY_NOTICE,
      creators: list.map((c) => ({
        id: c.id,
        handle: c.handle,
        name: c.name,
        era: c.era || '',
        domain: c.domain || '',
        emoji: c.emoji,
        status: c.status,
        category: c.category,
        place: placeFor(c, dataset.places),
        followersStr: c.followersStr,
        bio: c.bio,
        tags: c.tags || [],
        productsCount: (c.products || []).length,
        playsCount: (c.plays || []).length,
        pipeUrl: `${origin}/api/pipe?creator=${c.id}`,
        skillPack: `${origin}/packs/${c.id}.md`,
        autobotBlueprint: `${origin}/packs/${c.id}.autobot.json`,
      })),
    }, 200, METHODS);
  }

  if (path === 'pipe') {
    const resolved = resolveCreatorId(url.searchParams);
    if (!resolved.ok) return jsonResponse(req, resolved.body, resolved.status, METHODS);
    const creator = creators.find((c) => c.id.toLowerCase() === resolved.id);
    if (!creator) {
      return jsonResponse(req, { error: 'Creator not found', creator: resolved.id }, 404, METHODS);
    }
    const fmt = (url.searchParams.get('format') || 'prompt').trim().toLowerCase();
    if (fmt === 'autobot') {
      return jsonResponse(req, buildAutoBotBlueprint(creator, origin), 200, METHODS);
    }
    if (fmt === 'json') {
      return jsonResponse(req, buildAgentKitJson(creator, origin, dataset.places), 200, METHODS);
    }
    if (fmt === 'md' || fmt === 'markdown' || fmt === 'skill') {
      return new Response(buildSkillMarkdown(creator, origin), {
        status: 200,
        headers: { 'Content-Type': 'text/markdown; charset=utf-8', ...buildCorsHeaders(req, METHODS) },
      });
    }
    if (fmt === 'prompt' || fmt === 'txt') {
      return new Response(buildPipePrompt(creator, origin), {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', ...buildCorsHeaders(req, METHODS) },
      });
    }
    return jsonResponse(req, { error: 'Unsupported pipe format', format: fmt, supported: ['prompt', 'txt', 'md', 'skill', 'autobot', 'json'] }, 400, METHODS);
  }

  if (path === 'creator') {
    const resolved = resolveCreatorId(url.searchParams);
    if (!resolved.ok) return jsonResponse(req, resolved.body, resolved.status, METHODS);
    const creator = creators.find((c) => c.id.toLowerCase() === resolved.id);
    if (!creator) {
      return jsonResponse(req, { error: 'Creator not found', id: resolved.id }, 404, METHODS);
    }
    const expand = new Set((url.searchParams.get('expand') || '').split(',').map((s) => s.trim()).filter(Boolean));
    const expandAll = expand.has('all') || expand.has('playbook');
    const include = (key) => expandAll || expand.has(key);

    const response = {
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
      response.category = creator.category;
      response.theme = creator.theme;
    }
    if (include('tags')) response.tags = creator.tags || [];
    if (include('plays')) response.playbook = { count: (creator.plays || []).length, plays: creator.plays || [] };
    if (include('hooks')) response.hooks = creator.hooks || [];
    if (include('angles')) response.angles = creator.angles || [];
    if (include('autobot')) response.autobotBlueprint = buildAutoBotBlueprint(creator, origin);
    if (include('resources')) {
      response.resources = {
        self: `${origin}/api/creator?id=${creator.id}`,
        expanded: `${origin}/api/creator?id=${creator.id}&expand=all`,
        playbook: `${origin}/api/playbook?creator=${creator.id}`,
        pipe: `${origin}/api/pipe?creator=${creator.id}`,
        skillPack: `${origin}/packs/${creator.id}.md`,
        promptPack: `${origin}/packs/${creator.id}.txt`,
        autobotBlueprint: `${origin}/packs/${creator.id}.autobot.json`,
        ideas: `${origin}/api/ideas?creator=${creator.id}&count=6`,
        exportJson: `${origin}/api/export?creator=${creator.id}`,
        exportMarkdown: `${origin}/api/export?creator=${creator.id}&format=skill`,
      };
    }

    return jsonResponse(req, response, 200, METHODS);
  }

  if (path === 'playbook') {
    const resolved = resolveCreatorId(url.searchParams);
    if (!resolved.ok) return jsonResponse(req, resolved.body, resolved.status, METHODS);
    const creator = creators.find((c) => c.id.toLowerCase() === resolved.id);
    if (!creator) return jsonResponse(req, { error: 'Creator not found', creator: resolved.id }, 404, METHODS);
    return jsonResponse(req, {
      creatorId: creator.id,
      creator: creator.name,
      era: creator.era || '',
      domain: creator.domain || '',
      status: creator.status,
      count: creator.plays.length,
      plays: creator.plays,
      mentalModels: creator.mentalModels || [],
      decisionHeuristics: creator.decisionHeuristics || [],
      critiqueChecklist: creator.critiqueChecklist || [],
      antiPatterns: creator.antiPatterns || [],
      notice: personNotice(creator.name),
    }, 200, METHODS);
  }

  if (path === 'ideas') {
    const resolved = resolveCreatorId(url.searchParams);
    if (!resolved.ok) return jsonResponse(req, resolved.body, resolved.status, METHODS);
    const creator = creators.find((c) => c.id.toLowerCase() === resolved.id);
    if (!creator) return jsonResponse(req, { error: 'Creator not found', creator: resolved.id }, 404, METHODS);
    const parsed = Number.parseInt(url.searchParams.get('count') || '6', 10);
    const count = Number.isFinite(parsed) ? Math.min(20, Math.max(1, parsed)) : 6;
    return jsonResponse(req, { creatorId: creator.id, creator: creator.name, count, ideas: generateIdeas(creator, count) }, 200, METHODS);
  }

  return jsonResponse(req, { error: 'Not found', available: ['health', 'creators', 'creator', 'pipe', 'playbook', 'ideas', 'export'] }, 404, METHODS);
};
