import { getStore } from '@netlify/blobs';
import dataset from '../../shared/creators.json' with { type: 'json' };
import site from '../../site.json' with { type: 'json' };
import { EXPORT_FORMATS, playsToCsv, resolveCreatorId, unsupportedFormat, zipStore } from '../../shared/copy.mjs';
import {
  buildAgentKitJson,
  buildAutoBotBlueprint,
  buildPipePrompt,
  buildSkillMarkdown,
} from '../../shared/agentPack.mjs';
import { buildCorsHeaders, isUntrustedOrigin, jsonResponse } from './_security.mjs';

const METHODS = 'GET, OPTIONS';

export default async (req, context) => {
  if (isUntrustedOrigin(req)) {
    return jsonResponse(req, { error: 'Forbidden origin' }, 403, METHODS);
  }
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: buildCorsHeaders(req, METHODS) });
  }
  if (req.method !== 'GET') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405, METHODS);
  }

  const url = new URL(req.url);
  const resolved = resolveCreatorId(url.searchParams);
  const format = (url.searchParams.get('format') || 'json').trim().toLowerCase();
  const origin = site.origin.replace(/\/$/, '');

  const hasCreatorParam = url.searchParams.has('creator') || url.searchParams.has('id');
  if (hasCreatorParam || !context?.user?.sub) {
    if (!resolved.ok) return jsonResponse(req, resolved.body, resolved.status, METHODS);
    if (format && !EXPORT_FORMATS.includes(format)) {
      return jsonResponse(req, unsupportedFormat(format), 400, METHODS);
    }
    const creator = dataset.creators.find((c) => c.id.toLowerCase() === resolved.id);
    if (!creator) {
      return jsonResponse(req, { error: 'Creator not found', creator: resolved.id }, 404, METHODS);
    }
    const skillMd = buildSkillMarkdown(creator, origin);
    const pipeTxt = buildPipePrompt(creator, origin);
    const autobot = buildAutoBotBlueprint(creator, origin);

    if (format === 'prompt' || format === 'txt') {
      return new Response(pipeTxt, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Disposition': `attachment; filename="${creator.id}-prompt.txt"`,
          ...buildCorsHeaders(req, METHODS),
        },
      });
    }
    if (format === 'md' || format === 'markdown' || format === 'skill') {
      return new Response(skillMd, {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="${creator.id}-SKILL.md"`,
          ...buildCorsHeaders(req, METHODS),
        },
      });
    }
    if (format === 'autobot') {
      return jsonResponse(req, autobot, 200, METHODS, {
        'Content-Disposition': `attachment; filename="${creator.id}-autobot.json"`,
      });
    }
    if (format === 'csv') {
      const csv = playsToCsv(creator);
      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${creator.id}-plays.csv"`,
          ...buildCorsHeaders(req, METHODS),
        },
      });
    }
    const bundle = buildAgentKitJson(creator, origin, dataset.places);
    if (format === 'zip') {
      const zip = zipStore([
        { name: `${creator.id}-SKILL.md`, data: skillMd },
        { name: `${creator.id}-prompt.txt`, data: pipeTxt },
        { name: `${creator.id}-autobot.json`, data: JSON.stringify(autobot, null, 2) },
        { name: `${creator.id}-agent-kit.json`, data: JSON.stringify(bundle, null, 2) },
      ]);
      return new Response(new Uint8Array(zip), {
        status: 200,
        headers: {
          'Content-Type': 'application/zip',
          'Content-Disposition': `attachment; filename="${creator.id}-agent-kit.zip"`,
          ...buildCorsHeaders(req, METHODS),
        },
      });
    }
    return jsonResponse(req, bundle, 200, METHODS, {
      'Content-Disposition': `attachment; filename="${creator.id}-agent-kit.json"`,
    });
  }

  const user = context.user;
  const store = getStore({ name: 'profiles', consistency: 'strong' });
  const data = await store.get(`user:${user.sub}`, { type: 'json' });
  const handleSlug = encodeURIComponent(String(data?.handle || '').replace(/^@/, ''));
  return jsonResponse(req, {
    user: { email: user.email, id: user.sub },
    profile: data || null,
    publicUrl: handleSlug ? `${origin}/?member=${handleSlug}` : `${origin}/`,
  }, 200, METHODS);
};
