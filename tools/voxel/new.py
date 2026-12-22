"""Starts a Graphical game's scene, or adds a place to one.

    python tools/voxel/new.py lighthouse kitchen              a room with a window, a door and a few things in it
    python tools/voxel/new.py lighthouse harbour --outdoors   a place under the open sky

It never writes over a file that is already there. No Blender needed for this part."""
import os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
HEAD = '''import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../voxel'))
from kit import *
'''
ROOM = '''"""{Game}: the {room}. Metres, y up, origin in the middle of the floor. The window is in the north wall, at -z.

    python tools/{game}/{room}.py check     counts and warnings, in seconds
    python tools/{game}/{room}.py draft     a first look, a minute or two:  npm run dev, then /voxel.html?place={game}/{room}
    python tools/{game}/{room}.py final     the real light, for committing"""
''' + HEAD + '''s = Scene('{room}', '{game}'); X, Z, H = 2.6, 2.1, 2.7          # half the width, half the depth, the height
R = room(s, (-X, 0, -Z), (X, H, Z), floor='paleOak', wall='plasterWhite')
window(s, R.n, -.6, 1.4, 1.5, sill=.75); curtains(s, R.n, -.6, 1.4, drawn=.12); door(s, R.e, .9)

# ——— what is in it ———
table(s, (-.6, 0, -1.2), 0, 1.4, .7, top='ash'); wooden_chair(s, (-.6, 0, -.55), 180, 'ash'); shade_lamp(s, (-1.1, .75, -1.35), kelvin_=3000); laptop(s, (-.5, .75, -1.25)); mug(s, (.0, .75, -1.1), 30, 'porcelain')
armchair(s, (1.6, 0, -1.2), -35); pendant(s, (.2, H, .3), .8, kind='globe', kelvin_=3000); snake_plant(s, pot(s, (-2.2, 0, -1.7), .17, .3))

# ——— cameras, by the names the game's code uses ———
s.shot('wide', (1.9, 1.6, 1.7), (-.8, .9, -1.3), fov=52, wide=78); s.shot('table', (-.5, 1.35, .2), (-.55, .85, -1.3), fov=42, wide=60)
s.finish()
'''
OPEN = '''"""{Game}: the {room}, under the open sky. Metres, y up. The road runs along x; the houses are at -z.

    python tools/{game}/{room}.py check     counts and warnings, in seconds
    python tools/{game}/{room}.py draft     a first look, a minute or two:  npm run dev, then /voxel.html?place={game}/{room}
    python tools/{game}/{room}.py final     the real light, for committing"""
''' + HEAD + '''s = Scene('{room}', '{game}', kind='open'); Z = 5.0
street(s, -9, 9, 0, road=5.6, walk=2.2); facade(s, (-3.1, .12, -Z), 0, w=6.2, wall='brickPale', seed=1); facade(s, (3.1, .12, -Z), 0, w=6.2, storeys=2, wall='plasterSage', seed=4)
ground(s, (-9, Z), (9, Z + 4), 'grass', y=.1); lawn(s, (-9, Z + .1), (9, Z + 3.9), .1); tree(s, (-3, .1, Z + 1.6), 5.5)
for x in (-5, 4.4): street_lamp(s, (x, .125, -3.3))
park_bench(s, (1.4, .125, 4.5), 180)

# ——— cameras, by the names the game's code uses ———
s.shot('wide', (3.6, 1.65, 4.6), (-1.5, 1.8, -5), fov=52, wide=80); s.shot('bench', (-.6, 1.5, 2.6), (1.5, .6, 4.6), fov=44, wide=64)
s.look(eye=(0, 1.6, 0), box=((-9, 0, -Z), (9, 8, Z + 4))); s.grid((-8, .4, -4.2), (8, 3.2, 7.8), (2.67, 1.4, 2.0)); s.finish()
'''
SCENE = '''// {Game}'s scenes: the places (made by tools/{game}), the cameras in them, and what happens. The window decides when; this decides how it looks.
import type {{ World }} from '../../../world';
import {{ rooftops }} from '../../../voxel/outlook';
import {{ Studio }} from '../../../voxel/studio';
import own from './materials.json';

export const PLACES = ['{room}'];
export const options = (world: World, base: string) => ({{ base, own, outside: rooftops(world, {{ up: {up} }}) }});   // swap rooftops for a view of your own

export async function openScene(world: World, o: {{ base: string; calm: boolean }}) {{
  const studio = await new Studio(world, {{ ...options(world, o.base), places: PLACES, calm: o.calm }}).load();
  return {{
    studio,
    /** The opening. Skipping it (studio.reel.skip) lands on the last camera with everything where it should be. */
    intro: () => studio.reel.play(async () => {{ await studio.drift('wide', '{second}', 6); }}),
    dispose: () => studio.dispose(),
  }};
}}
'''
SHOW = '''// Lets the showroom (/voxel.html) open this game's places.
import type {{ World }} from '../../../world';
import {{ loadPlace }} from '../../../voxel/place';
import {{ options, PLACES }} from './scene';

export const ROOMS = PLACES;
export const show = (world: World, name: string) => loadPlace(world, {{ ...options(world, '/{game}/'), name }});
'''
STAGE = '''// The picture, and the buttons that sit on it. Put this in {Game}View once the file has been opened.
import {{ useRef }} from 'react';
import {{ WorldView }} from '../../world/WorldView';
import {{ Skip }} from '../../voxel/Skip';
import {{ calm, useScreens }} from '../../voxel/useScreens';
import type {{ openScene }} from './scene/scene';

type Screen = 'intro' | 'playing';
export default function {Game}Stage({{ sounds }}: {{ sounds?: () => boolean }}) {{
  const scene = useRef<Awaited<ReturnType<typeof openScene>> | null>(null), {{ shown, show, on }} = useScreens<Screen>('intro');
  return (
    <WorldView label="{Game}: the {room}" sounds={{sounds}} build={{async (world) => {{
      const s = await import('./scene/scene').then((m) => m.openScene(world, {{ base: `${{import.meta.env.BASE_URL}}{game}/`, calm: calm() }})); scene.current = s;
      void s.intro().then(() => {{ if (scene.current === s && on('intro')) show('playing'); }}); return () => {{ scene.current = null; s.dispose(); }};
    }}}}>
      {{shown === 'intro' && <Skip onSkip={{() => scene.current?.studio.reel.skip()}} />}}
    </WorldView>
  );
}}
'''

