// Sorts puzzle data, as it appears in a day file under `games.sorts`.
// Four hidden groups of four. Group names are never shown to the player before submitting.

export interface SortsGroup { name: string; items: string[] }
export interface SortsPuzzle { groups: SortsGroup[] }

export const GROUPS = 4;
export const PER_GROUP = 4;
export const SLIPS = GROUPS * PER_GROUP;

/** Problems with a puzzle, as plain sentences (empty when it's fine). */
export function validateSorts(p: unknown): string[] {
  const out: string[] = [];
  const q = p as SortsPuzzle;
  if (!q || !Array.isArray(q.groups)) return ['Sorts needs a "groups" list.'];
  if (q.groups.length !== GROUPS) out.push(`Sorts needs exactly ${GROUPS} groups (found ${q.groups.length}).`);
  const seen = new Set<string>();
  q.groups.forEach((g, i) => {
    if (!g || typeof g.name !== 'string' || !g.name.trim()) out.push(`Group ${i + 1} needs a name.`);
    if (!Array.isArray(g?.items) || g.items.length !== PER_GROUP) { out.push(`Group ${i + 1} needs exactly ${PER_GROUP} items.`); return; }
    for (const it of g.items) {
      if (typeof it !== 'string' || !it.trim()) { out.push(`Group ${i + 1} has an empty item.`); continue; }
      const k = it.trim().toLowerCase();
      if (seen.has(k)) out.push(`“${it}” appears more than once.`);
      seen.add(k);
    }
  });
  return out;
}
