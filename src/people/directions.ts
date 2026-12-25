// The words for directing people: day files and scripts use them, so adding one is safe and removing one isn't.
// On their own here so that checking a day file never loads a body. What each one does is in acting.ts.

/** Feelings that arrive, show in the face, shoulders and breath, and pass. Different from a resting face (mood.ts), which is for life. */
export const FEELINGS = ['calm', 'angry', 'grief', 'fear', 'contempt', 'shock', 'relief', 'pleading', 'smug', 'weary', 'amused', 'tense', 'triumph', 'shame'] as const;
export type Feeling = (typeof FEELINGS)[number];

/** Things done once, then over. Each has its own natural length. */
export const GESTURES = ['nod', 'shake', 'shrug', 'point', 'open-hands', 'hand-to-chest', 'look-down', 'look-away', 'lean-in', 'cover-face', 'wipe-eyes', 'slam', 'fold-arms', 'adjust-tie', 'oath', 'check-watch', 'cough', 'sigh', 'hand-over', 'count-off', 'dismiss', 'raise-finger', 'cast', 'reel in', 'look up', 'glance', 'lift the catch', 'stow'] as const;
export type Gesture = (typeof GESTURES)[number];

/** Things that go on until told to stop. */
export const DOINGS = ['applaud', 'cheer', 'slump', 'head-in-hands', 'whisper', 'write', 'film', 'lean-on', 'comfort', 'embrace'] as const;
export type Doing = (typeof DOINGS)[number];

/** Things that can be held, and set down. */
export const THINGS = ['folder', 'papers', 'notebook', 'microphone', 'camera', 'phone', 'coffee', 'briefcase', 'recorder', 'tissue', 'rods', 'tackle box', 'cool box', 'lantern', 'bucket'] as const;
export type Thing = (typeof THINGS)[number];
