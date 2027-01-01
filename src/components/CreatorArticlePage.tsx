import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FolderOpen,
  Plus,
} from 'lucide-react';
import type { CreatorProfile } from '../types';
import { CREATORS } from '../lib/creators';
import { MENTOR_PLACES } from '../lib/places';
import { site } from '../lib/site';
import { formatStamp, lastVerified, placeFor, relatedCreators } from '../lib/study';
import {
  buildAutoBotBlueprint,
  buildPipePrompt,
  buildSkillMarkdown,
} from '../../shared/agentPack.mjs';

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function CreatorArticlePage({
  creator,
  initialPlayId,
  portraitMode,
  inCouncil,
  onToggleCouncil,
  onBack,
  onOpenCreator,
  onOpenPlay,
  onDownloadZip,
}: {
  creator: CreatorProfile;
  initialPlayId?: string | null;
  portraitMode: 'avatar' | 'real';
  inCouncil: boolean;
  onToggleCouncil: (id: string) => void;
  onBack: () => void;
  onOpenCreator: (c: CreatorProfile) => void;
  onOpenPlay: (playId: string) => void;
  onDownloadZip: () => void;
}) {
  const [viewPortrait, setViewPortrait] = useState<'avatar' | 'real'>(portraitMode);
  const [pipeTab, setPipeTab] = useState<'cli' | 'prompt' | 'skill' | 'autobot'>('cli');
  const [expandedPlayId, setExpandedPlayId] = useState<string | null>(initialPlayId || creator.plays[0]?.id || null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [forgeStatus, setForgeStatus] = useState<{ state: 'idle' | 'forging' | 'ok' | 'offline'; msg: string }>({
    state: 'idle',
    msg: '',
  });

  const canonicalOrigin = site.origin.replace(/\/$/, '');
  const place = placeFor(creator, MENTOR_PLACES);
  const verifiedStamp = formatStamp(lastVerified(creator));

  const idx = CREATORS.findIndex((c) => c.id === creator.id);
  const prevCreator = CREATORS[(idx - 1 + CREATORS.length) % CREATORS.length];
  const nextCreator = CREATORS[(idx + 1) % CREATORS.length];
  const related = useMemo(() => relatedCreators(creator, CREATORS, MENTOR_PLACES, 4), [creator]);

  const pipePrompt = useMemo(() => buildPipePrompt(creator, canonicalOrigin), [creator, canonicalOrigin]);
  const skillMd = useMemo(() => buildSkillMarkdown(creator, canonicalOrigin), [creator, canonicalOrigin]);
  const autobotPayload = useMemo(() => buildAutoBotBlueprint(creator, canonicalOrigin), [creator, canonicalOrigin]);
  const autobotJson = useMemo(() => JSON.stringify(autobotPayload, null, 2), [autobotPayload]);

  const cliSnippet = useMemo(
    () =>
      [
        `# 1. Pipe ${creator.name}'s framework into any AI CLI agent`,
        `curl -sL ${canonicalOrigin}/packs/${creator.id}.txt`,
        '',
        '# 2. Use local CreatorPlaybooks CLI (Claude / Hermes / Grok / Cursor)',
        `creatorplaybooks pipe ${creator.id}`,
        `creatorplaybooks pipe ${creator.id} --format skill > SKILL.md`,
        '',
        '# 3. Forge specialist advisor bot in Zoth AutoBot (:8192 -> Bot OS :8190)',
        `creatorplaybooks forge ${creator.id}`,
      ].join('\n'),
    [canonicalOrigin, creator.id, creator.name],
  );

  const activeCode =
    pipeTab === 'cli' ? cliSnippet : pipeTab === 'prompt' ? pipePrompt : pipeTab === 'skill' ? skillMd : autobotJson;

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const forgeInAutoBot = async () => {
    setForgeStatus({ state: 'forging', msg: 'Sending blueprint to local Zoth AutoBot (:8192)...' });
    try {
      const res = await fetch('http://127.0.0.1:8192/api/forge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: autobotJson,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setForgeStatus({
        state: 'ok',
        msg: `Forged advisor-${creator.id} in Zoth AutoBot and synced to Zoth Bot OS (:8190).`,
      });
    } catch {
      navigator.clipboard.writeText(autobotJson).catch(() => {});
      setForgeStatus({
        state: 'offline',
        msg: `Local Zoth AutoBot (:8192) unreachable from browser — copied forge JSON to clipboard. Run: creatorplaybooks forge ${creator.id}`,
      });
    }
  };

  const avatarSrc = creator.avatar || `/creators/avatars/${creator.id}.webp`;
  const realSrc = creator.realPhoto || `/creators/real/${creator.id}.webp`;
  const portraitSrc = viewPortrait === 'real' ? realSrc : avatarSrc;

  return (
    <motion.article
      className="article-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Top Breadcrumb & Prev/Next Innovator Navigation */}
      <div className="article-nav-bar">
        <button type="button" className="btn-secondary btn-sm" onClick={onBack}>
          <ArrowLeft size={14} /> All {CREATORS.length} Innovators
        </button>

        <div className="article-pager">
          <button type="button" className="btn-secondary btn-sm" onClick={() => onOpenCreator(prevCreator)}>
            <ArrowLeft size={13} /> {prevCreator.name}
          </button>
          <button type="button" className="btn-secondary btn-sm" onClick={() => onOpenCreator(nextCreator)}>
            {nextCreator.name} <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* Editorial Article Header */}
      <header className="article-hero">
        <div className="article-portrait-col">
          <div className="article-portrait-frame">
            <img
              src={portraitSrc}
              alt={`${creator.name} ${viewPortrait === 'real' ? 'archival documentary photograph' : 'editorial studio avatar'}`}
              width={512}
              height={512}
            />
          </div>
          <div className="article-portrait-switch" role="group" aria-label="Portrait view">
            <button
              type="button"
              className={`article-portrait-btn ${viewPortrait === 'avatar' ? 'is-active' : ''}`}
              onClick={() => setViewPortrait('avatar')}
            >
              Studio Avatar
            </button>
            <button
              type="button"
              className={`article-portrait-btn ${viewPortrait === 'real' ? 'is-active' : ''}`}
              onClick={() => setViewPortrait('real')}
            >
              Real Photo
            </button>
          </div>
        </div>

        <div className="article-meta-col">
          <p className="eyebrow" style={{ marginBottom: 8 }}>
            <span className="eyebrow-line" aria-hidden="true" />
            {creator.domain || creator.category}
          </p>
          <h1 className="article-title">{creator.name}</h1>
          <p className="article-submeta">
            {[creator.era, place, verifiedStamp ? `Sources verified ${verifiedStamp}` : ''].filter(Boolean).join(' · ')}
          </p>

          {creator.currentFocus && (
            <div className="article-signal-box">
              <span className="article-signal-kicker">When to Pipe This Mind</span>
              <p>{creator.currentFocus}</p>
            </div>
          )}

          <p className="article-bio">{creator.bio}</p>
          <p className="article-disclaimer">
            Independent primary-source study by Neal Frazier Tech. Operational methodology for humans and AI agents —
            never theatrical roleplay cosplay, and not an endorsement by {creator.name}.
          </p>

          <div className="article-hero-actions">
            <button type="button" className="btn-primary btn-sm" onClick={() => copyText(pipePrompt, 'top-prompt')}>
              {copiedKey === 'top-prompt' ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedKey === 'top-prompt' ? 'Copied Prompt' : 'Copy Agent Prompt'}</span>
            </button>
            <button type="button" className="btn-secondary btn-sm" onClick={() => onToggleCouncil(creator.id)}>
              {inCouncil ? <Check size={14} /> : <Plus size={14} />}
              <span>{inCouncil ? 'In AI Agent Council' : 'Add to Council'}</span>
            </button>
            <button type="button" className="btn-secondary btn-sm" onClick={onDownloadZip}>
              <FolderOpen size={14} /> Agent Kit (.zip)
            </button>
          </div>
        </div>
      </header>

      {/* Historical Anchor Milestones */}
      {creator.milestones?.length > 0 && (
        <section className="article-section" aria-label="Historical anchors">
          <div className="milestone-grid">
            {creator.milestones.map((m, i) => (
              <div key={i} className="milestone-cell">
                <span className="milestone-label">{m.label}</span>
                <strong className="milestone-val">{m.value}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Pipe to Any AI Agent Studio */}
      <section className="article-section" aria-labelledby="pipe-studio-heading">
        <div className="article-section-head">
          <h2 id="pipe-studio-heading">Pipe to Any AI Agent</h2>
          <span>Claude Code · Hermes · Cursor · Grok · Codex · Zoth AutoBot</span>
        </div>

        <div className="pipe-studio-box">
          <div className="pipe-tab-row" role="tablist">
            {(
              [
                ['cli', 'CLI / curl Pipe'],
                ['prompt', 'System Prompt (.txt)'],
                ['skill', 'SKILL.md Pack'],
                ['autobot', 'Zoth AutoBot JSON'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={pipeTab === id}
                className={`pipe-tab-btn ${pipeTab === id ? 'is-active' : ''}`}
                onClick={() => setPipeTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="pipe-code-wrap">
            <pre>
              <code>{activeCode}</code>
            </pre>
            <button type="button" className="pipe-copy-float" onClick={() => copyText(activeCode, `pipe-${pipeTab}`)}>
              {copiedKey === `pipe-${pipeTab}` ? 'Copied!' : 'Copy'}
            </button>
          </div>

          <div className="pipe-studio-footer">
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={forgeInAutoBot}
              disabled={forgeStatus.state === 'forging'}
            >
              <Cpu size={14} />
              <span>{forgeStatus.state === 'forging' ? 'Forging...' : 'Forge in Zoth AutoBot (:8192)'}</span>
            </button>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => downloadTextFile(`${creator.id}-SKILL.md`, skillMd, 'text/markdown;charset=utf-8')}
            >
              <Download size={14} /> Download SKILL.md
            </button>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => downloadTextFile(`${creator.id}-autobot.json`, autobotJson, 'application/json;charset=utf-8')}
            >
              <Download size={14} /> AutoBot JSON
            </button>
            <a href={`/packs/${creator.id}.txt`} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
              <ExternalLink size={14} /> Raw Pack URL
            </a>
            {forgeStatus.msg && (
              <p className={`forge-feedback ${forgeStatus.state === 'ok' ? 'is-ok' : ''}`}>{forgeStatus.msg}</p>
            )}
          </div>
        </div>
      </section>

      {/* Operating System Matrix: Mental Models, Heuristics, Checklist, Anti-Patterns */}
      <section className="article-section" aria-labelledby="os-heading">
        <div className="article-section-head">
          <h2 id="os-heading">Cognitive Operating System</h2>
          <span>How {creator.name} frames, tests, and filters decisions</span>
        </div>

        <div className="os-matrix">
          {creator.mentalModels && creator.mentalModels.length > 0 && (
            <div className="os-cell">
              <h3>Mental Models</h3>
              <ul>
                {creator.mentalModels.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}

          {creator.decisionHeuristics && creator.decisionHeuristics.length > 0 && (
            <div className="os-cell">
              <h3>Decision Heuristics</h3>
              <ul>
                {creator.decisionHeuristics.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </div>
          )}

          {creator.critiqueChecklist && creator.critiqueChecklist.length > 0 && (
            <div className="os-cell">
              <h3>Critique Checklist</h3>
              <ul>
                {creator.critiqueChecklist.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {creator.antiPatterns && creator.antiPatterns.length > 0 && (
            <div className="os-cell os-danger">
              <h3>Anti-Patterns to Reject</h3>
              <ul>
                {creator.antiPatterns.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* 4 Repeatable Plays */}
      <section className="article-section" aria-labelledby="plays-heading">
        <div className="article-section-head">
          <h2 id="plays-heading">Repeatable Plays ({creator.plays.length})</h2>
          <span>Documented methods you can run on real engineering, product, or writing work</span>
        </div>

        <div className="plays-stack">
          {creator.plays.map((play) => {
            const open = expandedPlayId === play.id;
            return (
              <div key={play.id} className="play-item">
                <button
                  type="button"
                  className="play-trigger"
                  aria-expanded={open}
                  onClick={() => {
                    const next = open ? null : play.id;
                    setExpandedPlayId(next);
                    if (next) onOpenPlay(play.id);
                  }}
                >
                  <span className="play-trigger-left">
                    <span className="play-title-text">{play.title}</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                    <span className="play-cadence">{play.frequency}</span>
                    {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </span>
                </button>
                {open && (
                  <div className="play-body">
                    <p className="play-desc">{play.description}</p>
                    {play.example && (
                      <p className="play-example">
                        <strong style={{ color: 'var(--ink)' }}>Historical Example: </strong>
                        {play.example}
                      </p>
                    )}
                    <div className="play-action-card">
                      <span className="play-action-kicker">Apply This Now</span>
                      <span className="play-action-text">{play.action}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Operating Pillars & Diagnostic Prompts */}
      {creator.pillars.length > 0 && (
        <section className="article-section" aria-labelledby="pillars-heading">
          <div className="article-section-head">
            <h2 id="pillars-heading">Operating Pillars &amp; Diagnostic Prompts</h2>
            <span>Click any prompt to copy directly into a review or agent session</span>
          </div>
          <ul className="editorial-list">
            {creator.hooks.map((hook, i) => (
              <li key={i} className="editorial-list-row">
                <span className="editorial-row-text">{hook}</span>
                <button type="button" className="btn-secondary btn-sm" onClick={() => copyText(hook, `hook-${i}`)}>
                  {copiedKey === `hook-${i}` ? 'Copied' : 'Copy'}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Landmark Works & Verified Primary Sources */}
      <section className="article-section" aria-labelledby="works-heading">
        <div className="article-section-head">
          <h2 id="works-heading">Landmark Works &amp; Primary Archives</h2>
          <span>Read the primary texts directly</span>
        </div>
        <ul className="editorial-list">
          {creator.products.map((prod) => (
            <li key={prod.name} className="editorial-list-row">
              <div className="editorial-row-text">
                <strong className="editorial-row-title">{prod.name}</strong>
                <span>{prod.description}</span>
              </div>
              <a href={prod.url} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
                Read <ExternalLink size={13} />
              </a>
            </li>
          ))}
          {(creator.sources || []).map((src) => (
            <li key={src.url} className="editorial-list-row">
              <div className="editorial-row-text">
                <strong className="editorial-row-title">{src.label}</strong>
                <span>Verified {src.checked}</span>
              </div>
              <a href={src.url} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
                Archive <ExternalLink size={13} />
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* Related Minds */}
      <section className="article-section" aria-labelledby="related-heading">
        <div className="article-section-head">
          <h2 id="related-heading">Related Innovators</h2>
          <span>Adjacent disciplines and overlapping mental models</span>
        </div>
        <ul className="related-grid">
          {related.map((other) => (
            <li key={other.id}>
              <a
                href={`/mentors/${other.id}`}
                className="related-card"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  onOpenCreator(other);
                }}
              >
                <img
                  src={
                    viewPortrait === 'real'
                      ? other.realPhoto || `/creators/real/${other.id}.webp`
                      : other.avatar || `/creators/avatars/${other.id}.webp`
                  }
                  alt={`${other.name} portrait`}
                  width={44}
                  height={44}
                />
                <div>
                  <strong>{other.name}</strong>
                  <span>{other.domain || other.era}</span>
                </div>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </motion.article>
  );
}
