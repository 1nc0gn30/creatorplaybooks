/**
 * CreatorPlaybooks v2.0.0 — Universal AI Agent Pack & Zoth AutoBot Blueprint Compiler
 *
 * Compiles any creator profile from shared/creators.json into:
 *  1. Pipeable operational prompt (`buildPipePrompt`) for CLI pipes (`| claude`, `| hermes`, `| grok`)
 *  2. Universal SKILL.md / AGENTS.md pack (`buildSkillMarkdown`)
 *  3. Zoth AutoBot `autobot_forge_bot` / `POST :8192/api/forge` payload (`buildAutoBotBlueprint`)
 *  4. Full JSON agent kit (`buildAgentKitJson`)
 *  5. Site-wide `/llms.txt` manifest (`buildLlmsTxt`)
 *
 * Design principle: Operational mental models, decision heuristics, critique checklists,
 * and anti-patterns — never theatrical roleplay cosplay.
 */

import { VERSION, personNotice, placeFor } from './copy.mjs';

const CATEGORY_ARCHETYPES = {
  'first-principles': {
    archetype: 'first_principles_advisor',
    label: 'Science & First-Principles Advisor',
    defaultEngine: 'agy',
    defaultModel: 'gemini-4-neon-high',
  },
  'systems-engineering': {
    archetype: 'systems_architect_advisor',
    label: 'Computing, Security & Systems Advisor',
    defaultEngine: 'agy',
    defaultModel: 'gemini-4-neon-high',
  },
  'product-design': {
    archetype: 'product_craft_advisor',
    label: 'Product Vision & Craft Advisor',
    defaultEngine: 'agy',
    defaultModel: 'gemini-4-neon-high',
  },
  'growth-distribution': {
    archetype: 'strategy_writing_advisor',
    label: 'Strategy, Writing & Growth Advisor',
    defaultEngine: 'agy',
    defaultModel: 'gemini-4-neon-high',
  },
};

function cleanList(items) {
  return Array.isArray(items) ? items.map((x) => String(x || '').trim()).filter(Boolean) : [];
}

/**
 * Plain-text system prompt designed to be piped directly into any AI agent
 * (Claude Code, Codex, Gemini CLI, Hermes, Grok, Cursor, Windsurf, OpenClaw).
 */
export function buildPipePrompt(creator, origin = 'https://creatorplaybooks.netlify.app') {
  const base = String(origin || '').replace(/\/$/, '');
  const models = cleanList(creator.mentalModels);
  const heuristics = cleanList(creator.decisionHeuristics);
  const checklist = cleanList(creator.critiqueChecklist);
  const anti = cleanList(creator.antiPatterns);
  const plays = Array.isArray(creator.plays) ? creator.plays : [];
  const sources = Array.isArray(creator.sources) ? creator.sources : [];

  const lines = [
    `# OPERATIONAL THINKING FRAMEWORK: ${creator.name.toUpperCase()}`,
    `# Source: ${base}/packs/${creator.id}.md | CreatorPlaybooks v${VERSION}`,
    `# Notice: ${personNotice(creator.name)}`,
    '',
    '## DIRECTIVE',
    creator.agentPrompt ||
      `Apply ${creator.name}'s documented mental models, decision heuristics, and critique standards directly to the user's current problem. Do NOT perform theatrical cosplay, archaic dialects, or fake persona claims; reason rigorously using these frameworks and cite concrete trade-offs.`,
    '',
    `Domain: ${creator.domain || creator.category} (${creator.era || 'Timeless'})`,
    `Summary: ${creator.bio}`,
    '',
  ];

  if (models.length) {
    lines.push('## MENTAL MODELS');
    for (const m of models) lines.push(`- ${m}`);
    lines.push('');
  }

  if (heuristics.length) {
    lines.push('## DECISION HEURISTICS');
    for (const h of heuristics) lines.push(`- ${h}`);
    lines.push('');
  }

  if (checklist.length) {
    lines.push('## CRITIQUE CHECKLIST (RUN BEFORE FINALIZING ANY ANSWER)');
    for (const c of checklist) lines.push(`- [ ] ${c}`);
    lines.push('');
  }

  if (anti.length) {
    lines.push('## ANTI-PATTERNS TO REJECT');
    for (const a of anti) lines.push(`- AVOID: ${a}`);
    lines.push('');
  }

  if (plays.length) {
    lines.push('## REPEATABLE PLAYS');
    for (const p of plays) {
      lines.push(`- ${p.title} (${p.frequency}): ${p.description} -> Action: ${p.action}`);
    }
    lines.push('');
  }

  if (sources.length) {
    lines.push('## PRIMARY REFERENCES');
    for (const s of sources) {
      lines.push(`- ${s.label}: ${s.url}`);
    }
    lines.push('');
  }

  lines.push('## RESPONSE PROTOCOL');
  lines.push('1. Diagnose the user problem through the Mental Models above before proposing tactics.');
  lines.push('2. Stress-test your proposal against the Critique Checklist and call out any Anti-Patterns present.');
  lines.push('3. Deliver concrete, falsifiable next actions without fluff or roleplay filler.');

  return `${lines.join('\n')}\n`;
}

