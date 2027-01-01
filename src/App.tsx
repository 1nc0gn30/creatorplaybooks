import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Sparkles, Zap, Wand2, Highlighter, Underline, Italic, Bold } from 'lucide-react';
import type { BuilderProfile, ContentIdea, CreatorProfile, ScheduledPost, UserProgress, Tab } from './types';
import { defaultBuilder, defaultProgress, levelFromXp, scoreProgress } from './lib/maya';
import { CREATORS } from './lib/creators';
import { useAuth } from './lib/auth-context';
import { generateIdeasForCreator } from './lib/ideas';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { OriginStoryModal } from './components/OriginStoryModal';
import { OnboardingModal } from './components/OnboardingModal';
import './styles/navbar.css';
import './styles/theme.css';
import './styles/studio.css';
import { fetchMemberMe, saveMemberMe } from './lib/member-api';
import { site } from './lib/site';
import { applyDocumentMeta } from './lib/documentMeta';
import { readDirectoryQuery, writeDirectoryQuery } from './lib/directoryQuery';
import { creatorFromRoute, subscribeRoute } from './lib/routes';
import { placeFor } from './lib/study';
import { MENTOR_PLACES } from './lib/places';
import { buildPipePrompt, buildSkillMarkdown } from '../shared/agentPack.mjs';
import { resolveInitialTab } from './lib/tabLinks';
import { isNavTab, type NavTab } from './lib/tabLinks';

const PlaybookFlow = lazy(() => import('./components/PlaybookFlow').then((m) => ({ default: m.PlaybookFlow })));
const MembersView = lazy(() => import('./components/MembersView').then((m) => ({ default: m.MembersView })));
const CreatorModal = lazy(() => import('./components/CreatorModal').then((m) => ({ default: m.CreatorModal })));
const DashboardView = lazy(() => import('./components/DashboardView').then((m) => ({ default: m.DashboardView })));
const MeView = lazy(() => import('./components/MeView').then((m) => ({ default: m.MeView })));
const DocsView = lazy(() => import('./components/DocsView').then((m) => ({ default: m.DocsView })));

const YEAR = new Date().getFullYear();
const THEME_STORAGE_KEY = 'creatorplaybooks_theme';
const PROGRESS_STORAGE_KEY = 'creatorplaybooks_progress_v1';
const SCHEDULE_STORAGE_KEY = 'creatorplaybooks_schedule_v1';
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
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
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
  if (head && head !== 'mentors' && isNavTab(head)) return head;
  return resolveInitialTab(window.location.search) ?? 'creators';
}

function resolveApiOrigin(): string {
  const host = window.location.hostname;
  if (host === '127.0.0.1' || host === 'localhost' || host === '[::1]') {
    return window.location.origin;
  }
  return site.origin;
}

