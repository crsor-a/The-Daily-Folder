// Named sets: who you'd meet at a courthouse, in the press pack, on the street outside, in a police station and in the cells.
// party(people, { set: 'court' }) dresses anyone who was only half described from one of these. Without a set, people are dressed for a dinner party (stylist.ts), and nothing here can touch them.
//
// A look is written in the engine's own words, with choices:
//   [navy|grey]   one of these, by chance          (tie clip)   perhaps, about one time in three          {bold} {quiet} {dark} {pale}   a colour from this person's own few
// Choices sit inside choices, so a dozen words make hundreds of outfits. The tests try every one.
import type { Dice } from './dice';
import { LAKE } from './outdoors';

export type SetName = 'court' | 'press' | 'street' | 'police' | 'custody' | 'lake';
export const SETS: SetName[] = ['court', 'press', 'street', 'police', 'custody', 'lake'];
export interface Look { name: string; /** How likely: for a woman's frame, and a man's. */ w: [number, number]; ages?: [number, number]; say: string; /** Nothing else may be added: it's a uniform. */ strict?: boolean; /** Haircuts and beards that go with it, where that matters. */ words?: string; /** The weather it's for, from 0 (hot) to 1 (bitter), and whether it's made for rain. Only sets for outdoors have these. */ cold?: [number, number]; wet?: boolean }

