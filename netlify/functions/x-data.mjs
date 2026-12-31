import {
  buildCorsHeaders,
  isUntrustedOrigin,
  jsonResponse,
} from './_security.mjs';

const METHODS = 'GET, OPTIONS';

export default async (req) => {
  if (isUntrustedOrigin(req)) {
    return jsonResponse(req, { error: 'Forbidden origin' }, 403, METHODS);
  }
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: buildCorsHeaders(req, METHODS) });
  }
  if (req.method !== 'GET') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405, METHODS);
  }
  return jsonResponse(
    req,
    {
      deprecated: true,
      unavailable: true,
      xDependencyRemoved: true,
      reason: 'CreatorPlaybooks v2.0.0 removed all X/Twitter dependencies. Use /api/creators, /api/pipe, or /packs/<slug>.md.',
    },
    200,
    METHODS
  );
};

export const config = {
  path: '/api/x',
};
