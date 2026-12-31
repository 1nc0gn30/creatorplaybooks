import type { CreatorProfile } from '../types';
import { Check, Copy, Search, SlidersHorizontal, Tag, Terminal, X } from 'lucide-react';
import { CATEGORIES, CREATORS } from '../lib/creators';
import { MENTOR_PLACES } from '../lib/places';
import { site } from '../lib/site';
import { MentorDirectory } from './MentorDirectory';
import { HologramDirectory } from './HologramDirectory';
import { useMemo, useState } from 'react';

const QUICK_PIPE_IDS = ['einstein', 'jobs', 'walter-obrien', 'feynman', 'carmack', 'munger'];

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

  const placeLine = MENTOR_PLACES.map((p) => p.label).join(', ');

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-hero-content">
          <p className="home-kicker">
            v2.0.0 · {creatorCount} innovators · {totalPlays} plays · zero social-media dependencies
          </p>
          <h1 className="home-headline">
            <span className="home-headline-line">Operational playbooks from history’s sharpest minds — </span>
            <em>pipeable into any AI agent.</em>
          </h1>
          <p className="home-subhead">
            Mental models, decision heuristics, critique checklists, and primary-source methods distilled from Albert
            Einstein, Steve Jobs, Walter O’Brien, Richard Feynman, Nikola Tesla, Alan Turing, John Carmack, and 21 more.
            Pipe any creator pack directly into Claude Code, Hermes, Cursor, Grok, or Zoth AutoBot.
          </p>
          <div className="home-hero-actions">
            <button
              type="button"
              className="home-btn home-btn-primary"
              onClick={() => document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Browse {creatorCount} Innovators
            </button>
            <button
              type="button"
              className="home-btn home-btn-secondary"
              onClick={() => document.getElementById('api-section')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Pipe into AI Agent
            </button>
            <button
              type="button"
              className="home-btn home-btn-secondary"
              onClick={() => {
                if (!filteredCreators.length) return;
                const pick = filteredCreators[Math.floor(Math.random() * filteredCreators.length)];
                openCreatorModal(pick);
              }}
            >
              Random Mind
            </button>
            {onOpenOriginStory && (
              <button type="button" className="home-btn home-btn-secondary" onClick={onOpenOriginStory}>
                Why v2.0
              </button>
            )}
          </div>
          <div className="home-stats-bar">
            <div className="home-stat">
              <span className="home-stat-num">{creatorCount}</span>
              <span className="home-stat-label">innovators</span>
            </div>
            <div className="home-stat-sep" />
            <div className="home-stat">
              <span className="home-stat-num">{totalPlays}</span>
              <span className="home-stat-label">structured plays</span>
            </div>
            <div className="home-stat-sep" />
            <div className="home-stat">
              <span className="home-stat-num">4</span>
              <span className="home-stat-label">agent formats</span>
            </div>
          </div>
          <p className="place-sr">{placeLine}</p>
          <ul className="place-list" aria-hidden="true">
            {MENTOR_PLACES.slice(0, 8).map((place) => (
              <li key={place.label}>
                <strong>{place.label}</strong>
                <span>{place.who}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="home-section home-how">
        <div className="home-section-header">
          <h2 className="home-section-title">Operational frameworks, not theatrical cosplay.</h2>
        </div>
        <div className="home-steps">
          <div className="home-step">
            <h3>1. Pick an enduring mind</h3>
            <p>
              Filter across First-Principles Science, Computing &amp; Security Systems, Product Craft, and Strategy &amp;
              Growth. Every entry links back to primary papers, books, or archives.
            </p>
          </div>
          <div className="home-step">
            <h3>2. Inspect the invariants</h3>
            <p>
              Read their documented mental models, decision heuristics, critique checklist, and anti-patterns — distilled
              so you can stress-test real code, architecture, or copy.
            </p>
          </div>
          <div className="home-step">
            <h3>3. Pipe into any AI agent</h3>
            <p>
              Fetch <code>/packs/&lt;slug&gt;.txt</code> or <code>SKILL.md</code> into Claude, Hermes, Cursor, or Grok —
              or run <code>creatorplaybooks forge &lt;slug&gt;</code> to register a dedicated advisor in Zoth AutoBot.
            </p>
          </div>
        </div>
      </section>

      <section className="home-credit">
        <p>
          Published by <a href="https://nealfrazier.tech">Neal Frazier Tech</a> · Open-access developer &amp; thinking
          infrastructure on <a href="https://nullai.tech">NullAI Platform</a>. Independent operational study of primary
          records and published work — zero X/Twitter API scraping, zero paywalls, and not an endorsement by the people
          studied.
        </p>
      </section>

      {/* Directory */}
      <section className="home-section home-directory" id="directory">
        <div className="home-section-header">
          <h2 className="home-section-title">The directory</h2>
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
              <button type="button" className={`home-filter-chip ${selectedCategory ? 'active' : ''}`}>
                <SlidersHorizontal size={14} />
                Discipline
                {selectedCategory && <span className="home-filter-badge">1</span>}
              </button>
              <div className="home-dropdown-menu">
                <button type="button" className="home-dropdown-item" onClick={() => setSelectedCategory(null)}>
                  All disciplines <span className="home-dropdown-count">{creatorCount}</span>
                </button>
                {CATEGORIES.map((cat) => (
                  <button type="button" key={cat.id} className="home-dropdown-item" onClick={() => setSelectedCategory(cat.id)}>
                    {cat.label}
                    <span className="home-dropdown-count">{categoryCounts.get(cat.id) ?? 0}</span>
                  </button>
                ))}
              </div>
            </div>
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
              Saved Queue ({savedIds.length})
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
            style={{ background: `linear-gradient(135deg, ${activeCreator.theme.primary}15, ${activeCreator.theme.accent}15)` }}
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
                ? 'Open any playbook to add it to your reading queue, or toggle Saved Queue off.'
                : 'Clear the search or filters to restore all 28 playbooks.'}
            </p>
            <button
              type="button"
              className="home-btn home-btn-secondary"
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
            onOpen={(c) => {
              if (!savedIds.includes(c.id)) toggleSaved(c.id);
              openCreatorModal(c);
            }}
          />
        )}
      </section>

      {/* AI Agent Pipe & Zoth AutoBot Section */}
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
              <button type="button" className="home-btn home-btn-primary" onClick={copyPipeCommand}>
                {copiedCmd ? <Check size={14} /> : <Copy size={14} />}
                {copiedCmd ? 'Copied Pipe Command' : `Copy ${pipeTarget.name} Pipe`}
              </button>
              <a href={`/packs/${pipeTarget.id}.md`} target="_blank" rel="noreferrer" className="home-btn home-btn-secondary">
                Open SKILL.md
              </a>
              <a href="/llms.txt" target="_blank" rel="noreferrer" className="home-btn home-btn-secondary">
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
