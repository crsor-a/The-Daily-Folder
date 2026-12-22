# Where people go

This folder is empty on purpose. **Crawford is finished except for people,** and how they look is the owner's decision.

Everyone is already in the game: guests, waiters, other diners, people in the elevators. They walk, stop, look at you, sit down and smile. They just have no body, so nothing is drawn.

## Plugging them in

Add one file here, `people/index.ts`, with this:

```ts
import type { MakeBody } from '../scene/cast';
export const makeBody: MakeBody = async (who, world) => ({
  object,                       // a THREE.Object3D standing at the origin, feet at y = 0, facing +z
  update(pose, light, dt) {},   // every frame: move the body to match
  dispose() {},
});
```

The game finds the file by itself. Nothing else has to change, and Crawford then also appears in the released build (`src/games/release.ts`).

| You get | What it is |
|---|---|
| `who` | `{ id, role, guest? }`. `role` is `guest`, `waiter` or `extra`. `guest` is their entry in the day file, with `look` and `manner` for clothes and bearing |
| `pose.gait` | `stand`, `walk` or `sit` (seat height 0.46 m) |
| `pose.stride` | How far through a pair of steps they are, 0–1. It follows the real distance walked, so feet don't slide |
| `pose.speed` | Metres per second right now |
| `pose.gaze` | The point they are looking at, or nothing |
| `pose.talk`, `pose.smile` | 0–1 |
| `light` | Light arriving from six sides (−x, +x, −y, +y, −z, +z) where they stand, straight from the baked room |

The body's position and direction are set for you. Soft shadows under feet and footsteps switch on by themselves once a body exists.
