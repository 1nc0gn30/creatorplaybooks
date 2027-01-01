import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, TrendingUp, Users, UserCircle, LogIn, LogOut, BookOpen, Workflow, Sun, Moon, Link2 } from 'lucide-react';
import type { AuthUser } from '../lib/auth-context';
import type { MemberProfile } from '../lib/member-types';
import type { Tab } from '../types';
import { buildTabUrl } from '../lib/tabLinks';

export { resolveInitialTab } from '../lib/tabLinks';
export type { NavTab } from '../lib/tabLinks';

const SPRING_LAYOUT = { type: 'spring' as const, stiffness: 320, damping: 34, mass: 0.8 };

const ITEMS: { id: Tab | 'members' | 'flow'; label: string; icon: React.ReactNode; tooltip: string; href: string }[] = [
  { id: 'creators', label: 'Innovators', icon: <Sparkles size={14} />, tooltip: 'Browse 28 timeless creator playbooks', href: '/' },
  { id: 'flow', label: 'Flow', icon: <Workflow size={14} />, tooltip: 'See how frameworks connect', href: '/flow' },
  { id: 'dashboard', label: 'Dashboard', icon: <TrendingUp size={14} />, tooltip: 'Track consistency & XP', href: '/dashboard' },
  { id: 'members', label: 'Members', icon: <Users size={14} />, tooltip: 'Local builder profile, votes & nominations', href: '/members' },
  { id: 'me', label: 'Me', icon: <UserCircle size={14} />, tooltip: 'Customize details & layouts', href: '/me' },
  { id: 'docs', label: 'Docs', icon: <BookOpen size={14} />, tooltip: 'API & AI Agent Pipe reference', href: '/docs' },
];

