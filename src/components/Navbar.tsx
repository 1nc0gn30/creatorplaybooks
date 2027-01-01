import { useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Link2, Moon, Sparkles, Sun, Terminal } from 'lucide-react';
import type { NavTab } from '../lib/tabLinks';
import { buildTabUrl } from '../lib/tabLinks';

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 34, mass: 0.8 };

const TABS: { id: NavTab; label: string; href: string; icon: React.ReactNode }[] = [
  { id: 'creators', label: 'Innovators', href: '/', icon: <Sparkles size={14} /> },
  { id: 'docs', label: 'API & Pipe', href: '/docs', icon: <BookOpen size={14} /> },
];

export function Navbar({
  tab,
  setTab,
  theme,
  toggleTheme,
}: {
  tab: NavTab;
  setTab: (next: NavTab) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copyTabLink = async () => {
    try {
      await navigator.clipboard.writeText(buildTabUrl(window.location.origin, window.location.pathname, tab));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Primary">
        <a
          href="/"
          className="brand-link"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            setTab('creators');
          }}
        >
          <span className="brand-emblem">
            <img src="/brand-mark.webp" alt="CreatorPlaybooks emblem" width={34} height={34} />
          </span>
          <span className="brand-copy">
            <span className="brand-name">CreatorPlaybooks</span>
            <span className="brand-sub">v2.0.0 · Neal Frazier Tech</span>
          </span>
        </a>

        <div className="nav-tabs">
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                className={`nav-tab ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  setTab(item.id);
                }}
              >
                {active && (
                  <motion.span
                    layoutId="nav-tab-indicator"
                    className="nav-tab-indicator"
                    transition={SPRING}
                    aria-hidden="true"
                  />
                )}
                {item.icon}
                <span>{item.label}</span>
              </a>
            );
          })}
        </div>

        <div className="nav-right">
          <a href="/llms.txt" target="_blank" rel="noreferrer" className="icon-btn llms-link" title="Agent manifest (/llms.txt)">
            <Terminal size={14} />
            <span>llms.txt</span>
          </a>
          <button
            type="button"
            className="icon-btn"
            onClick={copyTabLink}
            aria-label="Copy shareable link to this tab"
            title={copied ? 'Link copied' : 'Copy shareable link to this tab'}
          >
            {copied ? '✓' : <Link2 size={16} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </nav>
    </header>
  );
}
