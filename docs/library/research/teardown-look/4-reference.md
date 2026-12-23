# The Crawford: reference pack (skyline, room, light, materials)

Research stopped early on request. Every value carries a tag:

- **[S]** sourced, but read only as a **search-engine extract** of the linked page. No web page was opened directly: this session's network allows only `upload.wikimedia.org`, so Wikipedia, Commons, Dimensions.com, Flickr and others were blocked. Re-check any [S] figure that becomes critical.
- **[P]** measured from a photo I downloaded and viewed.
- **[C]** computed from coordinates. The coordinates themselves are from general knowledge, checked against two photos (below).
- **[K]** general knowledge, not looked up.
- **[E]** my estimate or design suggestion.

**Biggest gap: no steakhouse, panelled room or reception photograph was viewed.** Wikimedia rate-limited downloads (HTTP 429) and only seven images arrived: five of the city and two of tables or glasses. Linen, plate, gilt and cutlery were measured from one table photo in **cool daylight, not warm light**. All other interior colours and every roughness value in section 4 are [E].

## Images viewed

| Local file (in `/tmp/claude-0/s/343231997481/scratchpad/research/img-ref/`) | Page | Licence |
|---|---|---|
| `weehawken2011.jpg`: full night, 5 July 2011, Dmitry Avdeev | https://commons.wikimedia.org/wiki/File:Manhattan_from_Weehawken,_NJ.jpg | CC BY-SA 3.0 [S] |
| `weehawken2021hdr.jpg`: dusk, 6 Sept 2021, King of Hearts | https://commons.wikimedia.org/wiki/File:Midtown_Manhattan_from_Weehawken_September_2021_HDR_panorama.jpg | CC BY-SA 4.0 [S] |
| `lower2014.jpg`: **daytime**, Lower Manhattan from Exchange Place, Nov 2014 | https://commons.wikimedia.org/wiki/File:Lower_Manhattan_from_Jersey_City_November_2014_panorama_1.jpg | not checked |
| `glasses.jpg`: two wine glasses against dusk, Simon_sees | https://commons.wikimedia.org/wiki/File:Glasses_(7188351969).jpg | CC BY 2.0 [S] |
| `elegant.jpg`: dressed table in a dark, picture-hung room, window light | https://commons.wikimedia.org/wiki/File:Elegant_dinner_table_(Unsplash).jpg | not checked |
| `night2014.jpg`: Lower Manhattan at night over the Hudson, taken from the Manhattan side | https://commons.wikimedia.org/wiki/File:Hudson_River_Night_Landscape_(14852762066).jpg | not checked |
| `mnight.jpg`: high view south over Midtown at night (heavy teal/orange colour grade, so not used for colour) | https://commons.wikimedia.org/wiki/File:Manhattan_Skyline_night.jpg | not checked |

Use these to look at only. Do not ship or trace them.

---

# 1. The view

## 1.1 Which vantage

**Recommendation [C/E]: a fictional tower on the Weehawken/Hoboken line (Lincoln Harbor, about 40.757 N, 74.0235 W), eye height 200 m above the river, main glass facing east-south-east.** The real area has nothing that tall; the tower itself is artistic licence.

| Vantage | Midtown | Downtown | Bridges | Verdict |
|---|---|---|---|---|
| Weehawken bluff | Broadside, 80-142° azimuth, 2-4 km | One WTC 6.1 km, small | GWB 10.6 km | Best pure Midtown, the classic photo view |
| **Lincoln Harbor** | **Broadside, 58-120°, 1.7-4.4 km** | **One WTC 5.0 km at 170°, still 3.9° above eye level** | **GWB 12 km at 27-32°** | **Best all-in-one view** |
| Hoboken Terminal | Oblique, 38-81°, overlapping | One WTC 2.9 km, strong | GWB 14 km | Balanced, but Midtown bunches up |
| Exchange Place, Jersey City | Compressed into 30-55°, 5-7 km | Broadside, One WTC 1.8 km | GWB 16 km | Best pure Downtown |

From Lincoln Harbor the whole story spans about 165° (GWB at 27° to the Statue at 193°). One flat window wall cannot show that comfortably. A **corner of glass** can: long wall facing about 100° (Midtown), short wall facing about 170° (Downtown and harbour).

**Coordinate check:** I fitted camera position to building positions in both photos. Residual error was 0.22° RMS (2011, 9 buildings) and 0.32° (2021, 14 buildings). The 2021 fit landed roughly 90 m from the camera location Commons lists. Bearings below are good to about half a degree.