function App() {
  const { user, profile, login, logout } = useAuth();
  const [theme, setTheme] = useState<ThemeMode>(resolveInitialTheme);
  const [tab, setTab] = useState<Tab | 'members' | 'flow'>(resolveBootTab);
  const [activeCreator, setActiveCreator] = useState<CreatorProfile>(() => readMentor() ?? CREATORS[0]);
  const [modalCreator, setModalCreator] = useState<CreatorProfile | null>(() => readMentor());
  const [showRemix, setShowRemix] = useState(false);

  const [progress, setProgressState] = useState<UserProgress>(() => {
    try {
      const saved = localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return { ...defaultProgress(), ...parsed };
        }
      }
    } catch {
      /* keep default */
    }
    return defaultProgress();
  });

  const setProgress = (next: UserProgress) => {
    setProgressState(next);
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore quota */
    }
  };

  const [ideas, setIdeas] = useState<ContentIdea[]>(() => generateIdeasForCreator(readMentor() ?? CREATORS[0], 6));
  const [ideaFor, setIdeaFor] = useState(() => (readMentor() ?? CREATORS[0]).id);

  const [schedule, setScheduleState] = useState<ScheduledPost[]>(() => {
    try {
      const saved = localStorage.getItem(SCHEDULE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      /* keep empty */
    }
    return [];
  });

  const setSchedule = (next: ScheduledPost[]) => {
    setScheduleState(next);
    try {
      localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore quota */
    }
  };

  const [newPost, setNewPost] = useState('');
  const [newDay, setNewDay] = useState('Monday');
  const [me, setMe] = useState<BuilderProfile>(() => {
    const saved = localStorage.getItem('creatorplaybooks_me');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        /* keep the default profile */
      }
    }
    return defaultBuilder();
  });
  const [remix, setRemix] = useState<Set<string>>(new Set());
  const [scrolled, setScrolled] = useState(false);

  // Open directly into the active 35-creator workstation; modals are strictly on-demand
  const [showOriginStory, setShowOriginStory] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const initialDirectory = readDirectoryQuery();
  const [searchQuery, setSearchQuery] = useState(initialDirectory.q);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialDirectory.category);
  const [selectedTag, setSelectedTag] = useState<string | null>(initialDirectory.tag);
  const [selectedPlace, setSelectedPlace] = useState<string | null>(initialDirectory.place);
  const [selectedCadence, setSelectedCadence] = useState<string | null>(initialDirectory.cadence);
  const [activePlayId, setActivePlayId] = useState<string | null>(readPlay);
  const [menuOpen, setMenuOpen] = useState(false);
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

  const apiOrigin = useMemo(() => resolveApiOrigin(), []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'light' ? '#faf8f3' : '#0a0a0f');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => subscribeRoute((snap) => {
    setTab(snap.tab);
    const creator = creatorFromRoute(snap);
    setModalCreator(creator);
    setActivePlayId(snap.playId);
    if (creator) setActiveCreator(creator);
  }), []);

  useEffect(() => {
    const play = activePlayId && modalCreator
      ? modalCreator.plays.find((item) => item.id === activePlayId) ?? null
      : null;
    applyDocumentMeta(tab, modalCreator, play);
  }, [tab, modalCreator, activePlayId]);

  useEffect(() => {
    writeDirectoryQuery({
      q: searchQuery,
      category: selectedCategory,
      tag: selectedTag,
      place: selectedPlace,
      cadence: selectedCadence,
    });
  }, [searchQuery, selectedCategory, selectedTag, selectedPlace, selectedCadence]);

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

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetchMemberMe()
      .then((data) => {
        if (cancelled) return;
        if (data && typeof data === 'object') {
          setMe((prev) => ({
            ...prev,
            name: data.name || prev.name,
            handle: data.handle || prev.handle,
            bio: data.bio || prev.bio,
            url: data.website || data.url || prev.url,
          }));
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowOriginStory(false);
        setShowOnboarding(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); };
  }, []);

  const filteredCreators = useMemo(() => {
    let list = CREATORS;
    if (selectedCategory) list = list.filter((c) => c.category === selectedCategory);
    if (selectedTag) list = list.filter((c) => c.tags.includes(selectedTag));
    if (selectedPlace) {
      list = list.filter((c) => placeFor(c, MENTOR_PLACES) === selectedPlace);
    }
    if (selectedCadence) {
      list = list.filter((c) => c.plays.some((play) => play.frequency === selectedCadence));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((c) =>
        c.name.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.bio.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q)) ||
        (placeFor(c, MENTOR_PLACES) || '').toLowerCase().includes(q) ||
        c.plays.some((play) => play.title.toLowerCase().includes(q) || play.frequency.toLowerCase().includes(q))
      );
    }
    return list;
  }, [searchQuery, selectedCategory, selectedTag, selectedPlace, selectedCadence]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    CREATORS.forEach((c) => c.tags.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).map(([t]) => t);
  }, []);

  const categories = useMemo(() => {
    const seen = new Map<string, number>();
    CREATORS.forEach((c) => seen.set(c.category, (seen.get(c.category) || 0) + 1));
    return Array.from(seen.entries()).sort((a, b) => b[1] - a[1]);
  }, []);

  const score = useMemo(() => scoreProgress(progress), [progress]);
  const level = useMemo(() => levelFromXp(progress.xp), [progress.xp]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const classes = ['app-shell', ...(menuOpen ? ['nav-menu-locked'] : []), ...Array.from(remix).map((k) => 'remix-' + k)];
    if (me.accessibilityPreferences?.largeText) classes.push('remix-big');
    if (me.accessibilityPreferences?.highContrast) classes.push('remix-highlight');
    if (me.accessibilityPreferences?.reducedMotion) classes.push('reduced-motion');
    document.body.className = classes.join(' ');

    if (theme === 'dark') {
      const t = activeCreator.theme;
      document.body.style.setProperty('--primary', t.primary);
      document.body.style.setProperty('--secondary', t.secondary);
      document.body.style.setProperty('--accent', t.accent);
      if (t.bg) document.body.style.setProperty('--bg', t.bg);
      else document.body.style.removeProperty('--bg');
      if (t.surface) document.body.style.setProperty('--surface', t.surface);
      else document.body.style.removeProperty('--surface');
      if (t.surface2) document.body.style.setProperty('--surface-2', t.surface2);
      else document.body.style.removeProperty('--surface-2');
    } else {
      // Preserve Editorial Ivory Light Mode contrast tokens
      document.body.style.removeProperty('--primary');
      document.body.style.removeProperty('--secondary');
      document.body.style.removeProperty('--accent');
      document.body.style.removeProperty('--bg');
      document.body.style.removeProperty('--surface');
      document.body.style.removeProperty('--surface-2');
    }
  }, [remix, activeCreator, me, menuOpen, theme]);

  if (ideaFor !== activeCreator.id) {
    setIdeaFor(activeCreator.id);
    setIdeas(generateIdeasForCreator(activeCreator, 6));
  }

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const updateMe = (next: BuilderProfile) => {
    setMe(next);
    localStorage.setItem('creatorplaybooks_me', JSON.stringify(next));
    if (user) {
      const patch = {
        name: next.name,
        handle: next.handle,
        bio: next.bio,
        website: next.url,
        xHandle: next.handle,
      };
      saveMemberMe(patch).catch((err) => console.error('saveMemberMe failed', err));
    }
  };

  const toggleRemix = (key: string) => {
    const next = new Set(remix);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setRemix(next);
  };

  const refreshIdeas = () => setIdeas(generateIdeasForCreator(activeCreator, 6));

  const addScheduled = () => {
    if (!newPost.trim()) return;
    setSchedule([...schedule, { id: Date.now().toString(), day: newDay, content: newPost.trim(), format: 'post' }]);
    setNewPost('');
  };

  const removeScheduled = (id: string) => setSchedule(schedule.filter((s) => s.id !== id));

  const navigateTab = (next: NavTab) => {
    setTab(next);
    setModalCreator(null);
    const path = next === 'creators' ? '/' : `/${next}`;
    window.history.pushState({ tab: next }, '', path);
  };

  const openCreatorModal = (creator: CreatorProfile, playId: string | null = null) => {
    setActiveCreator(creator);
    setModalCreator(creator);
    setActivePlayId(playId);
    setTab('creators');
    const next = playId ? `/plays/${playId}` : `/mentors/${creator.id}`;
    if (window.location.pathname !== next) {
      window.history.pushState({ mentor: creator.id, play: playId }, '', next);
    }
  };

  const closeCreatorModal = () => {
    setModalCreator(null);
    setActivePlayId(null);
    const state = window.history.state as { mentor?: string } | null;
    if (state && state.mentor) {
      window.history.back();
      return;
    }
    const path = tab === 'creators' ? '/' : `/${tab}`;
    if (window.location.pathname !== path) {
      window.history.pushState({ tab }, '', path);
    }
  };

  const copyPlaybookForCreator = (creator: CreatorProfile) => {
    navigator.clipboard.writeText(buildSkillMarkdown(creator, site.origin));
  };

  const copyAgentPrompt = (creator: CreatorProfile) => {
    navigator.clipboard.writeText(buildPipePrompt(creator, site.origin));
  };

  const installAgentFolder = async (creator: CreatorProfile) => {
    const [{ downloadZip }, { buildExportBundle }] = await Promise.all([
      import('./lib/export'),
      import('./lib/exportBundle'),
    ]);
    const bundle = buildExportBundle(creator, me, progress, score, schedule);
    downloadZip(bundle, `${creator.id}-agent-kit.zip`);
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className={`app-shell ${showRemix ? 'remix-visible' : ''}`}>
      <Navbar
        tab={tab}
        setTab={navigateTab}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
        scrolled={scrolled}
        user={user}
        profile={profile}
        login={login}
        logout={logout}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      <main className="main">
        {tab === 'creators' && (
          <HomePage
            filteredCreators={filteredCreators}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            selectedTag={selectedTag}
            setSelectedTag={setSelectedTag}
            selectedPlace={selectedPlace}
            setSelectedPlace={setSelectedPlace}
            selectedCadence={selectedCadence}
            setSelectedCadence={setSelectedCadence}
            categories={categories}
            allTags={allTags}
            openCreatorModal={openCreatorModal}
            activeCreator={activeCreator}
            totalPlays={CREATORS.reduce((a, c) => a + c.plays.length, 0)}
            modalCreatorId={modalCreator?.id || null}
            creatorCount={CREATORS.length}
            onOpenOriginStory={() => setShowOriginStory(true)}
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
        {tab !== 'creators' && (
          <Suspense fallback={<p className="page page-subtitle">Loading.</p>}>
            {tab === 'flow' && (
              <PlaybookFlow creators={filteredCreators} onOpenCreator={openCreatorModal} />
            )}
            {tab === 'dashboard' && (
              <DashboardView progress={progress} setProgress={setProgress} score={score} level={level} ideas={ideas} refreshIdeas={refreshIdeas} schedule={schedule} addScheduled={addScheduled} removeScheduled={removeScheduled} newPost={newPost} setNewPost={setNewPost} newDay={newDay} setNewDay={setNewDay} activeCreator={activeCreator} openCreatorModal={openCreatorModal} me={me} />
            )}
            {tab === 'me' && <MeView profile={me} setProfile={updateMe} />}
            {tab === 'docs' && <DocsView activeCreator={activeCreator} />}
            {tab === 'members' && <MembersView />}
          </Suspense>
        )}
        {showOriginStory && <OriginStoryModal close={() => setShowOriginStory(false)} />}
        {showOnboarding && <OnboardingModal step={onboardingStep} setStep={setOnboardingStep} close={() => setShowOnboarding(false)} setTab={navigateTab} />}
        {modalCreator && (
          <Suspense fallback={<p className="goal-empty">Loading the page.</p>}>
            <CreatorModal key={modalCreator.id} creator={modalCreator} initialPlayId={activePlayId} initialPortraitMode={portraitMode} inCouncil={councilIds.includes(modalCreator.id)} onToggleCouncil={toggleCouncil} onOpenPlay={(playId) => openCreatorModal(modalCreator, playId)} onClose={closeCreatorModal} onCopyPlaybook={() => copyPlaybookForCreator(modalCreator)} onCopyAgent={() => copyAgentPrompt(modalCreator)} onInstallAgent={() => installAgentFolder(modalCreator)} />
          </Suspense>
        )}
      </main>

      <footer className="footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <a href="/" className="footer-brand-link" title="CreatorPlaybooks home">
              <div className="brand-mark" style={{ overflow: 'hidden' }}>
                <img src="/brand-mark.webp" alt="CreatorPlaybooks emblem" width={32} height={32} className="origin-brand-img" />
              </div>
              <span className="footer-brand-name">CreatorPlaybooks</span>
            </a>
            <p className="footer-desc">Operational playbooks, mental models, and pipeable AI agent packs from {CREATORS.length} historical and modern innovators. Zero social-media dependencies.</p>
            <p className="footer-desc">CreatorPlaybooks is an independent study by Neal Frazier Tech of primary writings and published works. The people listed are not affiliated with it and have not endorsed it.</p>
            <div className="footer-social">
              <a href="https://github.com/1nc0gn30/creatorplaybooks" target="_blank" rel="noreferrer">GitHub Repo</a>
              <a href="https://nullai.tech" target="_blank" rel="noreferrer">NullAI Platform</a>
              <a href="https://nealfrazier.tech" target="_blank" rel="noreferrer">Neal Frazier Tech</a>
              <button type="button" className="footer-social-btn" onClick={() => setShowOriginStory(true)}>Why v2.0</button>
            </div>
          </div>
          <div className="footer-api-col">
            <strong>Agent-ready API &amp; Packs</strong>
            <p className="footer-hint">Pipe any creator framework into Claude, Hermes, Cursor, Grok, or Zoth AutoBot via static packs or local CLI.</p>
            <div className="footer-api-links">
              <a href={`${apiOrigin}/llms.txt`} target="_blank" rel="noreferrer">llms.txt</a>
              <a href={`${apiOrigin}/api/pipe?creator=${activeCreator.id}`} target="_blank" rel="noreferrer">Pipe {activeCreator.name}</a>
              <a href={`${apiOrigin}/packs/${activeCreator.id}.autobot.json`} target="_blank" rel="noreferrer">AutoBot JSON</a>
              <a href={`${apiOrigin}/api/creators`} target="_blank" rel="noreferrer">All {CREATORS.length} JSON</a>
            </div>
          </div>
          <div className="footer-built">
            <strong>Support &amp; Ecosystem</strong>
            <div className="footer-badges">
              <a href="https://nousresearch.com" target="_blank" rel="noreferrer" className="footer-badge" title="Nous Research — Hermes agent"><span className="footer-badge-dot" style={{ background: '#ec4899' }} /> Nous Hermes</a>
              <a href="https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X" target="_blank" rel="noreferrer" className="footer-badge" title="Support open-access tools"><span className="footer-badge-dot" style={{ background: '#f59e0b' }} /> ☕ Buy Us a Coffee</a>
            </div>
            <p className="footer-hint" style={{ marginTop: '10px', fontSize: '0.74rem', wordBreak: 'break-all' }}>Solana Tip: <code>GG2eQbVh8ut1BK6j1A2tz7pSySdLpD38BgyEhGcxdXoK</code></p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {YEAR} CreatorPlaybooks · Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform</span>
          <span className="footer-bottom-links">
            <a href="https://github.com/1nc0gn30/creatorplaybooks" target="_blank" rel="noreferrer">github.com/1nc0gn30/creatorplaybooks</a>
            <a href="https://nullai.tech" target="_blank" rel="noreferrer">nullai.tech</a>
          </span>
        </div>
      </footer>
      <div className="remix-pad" title="Creative remix controls">
        <button type="button" className={remix.has('bold') ? 'active' : ''} onClick={() => toggleRemix('bold')} title="Bold text" aria-label="Toggle bold headings"><Bold size={16} /></button>
        <button type="button" className={remix.has('italic') ? 'active' : ''} onClick={() => toggleRemix('italic')} title="Italic text" aria-label="Toggle italic serif"><Italic size={16} /></button>
        <button type="button" className={remix.has('underline') ? 'active' : ''} onClick={() => toggleRemix('underline')} title="Underline headings" aria-label="Toggle underlined titles"><Underline size={16} /></button>
        <button type="button" className={remix.has('highlight') ? 'active' : ''} onClick={() => toggleRemix('highlight')} title="Highlight paragraphs" aria-label="Toggle high contrast blocks"><Highlighter size={16} /></button>
        <button type="button" className={remix.has('big') ? 'active' : ''} onClick={() => toggleRemix('big')} title="Bigger typography" aria-label="Toggle larger typography"><Zap size={16} /></button>
        <button type="button" className={remix.has('spacy') ? 'active' : ''} onClick={() => toggleRemix('spacy')} title="More breathing room" aria-label="Toggle relaxed spacing"><Wand2 size={16} /></button>
        <button type="button" className={remix.has('neon') ? 'active' : ''} onClick={() => toggleRemix('neon')} title="Neon glow" aria-label="Toggle accent borders"><Sparkles size={16} /></button>
      </div>
      <button type="button" className={`remix-toggle ${showRemix ? 'active' : ''}`} onClick={() => setShowRemix(!showRemix)} title={showRemix ? 'Hide remix bar' : 'Show remix bar'} aria-label={showRemix ? 'Hide reading remix controls' : 'Open reading remix controls'}><Wand2 size={18} /></button>
    </div>
    </MotionConfig>
  );
}

export default App;
