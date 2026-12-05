import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import type {
  FullAnswer, FullSolver, FullView, Item, OptionsAnswer, OptionsSolver, OptionsView,
} from './types.js';

/** Strip everything a solver must not see. */
export const toFullView = (it: Item): FullView => ({ id: it.id, stem: it.stem, options: it.options });
export const toOptionsView = (it: Item): OptionsView => ({ id: it.id, options: it.options });

// ── Replay: answers recorded earlier, so the demo runs offline with no key ──

export interface Recordings {
  recordedAt: string;
  method: string;
  full: { name: string; model: string; answers: FullAnswer[] }[];
  optionsOnly: { name: string; model: string; answers: OptionsAnswer[] }[];
}

function lookup<T extends { id: string }>(name: string, answers: T[], id: string): T {
  const hit = answers.find((a) => a.id === id);
  if (!hit) throw new Error(`${name}: no recorded answer for ${id}`);
  return hit;
}

export function replayFullSolver(name: string, answers: FullAnswer[]): FullSolver {
  return { name, solve: async (v) => lookup(name, answers, v.id) };
}

export function replayOptionsSolver(name: string, answers: OptionsAnswer[]): OptionsSolver {
  return { name, solve: async (v) => lookup(name, answers, v.id) };
}

// ── Live: Claude API with structured output ──

const FullSchema = z.object({
  choice: z.number().int(),
  acceptable: z.array(z.number().int()),
  note: z.string(),
});

const OptionsSchema = z.object({
  choice: z.number().int(),
  note: z.string(),
});

const numbered = (opts: string[]) => opts.map((o, i) => `${i}. ${o}`).join('\n');

const FULL_PROMPT =
  'You are taking a language test. Choose the single best option (0-based index). ' +
  'Then list every option that is fully acceptable in the standard language; ' +
  'if more than one is acceptable, include all of them. Keep the note under 12 words.';

const OPTIONS_PROMPT =
  'The question has been hidden. You see only the answer options of a multiple-choice item. ' +
  'Guess which option is the correct answer (0-based index) from the options alone. Always pick one.';

export interface LiveConfig {
  model?: string;
  effort?: 'low' | 'medium' | 'high';
  client?: Anthropic;
}

async function ask<T extends z.ZodType>(
  cfg: LiveConfig, system: string, user: string, schema: T,
): Promise<z.infer<T>> {
  const client = cfg.client ?? new Anthropic();
  const res = await client.messages.parse({
    model: cfg.model ?? 'claude-opus-5-5',
    max_tokens: 4000,
    system,
    output_config: { effort: cfg.effort ?? 'medium', format: zodOutputFormat(schema) },
    messages: [{ role: 'user', content: user }],
  });
  if (res.stop_reason === 'refusal') throw new Error('model declined the item');
  if (res.parsed_output == null) throw new Error(`unparseable answer (stop_reason=${res.stop_reason})`);
  return res.parsed_output;
}

export function liveFullSolver(name: string, cfg: LiveConfig = {}): FullSolver {
  return {
    name,
    async solve(v) {
      const out = await ask(cfg, FULL_PROMPT, `${v.stem}\n\n${numbered(v.options)}`, FullSchema);
      const acceptable = [...new Set([out.choice, ...out.acceptable])].sort();
      return { id: v.id, choice: out.choice, acceptable, multipleCorrect: acceptable.length > 1, note: out.note };
    },
  };
}

export function liveOptionsSolver(name: string, cfg: LiveConfig = {}): OptionsSolver {
  return {
    name,
    async solve(v) {
      const out = await ask(cfg, OPTIONS_PROMPT, numbered(v.options), OptionsSchema);
      return { id: v.id, choice: out.choice, note: out.note };
    },
  };
}