## 1.2 Key buildings, left to right from Lincoln Harbor

Az = compass bearing, dist and elev = from the 200 m eye [C]. Elev is the angle of the top above or below eye level. Widths: [P] = measured in photos (apparent face from Weehawken); others [E]. Heights: [S] where marked, otherwise [K]. Lighting: [P] where seen in a photo, otherwise [K].

| # | Building | Az° | Dist km | Height m | Width m | Elev° | Silhouette | Night light |
|---|---|---|---|---|---|---|---|---|
| 1 | VIA 57 West | 58 | 3.0 | 142 | ~90 [E] | -1.1 | Lopsided pyramid, sail-like slope | Warm scattered windows [P] |
| 2 | Deutsche Bank Center (twin) | 70 | 3.7 | 229 | 50 each [P] | +0.5 | Two equal slabs with a gap | White lit lantern bands on top [P] |
| 3 | Central Park Tower | 74 | 3.7 | 472 [S] | 37 [P] | +4.2 | Tallest slim shaft, flat top | Sparse lit bands, dark top [P] |
| 4 | One57 | 76 | 3.9 | 306 | 43 [P] | +1.6 | Curved, waterfall-like crown | Blue-grey glass, sparse [P] |
| 5 | 111 West 57th | 77 | 4.0 | 435 | 31 or less [P] | +3.4 | Needle; one side feathers back in steps | Almost dark blade [P] |
| 6 | One Worldwide Plaza | 79 | 3.1 | 237 | 58 [P] | +0.7 | Brick shaft, copper pyramid, glowing tip | Tip `#fffff8`, amber floodlit crown [P] |
| 7 | Silver Towers (twin) | 81 | 2.2 | 199 | ~30 each [P] | 0.0 | Two offset slabs | White gridded crowns, red corner lights [P] |
| 8 | 53 West 53 | 82 | 3.8 | 320 | ~35 [E] | +1.8 | Tapering shard, diagonal bracing | Mostly dark [P] |
| 9 | 432 Park | 83 | 4.4 | 426 | 39 apparent (true ~29) | +2.9 | Perfect square stick, even grid | Lit bands at intervals [P] |
| 10 | 30 Rockefeller Plaza | 87 | 3.7 | 259 | 31 [P] | +0.9 | Thin stepped slab | Floodlit shaft, red rooftop sign (2011) [P] |
| 11 | 270 Park | 92 | 4.1 | 423 [S] | ~60 [E] | +3.2 | Symmetrical stepped tiers | Animated LED crown (forum sources only) [S] |
| 12 | New York Times Bldg | 92 | 2.8 | 319 [S] | 42 [P] | +2.4 | Boxy, screen walls, thin mast | Bright pale-yellow office floors [P] |
| 13 | Bank of America Tower | 93 | 3.3 | 366 spire, 288 roof [S] | 62 [P] | +2.9 | Faceted crystal, off-centre spire | Cool white crown; blue-violet spire `#594592` [P] |
| 14 | The Spiral | 96 | 2.0 | 314 | 67 [P] | +3.2 | Tall box with a planted terrace winding up | Neutral office grid [P] |
| 15 | One Vanderbilt | 97 | 3.8 | 427 [S] | ~60 [E] | +3.4 | Interlocking tapered wedges, spire | Colour-changing crown and spire [S] |
| 16 | 50 Hudson Yards | 98 | 2.0 | 299 [S] | 72 [P] | +2.8 | Broad stacked box | Dense office grid [P] |
| 17 | Chrysler Building | 98 | 4.1 | 319 | 33 [P] | +1.7 | Stacked arches narrowing to a needle | Warm-white triangles in the arches [P] |
| 18 | 35 Hudson Yards | 99 | 1.8 | 305 [S] | 41 [P] | +3.4 | Setback shaft with vertical ribs | Warm residential, dark cap [P] |
| 19 | 30 Hudson Yards | 100 | 1.9 | 387 [S] | 57 [P] | +5.5 | Sliced angled top, triangular deck sticking out | Horizontal lit floors, bright edge at deck [P] |
| 20 | New Yorker Hotel | 101 | 2.6 | 147 | ~60 [E] | -1.2 | Ziggurat with red two-line sign | Red LED letters 6.4 m tall [S], `#b92324` median, white-hot cores [P] |
| 21 | 15 Hudson Yards | 102 | 1.7 | 279 | 48 [P] | +2.7 | Square base melting into four rounded lobes | Warm residential [P] |
| 22 | One Manhattan West | 103 | 2.2 | 303 [S] | ~50 [E] | +2.7 | Plain box, rounded corners | Even office grid |
| 23 | One Penn Plaza | 104 | 2.7 | 229 | 52 [P] | +0.6 | Dark plain slab | Two red blocks on roof (2011) [P] |
| 24 | 10 Hudson Yards | 105 | 2.0 | 268 | 65 [P] | +2.0 | Leaning wedge with a sharp peak | Cool blue glass, warm floors [P] |
| 25 | **Empire State Building** | 107 | 3.3 | 443 tip, 381 roof [S] | 50 shaft [P] | +4.2 | Symmetrical setbacks, stepped crown, mast | Signature white [S]; crown `#dacca5` to `#fffff8`, shaft nearly dark `#2c241c` [P] |
| 26 | MetLife Tower (Madison Sq) | 120 | 3.5 | 213 | 29 [P] | +0.2 | Campanile, pyramid roof, gold lantern | White pyramid, gold tip [P] |
| 27 | Chelsea and Village low-rise | 123-160 | 2-5 | 20-130 | n/a | below | A long dip between two mountains | Dense amber specks |
| 28 | 56 Leonard | 162 | 4.6 | 250 | ~35 [E] | +0.6 | Stacked, shuffled boxes near top | Warm residential |
| 29 | 8 Spruce / Woolworth pair | 164-166 | 5.1-5.4 | 265 / 241 | ~35 [E] | +0.6 | Rippled slab beside gothic green-topped spire | Woolworth crown warm white |
| 30 | 70 Pine | 167 | 5.8 | 290 | ~35 [E] | +0.9 | Slim Art Deco needle | Lit lantern tip |
| 31 | 3 WTC | 169 | 5.2 | 329 | ~55 [E] | +1.4 | Stepped box | Office grid |
| 32 | **One World Trade Center** | 170 | 5.0 | 541 [S] | ~62 [E] | +3.9 | Tapering, twisting facets, tall mast | Blue-white glowing spire over cool white floors, 2014 [P]; red/white/blue LEDs [S] |
| 33 | Goldman Sachs HQ / Brookfield cluster | 171-172 | 4.8 | ~225 | ~60 [E] | +0.3 | Curved slab; stepped towers with pyramid and dome caps [P] | Office grid |

