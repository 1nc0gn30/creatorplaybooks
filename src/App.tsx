import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import type { CreatorProfile } from './types';
import { CREATORS } from './lib/creators';
import { defaultBuilder, defaultProgress, scoreProgress } from './lib/maya';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { CreatorArticlePage } from './components/CreatorArticlePage';
import { site } from './lib/site';
import { applyDocumentMeta } from './lib/documentMeta';
import { readDirectoryQuery, writeDirectoryQuery } from './lib/directoryQuery';
import { creatorFromRoute, subscribeRoute } from './lib/routes';
import { placeFor } from './lib/study';
import { MENTOR_PLACES } from './lib/places';
import { isNavTab, resolveInitialTab, type NavTab } from './lib/tabLinks';

const DocsView = lazy(() => import('./components/DocsView').then((m) => ({ default: m.DocsView })));

const YEAR = new Date().getFullYear();
const THEME_STORAGE_KEY = 'creatorplaybooks_theme';
const PORTRAIT_MODE_KEY = 'creatorplaybooks_portrait_mode_v2';
const COUNCIL_STORAGE_KEY = 'creatorplaybooks_council_v2';
const DEFAULT_COUNCIL = ['einstein', 'jobs', 'walter-obrien'];

type ThemeMode = 'light' | 'dark';

function resolveInitialTheme(): ThemeMode {
  try {
    const q = new URLSearchParams(window.location.search).get('theme');
    if (q === 'light' || q === 'dark') return q;
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* ignore */
  }
  return 'dark';
}

function creatorByPlay(playId: string): CreatorProfile | null {
  return CREATORS.find((creator) => creator.plays.some((play) => play.id === playId)) ?? null;
}

function readMentor(): CreatorProfile | null {
  const parts = window.location.pathname.split('/').filter(Boolean);
  if (parts[0] === 'mentors' && parts[1]) {
    return CREATORS.find((creator) => creator.id === decodeURIComponent(parts[1])) ?? null;
  }
  if (parts[0] === 'plays' && parts[1]) return creatorByPlay(decodeURIComponent(parts[1]));
  const mentorId = new URLSearchParams(window.location.search).get('mentor');
  if (!mentorId) return null;
  return CREATORS.find((c) => c.id === mentorId) ?? null;
}

function readPlay(): string | null {
  const parts = window.location.pathname.split('/').filter(Boolean);
  if (parts[0] === 'plays' && parts[1]) return decodeURIComponent(parts[1]);
  return null;
}

function resolveBootTab(): NavTab {
  const head = window.location.pathname.split('/').filter(Boolean)[0];
  if (head && head !== 'mentors' && head !== 'plays' && isNavTab(head)) return head;
  return resolveInitialTab(window.location.search) ?? 'creators';
}

function resolveApiOrigin(): string {
  const host = window.location.hostname;
  if (host === '127.0.0.1' || host === 'localhost' || host === '[::1]') {
    return window.location.origin;
  }
  return site.origin.replace(/\/$/, '');
}

