import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Terminal } from 'lucide-react';
import type { CreatorProfile } from '../types';
import { site } from '../lib/site';
import { CREATORS } from '../lib/creators';

function resolveApiBase(): string {
  const host = window.location.hostname;
  if (host === '127.0.0.1' || host === 'localhost' || host === '[::1]') {
    return window.location.origin;
  }
  return site.origin.replace(/\/$/, '');
}

export function DocsView({ activeCreator }: { activeCreator: CreatorProfile }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const apiBase = useMemo(() => resolveApiBase(), []);
  const totalPlays = useMemo(() => CREATORS.reduce((sum, c) => sum + c.plays.length, 0), []);

  const cliCommands = [
    { label: 'List all 28 innovators and slugs', cmd: 'creatorplaybooks list' },
    { label: `Pipe ${activeCreator.name} directly into any CLI agent`, cmd: `creatorplaybooks pipe ${activeCreator.id}` },
    { label: `Export ${activeCreator.name} as portable SKILL.md`, cmd: `creatorplaybooks pipe ${activeCreator.id} --format skill > SKILL.md` },
    { label: `Forge "${activeCreator.name} Advisor" in Zoth AutoBot (:8192)`, cmd: `creatorplaybooks forge ${activeCreator.id}` },
    { label: 'Start zero-dependency loopback server (:5185)', cmd: 'creatorplaybooks serve' },
    { label: 'Launch Unicode U+2800 Braille terminal TUI', cmd: 'creatorplaybooks-tui --once' },
  ];

  const endpoints = [
    { method: 'GET', path: '/llms.txt', desc: `Agent discovery index listing all ${CREATORS.length} innovators, static packs, and CLI commands.` },
    { method: 'GET', path: `/packs/${activeCreator.id}.txt`, desc: 'Edge-cached raw operational system prompt ready for curl piping.' },
    { method: 'GET', path: `/packs/${activeCreator.id}.md`, desc: 'Portable SKILL.md / AGENTS.md specification with YAML frontmatter and primary sources.' },
    { method: 'GET', path: `/packs/${activeCreator.id}.autobot.json`, desc: 'Native Zoth AutoBot `autobot_forge_bot` / `POST :8192/api/forge` blueprint.' },
    { method: 'GET', path: `/api/pipe?creator=${activeCreator.id}`, desc: 'Dynamic pipe endpoint supporting ?format=prompt|skill|md|autobot|json.' },
    { method: 'GET', path: '/api/creators', desc: `Full ${CREATORS.length}-innovator index (${totalPlays} plays) with ?q=, ?category=, ?tag= filters.` },
    { method: 'GET', path: `/api/creator?id=${activeCreator.id}&expand=all`, desc: 'Expanded profile including mentalModels, decisionHeuristics, critiqueChecklist, antiPatterns, and plays.' },
    { method: 'GET', path: `/api/export?creator=${activeCreator.id}&format=zip`, desc: 'Multi-format download supporting json|md|skill|prompt|txt|autobot|csv|zip.' },
  ];

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="docs-page">
      <p className="eyebrow">
        <span className="eyebrow-line" aria-hidden="true" />
        Open Protocol · Zero API Keys · Loopback &amp; Edge Parity
      </p>
      <h1 className="article-title" style={{ marginBottom: 12 }}>
        API &amp; Agent Pipe Protocol
      </h1>
      <p className="hero-lead" style={{ marginBottom: 28 }}>
        Every innovator compiles from one canonical file (<code>shared/creators.json</code>) into static CDN packs,
        loopback and Netlify JSON APIs, ZothOS CLI pipes, Hermes plugin tools, and Zoth AutoBot forge blueprints.
      </p>

      <div className="hero-cli-bar" style={{ maxWidth: '100%', marginBottom: 28 }}>
        <code style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Terminal size={14} style={{ flexShrink: 0 }} /> {apiBase}
        </code>
        <button type="button" className="hero-cli-copy" onClick={() => copy(apiBase, 'base')}>
          {copiedKey === 'base' ? <Check size={12} /> : <Copy size={12} />}
          <span>{copiedKey === 'base' ? 'Copied' : 'Copy'}</span>
        </button>
      </div>

      <div className="article-section-head">
        <h2>ZothOS CLI &amp; AutoBot Commands</h2>
        <span>Zero external accounts required</span>
      </div>
      <div className="docs-grid-2">
        {cliCommands.map((item) => (
          <div key={item.cmd} className="docs-cell">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span className="docs-method">CLI</span>
              <button type="button" className="btn-secondary btn-sm" onClick={() => copy(item.cmd, item.cmd)}>
                {copiedKey === item.cmd ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedKey === item.cmd ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <code className="docs-code">{item.cmd}</code>
            <p className="docs-desc">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="article-section-head">
        <h2>HTTP Endpoints &amp; Static Agent Packs</h2>
        <span>Identical on 127.0.0.1:5185 and Netlify</span>
      </div>
      <div className="docs-grid-2">
        {endpoints.map((ep) => {
          const fullUrl = `${apiBase}${ep.path}`;
          return (
            <div key={ep.path} className="docs-cell">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="docs-method">{ep.method}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="btn-secondary btn-sm" onClick={() => copy(fullUrl, ep.path)}>
                    {copiedKey === ep.path ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedKey === ep.path ? 'Copied' : 'Copy'}</span>
                  </button>
                  <a href={fullUrl} target="_blank" rel="noreferrer" className="btn-secondary btn-sm" aria-label={`Open ${ep.path}`}>
                    <ExternalLink size={13} />
                  </a>
                </div>
              </div>
              <code className="docs-code">{ep.path}</code>
              <p className="docs-desc">{ep.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
