"""Showroom: small things on two long counters, and plants behind them. Each has a label with the function that makes it."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); from kit import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "baked"); s = Scene("small", out=OUT); X, Z, H = 4.6, 3.0, 2.9; L = s.extra["labels"] = []
R = room(s, (-X, 0, -Z), (X, H, Z), floor="concrete", wall="plasterWarm", ceiling="plasterWhite", light=.06, skirting=None); T = .9
for z in (-.35, 1.0): v = s.vol((-3.6, 0, -.3), (3.6, T, .3), .01, at=(0, 0, z), light=.04); v.box((-3.6, 0, -.3), (3.6, T - .03, .3), "plasterWhite"); v.box((-3.6, T - .03, -.3), (3.6, T, .3), across("ash"))
def put(name, x, z, f, up=.3): f((x, T, z)); L.append([name, [x, T + up, z]])
# ——— the front counter: china, glass and drinks ———
put("plate", -3.3, 1.0, lambda p: plate(s, p), .1); put("bowl", -2.95, 1.0, lambda p: bowl(s, p, mat="porcelain"), .15); put("wide_bowl, fruit", -2.55, 1.0, lambda p: (wide_bowl(s, p), fruit(s, (p[0], p[1] + .015, p[2]))), .24); put("mug", -2.15, 1.0, lambda p: mug(s, p, 30, "porcelain"), .17); put("teapot", -1.8, 1.0, lambda p: teapot(s, p, 20, "smoothWhite"), .24); put("jug", -1.45, 1.0, lambda p: jug(s, p, 0, "porcelain"), .27)
for i, k in enumerate(("wine", "tumbler", "coupe", "jar")): put(f"glass '{k}'", -1.1 + i * .3, 1.0, lambda p: glass(s, p, k), .27)
for i, k in enumerate(("wine", "beer", "milk", "spirit")): put(f"bottle '{k}'", .16 + i * .28, 1.0, lambda p: bottle(s, p, 0, k, dict(wine="greenGlass", beer="amberGlass").get(k, "glass")), .37)
place_setting(s, (1.75, T, 1.05)); L.append(["place_setting", [1.75, T + .3, 1.05]]); put("candle", 2.3, 1.0, lambda p: candle(s, p, "candle", .06), .2); put("papers", 2.75, 1.05, lambda p: papers(s, p), .1); put("vase, flowers", 3.25, 1.0, lambda p: flowers(s, vase(s, p, .22, "porcelain", "round"), 9, .28), .6)
# ——— the back counter: books, boxes, pots ———
put("books", -3.2, -.35, lambda p: books(s, p, 0, 12, 3), .36); put("books(lying=True)", -2.65, -.35, lambda p: books(s, p, 15, 5, 5, True), .27); put("box", -2.1, -.4, lambda p: box(s, p, 12, (.34, .24, .24)), .33); put("crate", -1.45, -.35, lambda p: crate(s, p, -6), .4)
for i, k in enumerate(("tall", "round", "bottle")): put(f"vase '{k}'", -.8 + i * .32, -.35, lambda p: vase(s, p, .26, ("ceramic", "stoneware", "porcelain")[i], k), .36)
put("fern", .35, -.35, lambda p: fern(s, pot(s, p, .11, .15)), .55); put("trailing", .95, -.2, lambda p: trailing(s, pot(s, p, .09, .13, "porcelain"), ln=.24), .35); put("shade_lamp", 1.55, -.35, lambda p: shade_lamp(s, p), .6); put("cut_stems", 2.1, -.35, lambda p: cut_stems(s, vase(s, p, .24, "stoneware", "tall"), [((.2, 1, .1), .5), ((-.25, 1, 0), .42), ((.05, 1, -.2), .55)]), .8); put("laptop", 2.75, -.35, lambda p: laptop(s, p), .35)
# ——— standing on the floor ———
def tall(name, x, f, up): f(pot(s, (x, 0, -2.3), .19, .34)); L.append([name, [x, up, -2.2]])
tall("olive_tree", -3.4, lambda p: olive_tree(s, p, 1.7), 2.3); tall("palm", -1.9, lambda p: palm(s, p), 2.1); tall("snake_plant", -.7, lambda p: snake_plant(s, p, h=.75), 1.25); barrel(s, (.5, 0, -2.3)); L.append(["barrel", [.5, 1.0, -2.2]]); stool(s, (1.4, 0, -2.3)); L.append(["stool", [1.4, .85, -2.2]]); clock(s, R.n, 2.4, 1.9, .2); L.append(["clock", [2.4, 2.25, -Z + .1]]); picture_frame(s, R.n, 3.4, 1.75); L.append(["picture_frame", [3.4, 2.25, -Z + .1]])
for x in (-3, 0, 3):
    for z in (-1.6, 1.4): s.lamp("base", "area", (x, H - .03, z), (0, -1, 0), (1.7, 1.2), 1300, 3600)
s.shot("all", (0, 1.95, 2.5), (0, .9, -.6), fov=64, wide=104); s.shot("china", (-2.45, 1.4, 2.0), (-2.45, .98, 1.0), fov=40, wide=64); s.shot("glass", (-.2, 1.35, 1.95), (-.2, 1.02, 1.0), fov=40, wide=64); s.shot("table", (2.4, 1.45, 2.0), (2.4, 1.0, 1.0), fov=44, wide=68); s.shot("books", (-2.2, 1.55, .75), (-2.2, 1.05, -.35), fov=46, wide=72); s.shot("pots", (.4, 1.5, .85), (.4, 1.1, -.35), fov=48, wide=76); s.shot("plants", (-1.6, 1.5, .5), (-1.6, 1.15, -2.3), fov=52, wide=78); s.shot("wall", (1.9, 1.55, .3), (1.9, 1.1, -2.6), fov=52, wide=78)
s.finish()
