import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const STRIPE_COFFEE_URL = 'https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X';

function walkJsonFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkJsonFiles(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      out.push(full);
    }
  }
  return out;
}

test('package.json uses canonical creatorplaybooks name, version 2.0.0, and start/serve/test scripts', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'creatorplaybooks');
  assert.equal(pkg.version, '2.0.0');
  assert.equal(pkg.scripts.start, 'node server.mjs');
  assert.equal(pkg.scripts.serve, 'node server.mjs');
  assert.match(pkg.scripts.test, /node --test/);
});

test('site.json parses cleanly, has required publisher metadata, and zero X references', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8');
  const site = JSON.parse(raw);
  assert.equal(site.name, 'CreatorPlaybooks');
  assert.equal(site.version, '2.0.0');
  assert.match(site.origin, /^https:\/\//);
  assert.ok(site.publisher && site.publisher.length > 0);
  assert.match(site.publisherUrl, /^https:\/\//);
  assert.ok(!raw.includes('x.com'), 'site.json must not reference x.com');
});

test('shared/creators.json holds canonical 28 innovators, 112 plays, and 27 places including Einstein, Jobs, and Walter O\'Brien', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'shared', 'creators.json'), 'utf8');
  const ds = JSON.parse(raw);
  assert.equal(ds.version, '2.0.0');
  assert.equal(ds.creators.length, 28);
  assert.equal(ds.places.length, 27);
  const totalPlays = ds.creators.reduce((sum, c) => sum + (c.plays?.length || 0), 0);
  assert.equal(totalPlays, 112);
  assert.equal(ds.stats.creators, 28);
  assert.equal(ds.stats.plays, 112);
  assert.equal(ds.stats.places, 27);

  const ids = new Set(ds.creators.map((c) => c.id));
  for (const required of ['einstein', 'jobs', 'walter-obrien', 'feynman', 'tesla', 'turing', 'carmack', 'munger']) {
    assert.ok(ids.has(required), `Missing required innovator: ${required}`);
  }
  for (const c of ds.creators) {
    assert.ok(Array.isArray(c.mentalModels) && c.mentalModels.length >= 2, `${c.id} missing mentalModels`);
    assert.ok(Array.isArray(c.decisionHeuristics) && c.decisionHeuristics.length >= 2, `${c.id} missing decisionHeuristics`);
    assert.ok(Array.isArray(c.critiqueChecklist) && c.critiqueChecklist.length >= 2, `${c.id} missing critiqueChecklist`);
    assert.ok(Array.isArray(c.antiPatterns) && c.antiPatterns.length >= 2, `${c.id} missing antiPatterns`);
    assert.ok(typeof c.agentPrompt === 'string' && c.agentPrompt.length >= 40, `${c.id} missing operational agentPrompt`);
  }
  assert.ok(!raw.includes('pbs.twimg.com'), 'creators.json must not contain pbs.twimg.com');
  assert.ok(!raw.includes('unavatar.io'), 'creators.json must not contain unavatar.io');
});

test('all JSON and creator data files parse cleanly', () => {
  const targets = [
    path.join(ROOT, 'package.json'),
    path.join(ROOT, 'site.json'),
    ...walkJsonFiles(path.join(ROOT, 'public')),
    ...walkJsonFiles(path.join(ROOT, 'shared')),
  ];

  assert.ok(targets.length >= 58, `Expected at least 58 JSON data/pack files, found ${targets.length}`);
  for (const file of targets) {
    const raw = fs.readFileSync(file, 'utf8');
    assert.doesNotThrow(() => JSON.parse(raw), `Invalid JSON in ${path.relative(ROOT, file)}`);
  }
});

test('static agent packs, portraits, and llms.txt are generated for every innovator', () => {
  const ds = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared', 'creators.json'), 'utf8'));
  const llmsTxt = fs.readFileSync(path.join(ROOT, 'dist', 'llms.txt'), 'utf8');
  assert.ok(llmsTxt.includes('Albert Einstein'));
  assert.ok(llmsTxt.includes("Walter O'Brien"));
  assert.ok(llmsTxt.includes('Steve Jobs'));
  assert.ok(!llmsTxt.includes('x.com'));

  for (const c of ds.creators) {
    assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'creators', 'avatars', `${c.id}.webp`)), `Missing Nano Banana avatar for ${c.id}`);
    assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'creators', 'real', `${c.id}.webp`)), `Missing real portrait for ${c.id}`);
    assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'creators', 'thumbs', `${c.id}.svg`)), `Missing svg portrait for ${c.id}`);
    assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'packs', `${c.id}.md`)), `Missing SKILL.md pack for ${c.id}`);
    assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'packs', `${c.id}.txt`)), `Missing pipe prompt pack for ${c.id}`);
    const bp = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'packs', `${c.id}.autobot.json`), 'utf8'));
    assert.equal(bp.action, 'FORGE_BOT');
    assert.equal(bp.blueprint.id, `advisor-${c.id}`);
  }
});

test('public brand PNGs have valid PNG magic signatures (zero JPEG spoofing)', () => {
  const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const rel of ['public/brand_logo.png', 'public/liquid_trail.png', 'public/og-card.png']) {
    const buf = fs.readFileSync(path.join(ROOT, rel));
    assert.ok(buf.subarray(0, 8).equals(PNG_MAGIC), `${rel} is not a valid PNG file`);
  }
});

