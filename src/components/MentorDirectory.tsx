import { useState } from 'react';
import type { CreatorProfile } from '../types';
import { formatStamp } from '../lib/study';

function initials(name: string) {
  return name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
}

function thumbSrc(avatar: string, id: string) {
  const match = avatar.match(/\/creators\/([^/]+)\//);
  return `/creators/thumbs/${match?.[1] || id}.webp`;
}

function Avatar({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <span className="mentor-tile-fallback" aria-hidden="true">{initials(name)}</span>;
  }
  return (
    <img
      src={src}
      alt={`${name} avatar`}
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
      {creators.map((creator) => (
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
            <Avatar src={thumbSrc(creator.avatar, creator.id)} name={creator.name} />
            <span className="mentor-tile-copy">
              <span className="mentor-tile-name">{creator.name}</span>
              <span className="mentor-tile-handle">{creator.handle}</span>
              {creator.siteOwner && <span className="owner-pill">Site owner</span>}
              {creator.currentFocus && <span className="mentor-tile-focus">{creator.currentFocus}</span>}
            </span>
            <span className="mentor-tile-meta">{creator.followersStr} on X{creator.followersAsOf ? ` · as of ${formatStamp(creator.followersAsOf) || creator.followersAsOf}` : ''}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
