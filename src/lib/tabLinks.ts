import type { Tab } from '../types';

export type NavTab = Tab | 'members' | 'flow';

export const NAV_TABS: ReadonlyArray<NavTab> = [
  'creators',
  'flow',
  'dashboard',
  'members',
  'me',
  'docs',
];

export function isNavTab(value: string | null | undefined): value is NavTab {
  return !!value && (NAV_TABS as ReadonlyArray<string>).includes(value);
}

/** Parse `?tab=` from a query string; null when absent or unknown. */
export function resolveInitialTab(search: string): NavTab | null {
  try {
    const t = new URLSearchParams(search).get('tab');
    if (isNavTab(t)) return t;
  } catch {
    /* ignore malformed query strings */
  }
  return null;
}

/** Build a shareable path URL for the given tab. `?tab=` still hydrates on load. */
export function buildTabUrl(origin: string, pathname: string, tab: NavTab): string {
  if (tab === 'creators' && pathname.startsWith('/mentors/')) return `${origin}${pathname}`;
  const path = !isNavTab(tab) || tab === 'creators' ? '/' : `/${tab}`;
  return `${origin}${path}`;
}
