import type { CreatorProfile } from '../types';

declare module '../../shared/agentPack.mjs' {
  export function buildPipePrompt(creator: CreatorProfile, origin?: string): string;
  export function buildSkillMarkdown(creator: CreatorProfile, origin?: string): string;
  export function buildAutoBotBlueprint(creator: CreatorProfile, origin?: string): {
    schema: string;
    action: string;
    sync_to_bot_os: boolean;
    blueprint: Record<string, unknown>;
  };
  export function buildAgentKitJson(
    creator: CreatorProfile,
    origin?: string,
    places?: { label: string; who: string }[],
  ): Record<string, unknown>;
}