**Order matters less than overlap.** At 90-107° Hudson Yards (2 km) stands in front of Midtown (3-4 km). From this exact spot 30/35 Hudson Yards are within 1-2° of Chrysler and One Vanderbilt, so some are likely hidden. **Artistic licence: slide Chrysler and One Vanderbilt left by 2-4° so each gets clear sky.**

## 1.3 Original silhouettes that evoke, without copying [E]

1. **"The Stepped King"**: symmetrical setbacks, lit only in the top fifth, thin mast. This alone says New York.
2. **"The Arched Needle"**: 4-5 shrinking curved tiers with small lit triangles.
3. **"The Crystal"**: angled roof planes, off-centre coloured spire.
4. **"The Stick"**: 1:14 square shaft, a few lit bands.
5. **"The Feather"**: 1:20 blade stepped on one side only.
6. **"The Ledge"**: tall sliced tower with a triangular balcony.
7. **"The Candle"**: brick shaft, dark pyramid, one glowing point.
8. **"The Twins"**: equal slabs with white crowns.
9. **"The Bell Tower"**: white pyramid with gold tip in the low section.
10. **"The Facet"**: tallest tower, alone at far right, chamfered corners and mast.
11. **A red rooftop sign** with an invented word, such as a made-up hotel name. It is a small object with a huge payoff: its red streak dominates the water in the 2011 photo.

Rhythm to preserve: *low left, needles, dense wall, glass cluster in front, Stepped King, long dip, second peak*.

## 1.4 Windows and fill buildings

Measured at night in the 2011 photo [P]:

| Tower type | Lit pixels | Colour split of lit pixels |
|---|---|---|
| Residential | 11-17% | 53% neutral / 35% warm; or 32% / 59%, plus 5-9% amber |
| Office | 12-15% | 55-71% neutral, 25-41% warm, 2-4% amber, up to 3% cool |

