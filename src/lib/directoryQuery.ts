export interface DirectoryQuery {
  q: string;
  category: string | null;
  tag: string | null;
  place: string | null;
  cadence: string | null;
}

function clean(value: string | null): string | null {
  const next = (value || '').trim();
  return next || null;
}

export function readDirectoryQuery(search = window.location.search): DirectoryQuery {
  const params = new URLSearchParams(search);
  return {
    q: params.get('q') || '',
    category: clean(params.get('category')),
    tag: clean(params.get('tag')),
    place: clean(params.get('place')),
    cadence: clean(params.get('cadence')),
  };
}

/** Keep mentor, tab, and theme params. Replace only directory filters. */
export function writeDirectoryQuery(query: DirectoryQuery) {
  if (window.location.pathname !== '/') return;
  const params = new URLSearchParams(window.location.search);
  const set = (key: string, value: string | null) => {
    if (value) params.set(key, value);
    else params.delete(key);
  };
  set('q', query.q.trim() || null);
  set('category', query.category);
  set('tag', query.tag);
  set('place', query.place);
  set('cadence', query.cadence);
  const next = params.toString();
  const url = next ? `/?${next}` : '/';
  const current = `${window.location.pathname}${window.location.search}`;
  if (current !== url) window.history.replaceState(window.history.state, '', url);
}
