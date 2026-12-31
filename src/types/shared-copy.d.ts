declare module '../../shared/copy.mjs' {
  export const VERSION: string;
  export const TEXT_UPDATED: string;
  export const STUDY_NOTICE: string;
  export function personNotice(name: string): string;
  export function homeTitle(): string;
  export function homeDescription(): string;
  export function mentorTitle(name: string, handle: string): string;
  export function mentorDescription(name: string, text: string): string;
  export function viewTitle(label: string): string;
  export function viewDescription(label: string): string;
  export function formatStamp(iso: string | null | undefined): string | null;
  export function lastVerified(creator: { notesRevised?: string; followersAsOf?: string; sources?: { checked?: string }[] }): string | null;
  export function playTitle(play: { title: string }, creator: { name: string }): string;
  export function playDescription(play: { description?: string }, creator: { name: string }): string;
  export function placeFor(
    creator: { id: string; name: string; place?: string; milestones?: { label: string; value: string }[] },
    places: { label: string; who: string }[],
  ): string | null;
  export function relatedCreators<T extends { id: string; name: string; place?: string; category?: string; tags?: string[]; milestones?: { label: string; value: string }[] }>(
    creator: T,
    creators: T[],
    places: { label: string; who: string }[],
    limit?: number,
  ): T[];
}