function App() {
  const [theme, setTheme] = useState<ThemeMode>(resolveInitialTheme);
  const [tab, setTab] = useState<NavTab>(resolveBootTab);
  const [activeCreator, setActiveCreator] = useState<CreatorProfile>(() => readMentor() ?? CREATORS[0]);
  const [selectedCreator, setSelectedCreator] = useState<CreatorProfile | null>(() => readMentor());
  const [activePlayId, setActivePlayId] = useState<string | null>(readPlay);

  const initialDirectory = readDirectoryQuery();
  const [searchQuery, setSearchQuery] = useState(initialDirectory.q);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialDirectory.category);

  const [portraitMode, setPortraitModeState] = useState<'avatar' | 'real'>(() => {
    try {
      const saved = localStorage.getItem(PORTRAIT_MODE_KEY);
      if (saved === 'real' || saved === 'avatar') return saved;
    } catch {
      /* ignore */
    }
    return 'avatar';
  });

  const [councilIds, setCouncilIdsState] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(COUNCIL_STORAGE_KEY) || 'null');
      if (Array.isArray(saved) && saved.length > 0) {
        return saved.filter((id: unknown) => typeof id === 'string' && CREATORS.some((c) => c.id === id));
      }
    } catch {
      /* ignore */
    }
    return DEFAULT_COUNCIL;
  });

  const apiOrigin = useMemo(() => resolveApiOrigin(), []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'light' ? '#f6f5f1' : '#06070b');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(
    () =>
      subscribeRoute((snap) => {
        setTab(snap.tab);
        const creator = creatorFromRoute(snap);
        setSelectedCreator(creator);
        setActivePlayId(snap.playId);
        if (creator) setActiveCreator(creator);
      }),
    [],
  );

  useEffect(() => {
    const play =
      activePlayId && selectedCreator
        ? selectedCreator.plays.find((item) => item.id === activePlayId) ?? null
        : null;
    applyDocumentMeta(tab, selectedCreator, play);
  }, [tab, selectedCreator, activePlayId]);

  useEffect(() => {
    writeDirectoryQuery({
      q: searchQuery,
      category: selectedCategory,
      tag: null,
      place: null,
      cadence: null,
    });
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!event.data || typeof event.data !== 'object') return;
      const incoming = (event.data as { type?: string; theme?: string }).theme;
      const type = (event.data as { type?: string }).type;
      if ((type === 'zoth-theme-sync' || type === 'theme-change') && (incoming === 'light' || incoming === 'dark')) {
        setTheme(incoming);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const filteredCreators = useMemo(() => {
    let list = CREATORS;
    if (selectedCategory) list = list.filter((c) => c.category === selectedCategory);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.domain || '').toLowerCase().includes(q) ||
          (c.era || '').toLowerCase().includes(q) ||
          c.bio.toLowerCase().includes(q) ||
          (c.mentalModels || []).some((m) => m.toLowerCase().includes(q)) ||
          c.tags.some((t) => t.toLowerCase().includes(q)) ||
          (placeFor(c, MENTOR_PLACES) || '').toLowerCase().includes(q) ||
          c.plays.some((play) => play.title.toLowerCase().includes(q)),
      );
    }
    return list;
  }, [searchQuery, selectedCategory]);

  const categories = useMemo(() => {
    const seen = new Map<string, number>();
    CREATORS.forEach((c) => seen.set(c.category, (seen.get(c.category) || 0) + 1));
    return Array.from(seen.entries());
  }, []);

  const setPortraitMode = (next: 'avatar' | 'real') => {
    setPortraitModeState(next);
    try {
      localStorage.setItem(PORTRAIT_MODE_KEY, next);
    } catch {
      /* ignore */
    }
  };

  const setCouncilIds = (next: string[]) => {
    setCouncilIdsState(next);
    try {
      localStorage.setItem(COUNCIL_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const toggleCouncil = (id: string) => {
    setCouncilIds(councilIds.includes(id) ? councilIds.filter((x) => x !== id) : [...councilIds, id]);
  };

  const navigateTab = (next: NavTab) => {
    setTab(next);
    setSelectedCreator(null);
    setActivePlayId(null);
    const path = next === 'creators' ? '/' : `/${next}`;
    if (window.location.pathname !== path) {
      window.history.pushState({ tab: next }, '', path);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCreator = (creator: CreatorProfile, playId: string | null = null) => {
    setActiveCreator(creator);
    setSelectedCreator(creator);
    setActivePlayId(playId);
    setTab('creators');
    const next = playId ? `/plays/${playId}` : `/mentors/${creator.id}`;
    if (window.location.pathname !== next) {
      window.history.pushState({ mentor: creator.id, play: playId }, '', next);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const downloadAgentZip = async (creator: CreatorProfile) => {
    const [{ downloadZip }, { buildExportBundle }] = await Promise.all([
      import('./lib/export'),
      import('./lib/exportBundle'),
    ]);
    const prog = defaultProgress();
    const bundle = buildExportBundle(creator, defaultBuilder(), prog, scoreProgress(prog), []);
    downloadZip(bundle, `${creator.id}-agent-kit.zip`);
  };

  const totalPlays = useMemo(() => CREATORS.reduce((sum, c) => sum + c.plays.length, 0), []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <Navbar
          tab={tab}
          setTab={navigateTab}
          theme={theme}
          toggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        />

        <main className="main">
          {tab === 'docs' ? (
            <Suspense fallback={<p className="docs-page">Loading API reference...</p>}>
              <DocsView activeCreator={activeCreator} />
            </Suspense>
          ) : selectedCreator ? (
            <CreatorArticlePage
              key={selectedCreator.id}
              creator={selectedCreator}
              initialPlayId={activePlayId}
              portraitMode={portraitMode}
              inCouncil={councilIds.includes(selectedCreator.id)}
              onToggleCouncil={toggleCouncil}
              onBack={() => navigateTab('creators')}
              onOpenCreator={(c) => openCreator(c)}
              onOpenPlay={(playId) => openCreator(selectedCreator, playId)}
              onDownloadZip={() => downloadAgentZip(selectedCreator)}
            />
          ) : (
            <HomePage
              filteredCreators={filteredCreators}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              categories={categories}
              openCreator={(c) => openCreator(c)}
              totalPlays={totalPlays}
              creatorCount={CREATORS.length}
              theme={theme}
              portraitMode={portraitMode}
              setPortraitMode={setPortraitMode}
              councilIds={councilIds}
              onToggleCouncil={toggleCouncil}
              onReorderCouncil={setCouncilIds}
              onRemoveCouncil={(id) => setCouncilIds(councilIds.filter((x) => x !== id))}
              onResetCouncil={() => setCouncilIds(DEFAULT_COUNCIL)}
            />
          )}
        </main>

        <footer className="site-footer">
          <div className="footer-inner">
            <div className="footer-col">
              <h3>CreatorPlaybooks</h3>
              <p>
                Open-access operational playbooks, primary-source profiles, and pipeable AI agent packs from{' '}
                {CREATORS.length} historical and modern innovators ({totalPlays} plays). Zero accounts, zero paywalls,
                zero social-media lock-in.
              </p>
              <div className="footer-links">
                <a href="https://github.com/1nc0gn30/creatorplaybooks" target="_blank" rel="noreferrer">
                  GitHub Repo
                </a>
                <a href="https://nullai.tech" target="_blank" rel="noreferrer">
                  NullAI Platform
                </a>
                <a href="https://nealfrazier.tech" target="_blank" rel="noreferrer">
                  Neal Frazier Tech
                </a>
              </div>
            </div>

            <div className="footer-col">
              <h3>Direct Agent Endpoints</h3>
              <p>Fetch plain text, SKILL.md, JSON, or Zoth AutoBot blueprints straight from any agent runtime.</p>
              <div className="footer-links">
                <a href={`${apiOrigin}/llms.txt`} target="_blank" rel="noreferrer">
                  /llms.txt
                </a>
                <a href={`${apiOrigin}/api/creators`} target="_blank" rel="noreferrer">
                  /api/creators
                </a>
                <a href={`${apiOrigin}/api/pipe?creator=${activeCreator.id}`} target="_blank" rel="noreferrer">
                  Pipe {activeCreator.name}
                </a>
                <a href={`${apiOrigin}/packs/${activeCreator.id}.autobot.json`} target="_blank" rel="noreferrer">
                  AutoBot JSON
                </a>
              </div>
            </div>

            <div className="footer-col">
              <h3>Voluntary Support</h3>
              <p>100% free and open access for humans and AI agents.</p>
              <div className="footer-links" style={{ marginBottom: 10 }}>
                <a href="https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X" target="_blank" rel="noreferrer">
                  Buy Us a Coffee
                </a>
              </div>
              <p className="footer-solana">Solana: GG2eQbVh8ut1BK6j1A2tz7pSySdLpD38BgyEhGcxdXoK</p>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {YEAR} CreatorPlaybooks · Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform</span>
            <span>Independent study of primary writings; not affiliated with or endorsed by the people studied.</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

export default App;
