// The Daily Folder Character Engine. Everything a Graphical game needs to put people in a scene:
//
//   const everyone = party([{ id: 'ines', words: 'woman, late 60s, tall, silver bob, huge emerald fur, walks slowly' }, { id: 'otto' }]);
//   const makeBody: MakeBody<Who> = (who, _world, place) => embody(everyone[who.n], place);      // then hand it to a Cast (src/voxel/walkers.ts)
//
// Words are optional: whatever isn't said is decided by the stylist, and the same words always make the same person. See docs/character-engine.md.
export { embody, Actor } from './actor';
export { alike, ALIKE, mark, party, seated, style, type Mark } from './stylist';
export { read, sift, Unknown, vocabulary } from './words';
export { commission, openStudio } from './studio';
export type { Person } from './sculpt';
export { Crowd, type Mood as CrowdMood, type Side, type Spot } from './crowd';
export { Laid, type Kit } from './held';
export { bodily } from './angler';
export { getIn, getOut, ride, type Ride, type Seat } from './car';
export { wield, Wielding } from './wielding';
export { DOINGS, FEELINGS, GESTURES, THINGS, momentOf, naturally, type Doing, type Feeling, type Gesture, type Thing } from './acting';
// Your own hands, a rod and a fish (docs/character-engine.md, "Your own hands")
export { FirstPerson } from './firstperson';
export { Rod, rodLook, type Angler, type RodKind, type RodLook, type Water } from './rod';
export { Fish, fishLook, type FishKind } from './fish';
