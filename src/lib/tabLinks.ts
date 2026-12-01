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

/** Build a shareable `?tab=` URL for the given tab (unknown falls back to creators). */
export function buildTabUrl(origin: string, pathname: string, tab: NavTab): string {
  const q = new URLSearchParams();
  q.set('tab', isNavTab(tab) ? tab : 'creators');
  return `${origin}${pathname}?${q.toString()}`;
}