- Window colours: neutral `#787360`, warm `#a1946b`, amber `#dbb96c`; brightest cores `#fff9ce`. Dark facade `#2c2113` (residential), `#373034` (office) [P]. These are camera values at one exposure.
- Pattern: residential is random single windows. Offices are **whole floors or runs on one floor**. Many crowns are lit while the shaft is dark.
- Mix to use [E]: 15% of cells lit; 55% `#ffe2b0`, 30% `#ffd08a`, 10% `#fff4e0`, 5% `#cfe0ff`. Change 1 window every few seconds across the city.
- Fill [E]: three depth layers. Riverfront blocks 15-40 m tall, mid blocks 60-130 m, then towers. Each layer farther back is slightly lighter, warmer and lower in contrast.
- Scale fact [C]: at 1920 px across a 75° view, one pixel covers about 1.4 m at 2 km. A 3.5-4 m floor is 2-3 px. **City voxels of 3-5 m at true scale are enough**; anything finer shimmers.
- Red aviation lights: L-864 beacons flash at 30 per minute, L-810 are steady [S]. In the photo, red points sit at roof corners and mast tips [P].
  https://www.faa.gov/documentLibrary/media/Advisory_Circular/Advisory_Circular_70_7460_1M.pdf

## 1.5 Sky and river

- **Sky is not black** [P]: `#231e1f` at top, `#2a2220` near the skyline, in a light-polluted overcast-looking night. Dusk is deep blue. Suggested blend for beauty [E]: `#0d1220` overhead to `#33282a` at the horizon.
- **Hudson width:** averages about 0.6 mile, roughly 970 m, over the 5 miles above the Battery [S] (NOAA Coast Pilot, https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp2/CPB2_C12_WEB.pdf). Plan for 1.0-1.3 km here [E].
- **Reflections** [P]: long vertical streaks below each bright source, soft-edged, broken by horizontal ripples. Unlit water `#201b14`; under amber lamps `#563314` to `#f6af3f`; under the red sign `#88221e`. Reflections are more saturated and darker than their sources. Only bright signs, crowns and shore lamps register; ordinary windows blur into a faint sheen.
- **Shoreline** is the brightest, warmest strip: sodium-orange lamps `#b5671f` with `#feeda3` cores, white pier lights, green-lit trees `#485222`, glowing glass ferry terminal [P]. Modern LED lamps would be whiter; keep the amber because it looks better [E].
- In the 2014 photo each streak keeps the colour of its light: cool cyan-white under One WTC, orange under one street lamp, blue-white under the next [P]. Alternating warm and cool streaks is the look to copy.
- From 200 m up, streaks foreshorten: water fills about 5-25° below the horizon and streaks will look shorter than in these near-water-level photos [E].

## 1.6 Boats

