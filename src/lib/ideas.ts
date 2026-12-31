import type { CreatorProfile, ContentIdea } from '../types';

export function generateIdeasForCreator(creator: CreatorProfile, count = 6): ContentIdea[] {
  const formats: ContentIdea['format'][] = ['essay', 'critique', 'brief', 'framework', 'essay', 'checklist'];
  const hooks = creator.hooks.length ? creator.hooks : [creator.bio];
  const angles = creator.angles.length ? creator.angles : ['Apply one concrete first-principles lens.'];
  const tags = creator.tags.length ? creator.tags : ['first-principles'];
  return Array.from({ length: count }, (_, i) => ({
    id: `${Date.now()}-${i}`,
    format: formats[i % formats.length],
    hook: hooks[i % hooks.length],
    angle: angles[i % angles.length],
    tags: Array.from(new Set([tags[i % tags.length], tags[(i + 1) % tags.length]])),
  }));
}
