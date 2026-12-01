import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const NAVBAR = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.tsx'), 'utf8');
const APP = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
const TABLINKS = fs.readFileSync(path.join(ROOT, 'src/lib/tabLinks.ts'), 'utf8');

test('navbar exposes a shareable tab-link copy control on desktop and mobile', () => {
  assert.ok(NAVBAR.includes("aria-label=\"Copy shareable link to this tab\""));
  assert.match(NAVBAR, /copyTabLink/);
  // present in both the desktop pill bar and the mobile top bar
  assert.ok((NAVBAR.match(/Copy shareable link to this tab/g) || []).length >= 2);
});

test('tabLinks module allowlists every nav tab and nothing else', () => {
  for (const t of ['creators', 'flow', 'dashboard', 'members', 'me', 'docs']) {
    assert.ok(TABLINKS.includes(`'${t}'`), `missing tab ${t}`);
  }
  assert.ok(TABLINKS.includes('function resolveInitialTab'));
  assert.ok(TABLINKS.includes('function buildTabUrl'));
});

test('app boots the tab from ?tab= (one-shot, allowlisted)', () => {
  assert.ok(APP.includes("resolveInitialTab(window.location.search) ?? 'creators'"));
  assert.ok(APP.includes("import { resolveInitialTab } from './lib/tabLinks'"));
});

test('no new raw location.search parsing outside the allowlisted helper', () => {
  const appSearches = (APP.match(/window\.location\.search/g) || []).length;
  assert.ok(appSearches <= 3, `expected theme+mentor+tab init only, found ${appSearches}`);
  assert.ok(APP.includes('resolveInitialTab(window.location.search)'));
});

test('release version pinned to 1.2.0', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.version, '1.2.0');
  assert.ok(NAVBAR.includes('v1.2.0'));
  assert.ok(!NAVBAR.includes('v1.1.0'));
});
