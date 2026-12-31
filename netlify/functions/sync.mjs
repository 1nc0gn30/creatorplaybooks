import {
  buildCorsHeaders,
  isUntrustedOrigin,
  jsonResponse,
} from './_security.mjs';

const METHODS = 'GET, POST, OPTIONS';

export default async (req) => {
  if (isUntrustedOrigin(req)) {
    return jsonResponse(req, { error: 'Forbidden origin' }, 403, METHODS);
  }
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: buildCorsHeaders(req, METHODS) });
  }
  return jsonResponse(
    req,
    {
      deprecated: true,
      xDependencyRemoved: true,
      reason: 'CreatorPlaybooks v2.0.0 serves self-hosted portraits and static agent packs directly from shared/creators.json with zero X/unavatar syncing.',
    },
    200,
    METHODS
  );
};
