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
}
