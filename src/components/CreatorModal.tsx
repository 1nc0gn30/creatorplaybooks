import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Copy,
  Check,
  Bot,
  FolderOpen,
  Terminal,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Download,
  Cpu,
  Plus,
} from 'lucide-react';
import type { CreatorProfile } from '../types';
import { site } from '../lib/site';
import { CREATORS } from '../lib/creators';
import { MENTOR_PLACES } from '../lib/places';
import { formatStamp, lastVerified, placeFor, relatedCreators } from '../lib/study';
import {
  buildAutoBotBlueprint,
  buildPipePrompt,
  buildSkillMarkdown,
} from '../../shared/agentPack.mjs';

const PlaybookGoal = lazy(() => import('./PlaybookGoal').then((m) => ({ default: m.PlaybookGoal })));

function resolvePublicOrigin(): string {
  const host = window.location.hostname;
  if (host === '127.0.0.1' || host === 'localhost' || host === '[::1]') {
    return window.location.origin;
  }
  return site.origin.replace(/\/$/, '');
}

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function CreatorModal({
  creator,
  initialPlayId,
  initialPortraitMode = 'avatar',
  inCouncil = false,
  onToggleCouncil,
  onOpenPlay,
  onClose,
  onCopyPlaybook,
  onCopyAgent,
  onInstallAgent,
}: {
  creator: CreatorProfile;
  initialPlayId?: string | null;
  initialPortraitMode?: 'avatar' | 'real';
  inCouncil?: boolean;
  onToggleCouncil?: (id: string) => void;
  onOpenPlay: (playId: string) => void;
  onClose: () => void;
  onCopyPlaybook: () => void;
  onCopyAgent: () => void;
  onInstallAgent: () => void;
}) {
  const initials = creator.name
    .replace(/&/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [expandedPlayId, setExpandedPlayId] = useState<string | null>(initialPlayId || creator.plays[0]?.id || null);
  const [pipeTab, setPipeTab] = useState<'cli' | 'prompt' | 'skill' | 'autobot'>('cli');
  const [swipeTab, setSwipeTab] = useState<'hooks' | 'angles'>('hooks');
  const [modalPortrait, setModalPortrait] = useState<'avatar' | 'real'>(initialPortraitMode);
  const [imgError, setImgError] = useState(false);
  const [forgeStatus, setForgeStatus] = useState<{ state: 'idle' | 'forging' | 'ok' | 'offline'; msg: string }>({
    state: 'idle',
    msg: '',
  });

  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const origin = useMemo(() => resolvePublicOrigin(), []);
  const canonicalOrigin = site.origin.replace(/\/$/, '');

  const pipePrompt = useMemo(() => buildPipePrompt(creator, canonicalOrigin), [creator, canonicalOrigin]);
  const skillMd = useMemo(() => buildSkillMarkdown(creator, canonicalOrigin), [creator, canonicalOrigin]);
  const autobotPayload = useMemo(() => buildAutoBotBlueprint(creator, canonicalOrigin), [creator, canonicalOrigin]);
  const autobotJsonStr = useMemo(() => JSON.stringify(autobotPayload, null, 2), [autobotPayload]);

  const cliSnippet = useMemo(
    () =>
      [
        `# 1. Pipe directly into any AI CLI agent (Claude Code, Codex, Hermes, Grok)`,
        `curl -sL ${canonicalOrigin}/packs/${creator.id}.txt`,
        ``,
        `# With ZothOS / local CreatorPlaybooks CLI`,
        `creatorplaybooks pipe ${creator.id}`,
        `creatorplaybooks pipe ${creator.id} --format skill > SKILL.md`,
        ``,
        `# 2. Forge as a dedicated specialist advisor bot in Zoth AutoBot (:8192 -> Bot OS :8190)`,
        `creatorplaybooks forge ${creator.id}`,
      ].join('\n'),
    [canonicalOrigin, creator.id],
  );

  useEffect(() => {
    const previously = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const node = dialogRef.current;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !node) return;
      const focusable = Array.from(
        node.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previously?.focus?.();
    };
  }, [onClose]);

  const avatarSrc = creator.avatar || `/creators/avatars/${creator.id}.webp`;
  const realSrc = creator.realPhoto || `/creators/real/${creator.id}.webp`;
  const activePortraitSrc = modalPortrait === 'real' ? realSrc : avatarSrc;
  const place = placeFor(creator, MENTOR_PLACES);
  const verifiedStamp = formatStamp(lastVerified(creator));

  const triggerCopy = (fn: () => void, key: string) => {
    fn();
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const forgeInAutoBot = async () => {
    setForgeStatus({ state: 'forging', msg: 'Contacting local Zoth AutoBot (:8192)...' });
    try {
      const res = await fetch('http://127.0.0.1:8192/api/forge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: autobotJsonStr,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      setForgeStatus({
        state: 'ok',
        msg: `Forged advisor-${creator.id} into Zoth AutoBot & synced to Bot OS (:8190).`,
      });
    } catch {
      navigator.clipboard.writeText(autobotJsonStr).catch(() => {});
      setForgeStatus({
        state: 'offline',
        msg: `Local AutoBot (:8192) not reachable from browser — copied forge JSON to clipboard. Run: creatorplaybooks forge ${creator.id}`,
      });
    }
  };

  const activePipeContent =
    pipeTab === 'cli'
      ? cliSnippet
      : pipeTab === 'prompt'
        ? pipePrompt
        : pipeTab === 'skill'
          ? skillMd
          : autobotJsonStr;

  return (
    <div
      className="modal-backdrop creator-modal-backdrop"
      onClick={onClose}
      style={{
        '--primary': creator.theme.primary,
        '--secondary': creator.theme.secondary,
        '--accent': creator.theme.accent,
      } as React.CSSProperties}
    >
      <motion.div
        ref={dialogRef}
        className="creator-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="creator-dialog-title"
        data-mentor={creator.id}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        style={{ borderColor: `${creator.theme.primary}44` }}
      >
        <button ref={closeRef} className="modal-close" onClick={onClose} title="Close" aria-label="Close modal">
          <X size={20} />
        </button>

        {/* Architectural Header with Dual-Portrait Switcher (Nano Banana Avatar ↔ Real Archival Photo) */}
        <div
          className="creator-modal-hero"
          style={{
            background: `linear-gradient(135deg, ${creator.theme.primary}26 0%, rgba(10, 12, 18, 0.96) 72%)`,
            borderBottom: `1px solid ${creator.theme.primary}33`,
          }}
        >
          <div className="modal-portrait-stage">
            {imgError ? (
              <div
                className="modal-portrait-main"
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  background: '#10131f',
                  border: `1px solid ${creator.theme.primary}66`,
                  color: '#f8fafc',
                  fontSize: '2rem',
                  fontWeight: 700,
                }}
              >
                {initials}
              </div>
            ) : (
              <img
                src={activePortraitSrc}
                alt={`${creator.name} ${modalPortrait === 'real' ? 'archival documentary photograph' : 'Nano Banana studio avatar'}`}
                className="modal-portrait-main"
                width={108}
                height={108}
                decoding="async"
                onError={() => setImgError(true)}
              />
            )}
            <div className="modal-portrait-toggle" role="group" aria-label="Switch portrait view">
              <button
                type="button"
                className={`modal-portrait-thumb-btn ${modalPortrait === 'avatar' ? 'is-active' : ''}`}
                onClick={() => {
                  setImgError(false);
                  setModalPortrait('avatar');
                }}
                title="View Studio Avatar (Nano Banana)"
                aria-label="View Studio Avatar"
              >
                <img src={avatarSrc} alt={`${creator.name} studio avatar thumbnail`} width={48} height={48} />
              </button>
              <button
                type="button"
                className={`modal-portrait-thumb-btn ${modalPortrait === 'real' ? 'is-active' : ''}`}
                onClick={() => {
                  setImgError(false);
                  setModalPortrait('real');
                }}
                title="View Real Documentary Photo"
                aria-label="View Real Documentary Photo"
              >
                <img src={realSrc} alt={`${creator.name} real photo thumbnail`} width={48} height={48} />
              </button>
            </div>
          </div>

          <div className="creator-modal-hero-info">
            <div className="creator-modal-name-row">
              <h2 id="creator-dialog-title" style={{ color: '#f8fafc' }}>
                {creator.name}
              </h2>
              <span className="status-badge status-verified">{creator.domain || creator.category}</span>
            </div>
            <span className="creator-modal-handle" style={{ color: creator.theme.accent, fontWeight: 600 }}>
              {[creator.era, place].filter(Boolean).join(' · ')}
            </span>
            {onToggleCouncil && (
              <div style={{ marginTop: '10px' }}>
                <button
                  type="button"
                  className={`studio-council-add ${inCouncil ? 'is-in' : ''}`}
                  onClick={() => onToggleCouncil(creator.id)}
                >
                  {inCouncil ? <Check size={12} /> : <Plus size={12} />}
                  {inCouncil ? 'In AI Agent Council' : 'Add to AI Agent Council'}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="creator-modal-body">
          {creator.currentFocus && (
            <div className="now-callout">
              <span className="now-kicker">Enduring Operational Signal</span>
              <p>{creator.currentFocus}</p>
            </div>
          )}

          <p className="affiliation-note">
            Independent operational study by Neal Frazier Tech based on primary writings and documented work.{' '}
            {creator.name} is not affiliated with CreatorPlaybooks and has not endorsed it.
          </p>
          <p className="verified-stamp">
            {verifiedStamp ? `Sources verified ${verifiedStamp}. ` : ''}
            Designed as an operational framework for human judgment and AI agents — never theatrical cosplay.
          </p>

          <p className="creator-modal-bio">{creator.bio}</p>

          {/* Architectural Telemetry Strip */}
          <div className="creator-modal-stats">
            <div className="stat">
              <span className="value" style={{ color: creator.theme.primary }}>
                {creator.plays.length}
              </span>
              <span className="label">Structured Plays</span>
            </div>
            <div className="stat">
              <span className="value" style={{ color: creator.theme.secondary }}>
                {(creator.mentalModels || []).length}
              </span>
              <span className="label">Mental Models</span>
            </div>
            <div className="stat">
              <span className="value" style={{ color: creator.theme.accent }}>
                {(creator.critiqueChecklist || []).length}
              </span>
              <span className="label">Critique Gates</span>
            </div>
          </div>

          {/* PIPE TO ANY AI AGENT STUDIO */}
          <div className="creator-modal-section agent-pipe-studio">
            <div className="creator-modal-section-header">
              <h3>
                <Terminal size={16} style={{ display: 'inline', marginRight: '8px', verticalAlign: '-2px', color: creator.theme.primary }} />
                Pipe to Any AI Agent
              </h3>
              <span className="creator-modal-section-sub">
                Claude Code · Hermes · Cursor · Grok · Codex · Zoth AutoBot
              </span>
            </div>

            <div className="api-tab-bar" style={{ marginTop: '12px' }}>
              <button
                type="button"
                className={`api-tab ${pipeTab === 'cli' ? 'active' : ''}`}
                onClick={() => setPipeTab('cli')}
                style={pipeTab === 'cli' ? { background: creator.theme.primary, color: '#08090f', fontWeight: 700 } : undefined}
              >
                CLI / curl Pipe
              </button>
              <button
                type="button"
                className={`api-tab ${pipeTab === 'prompt' ? 'active' : ''}`}
                onClick={() => setPipeTab('prompt')}
                style={pipeTab === 'prompt' ? { background: creator.theme.primary, color: '#08090f', fontWeight: 700 } : undefined}
              >
                System Prompt (.txt)
              </button>
              <button
                type="button"
                className={`api-tab ${pipeTab === 'skill' ? 'active' : ''}`}
                onClick={() => setPipeTab('skill')}
                style={pipeTab === 'skill' ? { background: creator.theme.primary, color: '#08090f', fontWeight: 700 } : undefined}
              >
                SKILL.md Pack
              </button>
              <button
                type="button"
                className={`api-tab ${pipeTab === 'autobot' ? 'active' : ''}`}
                onClick={() => setPipeTab('autobot')}
                style={pipeTab === 'autobot' ? { background: creator.theme.primary, color: '#08090f', fontWeight: 700 } : undefined}
              >
                Zoth AutoBot Blueprint
              </button>
            </div>

            <div
              style={{
                position: 'relative',
                borderRadius: '10px',
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <pre
                className="code-block api-code-block"
                style={{
                  fontSize: '0.8rem',
                  background: 'var(--surface-3)',
                  paddingRight: '104px',
                  maxHeight: '280px',
                  overflow: 'auto',
                  whiteSpace: 'pre-wrap',
                }}
              >
                <code>{activePipeContent}</code>
              </pre>
              <button
                type="button"
                className="badge badge-accent api-copy-btn"
                style={{ position: 'absolute', top: '10px', right: '10px', cursor: 'pointer', fontSize: '0.74rem' }}
                onClick={() => copyText(activePipeContent, `pipe-${pipeTab}`)}
              >
                {copiedKey === `pipe-${pipeTab}` ? 'Copied!' : 'Copy'}
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
              <button
                type="button"
                className="btn btn-hot btn-sm"
                style={{ background: creator.theme.primary, color: '#08090f', fontWeight: 700 }}
                onClick={forgeInAutoBot}
                disabled={forgeStatus.state === 'forging'}
              >
                <Cpu size={14} />
                {forgeStatus.state === 'forging' ? 'Forging...' : `Forge "${creator.name} Advisor" in Zoth AutoBot`}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => downloadTextFile(`${creator.id}-SKILL.md`, skillMd, 'text/markdown;charset=utf-8')}
              >
                <Download size={14} /> SKILL.md
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => downloadTextFile(`${creator.id}-autobot.json`, autobotJsonStr, 'application/json;charset=utf-8')}
              >
                <Download size={14} /> AutoBot JSON
              </button>
              <a
                href={`${origin}/packs/${creator.id}.txt`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <ExternalLink size={14} /> Raw Pack URL
              </a>
            </div>

            {forgeStatus.msg && (
              <p
                style={{
                  marginTop: '10px',
                  fontSize: '0.82rem',
                  color: forgeStatus.state === 'ok' ? 'var(--success)' : 'var(--ink-muted)',
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                }}
              >
                {forgeStatus.msg}
              </p>
            )}
          </div>

          {/* Operating System: Mental Models, Heuristics, Critique Checklist, Anti-Patterns */}
          {((creator.mentalModels && creator.mentalModels.length > 0) ||
            (creator.decisionHeuristics && creator.decisionHeuristics.length > 0)) && (
            <div className="creator-modal-section">
              <div className="creator-modal-section-header">
                <h3>Operating System</h3>
                <span className="creator-modal-section-sub">How this mind decomposes decisions</span>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '1px',
                  background: 'rgba(255,255,255,0.1)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  marginTop: '12px',
                }}
              >
                {creator.mentalModels && creator.mentalModels.length > 0 && (
                  <div style={{ background: 'var(--surface-2)', padding: '16px' }}>
                    <h4 style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: creator.theme.primary, marginBottom: '10px' }}>
                      Mental Models
                    </h4>
                    <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'grid', gap: '8px', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                      {creator.mentalModels.map((m, idx) => (
                        <li key={idx}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {creator.decisionHeuristics && creator.decisionHeuristics.length > 0 && (
                  <div style={{ background: 'var(--surface-2)', padding: '16px' }}>
                    <h4 style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: creator.theme.secondary, marginBottom: '10px' }}>
                      Decision Heuristics
                    </h4>
                    <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'grid', gap: '8px', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                      {creator.decisionHeuristics.map((h, idx) => (
                        <li key={idx}>{h}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {creator.critiqueChecklist && creator.critiqueChecklist.length > 0 && (
                  <div style={{ background: 'var(--surface-2)', padding: '16px' }}>
                    <h4 style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: creator.theme.accent, marginBottom: '10px' }}>
                      Critique Checklist
                    </h4>
                    <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'grid', gap: '8px', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                      {creator.critiqueChecklist.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {creator.antiPatterns && creator.antiPatterns.length > 0 && (
                  <div style={{ background: 'var(--surface-2)', padding: '16px' }}>
                    <h4 style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#f87171', marginBottom: '10px' }}>
                      Anti-Patterns to Reject
                    </h4>
                    <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'grid', gap: '8px', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                      {creator.antiPatterns.map((a, idx) => (
                        <li key={idx}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Milestones */}
          {creator.milestones && creator.milestones.length > 0 && (
            <div className="creator-modal-section">
              <h3 style={{ marginBottom: '12px' }}>Historical Anchor Points</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                {creator.milestones.map((m, i) => (
                  <div
                    key={i}
                    style={{
                      background: 'var(--surface-3)',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      border: '1px solid rgba(255,255,255,0.06)',
                    }}
                  >
                    <span style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'block', marginBottom: '4px' }}>
                      {m.label}
                    </span>
                    <strong style={{ fontSize: '0.96rem', color: 'var(--ink)' }}>{m.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Landmark Works */}
          <div className="creator-modal-section">
            <div className="creator-modal-section-header">
              <h3>Landmark Works &amp; Archives</h3>
              <span className="creator-modal-section-sub">Primary papers, talks, books, and systems</span>
            </div>
            <div className="creator-modal-products" style={{ display: 'grid', gap: '10px', marginTop: '12px' }}>
              {creator.products.map((p) => (
                <a
                  key={p.name}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="creator-modal-product"
                  style={{ transition: 'all 0.2s', border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <span className="creator-modal-product-name">{p.name}</span>
                  <span className="creator-modal-product-desc" style={{ flex: 1, paddingRight: '12px' }}>
                    {p.description}
                  </span>
                  <ExternalLink size={14} style={{ color: creator.theme.accent }} />
                </a>
              ))}
            </div>
          </div>

          {/* Interactive Repeatable Plays */}
          <div className="creator-modal-section">
            <div className="creator-modal-section-header">
              <h3>Repeatable Plays</h3>
              <span className="creator-modal-section-sub">Concrete methods you can run today</span>
            </div>
            <div className="creator-modal-plays" style={{ marginTop: '12px' }}>
              {creator.plays.map((p) => {
                const isExpanded = expandedPlayId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`creator-modal-play ${isExpanded ? 'expanded' : ''}`}
                    onClick={() => setExpandedPlayId(isExpanded ? null : p.id)}
                    style={{ borderColor: isExpanded ? creator.theme.primary : undefined }}
                  >
                    <div className="creator-modal-play-header">
                      <span className="play-emoji">{p.emoji}</span>
                      <a
                        href={`/plays/${p.id}`}
                        className="play-permalink"
                        onClick={(event) => {
                          event.stopPropagation();
                          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                          event.preventDefault();
                          setExpandedPlayId(p.id);
                          onOpenPlay(p.id);
                        }}
                      >
                        {p.title}
                      </a>
                      <span className="play-frequency" style={{ color: creator.theme.accent, background: `${creator.theme.accent}15` }}>
                        {p.frequency}
                      </span>
                      {isExpanded ? <ChevronUp size={16} style={{ color: 'var(--muted)' }} /> : <ChevronDown size={16} style={{ color: 'var(--muted)' }} />}
                    </div>
                    {isExpanded && (
                      <div className="creator-modal-play-body">
                        <p style={{ color: 'var(--ink-muted)', fontSize: '0.94rem', lineHeight: 1.65 }}>{p.description}</p>
                        {p.example && (
                          <p className="play-example">
                            <strong>Historical Example. </strong>
                            {p.example}
                          </p>
                        )}
                        <div className="play-action-box" style={{ borderLeftColor: creator.theme.primary }}>
                          <span
                            style={{
                              fontSize: '0.74rem',
                              color: creator.theme.primary,
                              textTransform: 'uppercase',
                              fontWeight: 800,
                              display: 'block',
                              marginBottom: '5px',
                              letterSpacing: '0.06em',
                            }}
                          >
                            Apply This
                          </span>
                          <span className="play-action" style={{ color: 'var(--ink)', fontWeight: 550, fontSize: '0.94rem' }}>
                            {p.action}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Framing Prompts & Execution Angles */}
          <div className="creator-modal-section">
            <div className="creator-modal-section-header">
              <h3>Diagnostic Prompts &amp; Angles</h3>
              <span className="creator-modal-section-sub">Click any row to copy</span>
            </div>
            <div className="api-tab-bar" style={{ marginTop: '12px' }}>
              <button
                type="button"
                className={`api-tab ${swipeTab === 'hooks' ? 'active' : ''}`}
                onClick={() => setSwipeTab('hooks')}
                style={{ background: swipeTab === 'hooks' ? creator.theme.primary : undefined }}
              >
                Diagnostic Prompts ({creator.hooks.length})
              </button>
              <button
                type="button"
                className={`api-tab ${swipeTab === 'angles' ? 'active' : ''}`}
                onClick={() => setSwipeTab('angles')}
                style={{ background: swipeTab === 'angles' ? creator.theme.primary : undefined }}
              >
                Execution Angles ({creator.angles.length})
              </button>
            </div>
            <div className="creator-modal-api swipe-file-panel" style={{ padding: '14px', background: 'var(--surface-2)', border: '1px solid rgba(255,255,255,0.06)' }}>
              {swipeTab === 'hooks' ? (
                <div style={{ display: 'grid', gap: '8px' }}>
                  {creator.hooks.map((hook, i) => (
                    <div
                      key={i}
                      className="api-endpoint-row swipe-row"
                      style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px' }}
                      onClick={() => copyText(hook, `hook-${i}`)}
                    >
                      <span style={{ fontSize: '0.92rem', color: 'var(--ink-muted)', wordBreak: 'break-word', textAlign: 'left', lineHeight: 1.45 }}>
                        {hook}
                      </span>
                      <span
                        className="badge"
                        style={{
                          color: copiedKey === `hook-${i}` ? 'var(--success)' : undefined,
                          borderColor: copiedKey === `hook-${i}` ? 'var(--success)' : undefined,
                          fontSize: '0.72rem',
                          flexShrink: 0,
                        }}
                      >
                        {copiedKey === `hook-${i}` ? 'Copied!' : 'Copy'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '8px' }}>
                  {creator.angles.map((angle, i) => (
                    <div
                      key={i}
                      className="api-endpoint-row swipe-row"
                      style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px' }}
                      onClick={() => copyText(angle, `angle-${i}`)}
                    >
                      <span style={{ fontSize: '0.92rem', color: 'var(--ink-muted)', wordBreak: 'break-word', textAlign: 'left', lineHeight: 1.45 }}>
                        {angle}
                      </span>
                      <span
                        className="badge"
                        style={{
                          color: copiedKey === `angle-${i}` ? 'var(--success)' : undefined,
                          borderColor: copiedKey === `angle-${i}` ? 'var(--success)' : undefined,
                          fontSize: '0.72rem',
                          flexShrink: 0,
                        }}
                      >
                        {copiedKey === `angle-${i}` ? 'Copied!' : 'Copy'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <Suspense fallback={<p className="goal-empty">Loading practice plan...</p>}>
            <PlaybookGoal key={creator.id} creator={creator} />
          </Suspense>

          {creator.sources && creator.sources.length > 0 && (
            <div className="creator-modal-section">
              <div className="creator-modal-section-header">
                <h3>Verified Primary Sources</h3>
                <span className="creator-modal-section-sub">Archives, papers, and talks</span>
              </div>
              <ul className="source-list">
                {creator.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {s.label}
                    </a>
                    <span>
                      Checked {s.checked}
                      {s.note ? ` · ${s.note}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="creator-modal-section">
            <div className="creator-modal-section-header">
              <h3>Related Minds</h3>
              <span className="creator-modal-section-sub">Shared discipline or mental-model tags</span>
            </div>
            <ul className="related-list">
              {relatedCreators(creator, CREATORS, MENTOR_PLACES).map((other) => (
                <li key={other.id}>
                  <a href={`/mentors/${other.id}`}>{other.name}</a>
                  <span>
                    {other.era || other.domain}
                    {placeFor(other, MENTOR_PLACES) ? ` · ${placeFor(other, MENTOR_PLACES)}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Modal Footer Actions */}
          <div className="creator-modal-actions">
            <button type="button" className="btn btn-hot" onClick={() => triggerCopy(onCopyPlaybook, 'playbook')} style={{ background: creator.theme.primary, color: '#08090f', fontWeight: 700 }}>
              {copiedKey === 'playbook' ? <Check size={14} /> : <Copy size={14} />}
              {copiedKey === 'playbook' ? 'Copied SKILL.md!' : 'Copy SKILL.md'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => triggerCopy(onCopyAgent, 'agent')}>
              {copiedKey === 'agent' ? <Check size={14} style={{ color: 'var(--success)' }} /> : <Bot size={14} style={{ color: creator.theme.accent }} />}
              {copiedKey === 'agent' ? 'Copied Prompt!' : 'Copy Pipe Prompt'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => triggerCopy(onInstallAgent, 'install')}>
              {copiedKey === 'install' ? <Check size={14} style={{ color: 'var(--success)' }} /> : <FolderOpen size={14} style={{ color: creator.theme.secondary }} />}
              {copiedKey === 'install' ? 'Downloaded!' : 'Agent Kit (.zip)'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