/**
 * Full SKILL.md / AGENTS.md portable Markdown specification with YAML frontmatter.
 */
export function buildSkillMarkdown(creator, origin = 'https://creatorplaybooks.netlify.app') {
  const base = String(origin || '').replace(/\/$/, '');
  const models = cleanList(creator.mentalModels);
  const heuristics = cleanList(creator.decisionHeuristics);
  const checklist = cleanList(creator.critiqueChecklist);
  const anti = cleanList(creator.antiPatterns);
  const pillars = cleanList(creator.pillars);
  const hooks = cleanList(creator.hooks);
  const angles = cleanList(creator.angles);
  const plays = Array.isArray(creator.plays) ? creator.plays : [];
  const products = Array.isArray(creator.products) ? creator.products : [];
  const sources = Array.isArray(creator.sources) ? creator.sources : [];

  const yamlDesc = `${creator.name} (${creator.era || ''} ${creator.domain || ''}) operational thinking framework, mental models, critique checklist, and repeatable plays.`.replace(/\s+/g, ' ').replace(/"/g, "'").trim();

  const lines = [
    '---',
    `name: creatorplaybook-${creator.id}`,
    `title: "${creator.name} — Operational Playbook"`,
    `description: "${yamlDesc}"`,
    `version: "${VERSION}"`,
    `category: "${creator.category}"`,
    `era: "${creator.era || ''}"`,
    `domain: "${creator.domain || ''}"`,
    `source: "${base}/mentors/${creator.id}"`,
    `pipe_url: "${base}/packs/${creator.id}.txt"`,
    `autobot_url: "${base}/packs/${creator.id}.autobot.json"`,
    '---',
    '',
    `# ${creator.name} — Creator Playbook & AI Agent Framework`,
    '',
    `> **Domain:** ${creator.domain || creator.category} · **Era:** ${creator.era || 'Timeless'}${creator.place ? ` · **Place:** ${creator.place}` : ''}`,
    `> **Pipe URL:** \`${base}/packs/${creator.id}.txt\` · **AutoBot Blueprint:** \`${base}/packs/${creator.id}.autobot.json\``,
    `> ${personNotice(creator.name)}`,
    '',
    '## Operational System Directive',
    '',
    '```text',
    creator.agentPrompt ||
      `Apply ${creator.name}'s documented mental models, decision heuristics, and critique standards directly without roleplay cosplay.`,
    '```',
    '',
    '## Context',
    '',
    creator.bio,
    '',
  ];

  if (creator.currentFocus) {
    lines.push(`**Enduring Signal:** ${creator.currentFocus}`, '');
  }

  if (models.length) {
    lines.push('## Core Mental Models', '');
    for (const m of models) lines.push(`- ${m}`);
    lines.push('');
  }

  if (heuristics.length) {
    lines.push('## Decision Heuristics', '');
    for (const h of heuristics) lines.push(`- ${h}`);
    lines.push('');
  }

  if (checklist.length) {
    lines.push('## Critique Checklist', '');
    for (const c of checklist) lines.push(`- [ ] ${c}`);
    lines.push('');
  }

  if (anti.length) {
    lines.push('## Anti-Patterns to Reject', '');
    for (const a of anti) lines.push(`- **Reject:** ${a}`);
    lines.push('');
  }

  if (plays.length) {
    lines.push('## Repeatable Plays', '');
    for (const p of plays) {
      lines.push(`### ${p.title} (${p.frequency})`);
      lines.push('');
      lines.push(p.description);
      lines.push('');
      if (p.example) lines.push(`- **Historical Example:** ${p.example}`);
      lines.push(`- **Action:** ${p.action}`);
      if (p.sourceUrl) lines.push(`- **Reference:** ${p.sourceUrl}`);
      lines.push('');
    }
  }

  if (pillars.length) {
    lines.push('## Operating Pillars', '');
    for (const pil of pillars) lines.push(`- ${pil}`);
    lines.push('');
  }

  if (hooks.length) {
    lines.push('## Framing Prompts & Diagnostic Questions', '');
    for (const h of hooks) lines.push(`- ${h}`);
    lines.push('');
  }

  if (angles.length) {
    lines.push('## Execution Angles', '');
    for (const a of angles) lines.push(`- ${a}`);
    lines.push('');
  }

  if (products.length) {
    lines.push('## Landmark Works & Primary Artifacts', '');
    for (const prod of products) {
      lines.push(`- [${prod.name}](${prod.url}) — ${prod.description}`);
    }
    lines.push('');
  }

  if (sources.length) {
    lines.push('## Verified Sources', '');
    for (const s of sources) {
      lines.push(`- [${s.label}](${s.url}) (checked ${s.checked || '2026-12-31'})`);
    }
    lines.push('');
  }

  lines.push('## Quick Pipe Commands', '');
  lines.push('```bash');
  lines.push(`# Pipe directly into Claude Code, Codex, Hermes, or any CLI agent`);
  lines.push(`curl -sL ${base}/packs/${creator.id}.txt`);
  lines.push(`creatorplaybooks pipe ${creator.id}`);
  lines.push('');
  lines.push(`# Forge as a dedicated specialist bot in Zoth AutoBot (:8192 -> Zoth Bot OS :8190)`);
  lines.push(`creatorplaybooks forge ${creator.id}`);
  lines.push('```', '');
  lines.push('---');
  lines.push('Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform');

  return `${lines.join('\n')}\n`;
}

/**
 * Exact Zoth AutoBot `autobot_forge_bot` / `POST http://127.0.0.1:8192/api/forge` payload.
 * Syncs cleanly to Zoth Bot OS (:8190/api/bots) and works across AGY, Hermes, and Muse.
 */
export function buildAutoBotBlueprint(creator, origin = 'https://creatorplaybooks.netlify.app') {
  const base = String(origin || '').replace(/\/$/, '');
  const meta = CATEGORY_ARCHETYPES[creator.category] || CATEGORY_ARCHETYPES['first-principles'];
  const models = cleanList(creator.mentalModels);
  const heuristics = cleanList(creator.decisionHeuristics);
  const checklist = cleanList(creator.critiqueChecklist);
  const anti = cleanList(creator.antiPatterns);
  const keywords = Array.from(
    new Set([
      creator.id,
      creator.name.toLowerCase(),
      creator.category,
      ...(creator.tags || []).map((t) => String(t).toLowerCase()),
    ])
  ).slice(0, 12);

  const systemPrompt = buildPipePrompt(creator, base);
  const pinnedMemories = [
    ...models.map((m) => `Mental model: ${m}`),
    ...heuristics.map((h) => `Decision heuristic: ${h}`),
    `Primary playbook pack: ${base}/packs/${creator.id}.md`,
  ].slice(0, 12);

  const guardrails = [
    'Apply documented operational frameworks and first-principles critique; never use theatrical roleplay accents or claim personal affiliation.',
    ...anti.map((a) => `Reject anti-pattern: ${a}`),
    ...checklist.map((c) => `Verify before answering: ${c}`),
  ].slice(0, 10);

  return {
    schema: 'zoth.autobot.forge-request/v2.0',
    action: 'FORGE_BOT',
    sync_to_bot_os: true,
    blueprint: {
      id: `advisor-${creator.id}`,
      name: `${creator.name} Advisor`,
      archetype: meta.archetype,
      archetype_label: meta.label,
      secondary_archetype: null,
      secondary_archetype_label: null,
      archetype_confidence: 1.0,
      role_title: `${creator.domain || meta.label} Thinking Partner`,
      tagline: creator.currentFocus || creator.bio,
      project_path: '',
      domain: base.replace(/^https?:\/\//, ''),
      memory_tag: `creatorplaybook:${creator.id}`,
      default_engine: meta.defaultEngine,
      default_model: meta.defaultModel,
      color: '#0B0D14',
      accent_color: creator.theme?.primary || '#D4AF37',
      keywords,
      system_prompt: systemPrompt,
      key_files: [],
      verified_commands: [
        `creatorplaybooks pipe ${creator.id}`,
        `curl -sL ${base}/packs/${creator.id}.txt`,
      ],
      guardrails,
      pinned_memories: pinnedMemories,
      fresh_memories: (creator.plays || []).map((p) => `Play [${p.title}]: ${p.action}`).slice(0, 6),
      source_playbook: `${base}/mentors/${creator.id}`,
      creator_id: creator.id,
      era: creator.era || '',
      auto_created: false,
    },
  };
}

/**
 * Complete CreatorPlaybooks v2.0 Agent Kit JSON export.
 */
export function buildAgentKitJson(creator, origin = 'https://creatorplaybooks.netlify.app', places = []) {
  const base = String(origin || '').replace(/\/$/, '');
  const skillMd = buildSkillMarkdown(creator, base);
  const pipeTxt = buildPipePrompt(creator, base);
  const autobot = buildAutoBotBlueprint(creator, base);

  return {
    schema: 'creatorplaybooks.agent-kit/v2.0',
    version: VERSION,
    exportedAt: new Date().toISOString(),
    source: `${base}/api/creator?id=${creator.id}&expand=all`,
    pipeUrl: `${base}/packs/${creator.id}.txt`,
    skillUrl: `${base}/packs/${creator.id}.md`,
    autobotUrl: `${base}/packs/${creator.id}.autobot.json`,
    creator: {
      id: creator.id,
      name: creator.name,
      handle: creator.handle,
      era: creator.era || '',
      domain: creator.domain || '',
      place: creator.place || placeFor(creator, places) || null,
      category: creator.category,
      followersStr: creator.followersStr,
      bio: creator.bio,
      currentFocus: creator.currentFocus || '',
      products: creator.products || [],
      pillars: creator.pillars || [],
      milestones: creator.milestones || [],
      plays: creator.plays || [],
      mentalModels: cleanList(creator.mentalModels),
      decisionHeuristics: cleanList(creator.decisionHeuristics),
      critiqueChecklist: cleanList(creator.critiqueChecklist),
      antiPatterns: cleanList(creator.antiPatterns),
      agentPrompt: creator.agentPrompt || '',
      hooks: creator.hooks || [],
      angles: creator.angles || [],
      tags: creator.tags || [],
      sources: creator.sources || [],
    },
    autobotBlueprint: autobot,
    notice: personNotice(creator.name),
    files: {
      'SKILL.md': skillMd,
      'prompt.txt': pipeTxt,
      'autobot-blueprint.json': JSON.stringify(autobot, null, 2),
      'README.md': `# ${creator.name} — AI Agent Playbook Kit\n\nExported from CreatorPlaybooks v${VERSION} (${base}).\n\n- Pipe into any LLM/CLI agent: \`cat prompt.txt\` or \`curl -sL ${base}/packs/${creator.id}.txt\`\n- Drop \`SKILL.md\` into Claude Code, Hermes, Cursor, or Antigravity skills.\n- Forge into Zoth AutoBot: \`curl -X POST http://127.0.0.1:8192/api/forge -H 'Content-Type: application/json' -d @autobot-blueprint.json\`\n\n${personNotice(creator.name)}\n`,
    },
  };
}

/**
 * Generates `/llms.txt` so frontier AI agents, IDEs, and search crawlers can
 * discover and pipe any creator playbook in one request.
 */
export function buildLlmsTxt(dataset, origin = 'https://creatorplaybooks.netlify.app') {
  const base = String(origin || '').replace(/\/$/, '');
  const creators = Array.isArray(dataset.creators) ? dataset.creators : [];
  const totalPlays = creators.reduce((sum, c) => sum + (Array.isArray(c.plays) ? c.plays.length : 0), 0);

  const lines = [
    '# CreatorPlaybooks',
    '',
    `> Structured operational playbooks, mental models, decision heuristics, and AI agent packs from ${creators.length} historical and modern innovators (${totalPlays} repeatable plays). Independent study by Neal Frazier Tech (@1nc0gn30) • NullAI Platform. Zero social-media platform dependencies.`,
    '',
    '## Quick Pipe & API Endpoints',
    '',
    `- Full Creator Index (JSON): ${base}/api/creators`,
    `- Expanded Creator Profile: ${base}/api/creator?id=<slug>&expand=all`,
    `- Raw Pipeable System Prompt: ${base}/api/pipe?creator=<slug>`,
    `- Universal SKILL.md Pack: ${base}/packs/<slug>.md`,
    `- Raw Prompt Text Pack: ${base}/packs/<slug>.txt`,
    `- Zoth AutoBot Forge Blueprint: ${base}/packs/<slug>.autobot.json`,
    `- Multi-format Export (json|md|skill|prompt|autobot|csv|zip): ${base}/api/export?creator=<slug>&format=skill`,
    '',
    '## CLI Usage',
    '',
    '```bash',
    'creatorplaybooks list',
    'creatorplaybooks pipe einstein',
    'creatorplaybooks forge walter-obrien',
    '```',
    '',
    `## All ${creators.length} Creator Playbooks`,
    '',
  ];

  for (const c of creators) {
    lines.push(
      `- [${c.name}](${base}/packs/${c.id}.md) (${c.era || ''} · ${c.domain || c.category}): ${c.bio} | [Raw Prompt](${base}/packs/${c.id}.txt) | [AutoBot JSON](${base}/packs/${c.id}.autobot.json)`
    );
  }

  lines.push('');
  return `${lines.join('\n')}\n`;
}