def write(path, text):
    f = os.path.join(ROOT, path)
    if os.path.exists(f): print(f'  kept   {path}'); return False
    os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w').write(text); print(f'  wrote  {path}'); return True

if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('-')]; outdoors = '--outdoors' in sys.argv
    if len(a) != 2 or not all(re.fullmatch('[a-z][a-z0-9]*', x) for x in a): raise SystemExit(__doc__)
    game, room = a; v = dict(game=game, room=room, Game=game.capitalize(), up=0 if outdoors else 9, second='bench' if outdoors else 'table'); G = f'src/games/{game}'
    write(f'tools/{game}/{room}.py', re.sub(r'\{(game|room|Game)\}', lambda m: v[m.group(1)], OPEN if outdoors else ROOM)); write(f'{G}/scene/materials.json', '{}\n')
    if not write(f'{G}/scene/scene.ts', SCENE.format(**v)):
        p = os.path.join(ROOT, G, 'scene/scene.ts'); t = open(p).read(); m = re.search(r"export const PLACES = \[([^\]]*)\]", t)
        if m and f"'{room}'" not in m.group(1): open(p, 'w').write(t[:m.end() - 1] + f", '{room}'" + t[m.end() - 1:]); print(f'  added  {room} to PLACES in {G}/scene/scene.ts')
    write(f'{G}/scene/show.ts', SHOW.format(**v)); write(f'{G}/{v["Game"]}Stage.tsx', STAGE.format(**v))
    print(f'\nNext: python tools/{game}/{room}.py draft, then npm run dev and open /voxel.html?place={game}/{room}\nThe rest of adding a game is in docs/building-games.md.')
