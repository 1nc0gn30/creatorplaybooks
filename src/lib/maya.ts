import type { BuilderProfile, GrowthScore, UserProgress } from '../types';

export function defaultProgress(): UserProgress {
  return {
    streak: 3,
    postsThisWeek: 4,
    repliesToday: 2,
    lastPostDate: new Date().toISOString().slice(0, 10),
    xp: 145,
  };
}

export function scoreProgress(p: UserProgress): GrowthScore {
  const consistency = Math.min(100, p.streak * 10 + p.postsThisWeek * 6);
  const engagement = Math.min(100, p.repliesToday * 10 + 25);
  const distribution = Math.min(100, p.postsThisWeek * 10);
  const authenticity = Math.min(100, 55 + p.xp / 10);
  const overall = Math.round((consistency + engagement + distribution + authenticity) / 4);
  return { overall, consistency, engagement, distribution, authenticity };
}

export function levelFromXp(xp: number) {
  if (xp < 200) return { level: 1, title: 'Apprentice', next: 200 };
  if (xp < 500) return { level: 2, title: 'Practitioner', next: 500 };
  if (xp < 1000) return { level: 3, title: 'Systems Thinker', next: 1000 };
  return { level: 4, title: 'First-Principles Builder', next: 2000 };
}

export function defaultBuilder(): BuilderProfile {
  return {
    name: 'Local Builder',
    handle: 'builder',
    bio: 'Applying timeless first-principles mental models to real engineering, design, and writing.',
    project: 'Your active project',
    url: 'https://nealfrazier.tech',
    goal: 'Apply one operational framework and critique checklist this week.',
    streak: 0,
    xp: 0,
    avatar: '',
  };
}
