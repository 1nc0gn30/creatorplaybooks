import type { CreatorProfile } from '../types';
import { CREATORS } from './creators';
import { isNavTab, type NavTab } from './tabLinks';

export interface RouteSnap {
  tab: NavTab;
  mentorId: string | null;
  playId: string | null;
}

export function readRoute(pathname = window.location.pathname, search = window.location.search): RouteSnap {
  const parts = pathname.split('/').filter(Boolean);
  const head = parts[0] || '';
  if (head === 'mentors' && parts[1]) {
    return { tab: 'creators', mentorId: decodeURIComponent(parts[1]), playId: null };
  }
  if (head === 'plays' && parts[1]) {
    const playId = decodeURIComponent(parts[1]);
    const creator = CREATORS.find((item) => item.plays.some((play) => play.id === playId));
    return { tab: 'creators', mentorId: creator?.id ?? null, playId };
  }
  if (head && isNavTab(head)) {
    return { tab: head, mentorId: null, playId: null };
  }
  const params = new URLSearchParams(search);
  const tabParam = params.get('tab');
  return {
    tab: isNavTab(tabParam) ? tabParam : 'creators',
    mentorId: params.get('mentor'),
    playId: null,
  };
}

export function creatorFromRoute(snap: RouteSnap): CreatorProfile | null {
  if (!snap.mentorId) return null;
  return CREATORS.find((creator) => creator.id === snap.mentorId) ?? null;
}

export function subscribeRoute(onChange: (snap: RouteSnap) => void) {
  const handler = () => onChange(readRoute());
  window.addEventListener('popstate', handler);
  return () => window.removeEventListener('popstate', handler);
}