| Craft | Size | Lights |
|---|---|---|
| Commuter ferry | 33.2 x 9.4 m, 22 knots [S, https://www.bairdmaritime.com/?p=194488] | Continuous warm-white cabin band, plus navigation lights |
| Dinner cruise boat | ~45-60 m [E] | String lights, warm decks, slow coloured glow |
| Tug and barge | ~25 m + 60-90 m [E] | Stacked white masthead lights; barge nearly dark |
| Sailboat or yacht | 10-20 m [E] | Few points |

- Navigation lights: white masthead forward, **red port, green starboard**, white stern; second, higher masthead light required at 50 m and over [S/K]. https://www.navcen.uscg.gov/sites/default/files/pdf/navRules/Rules20-31.pdf
- A boat heading south, seen from New Jersey, shows its **starboard (green)** side; heading north shows **red** [K, geometry].
- 22 knots is 11.3 m/s: a 1.1 km crossing takes about 100 s [C]. Port Imperial runs every 10-20 min [S]. Two or three moving boats is enough.

## 1.7 Bridges: what is truly visible

| Bridge | From Lincoln Harbor | Status |
|---|---|---|
| George Washington | 27-32°, 12 km, towers 184 m (604 ft), span 1,067 m (3,500 ft) [S] | **Plausible from 200 m, close to the NJ shoreline.** About 5° wide, towers under 1° tall. Line of sight not confirmed by photo. Lit until 10 p.m. on the towers, with 156 cable lights [S] |
| Williamsburg | 138°, 6.5 km | Tower tops may show over low-rise blocks. Unconfirmed |
| Manhattan / Brooklyn | 153-158°, about 6.1 km | Mostly or wholly hidden behind downtown |
| Queensboro | 90°, 5.8 km | Hidden behind Midtown |
| Verrazzano | 186°, 16.8 km | Likely blocked by Hoboken and Jersey City towers |

**Artistic licence:** enlarge the GWB-like bridge about 2x and pull it right to around 40° so it closes the left end of the panorama, with a lit cable catenary reflected in the river. Do not show the Brooklyn Bridge; people who know the city will notice.

## 1.8 Foreground and air

- New Jersey foreground, looking down [E]: dark pier fingers, ferry landing, marina masts, light-rail line, flat roofs with vents, a few street lamps. Keep it dim so the river edge reads.
- Aircraft: Hudson corridor traffic must transit at 1,000 ft (305 m) or above, local flights below that; maximum 140 knots; lights on [S, https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-93/subpart-W]. A helicopter therefore passes **at or slightly above window level**. Use one at a time: red left, green right, white tail, flashing red beacon, white strobes.
- Airliners: slow bright landing lights in a line, far left or right [E].

---

# 2. The room

## 2.1 Dimensions

Metric figures from [S] are converted from inches.

| Item | Size cm | Tag |
|---|---|---|
| Table for ten, length | 274-305 usual; **use 340-360** for luxury spacing | S / E |
| Table width | 107 typical oval; **use 130 at centre, 100 at ends** (boat shape) | S / E |
| Table height | 76 | S |
| Edge per diner | 61 minimum; 71-76 fine dining | S |
| Clearance behind chairs | 61-91 for armchairs; **use 120+** | S / E |
| Chair | seat height 43-48 [S]; armchair 60 W x 62 D x 88 H, arm 66 [E] | S / E |
| Reception desk | guest counter 107 high; work surface 71-76 high, 61-76 deep; counter ledge ~36 deep | S |
| Reception desk length | 200-240 | E |
| Lift doors | 107-122 wide, 213 high standard; **use 110 x 240** | S / E |
| Private room double doors | 2 leaves, each 90 x 240-270, 5 thick | E |
| Ceiling | 330-360 in dining room, 270-300 in lobby (compress, then release) | E |
| Panelling: dado top | 71-81 at 9-10 ft ceilings (sources disagree, some say 91+) | S |
| Picture rail | 220-240 up, 5 tall, 3 deep | E |
| Stiles and rails | 9-12 wide, panel recess 1-2 | E |
| Skirting | 18-25 tall | E |
| Fireplace | opening 91 W x 89 H x 41 D; mantel shelf 137 up; surround 130-160 W | S |
| Sideboard | 122-183 L x 76-91 H x 41-51 D; **use 220 L** | S / E |
| Wine bottle | 30 H x 7.5 diameter | S |
| Wine wall | 35-60 deep, bottles 10-11 apart, bays 90-100 wide | E |
| Chandelier underside | 76-91 above table; 102-107 with 10 ft ceilings | S |
| Window bay | 150 W, full height, mullion 6 W x 15 D, sill 10-15 | E |

Private dining room size [E]: about 9 x 6 m for one table of ten, with sideboard and fireplace.

Sources: tables https://www.countrysideamishfurniture.com/blog/entry/round-and-oval-dining-tables-sized-for-10 · chairs https://grandrapidschair.com/inspiration/blog/things-designers-know-restaurant-chair-height-table-and-chair-distance-more/ · desk https://www.officefurniture2go.com/guides/reception-desks-qa-top10.html and https://architekwiki.squarespace.com/wiki/reception-counters · lifts https://itemfits.com/reference/elevator-door-dimensions · dado https://www.jlconline.com/how-to/interiors/correct-height-for-chair-rail-and-wainscot_o · mantel https://www.hunker.com/12572806/what-is-the-average-mantle-height/ and https://www.pickhvac.com/fireplace/dimensions/ · sideboard https://designingidea.com/sideboard-dimensions · bottle https://www.dimensions.com/element/wine-bottle-750-ml-standard · chandelier https://www.wayfair.com/ideas-and-advice/chandelier-size-and-placement-guide-S4912.html

## 2.2 Steak place setting

- One cover: at least 61 wide x 53 deep; plate, cutlery and napkin start 2.5 cm from the table edge [S, https://www.dimensions.com/element/formal-table-setting and https://extension.umd.edu/agnr.umd.edu/sites/extension.umd.edu/files/2021-09/meal%20appeal%20setting%20the%20table.pdf].
- Bordeaux glass: 27 H x 10.6 widest [S, https://www.riedel.com/en/shop/sommeliers/bordeaux-grand-cru-440000000]. In the viewed photo, bowl height is about 1.4x bowl width, the rim about 0.77x the widest point, and the stem only ~0.1x bowl width [P].
- Sizes not looked up [E]: charger 31-33; dinner plate 27-28; side plate 16; steak knife 23-25; fork 20; water glass 20 H x 8; napkin 50 square, folded about 11 x 22; steak 14-18 long x 4-5 thick; bone-in chop up to 30; salt dish 5; candle glass 7 x 8; pepper mill 22.
- Layout: forks left, steak knife and spoon right with blade facing the plate, side plate upper left, water glass above the knife, wine glass up and right of it [S/K].
- Steak extras [K]: carving board, sauce boat, bone marrow, decanter on a coaster, folded menu card, small brass table number.

## 2.3 Reception desk objects [E]

Leather blotter; thick reservation book with ribbon; fountain pen on a tray; low brass lamp with shade; small brass bell; key or coat-check tokens on hooks; stack of cream envelopes; wax seal; matchbooks in a dish; one low flower arrangement; slim hidden screen. Avoid clutter: 5-7 objects, wide spaces.

## 2.4 Materials [E]

Walnut or rosewood veneer (book-matched, satin lacquer); dark marble with sparse white or gold veins; honed pale stone for contrast; aged, unlacquered brass; oxblood, tobacco or bottle-green leather; deep patterned carpet; heavy cream linen; smoked mirror; plaster ceiling. Rule: **three hero materials per view**, everything else quiet.

---

# 3. Lighting

## 3.1 Levels and colour

- Fine dining is typically **2400-2700K**, with 2200-3000K the wider warm range [S, https://pos.toasttab.com/th-us/blog/on-the-line/restaurant-lighting-design].
- A lighting designer's survey found **75% of restaurants measured under 1.3 foot-candles (about 14 lux) at the plate** [S, https://www.focuslighting.com/s/The-Secret-Recipe-For-Restaurant-Lighting.pdf]. A trade guide instead recommends 100-150 lux [S, https://www.blockrenovation.com/guides/commercial-restaurant-lighting-vendors-design-tips]. The measured figure better fits the mood. No IES figure was found.

| Zone | Lux target [E] | Colour [E] |
|---|---|---|
| Table centre pool | 40-60 | 2700K `#ffc58f`-ish |
| Plates outside the pool | 15-25 | 2400-2700K |
| Faces (later) | 10-15 | 2200-2400K |
| Walkways | 3-8 | 2400K |
| Panelled walls, grazed | 10-20 at the top, fading | 2400K |
| Art, bottles, reception marble | 50-80, small areas | 2700-3000K |
| Candle | local | ~1850K |
| Ceiling | under 3 | unlit |

Contrast is the luxury signal: table pool about 5-10x its surroundings.

## 3.2 Fixtures

1. Narrow-beam recessed downlights over the table (10-15° beams), sources invisible from the seats.
2. One long low chandelier or linear brass fixture over the table: glowing, not the main light.
3. Shaded wall lamps, centres about 165-170 cm up, every other panel.
4. Picture lights, warm, over art.
5. Hidden strips: under the mantel, shelf edges in the wine wall, toe-kick of the desk.
6. One low lamp on the desk, one on the sideboard.
7. Candles: slow flicker, about ±8%, never synchronised.
8. Fireplace: low amber, moving light on carpet and brass.

(All [E]. One trade guide also describes narrow, recessed 2700-3000K beams that light tables without spill [S].)

## 3.3 Glass at night: city outside and room inside

- Clear glass reflects about 4% per surface, **about 8% per pane** [S, https://support-and-docs.gitbook.io/speckel-docs/workflows/daylight/daylight-faqs/daylight-design-glazing]. Coated double glazing lists 13-19% interior reflectance [S, https://www.guardianglass.com/us/en/our-glass/sunguard-sne-50]. Anti-reflective laminate gets under 2% [S, Pilkington OptiView brochure].
- Brightly lit surfaces show up in the glass at night; recessed or shielded fixtures avoid it [S, https://www.erco.com/guide/design-examples-indoor/looking-in-and-looking-out-4919/en].
- Ciel de Paris, a restaurant about 190 m up, names night window reflection as its largest lighting challenge [S, https://lobsintl.com/project/ciel-de-paris/].
- A Boston observation deck used a dark wall behind viewers and lights only above and below eye level [S, https://perkinswill.com/?p=150088].

**Recipe [E]:**
- Interior reflection 4-6% looking straight out, rising with viewing angle (Fresnel) to 30%+ at grazing.
- Reflect only bright things: candles, lamp shades, table pool, brass. Keep the wall opposite the glass dark.
- Two slightly offset reflections (about 2-3 cm) sell double glazing cheaply.
- Glass tint: very faint green-grey, 80-88% transmission.
- Fade the reflection when the player stands close to the window.
- Keep the last 1.5 m before the glass the darkest strip of the room.

---

# 4. Colours and roughness

## 4.1 Measured from photos [P]

| Thing | Hex |
|---|---|
| Night sky high / low | `#231e1f` / `#2a2220` |
| Unlit river / amber streak / red streak | `#201b14` / `#bd7624` / `#88221e` |
| Floodlit stone crown | `#dacca5`, hot `#fffff8` |
| Amber street lamp spill / core | `#b5671f` / `#feeda3` |
| Blue sign or billboard glow | `#a9f7fd` |
| Times Square-type glow between towers | `#9ea3ba`, hot `#fcfdff` |
| Clear night sky, high / horizon (2014) | `#181c43` / `#352e34` |
| One WTC spire / cyan streak / orange streak (2014) | `#8196d0` / `#5c8f99` / `#6b3f15` |

From the table photo, in **cool daylight** [P]. Shift warmer for lamplight:

| Thing | Hex (median, shadow to highlight) |
|---|---|
| Beige linen, hanging side | `#b1a8a1` (`#9d948d` to `#c4bbb4`) |
| White runner | `#bec7cd` |
| White plate | `#a7aeb7`, highlights `#ecf4f3` |
| Old gilt picture frame, in shade | `#634a25` (`#2e2414` to `#9e8155`) |
| Dark red wall / near-black background | `#22191a` / `#101519` |
| Steel knife | `#44403d` (`#12161b` to `#bbafa8`): high contrast, mostly reflecting darkness |
| Cream menu card | `#dbdfde` |

Lessons from it [P]: white tableware against a nearly black room looks rich immediately; gilt frames read as dull brown-gold with only a few bright edges; linen shows a crisp fold at the table edge, faint creases and a fine woven stripe; glasses show tall vertical window highlights.

Wine-glass observations [P]: the bowl is nearly invisible in the middle, **darkest at the lower curve and brightest as a hairline along rim and sides**. It shows the background upside down in the lower bowl. The stem is a bright vertical highlight between two dark edges.

## 4.2 Interior materials: ESTIMATED starting values

Base colours under neutral light; let the warm lamps do the warming.

| Material | Hex | Roughness | Note |
|---|---|---|---|
| Walnut veneer, lacquered | `#4a2e1c` (range `#3a2214`-`#6b4529`) | 0.45, clear coat 0.15 | Vary along the grain |
| Rosewood or mahogany | `#3b1a12` | 0.4, coat 0.12 | |
| Dark marble | `#17171a`, veins `#b9b0a0` | 0.08-0.15 | |
| Pale stone | `#cfc5b4` | 0.3-0.5 | |
| Polished brass | `#d9b36a` | 0.15-0.25, metal | |
| Aged brass | `#9c7a42` | 0.35-0.5, metal | |
| Oxblood leather | `#4a1614` | 0.45-0.6 | Worn edges lighter and smoother |
| Tobacco leather | `#6e4326` | 0.5 | |
| Bottle-green leather | `#1f3328` | 0.5 | |
| Carpet | `#2a1a1c` with `#5b4330` pattern | 0.95 | |
| White linen | `#ece4d6` | 0.85 | Never pure white |
| Porcelain | `#f1ece2` | 0.1-0.2 | |
| Silver cutlery | `#d8d4cc` | 0.12-0.2, metal | |
| Plaster ceiling | `#4d443c` | 0.9 | Dark on purpose |
| Steak crust / rare centre | `#3a2015` / `#8e2f2b` | 0.35 / 0.3 | Wet highlight |
| Red wine | `#3a0610` | 0.02 | Bright red only at thin edges |


Published anchors [S]: measured gold base colour is linear (1.00, 0.77, 0.34) (https://dev.epicgames.com/documentation/en-us/unreal-engine/physically-based-materials-in-unreal-engine); one library lists marble roughness 0.375, pure metals 0.2-0.3, leather 0.62 (https://create.roblox.com/docs/art/modeling/material-reference).

---

# 5. Voxels or smooth geometry

All [E]. Teardown's own voxels are generally cited as 10 cm [K; a search did not confirm it], so everything here is finer.

| Item | 5 cm | 2.5 cm | 1 cm | Recommendation |
|---|---|---|---|---|
| Walls, floor, ceiling, city | Yes | Yes | wasteful | 5 cm; city 3-5 m |
| Panelling mouldings | No | Blocky but good | Yes | 2.5 cm, 1 cm near the player |
| Reception desk | Bulk only | Yes | Yes | 2.5 cm body, 1 cm brass trim |
| Oval table top | Jagged | Visible steps | Good | 1 cm edge, or smooth slab |
| Chairs | No | Recognisable | Good | 1 cm |
| Fireplace, sideboard | Bulk | Yes | Yes | 2.5 cm + 1 cm trim |
| Lift doors | Yes | Yes | Yes | 2.5 cm, thin seam as a groove |
| Wine wall frame | Yes | Yes | Yes | 2.5 cm |
| Wine bottles | No | 3 voxels wide | Good | 1 cm |
| Plates | No | No | Rim is 1 voxel; chunky | Smooth, or 0.5 cm |
| Cutlery | No | No | Width only | Smooth or 0.25-0.5 cm |
| Wine glasses | No | No | No | **Smooth, refractive** |
| Tablecloth hang, napkins | No | Stiff | Acceptable if stepped | Smooth, or 0.5-1 cm carved |
| Candle and flame | No | Candle only | Candle yes | Flame smooth and glowing |
| Steak | No | Lump | Charming | 0.5-1 cm: a good place for visible voxels |
| Books, bell, lamp | No | Rough | Yes | 1 cm |
| Lettering | No | No | Large only | Flat decal or engraved texture |
| Window glass | n/a | n/a | n/a | One smooth pane |

Principle: **anything transparent, thinner than 1 cm, or touching a hand should be smooth or sub-centimetre. Everything structural stays voxel.** Keep one shared light and material system so the two do not look like different games.

## 5.1 The 25 details that most sell "expensive", in priority order [E]

1. A bright, tight pool on the table with darkness around it.
2. The skyline seen through real glass, with faint candle reflections floating in it.
3. Dark lacquered wood with a soft coat highlight that slides as you move.
4. Polished dark marble reflecting the desk lamp and brass.
5. Thin brass lines (1 cm) at every meeting of two materials.
6. No visible light bulbs anywhere.
7. Smooth, thin wine glasses with bright rims, perfectly aligned.
8. Heavy linen that reaches well down and has pressed fold lines.
9. Generous empty space: 120 cm behind chairs, few tables.
10. Symmetry: lift, desk, door and table on one axis.
11. Book-matched veneer, mirrored at panel centres.
12. Low lobby, then tall dining room: the reveal of the view.
13. Coloured light streaks on the river, slowly moving.
14. Contact shadows under every plate, foot and frame.
15. Deep door frames and thick doors (walls 30 cm or more).
16. Wine wall with individually lit bottles, a few gaps, labels all forward.
17. Leather with slight wear on edges and seat, brass nail heads.
18. Carpet that visibly absorbs light beside stone that mirrors it.
19. Grazed panelling: light from above picking out each moulding.
20. Fireplace glow moving on brass and wood.
21. Reservation book, pen and a single lamp on an otherwise bare desk.
22. Large, dark, original paintings under picture lights.
23. Fresh flowers: one low arrangement, one colour.
24. Cutlery aligned to a perfect 2.5 cm line from the edge.
25. Tiny life: a ferry crossing, a blinking mast, one window going dark.

---

# 6. Not done or uncertain

- No panelled room, reception, steak or warm-lit restaurant photo was viewed; section 4.2 needs a check against real photos.
- No modern (post-2021) full-night Midtown photo was viewed. The full-night image is from 2011 and predates Hudson Yards, the supertall needles and One Vanderbilt. The 2021 one is dusk.
- Downtown from New Jersey was seen only by day; its night look comes from one 2014 photo taken on the Manhattan side.
- The George Washington Bridge line of sight from the chosen spot is unproven.
- Heights tagged [K] in the building table were not looked up. Sources conflicted for 30, 35, 50 and 10 Hudson Yards by 5-20 m.
- Ferry night lighting, New Jersey foreground, picture lights, wall-lamp heights and wine-wall depth were not sourced.
- Real companies' names and logos seen on towers and signs must not be reproduced.
