import { useMemo, useState } from 'react';
import type { CreatorProfile } from '../types';
import { Copy, Check, Terminal, ExternalLink } from 'lucide-react';
import { site } from '../lib/site';
import { CREATORS } from '../lib/creators';
import '../styles/auth-pages.css';

function resolveApiBase(): string {
  const host = window.location.hostname;
  if (host === '127.0.0.1' || host === 'localhost' || host === '[::1]') {
    return window.location.origin;
  }
  return site.origin.replace(/\/$/, '');
}

export function DocsView({ activeCreator }: { activeCreator: CreatorProfile }) {
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const apiBase = useMemo(() => resolveApiBase(), []);
  const totalPlays = useMemo(() => CREATORS.reduce((sum, c) => sum + c.plays.length, 0), []);

  const endpoints = [
    {
      method: 'GET',
      path: '/llms.txt',
      desc: `Frontier AI agent discovery manifest listing all ${CREATORS.length} innovators, static pack URLs, and CLI pipe commands.`,
    },
    {
      method: 'GET',
      path: `/packs/${activeCreator.id}.txt`,
      desc: 'Edge-cached raw operational prompt ready to pipe directly into Claude Code, Codex, Hermes, Grok, or Cursor.',
    },
    {
      method: 'GET',
      path: `/packs/${activeCreator.id}.md`,
      desc: 'Portable SKILL.md / AGENTS.md pack with YAML frontmatter, mental models, decision heuristics, critique checklist, and anti-patterns.',
    },
    {
      method: 'GET',
      path: `/packs/${activeCreator.id}.autobot.json`,
      desc: 'Native Zoth AutoBot `autobot_forge_bot` / `POST :8192/api/forge` blueprint ready to register a specialist advisor in Zoth Bot OS (:8190).',
    },
    {
      method: 'GET',
      path: `/api/pipe?creator=${activeCreator.id}`,
      desc: 'Dynamic pipe endpoint supporting ?format=prompt (default), skill, md, autobot, or json.',
    },
    {
      method: 'GET',
      path: '/api/creators',
      desc: `Full ${CREATORS.length}-innovator index (${totalPlays} plays). Supports ?q=, ?category=, and ?tag= filters.`,
    },
    {
      method: 'GET',
      path: `/api/creator?id=${activeCreator.id}&expand=all`,
      desc: 'Expanded profile including mentalModels, decisionHeuristics, critiqueChecklist, antiPatterns, plays, and primary sources.',
    },
    {
      method: 'GET',
      path: `/api/export?creator=${activeCreator.id}&format=zip`,
      desc: 'Multi-format export supporting format=json|md|skill|prompt|txt|autobot|csv|zip.',
    },
    {
      method: 'GET',
      path: '/health',
      desc: 'Service telemetry, version (2.0.0), and creator/play/place totals on both loopback (:5185) and Netlify.',
    },
  ];

  const cliCommands = [
    {
      label: 'List all 28 innovators & slugs',
      cmd: 'creatorplaybooks list',
    },
    {
      label: `Pipe ${activeCreator.name} directly into any CLI agent`,
      cmd: `creatorplaybooks pipe ${activeCreator.id}`,
    },
    {
      label: `Export ${activeCreator.name} as SKILL.md`,
      cmd: `creatorplaybooks pipe ${activeCreator.id} --format skill > SKILL.md`,
    },
    {
      label: `Forge "${activeCreator.name} Advisor" in Zoth AutoBot (:8192 -> Bot OS :8190)`,
      cmd: `creatorplaybooks forge ${activeCreator.id}`,
    },
    {
      label: 'Start offline loopback server & API (:5185)',
      cmd: 'creatorplaybooks serve',
    },
  ];

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPath(key);
    setTimeout(() => setCopiedPath(null), 2000);
  };

  return (
    <div className="page docs-page">
      <div className="docs-header">
        <div className="docs-header-badge">Agent Pipe &amp; API Protocol · v2.0.0</div>
        <h2 className="page-title">Pipe any Creator Playbook into any AI agent</h2>
        <p className="page-subtitle">
          Every innovator compiles from one canonical dataset (<code>shared/creators.json</code>) into static CDN packs,
          JSON/Markdown APIs, ZothOS CLI pipes, Hermes plugin tools, and Zoth AutoBot forge blueprints — with zero
          social-media API dependencies.
        </p>
      </div>

      <div className="docs-overview-grid">
        <div className="docs-overview-card shippers">
          <div className="docs-overview-card-icon">
            <h3>Universal Agent Piping</h3>
          </div>
          <p>
            Fetch <code>/packs/&lt;slug&gt;.txt</code> or <code>/packs/&lt;slug&gt;.md</code> from any agent runtime
            (Claude Code, Codex, Gemini CLI, Cursor, Windsurf, Grok, Hermes) to inject documented mental models and
            critique checklists without persona cosplay.
          </p>
        </div>

        <div className="docs-overview-card builders">
          <div className="docs-overview-card-icon">
            <h3>Zoth AutoBot &amp; Hermes Native</h3>
          </div>
          <p>
            Run <code>creatorplaybooks forge &lt;slug&gt;</code> to POST directly to local Zoth AutoBot (<code>:8192/api/forge</code>)
            and sync into Zoth Bot OS (<code>:8190</code>). The Hermes plugin (<code>hermes-creatorplaybooks</code>) stays 100%
            compatible with all 5 read-only tools.
          </p>
        </div>
      </div>

      <div className="docs-base-banner">
        <div className="docs-base-banner-inner">
          <Terminal size={18} style={{ color: 'var(--accent)' }} />
          <span className="docs-base-label">Active Base URL:</span>
          <code>{apiBase}</code>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleCopy(apiBase, 'base')}>
          {copiedPath === 'base' ? (
            <>
              <Check size={14} style={{ color: 'var(--success)' }} /> Copied
            </>
          ) : (
            <>
              <Copy size={14} /> Copy Base
            </>
          )}
        </button>
      </div>

      <div className="docs-grid" style={{ marginBottom: '28px' }}>
        {cliCommands.map((item) => {
          const isCopied = copiedPath === item.cmd;
          return (
            <div key={item.cmd} className="docs-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                <span className="docs-method">CLI</span>
                <button
                  type="button"
                  onClick={() => handleCopy(item.cmd, item.cmd)}
                  className="docs-card-action"
                  title="Copy command"
                  aria-label={`Copy ${item.cmd}`}
                >
                  {isCopied ? <Check size={14} style={{ color: 'var(--success)' }} /> : <Copy size={14} />}
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <code className="docs-card-code">{item.cmd}</code>
                <p className="docs-card-desc">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="docs-grid">
        {endpoints.map((ep) => {
          const fullUrl = `${apiBase}${ep.path}`;
          const isCopied = copiedPath === ep.path;
          return (
            <div key={ep.path} className="docs-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                <span className="docs-method">{ep.method}</span>
                <div className="docs-card-actions">
                  <button
                    type="button"
                    onClick={() => handleCopy(fullUrl, ep.path)}
                    className="docs-card-action"
                    title="Copy full endpoint URL"
                    aria-label={`Copy ${ep.path}`}
                  >
                    {isCopied ? <Check size={14} style={{ color: 'var(--success)' }} /> : <Copy size={14} />}
                  </button>
                  <a
                    href={fullUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="docs-card-action"
                    title="Open endpoint"
                    aria-label={`Open ${ep.path}`}
                  >
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <code className="docs-card-code">{ep.path}</code>
                <p className="docs-card-desc">{ep.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
