import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Plus } from 'lucide-react';
import type { CreatorProfile } from '../types';
import { MENTOR_PLACES } from '../lib/places';
import { placeFor } from '../lib/study';

function PortraitMedia({
  creator,
  portraitMode,
}: {
  creator: CreatorProfile;
  portraitMode: 'avatar' | 'real';
}) {
  const [failed, setFailed] = useState(false);
  const src =
    portraitMode === 'real'
      ? creator.realPhoto || `/creators/real/${creator.id}.webp`
      : creator.avatar || `/creators/avatars/${creator.id}.webp`;
  const fallbackSrc = `/creators/thumbs/${creator.id}.svg`;

  return (
    <div className="card-portrait-box">
      <div className="card-accent-rule" style={{ background: creator.theme.primary }} />
      <img
        key={`${creator.id}-${portraitMode}`}
        src={failed ? fallbackSrc : src}
        alt={`${creator.name} ${portraitMode === 'real' ? 'archival photograph' : 'editorial studio avatar'}`}
        width={512}
        height={512}
        loading="lazy"
        decoding="async"
        className="card-portrait-img"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export function MentorDirectory({
  creators,
  portraitMode = 'avatar',
  councilIds = [],
  onToggleCouncil,
  onOpen,
}: {
  creators: CreatorProfile[];
  portraitMode?: 'avatar' | 'real';
  councilIds?: string[];
  onToggleCouncil?: (id: string) => void;
  onOpen: (creator: CreatorProfile) => void;
}) {
  return (
    <ul className="gallery-grid">
      {creators.map((creator, idx) => {
        const place = placeFor(creator, MENTOR_PLACES);
        const shortPlace = place ? place.split('&')[0].trim() : '';
        const inCouncil = councilIds.includes(creator.id);
        return (
          <motion.li
            key={creator.id}
            className="innovator-card"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
            transition={{
              duration: 0.24,
              delay: Math.min(idx, 5) * 0.04,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <a
              href={`/mentors/${creator.id}`}
              className="innovator-card-link"
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                event.preventDefault();
                onOpen(creator);
              }}
            >
              <PortraitMedia creator={creator} portraitMode={portraitMode} />
              <div className="card-content">
                <h3 className="card-name">{creator.name}</h3>
                <span className="card-era">{creator.era || shortPlace}</span>
                <span className="card-domain">{creator.domain || creator.category}</span>
                {creator.currentFocus && <p className="card-signal">{creator.currentFocus}</p>}
              </div>
            </a>

            <div className="card-footer">
              <span className="card-meta">
                {creator.plays.length} plays{shortPlace ? ` · ${shortPlace}` : ''}
              </span>
              {onToggleCouncil && (
                <button
                  type="button"
                  className={`council-toggle-btn ${inCouncil ? 'is-in' : ''}`}
                  onClick={() => onToggleCouncil(creator.id)}
                  aria-pressed={inCouncil}
                >
                  {inCouncil ? <Check size={12} /> : <Plus size={12} />}
                  <span>{inCouncil ? 'In Council' : 'Council'}</span>
                </button>
              )}
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
}
