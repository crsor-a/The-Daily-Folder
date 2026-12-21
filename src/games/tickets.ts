// Game files ("tickets"). A ticket is a small binary-looking file that names its game and day.
// Text editors show it as gibberish, like opening a program's own file format in a 2002 text editor.
import { GAME_FILE_TYPES, GAME_IDS, extOf, type FsNode, type GameId } from '../core/fs';
import type { Ticket } from './types';

/** Small seeded random generator, so everyone's files for a day are identical. */
export function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NOISE = 'ÿØàÞ¶®§Ç…‰ƒ†‡¤¥¦¨©ª«¬¯°±²³´µ·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝßáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþ';
/** The game and day are stored as hex written in sixteen look-alike symbols, so the file reads as noise. */
const HEX = 'ÞÐßþðæÆøåÅ¤§¶µ¿±';
const encode = (s: string) => Array.from(s, (c) => HEX[c.charCodeAt(0) >> 4] + HEX[c.charCodeAt(0) & 15]).join('');
const decode = (s: string) => s.match(/../g)!.map((p) => String.fromCharCode(HEX.indexOf(p[0]) * 16 + HEX.indexOf(p[1]))).join('');
const MARK = new RegExp(`\u0001([${HEX}]+)\u0002`);
const PAYLOAD = /^DFX1\|([a-z]+)\|(\d{4}-\d{2}-\d{2})$/;

export function ticketContent(game: GameId, day: string): string {
  const rnd = seeded(`${game}:${day}:ticket`);
  const noise = (n: number) => Array.from({ length: n }, () => NOISE[Math.floor(rnd() * NOISE.length)]).join('');
  const lines: string[] = [];
  for (let i = 0; i < 14; i++) lines.push(noise(28 + Math.floor(rnd() * 30)));
  return `${GAME_FILE_TYPES[game].ext.toUpperCase()}${noise(3)}\u0001${encode(`DFX1|${game}|${day}`)}\u0002${noise(10)}\n${lines.join('\n')}\n`;
}

export function parseTicket(content: string | undefined): Ticket | null {
  const m = content ? MARK.exec(content) : null;
  const p = m && m[1].length % 2 === 0 ? PAYLOAD.exec(decode(m[1])) : null;
  if (!p || !GAME_IDS.includes(p[1] as GameId)) return null;
  return { game: p[1] as GameId, day: p[2] };
}

/** The ticket a file carries, if it's a game's own file type with a readable mark. */
export function ticketOf(n: FsNode | undefined): Ticket | null {
  if (!n || n.kind !== 'file') return null;
  const t = parseTicket(n.content);
  if (!t || GAME_FILE_TYPES[t.game].ext !== extOf(n.name)) return null;
  return t;
}

// ---------- saved results ----------
// A game with a Save step writes its result into its own file, encoded the same way as the mark.
// Saving never makes a new file: the result rides along inside the game file.
const SAVE = new RegExp(`\u0003([${HEX}]+)\u0004`);
const utf8 = (s: string) => Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join('');
const fromUtf8 = (s: string) => new TextDecoder().decode(Uint8Array.from(s, (c) => c.charCodeAt(0)));

export function withSaveData(content: string, data: unknown): string {
  const clean = content.replace(SAVE, '');
  const block = `\u0003${encode(utf8(JSON.stringify(data)))}\u0004`;
  const i = clean.indexOf('\n');
  return i < 0 ? clean + block : clean.slice(0, i) + block + clean.slice(i);
}
export function readSaveData<T>(content: string | undefined): T | null {
  const m = content ? SAVE.exec(content) : null;
  if (!m || m[1].length % 2) return null;
  try { return JSON.parse(fromUtf8(decode(m[1]))) as T; } catch { return null; }
}