const TIE = '[{bold}|{dark}|{bold}|burgundy|navy|bottle green|silver] [||||polka dot|check|paisley] [silk||||wool|knit] [||windsor|too short|loosened] [tie|tie|tie|skinny tie]', TIED = `[${TIE}|${TIE}|[navy|burgundy|bottle green|charcoal] [gold|silver|cream|sky blue|crimson] striped tie]`, SHIRT = '[white|white|pale blue|pale blue|cream|blush|sage|mint] [||||striped|check|gingham] shirt', FLATS = '[black|brown|navy|tan] [loafers|flats|court shoes|ankle boots|mary janes]', SMART = '[black|brown|chocolate|oxblood] [oxfords|loafers|brogues|oxfords]', EASY = '[white|grey|black|navy] trainers', JEANS = '[|faded |black |midnight |faded grey ]jeans';
export const COURTLY: Record<SetName, Look[]> = {
  court: [
    // Counsel, and people who own a suit
    { name: 'counsel in navy', w: [2, 6], ages: [26, 75], say: `[navy|charcoal|midnight|dark grey] [||pinstripe|chalk stripe|herringbone|windowpane] [wool|wool|flannel] suit, ${SHIRT}, ${TIED}, ${SMART}(, [white|pale blue|burgundy] pocket square)(, tie clip)` },
    { name: 'three piece and a watch chain', w: [0.6, 2.6], ages: [38, 85], say: `[charcoal|brown|navy|bottle green|grey] [||herringbone|check|chalk stripe] three piece suit, white shirt, ${TIED}, ${SMART}(, watch chain)(, pocket square)` },
    { name: 'skirt suit', w: [5, 0], ages: [26, 80], say: `[navy|charcoal|burgundy|bottle green|camel|petrol|grey|{bold}] [||||houndstooth|check] [wool|crepe] [|collarless ]skirt suit, [white|ivory|{pale}] [silk blouse|cotton shirt|silk camisole], [black|nude|navy|taupe] ${'court shoes'}(, black tights)`.replace('nude', 'beige') },
    { name: 'trouser suit', w: [5, 0.2], ages: [24, 75], say: `[black|navy|cream|grey|burgundy|petrol|camel|{bold}] [wool|crepe|linen] [|loose |slim ]suit, no tie, [white|{pale}|black] [silk blouse|cotton t shirt|cashmere turtleneck|silk camisole], ${FLATS}` },
    { name: 'one good blazer', w: [3.6, 3.6], ages: [22, 60], say: `[navy|black|olive|grey] [crumpled ||]blazer, ${SHIRT}, [grey|black|sand|navy] [trousers|chinos], [${FLATS}|${SMART}](, lanyard)` },
    { name: 'corduroy and elbow patches', w: [0.8, 2.4], ages: [40, 82], say: `[brown|olive|rust|mustard|bottle green] corduroy jacket with elbow patches, [check|gingham|plain|striped] [cream|pale blue|white] shirt, [[{bold}|brown|bottle green] knit tie|no tie], [beige|olive|brown] [cords|chinos], brown [brogues|suede loafers|boots]` },
    // Suits that belong to somebody else, or to another year
    { name: 'the borrowed suit', w: [0.6, 3.6], ages: [21, 70], say: `borrowed [grey|navy|brown|black|taupe] suit, [white|pale blue|cream] shirt, [[burgundy|navy|{bold}] badly tied tie|[navy|green] too long tie|black loosened tie], [black oxfords|white trainers|black trainers|brown loafers]` },
    { name: 'the suit from a better year', w: [0.4, 2.6], ages: [35, 85], say: `too small [brown|grey|navy|olive|beige] [||check|pinstripe] suit, [cream|pale blue|white] shirt, [wide |]${'[mustard|burgundy|brown|teal] [|paisley |polka dot ]too short tie'}, [brown|black] loafers, white socks` },
    { name: 'shirt and tie, no jacket', w: [0.5, 2.8], ages: [21, 65], say: `${SHIRT} [|with rolled sleeves|crumpled], ${TIED}, [grey|navy|black|sand] [trousers|chinos], [black|brown] [shoes|loafers](, sweater vest)` },
    { name: 'cardigan and a collar', w: [3.4, 2.4], ages: [28, 90], say: `[{quiet}|{bold}|grey|navy] [buttoned|chunky|] cardigan, ${SHIRT}, [[grey|navy|black|brown] trousers|[navy|grey|brown] [wool|tweed|corduroy] skirt], ${FLATS}` },
    { name: 'sweater vest', w: [1.2, 2.2], ages: [24, 88], say: `[{bold}|navy|bottle green|burgundy] [argyle|plain|fair isle|plain] sweater vest, ${SHIRT}, [grey|brown|navy] [trousers|cords], ${SMART}` },
    // Everybody else
    { name: 'quarter zip and chinos', w: [0.8, 4], ages: [24, 72], say: `[navy|grey|bottle green|burgundy|{quiet}] quarter zip, [sand|navy|olive|grey] chinos, [brown loafers|${EASY}|brown suede boots](, watch)` },
    { name: 'polo shirt', w: [0.9, 3], ages: [21, 80], say: `[navy|{bold}|white|bottle green|burgundy|sky blue] [||striped] polo shirt, [chinos|navy chinos|${JEANS}], [${EASY}|brown loafers]` },
    { name: 'hoodie and jeans', w: [2, 3.4], ages: [21, 48], say: `[grey|black|navy|{bold}] [hoodie|hoodie|zip hoodie], [white|black|grey] t shirt, ${JEANS}, ${EASY}` },
    { name: 'denim jacket', w: [2.4, 2], ages: [21, 62], say: `[|black |faded |midnight ]denim jacket, [white|{bold}|grey|black] [t shirt|band tee|jumper|hoodie], [black|sand|{dark}] [trousers|chinos|cords], [${EASY}|brown boots]` },
    { name: 'checked shirt', w: [0.9, 3], ages: [21, 80], say: `[red|blue|bottle green|mustard] flannel shirt, white t shirt, ${JEANS}, [tan work boots|brown boots](, brown leather belt)` },
    { name: 'puffer', w: [1.8, 2], ages: [21, 60], say: `[open |][black|navy|{bold}|olive] puffer, [grey|white|black] [hoodie|sweatshirt|jumper], [${JEANS}|black leggings|grey joggers], ${EASY}` },
    { name: 'jumper and trousers', w: [2.6, 2.4], say: `[{bold}|{quiet}|navy|grey|fair isle] [knit|cashmere|cable knit|] jumper, [${JEANS}|grey trousers|black trousers|brown cords], [${FLATS}|${EASY}|brown boots]` },
    { name: 'wrap dress', w: [4, 0], ages: [22, 75], say: `[{bold}|{bold} [floral|polka dot|geometric|paisley]|navy|black] [|sleeveless|puff sleeved||] wrap dress, ${FLATS}(, [cream|grey|black] cardigan)` },
    { name: 'tea dress and denim', w: [2.6, 0], ages: [21, 64], say: `[{bold}|{pale}|navy] [floral|polka dot|gingham|plain] [tea dress|shirt dress|smock dress], [|[denim jacket|cream cardigan|faded denim jacket]], [white trainers|tan sandals|brown boots]` },
    { name: 'pinafore', w: [1.6, 0], ages: [21, 50], say: `[mustard|rust|navy|bottle green|burgundy] [corduroy|wool|denim] pinafore, [white|cream|striped navy] shirt, black tights, black [boots|mary janes]` },
    { name: 'pencil skirt', w: [3, 0], ages: [22, 68], say: `[black|grey|navy|{dark}] [|houndstooth|check|] pencil skirt, [{pale}|white|{bold}] [silk blouse|cotton shirt|cashmere turtleneck], ${'[black|navy] court shoes'}(, [navy|grey] cardigan)` },
    { name: 'church best', w: [2, 0], ages: [48, 95], say: '[sage|powder blue|coral|cream|emerald|fuchsia|navy|apricot] church suit, pearls(, white gloves)', strict: true },
    { name: 'Sunday suit', w: [0, 1.4], ages: [50, 95], say: `[brown|navy|cream|powder blue|charcoal] [||check|pinstripe] [three piece |]suit, white shirt, ${TIED}, [brown|black|white] brogues(, fedora)` },
    { name: 'funeral black', w: [2.4, 1.8], ages: [28, 95], say: '[black mourning dress, black tights, black court shoes|black suit, white shirt, black tie, black oxfords|black funeral coat, black wool dress, black tights, black flats](, black gloves)' },
    { name: 'twinset and pearls', w: [2, 0], ages: [48, 95], say: '[powder blue|cream|dusty pink|camel|navy|sage] twinset, [grey|navy|camel] [tweed|wool|check] skirt, pearls, [navy|black|brown] [court shoes|flats]' },
    { name: 'old coat, best shoes', w: [2, 2], ages: [45, 95], say: `[camel|grey|navy|brown|bottle green] [|check|herringbone|faded] wool coat, ${SHIRT}, [grey|brown|navy] trousers, ${SMART}(, [{bold}|cream|grey] scarf)` },
    { name: 'joggers, nothing else clean', w: [1.2, 1.8], ages: [21, 50], say: `[grey|navy|black] [crumpled ||]sweatshirt, [grey|black|navy] joggers, ${EASY}` },
    // Straight from work
    { name: 'came in scrubs', w: [1.8, 1], ages: [23, 62], say: '[teal|navy|burgundy|sky blue|sage] scrubs(, stethoscope), staff pass(, [grey|navy] cardigan), [white clogs|white trainers]', strict: true },
    { name: 'off a building site', w: [0.3, 1.7], ages: [21, 64], say: '[hi vis vest, grey sweatshirt|orange hi vis vest, navy jumper|hi vis jacket, grey t shirt], [navy|khaki] work trousers, tan work boots', strict: true },
    { name: 'between lunch and dinner', w: [0.6, 1.2], ages: [21, 60], say: "chef's whites(, [red|navy|white] neckerchief)", strict: true },
    { name: 'mid delivery', w: [0.5, 1.2], ages: [21, 58], say: '[|bottle green |navy |burgundy ]courier uniform(, baseball cap), satchel', strict: true },
    { name: 'the garage', w: [0.3, 1.2], ages: [21, 68], say: '[navy|grey|bottle green|oxblood] boiler suit, white t shirt', strict: true },
    { name: 'coffee shop', w: [0.9, 0.8], ages: [21, 40], say: '[black|navy|brown] barista uniform(, name tag)', strict: true },
    { name: 'cleaning shift', w: [0.8, 0.4], ages: [24, 68], say: "[|sage |mint |teal ]cleaner's uniform", strict: true },
    { name: 'bib and brace', w: [0.8, 0.8], ages: [21, 55], say: '[denim blue|black|rust|olive] dungarees, [striped navy|white|{bold}] long sleeved tee, [white trainers|tan work boots]' },
    { name: 'day off the land', w: [0.3, 0.9], ages: [35, 85], say: '[olive|navy] waxed jacket, [check|gingham] [cream|pale blue] shirt, [bottle green|navy|burgundy] jumper, brown cords, brown boots(, flat cap)' },
    // Faith and heritage
    { name: 'hijab, any ordinary Tuesday', w: [2.2, 0], ages: [21, 80], say: '[{pale}|navy|dusty pink|sage|burgundy|taupe|{bold}] hijab, [[navy|camel|black|grey] blazer, white long sleeved tee, [navy|black|grey] wide trousers|[camel|navy|grey] long open wool coat, cream turtleneck, black wide trousers|[{bold}|{quiet}] long sleeved high neck floor length crepe dress], [white trainers|black flats|tan loafers]' },
    { name: 'abaya', w: [1.1, 0], ages: [21, 85], say: '[black|navy|taupe|petrol|bottle green] [|embroidered |gold ]abaya, [black|cream|taupe|dusty pink] hijab, black flats' },
    { name: 'sari', w: [1.1, 0], ages: [26, 88], say: '[magenta|emerald|saffron|royal blue|burgundy|teal|coral|cream|terracotta] [gold|gold|silver|{bold}] [silk|cotton|crepe] sari, gold bangles, gold earrings', strict: true },
    { name: 'salwar kameez', w: [1.2, 0], ages: [21, 80], say: '[teal|rust|sage|emerald|navy|dusty pink|mustard] [|cream|gold|coral] [embroidered |||]salwar kameez, gold earrings', strict: true },
    { name: 'kurta and waistcoat', w: [0, 1.1], ages: [21, 85], say: '[cream|white|pale blue|sage|grey] [embroidered |||]kurta(, [navy|brown|charcoal|bottle green] waistcoat)', strict: true },
    { name: 'dastar and a suit', w: [0, 1], ages: [21, 85], say: `[navy|saffron|burgundy|black|royal blue|maroon] dastar, [full beard|long beard|full beard], [navy|grey|charcoal] suit, white shirt, ${TIED}, ${SMART}`.replace('|maroon', '|wine') },
    { name: 'agbada', w: [0, 0.8], ages: [35, 90], say: '[royal blue|white|burgundy|emerald|cream|terracotta] [gold|silver|white] agbada', strict: true },
    { name: 'iro, buba and gele', w: [0.9, 0], ages: [30, 90], say: '[coral|emerald|royal blue|terracotta|champagne|turquoise] [gold|silver|burgundy|navy] iro and buba, gold earrings', strict: true },
    { name: 'wax print', w: [1.1, 0], ages: [22, 78], say: '[teal|royal blue|orange|emerald|burgundy] [saffron|cream|yellow|coral] ankara dress(, [saffron|teal|orange] headwrap), [tan sandals|black flats|gold hoops, black court shoes]' },
    { name: 'kippah', w: [0, 1.1], ages: [21, 90], say: `[black|navy|white|bottle green] [velvet|knit|suede] kippah, [[navy|charcoal|black] suit, white shirt, ${TIED}|white shirt, black trousers, [navy|grey] jumper], ${SMART}` },
    { name: 'tichel', w: [0.7, 0], ages: [23, 82], say: '[petrol|navy|teal|dusty pink|{bold}] tichel, [navy|grey|{quiet}] [jumper|cardigan, white blouse], [black|navy|grey] long pleated skirt, black flats' },
    { name: 'thobe', w: [0, 0.7], ages: [24, 88], say: '[white|cream|grey|pale blue] thobe(, [white|black|navy] kufi)(, [charcoal|navy] blazer)', strict: true },
    { name: 'collar and black', w: [0.5, 1], ages: [32, 88], say: '[black|black|grey] clerical shirt(, [black|charcoal] blazer)(, cross)', strict: true },
    { name: 'habit', w: [0.35, 0], ages: [40, 90], say: "[|grey |navy ]nun's habit", strict: true },
    { name: 'barong or guayabera', w: [0, 0.8], ages: [30, 85], say: '[barong|guayabera|pale blue guayabera|cream guayabera]' },
    { name: 'cheongsam jacket', w: [0.5, 0.4], ages: [40, 88], say: '[navy|oxblood|bottle green|black] [gold||] tang jacket, black trousers, black flats' },
    { name: 'ribbon shirt', w: [0, 0.4], ages: [30, 85], say: '[burgundy|navy|black|teal] [turquoise|yellow|white] ribbon shirt(, bolo tie)' },
    // Hurt, and here anyway
    { name: 'neck brace', w: [0.35, 0.4], ages: [26, 75], say: `neck brace, [grey|navy|{bold}] [cardigan|jumper], [grey|navy] trousers, [black|brown] loafers` },
    { name: 'arm in plaster', w: [0.35, 0.45], ages: [21, 80], say: `white arm cast, [navy|grey|{bold}] [cardigan, white t shirt|polo shirt], [${JEANS}|grey trousers], [${EASY}|brown shoes]` },
  ],
  press: [
    { name: 'photo vest, two days in it', w: [2, 5], ages: [24, 68], say: `[khaki|olive|black|sand] press vest, [grey|navy|white|check cream] [t shirt|shirt with rolled sleeves|long sleeved tee], [cargo trousers|${JEANS}|black cargo trousers], [brown boots|black trainers|tan work boots], [camera|long lens|camera](, press pass)` },
    { name: 'long lens and a parka', w: [1.4, 3], ages: [24, 66], say: `[olive|navy|black] parka, [grey|black] [hoodie|jumper], ${JEANS}, brown boots, long lens(, beanie)` },
    { name: 'television', w: [4, 2.6], ages: [27, 58], say: `[[{bold}|cobalt|coral|emerald|white] [sheath dress|slim suit, white camisole]|[navy|midnight] slim suit, white shirt, [{bold}|navy] windsor tie, black oxfords], earpiece, press pass` },
    { name: 'trench coat and a deadline', w: [3, 3], ages: [28, 72], say: `[sand|navy|olive|black] [crumpled |]trench coat, [{pale}|white|grey|black] [shirt|jumper], [grey|black|navy] trousers, [brown boots|black loafers|brown brogues], press pass(, satchel)` },
    { name: 'the tabloid', w: [1.6, 3], ages: [28, 70], say: `[brown|mustard|bottle green|rust|oxblood] [corduroy|suede|velvet|leather] jacket, [{bold}|pink|yellow|striped sage] [crumpled |]shirt, [[{bold}|emerald] loosened tie|no tie], [beige|grey|black] trousers, [brown|black] shoes, press pass` },
    { name: 'the serious paper', w: [2.4, 3], ages: [30, 78], say: `[grey|navy|brown] [tweed|herringbone|wool] jacket, [${SHIRT}|black turtleneck|navy jumper], [grey|navy|black] trousers, ${SMART}, [press pass|lanyard], [satchel|brown briefcase]` },
    { name: 'sketch artist', w: [2.6, 1.4], ages: [30, 85], say: `[linen|denim] [cream|indigo|{bold}|sage] tunic, [black|navy|{dark}] [wide trousers|leggings|cords], [black|tan] [clogs|flats|boots], glasses on head(, neckerchief), satchel`.replace('indigo', 'denim blue') },
    { name: 'podcast', w: [2, 2.6], ages: [21, 44], say: `[{bold}|black|striped navy|mustard] [band tee|long sleeved tee|sweatshirt|flannel shirt], [${JEANS}|black dungarees|olive cargo trousers], [white trainers|black boots], headphones, press pass(, backpack)` },
    { name: 'sound', w: [1, 2.4], ages: [22, 60], say: `black [fleece jacket|anorak|hoodie], [black|navy] cargo trousers, black [trainers|boots], headphones, [press pass|lanyard](, backwards cap)` },
    { name: 'stringer in the rain', w: [2, 2.4], ages: [21, 62], say: `[yellow|navy|red|bottle green|orange] anorak, grey jumper, ${JEANS}, [brown boots|black wellingtons], [camera|press pass](, bucket hat)` },
  ],
  street: [
    { name: 'commuter coat', w: [5, 5], ages: [24, 74], say: `[camel|navy|charcoal|black|grey|{bold}] [wool|cashmere] [|oversized |open |belted ]coat, [{pale}|white|{dark}] [turtleneck|shirt|jumper], [grey|black|navy] trousers, [${SMART}|black boots|white trainers](, [{bold}|grey|cream] scarf)` },
    { name: 'trench', w: [3, 2], ages: [24, 72], say: `[sand|navy|olive|{quiet}] [trench coat|mac], [striped navy|white|{bold}] [jumper|shirt|long sleeved tee], [${JEANS}|black trousers], [${FLATS}|${SMART}]` },
    { name: 'puffer and leggings', w: [3.4, 0.6], ages: [21, 52], say: `[black|cream|{bold}|olive|sage] puffer, grey [hoodie|sweatshirt], black leggings, [white trainers|black boots]` },
    { name: 'parka', w: [2, 3], ages: [21, 60], say: `[olive|navy|black] parka, [grey|{bold}|cream] jumper, ${JEANS}, [brown boots|black trainers](, beanie)` },
    { name: 'duffle coat', w: [1.6, 1.4], ages: [21, 80], say: `[camel|navy|bottle green|burgundy] duffle coat, [cream|grey|{bold}] jumper, [${JEANS}|brown cords|grey trousers], brown [boots|brogues](, striped {bold} scarf)` },
    { name: 'pea coat', w: [1.6, 2.4], ages: [21, 68], say: `[navy|charcoal|black] pea coat, [cream|grey|{bold}] turtleneck, [${JEANS}|grey trousers], brown boots(, beanie)` },
    { name: 'tracksuit', w: [1.6, 2.6], ages: [21, 55], say: '[navy|black|bottle green|burgundy|{bold}] [white|cream|gold|red] track jacket, white t shirt, [navy|black|grey] joggers, white trainers(, [baseball cap|backwards cap])' },
    { name: 'varsity', w: [0.8, 1.4], ages: [21, 36], say: `[burgundy|navy|bottle green|{bold}] varsity jacket, [grey|white] [hoodie|t shirt], ${JEANS}, white trainers(, baseball cap)` },
    { name: 'headphones and a tote', w: [2.6, 1.6], ages: [21, 44], say: `[{bold}|cream|black|striped navy] [oversized jumper|sweatshirt|denim jacket], [${JEANS}|olive cargo trousers|black wide trousers], [white trainers|canvas shoes], headphones, [cream|black] tote` },
    { name: 'on the way to school run', w: [2.4, 1.6], ages: [27, 50], say: `[navy|{bold}|sage] [gilet, [cream|striped navy|grey] jumper|anorak, white t shirt], ${JEANS}, [white trainers|brown boots]` },
    { name: 'summer dress', w: [2.2, 0], ages: [21, 72], say: `[{bold}|{pale}] [floral|gingham|striped|polka dot|plain] [tea dress|smock dress|shirt dress], [tan sandals|white trainers](, sunglasses)` },
    { name: 'linen', w: [1, 2], ages: [30, 82], say: '[beige|pale blue|sage|white] linen [suit, white open necked shirt, no tie|shirt, beige chinos], [tan loafers|brown sandals](, sunglasses)' },
    { name: 'retired and early', w: [1.6, 2], ages: [66, 95], say: '[beige|navy|olive|taupe] [mac|waxed jacket|anorak], [check|plain] [cream|pale blue] shirt, [{bold}|navy|brown] [jumper|cardigan], [grey|brown] [trousers|cords], brown shoes(, flat cap)(, brown cane)' },
    { name: 'hi vis breakfast', w: [0.4, 2], ages: [21, 62], say: '[hi vis jacket, grey hoodie|orange hi vis vest, navy sweatshirt], [navy|khaki] work trousers, tan work boots(, [white|yellow] hard hat)', strict: true },
    { name: 'courier', w: [0.5, 1.8], ages: [21, 54], say: 'courier uniform, [baseball cap|beanie], satchel', strict: true },
    { name: 'post', w: [0.7, 1.2], ages: [24, 64], say: 'postal uniform(, [navy|white] sun visor)', strict: true },
    { name: 'layover', w: [1, 0.8], ages: [24, 62], say: '[cabin crew uniform|pilot uniform, peaked cap|burgundy cream cabin crew uniform]', strict: true },
    { name: 'kitchen, out for air', w: [0.5, 1], ages: [21, 58], say: "chef's whites, [red|white|black] bandana", strict: true },
    { name: 'student', w: [2, 2], ages: [21, 30], say: `[{bold}|cream|grey|rust] [hoodie|chunky cardigan, white t shirt|flannel shirt|fair isle jumper], ${JEANS}, [canvas shoes|black boots|white trainers], [navy|black|{bold}|olive] backpack` },
    { name: 'cyclist in a suit', w: [0.6, 1.2], ages: [24, 58], say: `[navy|grey] suit, white open necked shirt, no tie, white trainers, [black|navy] backpack` },
    { name: 'hijab and a long coat', w: [1.6, 0], ages: [21, 78], say: '[sage|cream|navy|dusty pink|{bold}] hijab, [camel|grey|navy|{quiet}] long wool coat, cream turtleneck, black wide trousers, white trainers' },
    { name: 'headwrap', w: [1, 0], ages: [21, 80], say: `[saffron|rust|teal|{bold}] [wax print |||]headwrap, [cream|black|olive] oversized jumper, [denim skirt|black wide trousers], brown boots, gold hoops` },
    { name: 'dastar and a bomber', w: [0, 0.8], ages: [21, 70], say: `[saffron|navy|black|royal blue] dastar, [short beard|full beard], [olive|black|navy] bomber, white t shirt, ${JEANS}, white trainers` },
    { name: 'dog walker', w: [1.4, 1.6], ages: [30, 84], say: '[navy|{bold}|bottle green] fleece jacket, [check cream shirt|white t shirt], [olive|navy] [cargo trousers|cords], [bottle green wellingtons|brown boots](, bucket hat)' },
  ],
  police: [
    { name: 'patrol', w: [5, 6], ages: [23, 58], say: 'patrol uniform(, patrol cap)', strict: true },
    { name: 'patrol, shirt sleeves', w: [3, 4], ages: [23, 55], say: 'short sleeved patrol uniform, no tie, stab vest', strict: true },
    { name: 'patrol jacket', w: [2.4, 3], ages: [23, 58], say: 'patrol jacket(, [patrol cap|beanie])', strict: true },
    { name: 'dress uniform', w: [1, 1.4], ages: [34, 64], say: 'police dress uniform, peaked cap', strict: true },
    { name: 'detective, coat on', w: [2.6, 3], ages: [32, 64], say: `[camel|charcoal|navy|brown] wool coat, ${SHIRT}, [grey|navy|black] trousers, [black|brown] boots, badge on a chain` },
    { name: 'detective, suit', w: [2.4, 3.4], ages: [30, 62], say: `[navy|grey|charcoal|brown] [crumpled |]suit, ${SHIRT}, [${TIED}|no tie], ${SMART}, belt badge` },
    { name: 'detective, sleeves up', w: [2, 3], ages: [28, 60], say: `[white|pale blue|grey] shirt with rolled sleeves, [navy|burgundy|bottle green] loosened tie, [grey|navy|black] trousers, black belt, [black|brown] shoes, [brown shoulder holster, belt badge|belt badge]` },
    { name: 'plain clothes', w: [2, 2.6], ages: [25, 52], say: `[black|brown] leather jacket, [grey|black|navy] [t shirt|henley], ${JEANS}, black boots, badge on a chain` },
    { name: 'forensics', w: [2, 1.8], ages: [25, 60], say: 'forensic suit(, lanyard)', strict: true },
    { name: 'laboratory', w: [2, 1.6], ages: [26, 68], say: `lab coat, [{bold}|white|pale blue] [shirt|jumper], [grey|navy|black] trousers, [white trainers|black clogs|brown shoes], lanyard` },
    { name: 'front desk', w: [2, 1.6], ages: [28, 66], say: 'custody officer uniform', strict: true },
    { name: 'paramedic', w: [1.4, 1.4], ages: [23, 58], say: 'paramedic uniform', strict: true },
    { name: 'analyst', w: [2, 1.6], ages: [24, 55], say: `[{quiet}|{bold}|grey] [buttoned cardigan|quarter zip|jumper], ${SHIRT}, [chinos|grey trousers|${JEANS}], [${EASY}|${FLATS}], staff pass` },
  ],
  custody: [
    { name: 'jumpsuit', w: [5, 6], ages: [21, 78], say: 'county jumpsuit', strict: true },
    { name: 'county scrubs', w: [4, 4], ages: [21, 78], say: '[khaki|bottle green|navy|burgundy|grey] county scrubs', strict: true },
    { name: 'greys', w: [4, 4], ages: [21, 80], say: 'holding greys', strict: true },
    { name: 'stripes', w: [1.4, 2], ages: [21, 78], say: '[|white bottle green |white navy ]jail stripes', strict: true },
    { name: 'what they were arrested in', w: [2.4, 2.4], ages: [21, 62], say: `crumpled [white|{bold}|grey] [shirt|sweatshirt|t shirt], [${JEANS}|grey trousers], [grey|navy] slides, white socks, wristband`, strict: true },
    { name: 'dressed for a better evening', w: [1.8, 1.4], ages: [24, 60], say: `[crumpled {bold} cocktail dress, black flats|crumpled black suit, white open necked shirt, no tie, navy slip ons], wristband`, strict: true },
    { name: 'overnight blanket', w: [1.2, 1], ages: [21, 85], say: 'grey t shirt, grey joggers, grey wool wrap, orange slides, white socks', strict: true },
    { name: 'dressed by the public defender', w: [2, 3], ages: [21, 74], say: `borrowed [grey|navy|brown|black] suit, white shirt, [[navy|burgundy] badly tied tie|no tie], [black oxfords|black slip ons]`, strict: true },
    { name: 'home detention', w: [1.4, 1.6], ages: [21, 74], say: `ankle monitor, [navy|grey|{quiet}] [polo shirt|jumper|cardigan, white t shirt], [black shorts|khaki shorts|grey shorts], [${EASY}|brown sandals]`, strict: true },
  ],
  lake: LAKE,
};
/** Fills in a recipe. */
export function recipe(say: string, d: Dice, colours: Record<string, string>): string {
  let s = say; for (let i = 0; i < 60; i++) {   // from the innermost choice outwards
    const m = /\[([^[\]()]*)\]|\(([^[\]()]*)\)/.exec(s); if (!m) break; const v = m[1] !== undefined ? d.pick(m[1].split('|')) : d.chance(0.36) ? m[2] : ''; s = s.slice(0, m.index) + v + s.slice(m.index + m[0].length);
  } return s.replace(/\{(\w+)\}/g, (_, n: string) => colours[n] ?? 'grey').replace(/ +/g, ' ').replace(/ ,/g, ',').trim();
}
/** Every recipe's every word, so the tests can read them all. */
export const everyWord = (say: string, colour = 'teal'): string[] => { let list = [say]; for (let i = 0; i < 60; i++) { const next = new Set<string>(); let more = false; for (const s of list) { const m = /\[([^[\]()]*)\]|\(([^[\]()]*)\)/.exec(s); if (!m) { next.add(s); continue; } more = true; for (const v of m[1] !== undefined ? m[1].split('|') : ['', m[2]]) next.add(s.slice(0, m.index) + v + s.slice(m.index + m[0].length)); } list = [...next]; if (list.length > 400) list = list.filter((_, j) => j % Math.ceil(list.length / 400) === (i % Math.ceil(list.length / 400))); if (!more) break; } return list.map((s) => s.replace(/\{\w+\}/g, colour).replace(/ +/g, ' ')); };
