import type { ReactNode } from 'react';

export function TabButton({ active, onClick, icon, label, tooltip, href }: { active: boolean; onClick: () => void; icon: ReactNode; label: string; tooltip?: string; href: string }) {
  return (
    <a
      href={href}
      className={`tab ${active ? 'active' : ''}`}
      title={tooltip || label}
      data-tooltip={tooltip}
      aria-current={active ? 'page' : undefined}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        onClick();
      }}
    >
      {icon}
      <span>{label}</span>
    </a>
  );
}
