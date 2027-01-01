import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import NumberFlow, { NumberFlowGroup } from '@number-flow/react';
import LiquidGlass from 'liquid-glass-react';
import { Camera, Check, Copy, Search, Sparkles, Terminal, X } from 'lucide-react';
import type { CreatorProfile } from '../types';
import { CATEGORIES, CREATORS } from '../lib/creators';
import { MENTOR_PLACES } from '../lib/places';
import { site } from '../lib/site';
import { MentorDirectory } from './MentorDirectory';
import { HeroDitherField } from './HeroDitherField';
import { CouncilBuilder } from './CouncilBuilder';

const HERO_FEATURED_IDS = ['einstein', 'jobs', 'walter-obrien', 'feynman'];
const QUICK_PIPE_IDS = ['einstein', 'jobs', 'walter-obrien', 'feynman', 'carmack', 'munger'];
const SPRING = { type: 'spring' as const, stiffness: 320, damping: 34, mass: 0.8 };
const EASE_QUINT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HomePage({
  filteredCreators,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  categories,
  openCreator,
  totalPlays,
  creatorCount,
  theme,
  portraitMode,
  setPortraitMode,
  councilIds,
  onToggleCouncil,
  onReorderCouncil,
  onRemoveCouncil,
  onResetCouncil,
}: {
  filteredCreators: CreatorProfile[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: string | null;
  setSelectedCategory: (c: string | null) => void;
  categories: [string, number][];
  openCreator: (c: CreatorProfile) => void;
  totalPlays: number;
  creatorCount: number;
  theme: 'light' | 'dark';
  portraitMode: 'avatar' | 'real';
  setPortraitMode: (m: 'avatar' | 'real') => void;
  councilIds: string[];
  onToggleCouncil: (id: string) => void;
  onReorderCouncil: (nextIds: string[]) => void;
  onRemoveCouncil: (id: string) => void;
  onResetCouncil: () => void;
}) {
  const [pipePreviewId, setPipePreviewId] = useState<string>('einstein');
  const [copiedHeroCli, setCopiedHeroCli] = useState(false);
  const [copiedPipeCmd, setCopiedPipeCmd] = useState(false);

  const origin = site.origin.replace(/\/$/, '');
  const heroCliCmd = `curl -sL ${origin}/packs/einstein.txt`;

  const displayedPlaysCount = useMemo(
    () => filteredCreators.reduce((sum, c) => sum + c.plays.length, 0),
    [filteredCreators],
  );

  const heroFeatured = useMemo(
    () =>
      HERO_FEATURED_IDS.map((id) => CREATORS.find((c) => c.id === id)).filter((c): c is CreatorProfile => Boolean(c)),
    [],
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    categories.forEach(([k, v]) => map.set(k, v));
    return map;
  }, [categories]);

  const pipeTarget = useMemo(
    () => CREATORS.find((c) => c.id === pipePreviewId) || CREATORS[0],
    [pipePreviewId],
  );

  const copyText = (text: string, which: 'hero' | 'pipe') => {
    navigator.clipboard.writeText(text);
    if (which === 'hero') {
      setCopiedHeroCli(true);
      setTimeout(() => setCopiedHeroCli(false), 1800);
    } else {
      setCopiedPipeCmd(true);
      setTimeout(() => setCopiedPipeCmd(false), 1800);
    }
  };

  return (
    <div>
      {/* ── Hero Stage: Ordered Bayer 4x4 Dither + Balanced Copy + 2x2 Portrait Mosaic ── */}
      <section className="hero-stage">
        <HeroDitherField theme={theme} />
        <div className="hero-grid">
          <motion.div
            className="hero-copy"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
            transition={{ duration: 0.32, ease: EASE_QUINT }}
          >
            <p className="eyebrow">
              <span className="eyebrow-line" aria-hidden="true" />
              Open Access · No Sign-In · {creatorCount} Innovators · {totalPlays} Plays
            </p>
            <h1 className="hero-title">
              Operational playbooks from history’s sharpest minds — <em>pipeable into any AI agent.</em>
            </h1>
            <p className="hero-lead">
              Primary-source articles, mental models, decision heuristics, and critique checklists distilled from Albert
              Einstein, Steve Jobs, Walter O’Brien, Richard Feynman, Nikola Tesla, Alan Turing, and 22 more. Built for
              humans and AI agents alike with zero login walls.
            </p>

            <div className="hero-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Explore {creatorCount} Innovators
              </button>

              <div className="glass-cta-slot">
                <LiquidGlass
                  displacementScale={44}
                  blurAmount={0.08}
                  saturation={128}
                  aberrationIntensity={1.4}
                  elasticity={0.2}
                  cornerRadius={9}
                  padding="10px 16px"
                  mode="standard"
                  overLight={theme === 'light'}
                  style={{ position: 'absolute', top: '50%', left: '50%' }}
                  onClick={() => document.getElementById('pipe-workbench')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  <span className="glass-cta-label">
                    <Terminal size={14} /> Pipe to AI Agent
                  </span>
                </LiquidGlass>
              </div>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => document.getElementById('council')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Agent Council ({councilIds.length})
              </button>
            </div>

            <div className="hero-cli-bar">
              <code>{heroCliCmd}</code>
              <button type="button" className="hero-cli-copy" onClick={() => copyText(heroCliCmd, 'hero')}>
                {copiedHeroCli ? <Check size={12} /> : <Copy size={12} />}
                <span>{copiedHeroCli ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </motion.div>

          <motion.div
            className="hero-mosaic"
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1, transitionEnd: { transform: 'none' } }}
            transition={{ duration: 0.36, delay: 0.06, ease: EASE_QUINT }}
          >
            {heroFeatured.map((c) => {
              const imgSrc =
                portraitMode === 'real'
                  ? c.realPhoto || `/creators/real/${c.id}.webp`
                  : c.avatar || `/creators/avatars/${c.id}.webp`;
              return (
                <button
                  key={c.id}
                  type="button"
                  className="mosaic-tile"
                  onClick={() => openCreator(c)}
                  aria-label={`Read ${c.name} profile and playbook`}
                >
                  <img
                    src={imgSrc}
                    alt={`${c.name} ${portraitMode === 'real' ? 'archival photograph' : 'editorial studio avatar'}`}
                    width={512}
                    height={512}
                    decoding="async"
                  />
                  <span className="mosaic-caption">
                    <span className="mosaic-name">{c.name}</span>
                    <span className="mosaic-domain">{c.domain || c.era}</span>
                  </span>
                </button>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ── Hairline Telemetry Strip (NumberFlow) ── */}
      <NumberFlowGroup>
        <section className="telemetry-band" aria-label="Catalog statistics">
          <div className="telemetry-grid">
            <div className="telemetry-cell">
              <span className="telemetry-num" aria-label={`${filteredCreators.length} innovators`}>
                <NumberFlow
                  value={filteredCreators.length}
                  transformTiming={{ duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
                  spinTiming={{ duration: 550 }}
                  opacityTiming={{ duration: 280, easing: 'ease-out' }}
                />
              </span>
              <span className="telemetry-label">
                {selectedCategory || searchQuery ? `Matching of ${creatorCount}` : 'Timeless Innovators'}
              </span>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-num" aria-label={`${displayedPlaysCount} structured plays`}>
                <NumberFlow
                  value={displayedPlaysCount}
                  transformTiming={{ duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
                  spinTiming={{ duration: 550 }}
                  opacityTiming={{ duration: 280, easing: 'ease-out' }}
                />
              </span>
              <span className="telemetry-label">Structured Plays</span>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-num" aria-label={`${MENTOR_PLACES.length} historical places`}>
                <NumberFlow
                  value={MENTOR_PLACES.length}
                  transformTiming={{ duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
                  spinTiming={{ duration: 550 }}
                  opacityTiming={{ duration: 280, easing: 'ease-out' }}
                />
              </span>
              <span className="telemetry-label">Historical Places</span>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-num" aria-label={`${councilIds.length} active council stages`}>
                <NumberFlow
                  value={councilIds.length}
                  transformTiming={{ duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
                  spinTiming={{ duration: 550 }}
                  opacityTiming={{ duration: 280, easing: 'ease-out' }}
                />
              </span>
              <span className="telemetry-label">Council Stages</span>
            </div>
          </div>
        </section>
      </NumberFlowGroup>

      {/* ── 28-Innovator Dual-Portrait Directory ── */}
      <section className="directory-section" id="directory">
        <div className="section-header-row">
          <div>
            <p className="eyebrow" style={{ marginBottom: 6 }}>
              <span className="eyebrow-line" aria-hidden="true" />
              Editorial Articles · Playbooks · Pipeable Agent Packs
            </p>
            <h2 className="section-heading">All {creatorCount} Innovators</h2>
          </div>

          <div className="portrait-toggle" role="group" aria-label="Portrait view mode">
            <button
              type="button"
              className={`portrait-toggle-btn ${portraitMode === 'avatar' ? 'is-active' : ''}`}
              onClick={() => setPortraitMode('avatar')}
              aria-pressed={portraitMode === 'avatar'}
            >
              {portraitMode === 'avatar' && (
                <motion.span layoutId="portrait-toggle-pill" className="portrait-toggle-pill" transition={SPRING} />
              )}
              <Sparkles size={13} /> Studio Avatars
            </button>
            <button
              type="button"
              className={`portrait-toggle-btn ${portraitMode === 'real' ? 'is-active' : ''}`}
              onClick={() => setPortraitMode('real')}
              aria-pressed={portraitMode === 'real'}
            >
              {portraitMode === 'real' && (
                <motion.span layoutId="portrait-toggle-pill" className="portrait-toggle-pill" transition={SPRING} />
              )}
              <Camera size={13} /> Real Photos
            </button>
          </div>
        </div>

        <div className="directory-controls">
          <div className="search-row">
            <div className="search-box">
              <Search size={16} aria-hidden="true" />
              <input
                type="text"
                placeholder="Search Einstein, Jobs, Walter O'Brien, domain, mental model, or play..."
                aria-label="Search innovators"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button type="button" className="search-clear" onClick={() => setSearchQuery('')} aria-label="Clear search">
                  <X size={15} />
                </button>
              )}
            </div>
            {(searchQuery || selectedCategory) && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory(null);
                }}
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="discipline-tabs" role="tablist" aria-label="Filter by discipline">
            <button
              type="button"
              role="tab"
              aria-selected={!selectedCategory}
              className={`discipline-tab ${!selectedCategory ? 'is-active' : ''}`}
              onClick={() => setSelectedCategory(null)}
            >
              {!selectedCategory && (
                <motion.span layoutId="discipline-tab-pill" className="discipline-tab-pill" transition={SPRING} />
              )}
              <span>All Disciplines</span>
              <span className="discipline-count">{creatorCount}</span>
            </button>
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`discipline-tab ${active ? 'is-active' : ''}`}
                  onClick={() => setSelectedCategory(active ? null : cat.id)}
                >
                  {active && (
                    <motion.span layoutId="discipline-tab-pill" className="discipline-tab-pill" transition={SPRING} />
                  )}
                  <span>{cat.label}</span>
                  <span className="discipline-count">{categoryCounts.get(cat.id) ?? 0}</span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredCreators.length === 0 ? (
          <div className="empty-state">
            <h3>No innovators match</h3>
            <p>Clear your search or switch discipline tabs to view all {creatorCount} innovators.</p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory(null);
              }}
            >
              Reset directory
            </button>
          </div>
        ) : (
          <MentorDirectory
            creators={filteredCreators}
            portraitMode={portraitMode}
            councilIds={councilIds}
            onToggleCouncil={onToggleCouncil}
            onOpen={openCreator}
          />
        )}
      </section>

      {/* ── Spacious Drag-and-Drop AI Agent Council Pipeline (dnd-kit) ── */}
      <CouncilBuilder
        councilIds={councilIds}
        allCreators={CREATORS}
        portraitMode={portraitMode}
        onReorder={onReorderCouncil}
        onRemove={onRemoveCouncil}
        onReset={onResetCouncil}
        onOpenCreator={openCreator}
      />

      {/* ── Agent Pipe & Zoth AutoBot Quick Workbench ── */}
      <section className="pipe-band" id="pipe-workbench" aria-label="Pipe into any AI agent">
        <div className="pipe-grid">
          <div className="pipe-left">
            <p className="eyebrow" style={{ marginBottom: 0 }}>
              <span className="eyebrow-line" aria-hidden="true" />
              Zero Auth · Static CDN Packs &amp; Zoth AutoBot
            </p>
            <h2 className="section-heading">Pipe any mind into any AI agent.</h2>
            <p style={{ margin: 0, color: 'var(--ink-2)', fontSize: '0.94rem', lineHeight: 1.6 }}>
              Every innovator compiles to edge-cached plain text (<code>.txt</code>), portable <code>SKILL.md</code>,
              structured JSON, and a native Zoth AutoBot forge blueprint. No API keys, no accounts, no platform traps.
            </p>
            <div className="pipe-selector">
              {QUICK_PIPE_IDS.map((id) => {
                const c = CREATORS.find((x) => x.id === id);
                if (!c) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`pipe-pill ${pipePreviewId === id ? 'is-active' : ''}`}
                    onClick={() => setPipePreviewId(id)}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '4px' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => copyText(`curl -sL ${origin}/packs/${pipeTarget.id}.txt`, 'pipe')}
              >
                {copiedPipeCmd ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedPipeCmd ? 'Copied Pipe Command' : `Copy ${pipeTarget.name} Pipe`}</span>
              </button>
              <a href={`/packs/${pipeTarget.id}.md`} target="_blank" rel="noreferrer" className="btn-secondary">
                Open SKILL.md
              </a>
              <a href="/llms.txt" target="_blank" rel="noreferrer" className="btn-secondary">
                <Terminal size={14} /> /llms.txt
              </a>
            </div>
          </div>

          <div className="pipe-right">
            <pre>
              <code>{`# Pipe ${pipeTarget.name}'s framework directly into Claude, Codex, Hermes, or Grok
curl -sL ${origin}/packs/${pipeTarget.id}.txt

# Local ZothOS CLI pipe
creatorplaybooks pipe ${pipeTarget.id}
creatorplaybooks pipe ${pipeTarget.id} --format skill > SKILL.md

# Forge specialist advisor bot into Zoth AutoBot (:8192 -> Bot OS :8190)
creatorplaybooks forge ${pipeTarget.id}

# JSON & AutoBot API
GET ${origin}/api/pipe?creator=${pipeTarget.id}&format=autobot`}</code>
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
