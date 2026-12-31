import type { PlanStep } from '../lib/playbookPlan';
import { CREATORS } from '../lib/creators';

export interface MentorPlan {
  why: string;
  mistakes: string[];
  steps: PlanStep[];
}

export function planFor(creatorId: string, days: number): MentorPlan | null {
  const creator = CREATORS.find((c) => c.id === creatorId);
  if (!creator) return null;

  const primarySource = creator.sources?.[0]?.url;
  const plays = creator.plays || [];
  const models = creator.mentalModels || [];
  const checklist = creator.critiqueChecklist || [];
  const anti = creator.antiPatterns || [];

  const allSteps: PlanStep[] = [];

  if (plays[0]) {
    allSteps.push({
      id: `${creator.id}-step-1`,
      phaseId: 'Foundation',
      phaseTitle: 'Foundation',
      title: `Run "${plays[0].title}" on your current problem`,
      detail: plays[0].description,
      deliverable: plays[0].action,
      checkpoint: checklist[0] || `You applied ${plays[0].title} to a real artifact instead of an abstract note.`,
      minutes: 30,
      minDays: 7,
      basis: 'source',
      sourceUrl: plays[0].sourceUrl || primarySource,
    });
  }

  if (models[0]) {
    allSteps.push({
      id: `${creator.id}-step-2`,
      phaseId: 'Foundation',
      phaseTitle: 'Foundation',
      title: 'Pipe framework into your active AI agent',
      detail: `Load ${creator.name}'s operational pack (/packs/${creator.id}.md) into Claude Code, Hermes, Cursor, or Zoth AutoBot and test your active spec against: ${models[0]}.`,
      deliverable: `One recorded critique session saved from running \`creatorplaybooks pipe ${creator.id}\`.`,
      checkpoint: checklist[1] || 'The agent identified at least one hidden assumption or flaw in your current draft.',
      minutes: 20,
      minDays: 7,
      basis: 'suggestion',
      sourceUrl: primarySource,
    });
  }

  if (plays[1]) {
    allSteps.push({
      id: `${creator.id}-step-3`,
      phaseId: 'Execution',
      phaseTitle: 'Execution',
      title: plays[1].title,
      detail: plays[1].description,
      deliverable: plays[1].action,
      checkpoint: checklist[2] || `Completed at cadence: ${plays[1].frequency}.`,
      minutes: 45,
      minDays: 7,
      basis: 'source',
      sourceUrl: plays[1].sourceUrl || primarySource,
    });
  }

  if (plays[2]) {
    allSteps.push({
      id: `${creator.id}-step-4`,
      phaseId: 'Execution',
      phaseTitle: 'Execution',
      title: plays[2].title,
      detail: plays[2].description,
      deliverable: plays[2].action,
      checkpoint: checklist[3] || `Measurable output produced using ${creator.name}'s method.`,
      minutes: 45,
      minDays: 14,
      basis: 'source',
      sourceUrl: plays[2].sourceUrl || primarySource,
    });
  }

  if (plays[3]) {
    allSteps.push({
      id: `${creator.id}-step-5`,
      phaseId: 'Mastery',
      phaseTitle: 'Mastery',
      title: plays[3].title,
      detail: plays[3].description,
      deliverable: plays[3].action,
      checkpoint: `Reviewed against all ${anti.length || 3} documented anti-patterns before shipping.`,
      minutes: 60,
      minDays: 30,
      basis: 'source',
      sourceUrl: plays[3].sourceUrl || primarySource,
    });
  }

  allSteps.push({
    id: `${creator.id}-step-6`,
    phaseId: 'Compounding',
    phaseTitle: 'Compounding',
    title: 'Read one primary source and extract your own invariant',
    detail: `Go directly to ${creator.products?.[0]?.name || `${creator.name}'s primary archive`} rather than secondhand summaries. Write one rule you will apply for the next quarter.`,
    deliverable: 'A one-page internal note citing the primary source and one shipped decision it changed.',
    checkpoint: 'Your rule is falsifiable and tied to a concrete metric or review gate.',
    minutes: 60,
    minDays: 60,
    basis: 'suggestion',
    sourceUrl: creator.products?.[0]?.url || primarySource,
  });

  allSteps.push({
    id: `${creator.id}-step-7`,
    phaseId: 'Compounding',
    phaseTitle: 'Compounding',
    title: 'Retrospective audit & Zoth AutoBot refinement',
    detail: `Review 90 days of decisions made with ${creator.name}'s framework. Keep the heuristics that raised output quality and prune anything that added friction.`,
    deliverable: 'Updated personal checklist or evolved Zoth AutoBot memory entries.',
    checkpoint: 'At least 3 shipped artifacts traceable to this practice plan.',
    minutes: 45,
    minDays: 90,
    basis: 'suggestion',
  });

  const filtered = allSteps.filter((step) => step.minDays <= days);

  return {
    why: creator.currentFocus || creator.bio,
    mistakes: anti.length
      ? anti
      : [
          `Treating ${creator.name}'s framework as theatrical persona cosplay instead of an operational decision checklist.`,
          'Quoting slogans without testing them on a real technical, product, or writing artifact.',
        ],
    steps: filtered.length ? filtered : allSteps.slice(0, 3),
  };
}
