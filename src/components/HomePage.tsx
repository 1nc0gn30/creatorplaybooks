import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import NumberFlow, { NumberFlowGroup } from '@number-flow/react';
import LiquidGlass from 'liquid-glass-react';
import {
  Camera,
  Check,
  Copy,
  Search,
  Sparkles,
  Tag,
  Terminal,
  X,
} from 'lucide-react';
import type { CreatorProfile } from '../types';
import { CATEGORIES, CREATORS } from '../lib/creators';
import { MENTOR_PLACES } from '../lib/places';
import { site } from '../lib/site';
import { MentorDirectory } from './MentorDirectory';
import { HologramDirectory } from './HologramDirectory';
import { HeroDitherField } from './HeroDitherField';
import { CouncilBuilder } from './CouncilBuilder';

const QUICK_PIPE_IDS = ['einstein', 'jobs', 'walter-obrien', 'feynman', 'carmack', 'munger'];
const HERO_FEATURED_IDS = ['einstein', 'jobs', 'walter-obrien', 'feynman'];
const SPRING_LAYOUT = { type: 'spring' as const, stiffness: 320, damping: 34, mass: 0.8 };
const EASE_QUINT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HomePage({
  filteredCreators,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  selectedTag,
  setSelectedTag,
  selectedPlace,
  setSelectedPlace,
  selectedCadence,
  setSelectedCadence,
  categories,
  allTags,
  openCreatorModal,
  activeCreator,
  totalPlays,
  modalCreatorId,
  creatorCount,
  onOpenOriginStory,
  theme = 'dark',
  portraitMode = 'avatar',
  setPortraitMode,
  councilIds = [],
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
  selectedTag: string | null;
  setSelectedTag: (t: string | null) => void;
  selectedPlace: string | null;
  setSelectedPlace: (place: string | null) => void;
  selectedCadence: string | null;
  setSelectedCadence: (cadence: string | null) => void;
  categories: [string, number][];
  allTags: string[];
  openCreatorModal: (c: CreatorProfile) => void;
  activeCreator: CreatorProfile;
  totalPlays: number;
  modalCreatorId: string | null;
  creatorCount: number;
  onOpenOriginStory?: () => void;
  theme?: 'light' | 'dark';
  portraitMode?: 'avatar' | 'real';
  setPortraitMode?: (m: 'avatar' | 'real') => void;
  councilIds?: string[];
  onToggleCouncil?: (id: string) => void;
  onReorderCouncil?: (nextIds: string[]) => void;
  onRemoveCouncil?: (id: string) => void;
  onResetCouncil?: () => void;
}) {
  const [savedOnly, setSavedOnly] = useState(false);
  const [pipePreviewId, setPipePreviewId] = useState<string>('einstein');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('cp_saved_mentors') || '[]');
    } catch {
      return [];
    }
  });

  const toggleSaved = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('cp_saved_mentors', JSON.stringify(next));
      return next;
    });
  };

  const displayedCreators = useMemo(
    () => (savedOnly ? filteredCreators.filter((c) => savedIds.includes(c.id)) : filteredCreators),
    [filteredCreators, savedOnly, savedIds],
  );

  const displayedPlaysCount = useMemo(
    () => displayedCreators.reduce((sum, c) => sum + c.plays.length, 0),
    [displayedCreators],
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

  const activeFilterCount =
    (selectedCategory ? 1 : 0) +
    (selectedTag ? 1 : 0) +
    (selectedPlace ? 1 : 0) +
    (selectedCadence ? 1 : 0) +
    (searchQuery ? 1 : 0);

  const cadences = useMemo(
    () => Array.from(new Set(CREATORS.flatMap((creator) => creator.plays.map((play) => play.frequency)))).sort(),
    [],
  );

  const pipeTarget = useMemo(
    () => CREATORS.find((c) => c.id === pipePreviewId) || CREATORS[0],
    [pipePreviewId],
  );

  const origin = site.origin.replace(/\/$/, '');
  const pipeCommand = `curl -sL ${origin}/packs/${pipeTarget.id}.txt`;

  const copyPipeCommand = () => {
    navigator.clipboard.writeText(pipeCommand);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  };

  return (
    <div className="home-page">
      {/* ── Architectural Hero Stage with Uncommon-Web Ordered Bayer 4x4 Dither + Featured Nano Banana Quad ── */}
      <section className="studio-hero">
        <HeroDitherField theme={theme} />
        <div className="studio-hero-inner">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
            transition={{ duration: 0.34, ease: EASE_QUINT }}
          >
            <p className="studio-eyebrow">
              <span className="studio-eyebrow-rule" aria-hidden="true" />
              v2.0.0 · {creatorCount} innovators · {totalPlays} plays · zero platform lock-in
            </p>
            <h1 className="studio-headline">
              Operational playbooks from history’s sharpest minds — <em>pipeable into any AI agent.</em>
            </h1>
            <p className="studio-subhead">
              Mental models, decision heuristics, critique checklists, and primary-source methods distilled from Albert
              Einstein, Steve Jobs, Walter O’Brien, Richard Feynman, Nikola Tesla, Alan Turing, John Carmack, and 21
              more. Toggle between bespoke studio avatars and real documentary portraits — or drag minds into a
              sequential AI Agent Council.
            </p>
            <div className="studio-cta-row">
              <motion.button
                type="button"
                className="studio-btn-primary"
                whileTap={{ scale: 0.98 }}
                onClick={() => document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Explore {creatorCount} Innovators
              </motion.button>

              {/* Single intentional Liquid Glass set-piece mounted outside overflow:hidden */}
              <div className="studio-glass-slot">
                <LiquidGlass
                  displacementScale={48}
                  blurAmount={0.09}
                  saturation={130}
                  aberrationIntensity={1.5}
                  elasticity={0.22}
                  cornerRadius={10}
                  padding="11px 18px"
                  mode="standard"
                  overLight={theme === 'light'}
                  style={{ position: 'absolute', top: '50%', left: '50%' }}
                  onClick={() => document.getElementById('api-section')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  <span className="studio-glass-cta">
                    <Terminal size={14} /> Pipe to AI Agent
                  </span>
                </LiquidGlass>
              </div>

              {onOpenOriginStory && (
                <button type="button" className="studio-btn-ghost" onClick={onOpenOriginStory}>
                  Why v2.0
                </button>
              )}
            </div>
          </motion.div>

          {/* Featured 2x2 Nano Banana / Real Portrait Mosaic */}
          <motion.div
            className="studio-hero-mosaic"
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1, transitionEnd: { transform: 'none' } }}
            transition={{ duration: 0.38, delay: 0.08, ease: EASE_QUINT }}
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
                  className="studio-mosaic-cell"
                  onClick={() => openCreatorModal(c)}
                  aria-label={`Open ${c.name} operational playbook`}
                >
                  <img
                    src={imgSrc}
                    alt={`${c.name} ${portraitMode === 'real' ? 'archival photograph' : 'editorial studio avatar'}`}
                    width={512}
                    height={512}
                    decoding="async"
                  />
                  <span className="studio-mosaic-scrim">
                    <span className="studio-mosaic-name">{c.name}</span>
                    <span className="studio-mosaic-role">{c.domain || c.era}</span>
                  </span>
                </button>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ── Architectural 1px Hairline Telemetry Matrix (NumberFlow) ── */}
      <NumberFlowGroup>
        <section className="studio-telemetry-strip" aria-label="Catalog metrics">
          <div className="studio-telemetry-cell">
            <span className="studio-telemetry-val" aria-label={`${displayedCreators.length} innovators shown`}>
              <NumberFlow
                value={displayedCreators.length}
                transformTiming={{ duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
                spinTiming={{ duration: 600 }}
                opacityTiming={{ duration: 300, easing: 'ease-out' }}
              />
            </span>
            <span className="studio-telemetry-label">
              {activeFilterCount > 0 || savedOnly ? `Matching of ${creatorCount} Minds` : 'Timeless Innovators'}
            </span>
          </div>
          <div className="studio-telemetry-cell">
            <span className="studio-telemetry-val" aria-label={`${displayedPlaysCount} structured plays`}>
              <NumberFlow
                value={displayedPlaysCount}
                transformTiming={{ duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
                spinTiming={{ duration: 600 }}
                opacityTiming={{ duration: 300, easing: 'ease-out' }}
              />
            </span>
            <span className="studio-telemetry-label">Structured Plays</span>
          </div>
          <div className="studio-telemetry-cell">
            <span className="studio-telemetry-val" aria-label={`${MENTOR_PLACES.length} historical places`}>
              <NumberFlow
                value={MENTOR_PLACES.length}
                transformTiming={{ duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
                spinTiming={{ duration: 600 }}
                opacityTiming={{ duration: 300, easing: 'ease-out' }}
              />
            </span>
            <span className="studio-telemetry-label">Historical Places</span>
          </div>
          <div className="studio-telemetry-cell">
            <span className="studio-telemetry-val" aria-label={`${councilIds.length} active council minds`}>
              <NumberFlow
                value={councilIds.length}
                transformTiming={{ duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
                spinTiming={{ duration: 600 }}
                opacityTiming={{ duration: 300, easing: 'ease-out' }}
              />
            </span>
            <span className="studio-telemetry-label">Agent Council Stack</span>
          </div>
        </section>
      </NumberFlowGroup>

      {/* ── Drag-and-Drop Multi-Mind AI Agent Council Builder (dnd-kit) ── */}
      {onReorderCouncil && onRemoveCouncil && onResetCouncil && (
        <CouncilBuilder
          councilIds={councilIds}
          allCreators={CREATORS}
          portraitMode={portraitMode}
          onReorder={onReorderCouncil}
          onRemove={onRemoveCouncil}
          onReset={onResetCouncil}
          onOpenCreator={openCreatorModal}
        />
      )}

      {/* ── Innovator Portrait Directory ── */}
      <section className="studio-directory" id="directory">
        <div className="studio-dir-head">
          <div>
            <p className="studio-eyebrow" style={{ marginBottom: 6 }}>
              <span className="studio-eyebrow-rule" aria-hidden="true" />
              Dual-Portrait Archive · Nano Banana Studio &amp; Primary Photographs
            </p>
            <h2 className="home-section-title" style={{ textAlign: 'left', margin: 0 }}>
              The Innovator Directory
            </h2>
          </div>

          {setPortraitMode && (
            <div className="studio-portrait-switch" role="group" aria-label="Portrait display style">
              <button
                type="button"
                className={`studio-portrait-btn ${portraitMode === 'avatar' ? 'is-active' : ''}`}
                onClick={() => setPortraitMode('avatar')}
                aria-pressed={portraitMode === 'avatar'}
              >
                {portraitMode === 'avatar' && (
                  <motion.span layoutId="portrait-mode-pill" className="studio-portrait-pill" transition={SPRING_LAYOUT} />
                )}
                <Sparkles size={13} /> Studio Avatars
              </button>
              <button
                type="button"
                className={`studio-portrait-btn ${portraitMode === 'real' ? 'is-active' : ''}`}
                onClick={() => setPortraitMode('real')}
                aria-pressed={portraitMode === 'real'}
              >
                {portraitMode === 'real' && (
                  <motion.span layoutId="portrait-mode-pill" className="studio-portrait-pill" transition={SPRING_LAYOUT} />
                )}
                <Camera size={13} /> Real Photos
              </button>
            </div>
          )}
        </div>

        {/* Shared-Element Discipline Tabs (Motion layoutId) */}
        <div className="studio-discipline-bar" role="tablist" aria-label="Filter by discipline">
          <button
            type="button"
            role="tab"
            aria-selected={!selectedCategory}
            className={`studio-discipline-tab ${!selectedCategory ? 'is-active' : ''}`}
            onClick={() => setSelectedCategory(null)}
          >
            {!selectedCategory && (
              <motion.span layoutId="discipline-tab" className="studio-discipline-indicator" transition={SPRING_LAYOUT} />
            )}
            All Disciplines <span className="studio-discipline-count">{creatorCount}</span>
          </button>
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`studio-discipline-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => setSelectedCategory(isActive ? null : cat.id)}
              >
                {isActive && (
                  <motion.span layoutId="discipline-tab" className="studio-discipline-indicator" transition={SPRING_LAYOUT} />
                )}
                {cat.label}
                <span className="studio-discipline-count">{categoryCounts.get(cat.id) ?? 0}</span>
              </button>
            );
          })}
        </div>

        <HologramDirectory creators={filteredCreators} onOpen={openCreatorModal} activeId={modalCreatorId} />

        <div className="home-filter-bar">
          <div className="home-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search Einstein, Jobs, Walter O'Brien, domain, or play"
              aria-label="Search innovators"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button type="button" className="home-search-clear" onClick={() => setSearchQuery('')} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </div>
          <div className="home-filter-group">
            <div className="home-dropdown">
              <button type="button" className={`home-filter-chip ${selectedTag ? 'active' : ''}`}>
                <Tag size={14} />
                Tag
                {selectedTag && <span className="home-filter-badge">1</span>}
              </button>
              <div className="home-dropdown-menu">
                <button type="button" className="home-dropdown-item" onClick={() => setSelectedTag(null)}>
                  All tags <span className="home-dropdown-count">{allTags.length}</span>
                </button>
                {allTags.slice(0, 18).map((t) => (
                  <button type="button" key={t} className="home-dropdown-item" onClick={() => setSelectedTag(t)}>
                    #{t}
                  </button>
                ))}
              </div>
            </div>
            <div className="home-dropdown">
              <button type="button" className={`home-filter-chip ${selectedPlace ? 'active' : ''}`}>
                Place
                {selectedPlace && <span className="home-filter-badge">1</span>}
              </button>
              <div className="home-dropdown-menu">
                <button type="button" className="home-dropdown-item" onClick={() => setSelectedPlace(null)}>
                  Any place
                </button>
                {MENTOR_PLACES.map((place) => (
                  <button type="button" key={place.label} className="home-dropdown-item" onClick={() => setSelectedPlace(place.label)}>
                    {place.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="home-dropdown">
              <button type="button" className={`home-filter-chip ${selectedCadence ? 'active' : ''}`}>
                Cadence
                {selectedCadence && <span className="home-filter-badge">1</span>}
              </button>
              <div className="home-dropdown-menu">
                <button type="button" className="home-dropdown-item" onClick={() => setSelectedCadence(null)}>
                  Any cadence
                </button>
                {cadences.map((cadence) => (
                  <button type="button" key={cadence} className="home-dropdown-item" onClick={() => setSelectedCadence(cadence)}>
                    {cadence}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              className={`home-filter-chip ${savedOnly ? 'active' : ''}`}
              onClick={() => setSavedOnly((v) => !v)}
            >
              Saved ({savedIds.length})
            </button>
            {activeFilterCount > 0 && (
              <button
                type="button"
                className="home-filter-chip reset"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory(null);
                  setSelectedTag(null);
                  setSelectedPlace(null);
                  setSelectedCadence(null);
                }}
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {selectedCategory && (
          <div
            className="home-category-hero"
            style={{ background: `linear-gradient(135deg, ${activeCreator.theme.primary}15, ${activeCreator.theme.accent}10)` }}
          >
            <div className="home-category-hero-text">
              <strong>{CATEGORIES.find((c) => c.id === selectedCategory)?.label}</strong>
              <span>{CATEGORIES.find((c) => c.id === selectedCategory)?.description}</span>
            </div>
            <button type="button" onClick={() => setSelectedCategory(null)} aria-label="Clear discipline">
              <X size={14} />
            </button>
          </div>
        )}

        {displayedCreators.length === 0 ? (
          <div className="home-empty">
            <h3>No innovators match</h3>
            <p>
              {savedOnly
                ? 'Open any playbook to save it to your reading queue, or toggle Saved off.'
                : 'Clear the search or filters to restore all 28 playbooks.'}
            </p>
            <button
              type="button"
              className="studio-btn-ghost"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory(null);
                setSelectedTag(null);
                setSelectedPlace(null);
                setSelectedCadence(null);
                setSavedOnly(false);
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <MentorDirectory
            creators={displayedCreators}
            activeId={modalCreatorId}
            portraitMode={portraitMode}
            councilIds={councilIds}
            onToggleCouncil={onToggleCouncil}
            onOpen={(c) => {
              if (!savedIds.includes(c.id)) toggleSaved(c.id);
              openCreatorModal(c);
            }}
          />
        )}
      </section>

      {/* ── AI Agent Pipe & Zoth AutoBot Command Stage ── */}
      <section className="home-section home-api" id="api-section">
        <div className="home-api-card">
          <div className="home-api-left">
            <h2 className="home-section-title">Pipe any mind into any AI agent.</h2>
            <p className="home-section-subtitle">
              Every innovator ships as an edge-cached <code>SKILL.md</code>, a raw pipeable prompt (<code>.txt</code>),
              a structured JSON kit, and a native Zoth AutoBot blueprint. Works offline via{' '}
              <code>creatorplaybooks pipe</code> or over HTTPS via <code>/llms.txt</code>.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '14px 0 18px' }}>
              {QUICK_PIPE_IDS.map((id) => {
                const c = CREATORS.find((x) => x.id === id);
                if (!c) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`home-filter-chip ${pipePreviewId === id ? 'active' : ''}`}
                    onClick={() => setPipePreviewId(id)}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
            <div className="home-api-actions">
              <button type="button" className="studio-btn-primary" onClick={copyPipeCommand}>
                {copiedCmd ? <Check size={14} /> : <Copy size={14} />}
                {copiedCmd ? 'Copied Pipe Command' : `Copy ${pipeTarget.name} Pipe`}
              </button>
              <a href={`/packs/${pipeTarget.id}.md`} target="_blank" rel="noreferrer" className="studio-btn-ghost">
                Open SKILL.md
              </a>
              <a href="/llms.txt" target="_blank" rel="noreferrer" className="studio-btn-ghost">
                <Terminal size={14} /> /llms.txt
              </a>
            </div>
          </div>
          <div className="home-api-code">
            <pre>
              <code>{`# Pipe ${pipeTarget.name}'s framework into any AI agent
curl -sL ${origin}/packs/${pipeTarget.id}.txt

# Local ZothOS CLI pipe -> Claude / Hermes / Grok
creatorplaybooks pipe ${pipeTarget.id}

# Forge specialist advisor bot in Zoth AutoBot (:8192)
creatorplaybooks forge ${pipeTarget.id}

# Edge JSON API & AutoBot Blueprint
GET /api/pipe?creator=${pipeTarget.id}&format=autobot`}</code>
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
