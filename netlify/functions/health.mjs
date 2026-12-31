import dataset from '../../shared/creators.json' with { type: 'json' };
import { STUDY_NOTICE, VERSION } from '../../shared/copy.mjs';
import { buildCorsHeaders, isUntrustedOrigin, jsonResponse } from './_security.mjs';

const METHODS = 'GET, OPTIONS';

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
};
