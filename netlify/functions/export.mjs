import { getStore } from '@netlify/blobs';
import dataset from '../../shared/creators.json' with { type: 'json' };
import site from '../../site.json' with { type: 'json' };
import { EXPORT_FORMATS, personNotice, playsToCsv, resolveCreatorId, unsupportedFormat, zipStore } from '../../shared/copy.mjs';
import { buildCorsHeaders, isUntrustedOrigin, jsonResponse } from './_security.mjs';

const METHODS = 'GET, OPTIONS';

function buildPlaybookMarkdown(creator) {
  return [
    `# ${creator.name} (${creator.handle}) — Growth Playbook`,
    '',
    `> Source: ${site.origin}/api/creator?id=${creator.id}&expand=all`,
    `> Category: ${creator.category} · Followers: ${creator.followersStr}`,
    `> ${personNotice(creator.name)}`,
    '',
    '## Bio',
    creator.bio,
    '',
    '## Repeatable Plays',
    ...(creator.plays || []).flatMap((p) => [
      `### ${p.emoji || '•'} ${p.title} (${p.frequency})`,
      p.description,
      '',
      `**Action:** ${p.action}`,
      '',
    ]),
    '## Hooks',
    ...(creator.hooks || []).map((h) => `- ${h}`),
    '',
    '## Angles',
    ...(creator.angles || []).map((a) => `- ${a}`),
    '',
    '---',
    'Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform',
  ].join('\n');
}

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

  // Public creator export. `creator` and `id` are aliases. Missing id is 400, not Maya.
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
    const md = buildPlaybookMarkdown(creator);
    if (format === 'md' || format === 'markdown') {
      return new Response(md, {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="${creator.id}-playbook.md"`,
          ...buildCorsHeaders(req, METHODS),
        },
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
    const bundle = {
      schema: 'creatorplaybooks.agent-kit/v1.1',
      exportedAt: new Date().toISOString(),
      source: `${site.origin}/api/creator?id=${creator.id}&expand=all`,
      creator: {
        id: creator.id,
        name: creator.name,
        handle: creator.handle,
        category: creator.category,
        followersStr: creator.followersStr,
        bio: creator.bio,
        products: creator.products || [],
        pillars: creator.pillars || [],
        plays: creator.plays || [],
        hooks: creator.hooks || [],
        angles: creator.angles || [],
        tags: creator.tags || [],
        sources: creator.sources || [],
      },
      notice: personNotice(creator.name),
      files: {
        'playbook.md': md,
        'README.md': `# ${creator.name} Agent Kit\n\nExported from CreatorPlaybooks (${site.origin}).\n\n${personNotice(creator.name)}\n`,
      },
    };
    if (format === 'zip') {
      const zip = zipStore([
        { name: `${creator.id}-playbook.md`, data: md },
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

  // Optional authenticated personal profile export
  const user = context.user;
  const store = getStore({ name: 'profiles', consistency: 'strong' });
  const data = await store.get(`user:${user.sub}`, { type: 'json' });
  const handleSlug = encodeURIComponent(String(data?.handle || '').replace(/^@/, ''));
  return jsonResponse(req, {
    user: { email: user.email, id: user.sub },
    profile: data || null,
    publicUrl: handleSlug ? `${site.origin}/?member=${handleSlug}` : `${site.origin}/`,
  }, 200, METHODS);
};