interface NavbarProps {
  tab: Tab | 'members' | 'flow';
  setTab: (t: Tab | 'members' | 'flow') => void;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  scrolled: boolean;
  user: AuthUser | null;
  profile: MemberProfile | null;
  login: () => void;
  logout: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export function Navbar({
  tab,
  setTab,
  menuOpen,
  setMenuOpen,
  scrolled,
  user,
  profile,
  login,
  logout,
  theme,
  toggleTheme,
}: NavbarProps) {
  const initials = profile?.name
    ? profile.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : user?.name
      ? user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
      : 'ME';

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen, setMenuOpen]);

  const navigate = (id: Tab | 'members' | 'flow') => {
    setTab(id);
    setMenuOpen(false);
  };

  const [copied, setCopied] = useState(false);
  const copyTabLink = async () => {
    try {
      await navigator.clipboard.writeText(buildTabUrl(window.location.origin, window.location.pathname, tab));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <header className={`navbar ${scrolled ? 'navbar-scrolled' : ''}`}>
      {/* Desktop architectural hairline bar */}
      <nav className="nav-bar" aria-label="Primary">
        <a href="/" className="brand" title="CreatorPlaybooks home">
          <div className="brand-mark">
            <img src="/brand-mark.webp" alt="CreatorPlaybooks emblem" width={32} height={32} className="origin-brand-img" />
          </div>
          <span className="brand-text">
            <span className="brand-name">CreatorPlaybooks</span>
            <span className="brand-tag">v2.0.0 · Neal Frazier Tech</span>
          </span>
        </a>

        <div className="nav-links">
          {ITEMS.map((item) => {
            const isActive = tab === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                className={`tab ${isActive ? 'active' : ''}`}
                title={item.tooltip}
                aria-current={isActive ? 'page' : undefined}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                  event.preventDefault();
                  navigate(item.id);
                }}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active-pill"
                    className="nav-tab-pill"
                    transition={SPRING_LAYOUT}
                    aria-hidden="true"
                  />
                )}
                {item.icon}
                <span>{item.label}</span>
              </a>
            );
          })}
        </div>

        <div className="nav-actions">
          <button
            type="button"
            className="nav-theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Editorial Alabaster Light Mode' : 'Switch to Obsidian Dark Mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            className="nav-theme-toggle"
            onClick={copyTabLink}
            aria-label="Copy shareable link to this tab"
            title={copied ? 'Tab link copied!' : 'Copy shareable link to this tab'}
          >
            {copied ? '✓' : <Link2 size={18} />}
          </button>
          {user ? (
            <>
              <button
                type="button"
                className="nav-avatar"
                onClick={() => navigate('members')}
                title="Open member profile"
                aria-label="Open member profile"
              >
                {profile?.avatar ? (
                  <img src={profile.avatar} alt={profile.name} />
                ) : (
                  <div className="nav-avatar-fallback">{initials}</div>
                )}
              </button>
              <button type="button" className="nav-logout" onClick={logout} title="Log out" aria-label="Log out">
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-hot btn-sm nav-signin-btn" onClick={() => navigate('members')}>
              <LogIn size={14} /> Builder Hub
            </button>
          )}
        </div>
      </nav>

      {/* Mobile/tablet top bar */}
      <nav className="nav-mobile-bar" aria-label="Primary mobile">
        <a href="/" className="brand" title="CreatorPlaybooks home">
          <div className="brand-mark">
            <img src="/brand-mark.webp" alt="CreatorPlaybooks emblem" width={32} height={32} className="origin-brand-img" />
          </div>
          <span className="brand-text">
            <span className="brand-name">CreatorPlaybooks</span>
            <span className="brand-tag">v2.0.0 · Neal Frazier Tech</span>
          </span>
        </a>

        <div className="nav-actions">
          <button
            type="button"
            className="nav-theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Editorial Alabaster Light Mode' : 'Switch to Obsidian Dark Mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            className="nav-theme-toggle"
            onClick={copyTabLink}
            aria-label="Copy shareable link to this tab"
            title={copied ? 'Tab link copied!' : 'Copy shareable link to this tab'}
          >
            {copied ? '✓' : <Link2 size={18} />}
          </button>
          <button type="button" className="btn btn-hot btn-sm nav-signin-btn" onClick={() => navigate('members')}>
            <Users size={15} />
            <span className="nav-login-text">Hub</span>
          </button>
        </div>
      </nav>

      {/* Mobile FAB hamburger */}
      <button
        type="button"
        className={`nav-fab ${menuOpen ? 'active' : ''}`}
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={menuOpen}
      >
        <span className="nav-fab-line" />
        <span className="nav-fab-line" />
        <span className="nav-fab-line" />
      </button>

      {/* Mobile bottom sheet */}
      <div className={`nav-backdrop ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(false)} aria-hidden="true" />
      <div className={`nav-sheet ${menuOpen ? 'open' : ''}`} role="dialog" aria-label="Navigation menu">
        <div className="nav-sheet-handle" aria-hidden="true" />
        <div className="nav-sheet-links">
          {ITEMS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className={`nav-sheet-link ${tab === item.id ? 'active' : ''}`}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                event.preventDefault();
                navigate(item.id);
              }}
            >
              <span className="nav-sheet-icon">{item.icon}</span>
              <span className="nav-sheet-label">{item.label}</span>
              {tab === item.id && <span className="nav-sheet-dot" aria-hidden="true" />}
            </a>
          ))}
        </div>
        <div className="nav-sheet-divider" />
        <div className="nav-sheet-footer">
          <button type="button" className="nav-sheet-footer-btn" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            <span>{theme === 'dark' ? 'Editorial Alabaster Light Mode' : 'Obsidian Dark Mode'}</span>
          </button>
          {user ? (
            <button type="button" className="nav-sheet-footer-btn danger" onClick={logout}>
              <LogOut size={18} />
              <span>Log out</span>
            </button>
          ) : (
            <button type="button" className="nav-sheet-footer-btn primary" onClick={login}>
              <LogIn size={18} />
              <span>Optional Cloud Sync</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
