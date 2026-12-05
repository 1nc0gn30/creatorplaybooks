import type { CreatorProfile, GrowthPlay } from '../types';
import type { NavTab } from './tabLinks';
import { site } from './site';
import {
  homeDescription,
  homeTitle,
  mentorDescription,
  mentorTitle,
  playDescription,
  playTitle,
  viewDescription,
  viewTitle,
} from '../../shared/copy.mjs';

const VIEW_LABELS: Record<Exclude<NavTab, 'creators'>, string> = {
  flow: 'Playbook flow',
  dashboard: 'Dashboard',
  members: 'Members workspace',
  me: 'Your notes',
  docs: 'API notes',
};

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!(el instanceof HTMLMetaElement)) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string) {
  const existing = document.head.querySelector('link[rel="canonical"]');
  const el = existing instanceof HTMLLinkElement ? existing : document.createElement('link');
  if (!(existing instanceof HTMLLinkElement)) {
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

export function applyDocumentMeta(tab: NavTab, creator: CreatorProfile | null, play: GrowthPlay | null = null) {
  const origin = site.origin.replace(/\/$/, '');
  let title = homeTitle();
  let description = homeDescription();
  let url = `${origin}/`;
  let type = 'website';
  if (tab === 'creators' && creator && play) {
    title = playTitle(play, creator);
    description = playDescription(play, creator);
    url = `${origin}/plays/${play.id}`;
    type = 'article';
  } else if (tab === 'creators' && creator) {
    title = mentorTitle(creator.name, creator.handle);
    description = mentorDescription(creator.name, creator.currentFocus || creator.bio);
    url = `${origin}/mentors/${creator.id}`;
    type = 'article';
  } else if (tab !== 'creators') {
    const label = VIEW_LABELS[tab];
    title = viewTitle(label);
    description = viewDescription(label);
    url = `${origin}/${tab}`;
  }
  document.title = title;
  setMeta('name', 'description', description);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:url', url);
  setMeta('property', 'og:type', type);
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);
  setCanonical(url);
}
