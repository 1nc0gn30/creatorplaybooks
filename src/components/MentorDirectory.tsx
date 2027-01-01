import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Plus } from 'lucide-react';
import type { CreatorProfile } from '../types';
import { MENTOR_PLACES } from '../lib/places';
import { placeFor } from '../lib/study';

function PortraitFrame({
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
    <div className="studio-card-media">
      <div className="studio-card-accent-bar" style={{ background: creator.theme.primary }} />
      <img
        key={`${creator.id}-${portraitMode}`}
        src={failed ? fallbackSrc : src}
        alt={`${creator.name} ${portraitMode === 'real' ? 'archival documentary photograph' : 'editorial studio avatar'}`}
        width={512}
        height={512}
        loading="lazy"
        decoding="async"
        className="studio-card-img"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export function MentorDirectory({
  creators,
  activeId,
  portraitMode = 'avatar',
  councilIds = [],
  onToggleCouncil,
  onOpen,
}: {
  creators: CreatorProfile[];
  activeId: string | null;
  portraitMode?: 'avatar' | 'real';
  councilIds?: string[];
  onToggleCouncil?: (id: string) => void;
  onOpen: (creator: CreatorProfile) => void;
}) {
  return (
    <ul className="studio-gallery-grid">
      {creators.map((creator, idx) => {
        const place = placeFor(creator, MENTOR_PLACES);
        const inCouncil = councilIds.includes(creator.id);
        return (
          <motion.li
            key={creator.id}
            className={`studio-card-cell${activeId === creator.id ? ' is-active' : ''}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
            transition={{
              duration: 0.26,
              delay: Math.min(idx, 5) * 0.045,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <a
              href={`/mentors/${creator.id}`}
              className="studio-card-link"
              aria-current={activeId === creator.id ? 'page' : undefined}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                event.preventDefault();
                onOpen(creator);
              }}
            >
              <PortraitFrame creator={creator} portraitMode={portraitMode} />
              <div className="studio-card-body">
                <div className="studio-card-top">
                  <h3 className="studio-card-name">{creator.name}</h3>
                </div>
                <span className="studio-card-era">{creator.era || place || creator.category}</span>
                <span className="studio-card-domain">{creator.domain || creator.followersStr}</span>
                {creator.currentFocus && <p className="studio-card-signal">{creator.currentFocus}</p>}
              </div>
            </a>

            <div className="studio-card-footer">
              <span className="studio-card-meta">
                {creator.plays.length} plays{place ? ` · ${place.split('&')[0].trim()}` : ''}
              </span>
              {onToggleCouncil && (
                <button
                  type="button"
                  className={`studio-council-add ${inCouncil ? 'is-in' : ''}`}
                  onClick={() => onToggleCouncil(creator.id)}
                  aria-pressed={inCouncil}
                  title={inCouncil ? `Remove ${creator.name} from Council` : `Add ${creator.name} to AI Agent Council`}
                >
                  {inCouncil ? <Check size={12} /> : <Plus size={12} />}
                  {inCouncil ? 'In Council' : 'Council'}
                </button>
              )}
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
}
