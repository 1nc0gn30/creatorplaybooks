import { useState } from 'react';
import type { CreatorProfile } from '../types';
import { MENTOR_PLACES } from '../lib/places';
import { placeFor } from '../lib/study';

function initials(name: string) {
  return name
    .replace(/&/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function Avatar({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <span className="mentor-tile-fallback" aria-hidden="true">{initials(name)}</span>;
  }
  return (
    <img
      src={src}
      alt={`${name} monogram portrait`}
      width={72}
      height={72}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

export function MentorDirectory({
  creators,
  activeId,
  onOpen,
}: {
  creators: CreatorProfile[];
  activeId: string | null;
  onOpen: (creator: CreatorProfile) => void;
}) {
  return (
    <ul className="mentor-board">
      {creators.map((creator) => {
        const place = placeFor(creator, MENTOR_PLACES);
        return (
          <li key={creator.id}>
            <a
              href={`/mentors/${creator.id}`}
              className={`mentor-tile${activeId === creator.id ? ' is-active' : ''}`}
              aria-current={activeId === creator.id ? 'page' : undefined}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                event.preventDefault();
                onOpen(creator);
              }}
            >
              <Avatar src={`/creators/thumbs/${creator.id}.svg`} name={creator.name} />
              <span className="mentor-tile-copy">
                <span className="mentor-tile-name">{creator.name}</span>
                <span className="mentor-tile-handle">{creator.followersStr}</span>
                {creator.currentFocus && <span className="mentor-tile-focus">{creator.currentFocus}</span>}
              </span>
              <span className="mentor-tile-meta">
                {creator.plays.length} plays{place ? ` · ${place}` : ''} · /packs/{creator.id}.md
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