test('dist/robots.txt allows all 6 frontier bots with Crawl-delay: 0 and declares sitemap', () => {
  const robots = fs.readFileSync(path.join(ROOT, 'dist', 'robots.txt'), 'utf8');
  for (const bot of ['*', 'Googlebot', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Applebot']) {
    assert.ok(robots.includes(`User-agent: ${bot}`), `dist/robots.txt missing ${bot}`);
  }
  const delayMatches = robots.match(/Crawl-delay:\s*0/g) || [];
  assert.ok(delayMatches.length >= 6, `Expected Crawl-delay: 0 for all 6 bots, found ${delayMatches.length}`);
  assert.match(robots, /Sitemap:\s+https:\/\/creatorplaybooks\.netlify\.app\/sitemap\.xml/);
});

test('dist/sitemap.xml is well-formed with canonical URLs and lastmod', () => {
  const sitemap = fs.readFileSync(path.join(ROOT, 'dist', 'sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes('<?xml version="1.0"'));
  assert.ok(sitemap.includes('<urlset'));
  assert.ok(sitemap.includes('<loc>https://creatorplaybooks.netlify.app/</loc>'));
  assert.ok(sitemap.includes('<loc>https://creatorplaybooks.netlify.app/llms.txt</loc>'));
  assert.ok(sitemap.includes('<loc>https://creatorplaybooks.netlify.app/packs/einstein.md</loc>'));
  assert.match(sitemap, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
});

test('netlify.toml publishes dist, sets strict non-X security headers, caches hashed assets, and routes /api/pipe', () => {
  const toml = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8');
  assert.match(toml, /publish\s*=\s*"dist"/);
  assert.match(toml, /\[\[headers\]\]/);
  assert.match(toml, /X-Frame-Options\s*=\s*"SAMEORIGIN"/);
  assert.match(toml, /X-Content-Type-Options\s*=\s*"nosniff"/);
  assert.match(toml, /Referrer-Policy\s*=\s*"strict-origin-when-cross-origin"/);
  assert.match(toml, /Content-Security-Policy\s*=/);
  assert.ok(!toml.includes('pbs.twimg.com'), 'CSP must not allow pbs.twimg.com');
  assert.ok(!toml.includes('unavatar.io'), 'CSP must not allow unavatar.io');
  assert.match(toml, /for\s*=\s*"\/assets\/\*"/);
  assert.match(toml, /max-age=31536000/);
  assert.match(toml, /immutable/);
  assert.doesNotMatch(toml, /from\s*=\s*"\/\*"/);
  assert.match(toml, /from\s*=\s*"\/health"/);
  assert.match(toml, /from\s*=\s*"\/api\/pipe"/);
});

test('netlify functions have zero wildcard CORS *, zero mayagrowth.app, and zero X/unavatar fetches', () => {
  const fnDir = path.join(ROOT, 'netlify', 'functions');
  for (const name of fs.readdirSync(fnDir).filter((f) => f.endsWith('.mjs'))) {
    const content = fs.readFileSync(path.join(fnDir, name), 'utf8');
    assert.ok(!content.includes("'Access-Control-Allow-Origin': '*'"), `Wildcard CORS found in ${name}`);
    assert.ok(!content.includes('"Access-Control-Allow-Origin": "*"'), `Wildcard CORS found in ${name}`);
    assert.ok(!content.includes('mayagrowth.app'), `Stale mayagrowth.app reference in ${name}`);
    assert.ok(!content.includes('api.x.com'), `Outbound X API reference in ${name}`);
    assert.ok(!content.includes('unavatar.io'), `Outbound unavatar reference in ${name}`);
  }
});

test('dist/index.html has balanced tags, viewport, JSON-LD @graph, @1nc0gn30 twitter tags, and zero paywall/X stubs', () => {
  const html = fs.readFileSync(path.join(ROOT, 'dist', 'index.html'), 'utf8');

  assert.match(html, /<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1\.0"/i);
  assert.match(html, /<meta\s+name="twitter:site"\s+content="@1nc0gn30"/i);
  assert.match(html, /<meta\s+name="twitter:creator"\s+content="@1nc0gn30"/i);

  for (const tag of ['html', 'head', 'body', 'script']) {
    const opens = (html.match(new RegExp(`<${tag}(\\s|>)`, 'gi')) || []).length;
    const closes = (html.match(new RegExp(`</${tag}>`, 'gi')) || []).length;
    assert.equal(opens, closes, `Unbalanced <${tag}> tags: ${opens} open vs ${closes} close`);
  }

  const ldMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  assert.ok(ldMatch, 'Missing JSON-LD script block');
  const ld = JSON.parse(ldMatch[1]);
  assert.ok(Array.isArray(ld['@graph']), 'JSON-LD missing @graph array');
  const types = ld['@graph'].map((n) => n['@type']);
  assert.ok(types.includes('WebApplication'), 'JSON-LD @graph missing WebApplication');
  assert.ok(types.includes('FAQPage'), 'JSON-LD @graph missing FAQPage');
  assert.ok(html.includes(STRIPE_COFFEE_URL), 'Missing Stripe Buy Us a Coffee URL in dist/index.html');

  const lower = html.toLowerCase();
  assert.ok(!lower.includes('depay'), 'Found forbidden DePay reference');
  assert.ok(!lower.includes('free citizen tier'), 'Found forbidden paywall tier badge');
  assert.ok(!lower.includes('paywall-blur'), 'Found forbidden paywall blur class');
  assert.ok(!lower.includes('x.com/'), 'Found forbidden x.com link in dist/index.html');
});
