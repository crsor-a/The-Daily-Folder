// Drops each of today's game files into Tasks (once per day, alongside the day's plain task files).
import { useFS, GAME_FILE_TYPES, GAME_IDS } from '../core/fs';
import type { DayContent } from '../core/day';
import { ticketContent } from './tickets';
import { validateSorts } from './sorts/data';
import { validateChesser } from './chesser/data';
import { validateAutocomplete } from './autocomplete/data';
import { validatePretenses } from './pretenses/data';
import { validateCrawford } from './crawford/data';
import { validateGavel } from './gavel/check';
import { validateFlyby } from './flyby/check';

export const VALIDATE: Record<string, (p: unknown) => string[]> = { sorts: validateSorts, chesser: validateChesser, autocomplete: validateAutocomplete, pretenses: validatePretenses, crawford: validateCrawford, gavel: validateGavel, flyby: validateFlyby };

export function seedGameFiles(content: DayContent, day: string) {
  const games = content.games ?? {};
  for (const id of GAME_IDS) {
    const data = (games as Record<string, unknown>)[id];
    if (!data) continue;
    const problems = VALIDATE[id]?.(data) ?? [];
    if (problems.length) { console.warn(`[games] ${id} skipped for ${day}:`, problems); continue; }
    const t = GAME_FILE_TYPES[id];
    useFS.getState().createFile('tasks', `${t.name}.${t.ext}`, ticketContent(id, day));
  }
}
