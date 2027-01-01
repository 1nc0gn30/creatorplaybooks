import { useState, useRef } from 'react';
import { Bot } from 'lucide-react';
import type { CreatorProfile } from '../types';
import { HologramCanvas } from './HologramCanvas';

function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
    : '212, 175, 55';
}

export function CreatorCard({
  creator,
  active,
  onClick,
  style,
  onHoverChange,
}: {
  creator: CreatorProfile;
  active: boolean;
  onClick: () => void;
  style?: React.CSSProperties;
  onHoverChange?: (hovered: boolean) => void;
}) {
  const initials = creator.name
    .replace(/&/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const [imgError, setImgError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const avatarSrc = creator.avatar || `/creators/avatars/${creator.id}.webp`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const normX = x / rect.width - 0.5;
    const normY = y / rect.height - 0.5;
    card.style.setProperty('--rx', `${-normY * 12}deg`);
    card.style.setProperty('--ry', `${normX * 12}deg`);
    card.style.setProperty('--px', `${(x / rect.width) * 100}%`);
    card.style.setProperty('--py', `${(y / rect.height) * 100}%`);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    onHoverChange?.(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    onHoverChange?.(false);
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
    card.style.setProperty('--px', '50%');
    card.style.setProperty('--py', '50%');
  };

  return (
    <div
      ref={cardRef}
      className={`hexagon-wrapper ${active ? 'wrapper-active' : ''}`}
      style={{
        '--card-primary': creator.theme.primary,
        '--card-primary-rgb': hexToRgb(creator.theme.primary),
        '--card-secondary': creator.theme.secondary || creator.theme.primary,
        '--card-accent': creator.theme.accent || creator.theme.primary,
        ...style,
      } as React.CSSProperties}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className={`creator-card-clean ${active ? 'active' : ''}`} title={`Open ${creator.name}'s operational playbook`}>
        <div className="hologram-banner-container">
          <div className="hologram-blueprint" />
          <div className="hologram-scanline" />
          <div className="hologram-overlay" />
          {isHovered && (
            <HologramCanvas
              creatorId={creator.id}
              primaryColor={creator.theme.primary}
              secondaryColor={creator.theme.secondary || creator.theme.primary}
              accentColor={creator.theme.accent || creator.theme.primary}
            />
          )}
        </div>

        {imgError ? (
          <div className="creator-card-clean-avatar avatar-fallback" style={{ background: '#10131f', border: `1px solid ${creator.theme.primary}` }}>
            {initials}
          </div>
        ) : (
          <img
            src={avatarSrc}
            alt={`${creator.name} monogram portrait`}
            className="creator-card-clean-avatar"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        )}

        <div className="creator-card-clean-body">
          <div className="creator-card-clean-top">
            <div className="creator-card-clean-title">
              <h3 className="creator-card-clean-name">{creator.name}</h3>
              <span className="creator-card-clean-handle">{creator.era || creator.domain}</span>
            </div>
            <span className="creator-card-x-link" title="Pipe into AI Agent" aria-hidden="true">
              <Bot size={14} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
