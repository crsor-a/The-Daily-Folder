// The regulars. They come back for months, so learning who to trust is a skill that carries from one day to the next.
// A case mentions one by id and gets the name, job and look from here. How each one talks, and what their tells are: docs/writing-a-case.md.
import type { Role, Side } from './data';

export interface Regular { id: string; name: string; job: string; role: Role; side: Side; look: string }
const R = (id: string, name: string, job: string, role: Role, side: Side, look: string): Regular => ({ id, name, job, role, side, look });

/** Dressed from the court set: party(…, { set: 'court' }), so the tailor finishes them. One bold idea each, so any of them is known from across the courtroom. */
export const REGULARS: Regular[] = [
  R('mags', 'Mags Osei', 'Your clerk', 'official', 'state', 'woman, 63, short, stocky, dark brown skin, silver short afro, round gold glasses, glasses chain, mustard chunky cardigan, white shirt, grey wool skirt, black tights, black flats, no bag, no jewellery, upright, walks briskly, composed'),
  R('teddy', 'Teddy Sandoval', 'Junior assistant', 'official', 'state', 'man, 24, slim, tall, medium brown skin, messy black curls, clean shaven, pale blue shirt with rolled sleeves, scarlet loosened tie, grey trousers, brown suede shoes, staff pass, pocket pens, no glasses, fidgety, walks quickly, cheerful'),
  R('calloway', 'Ruth Calloway', 'Lieutenant, Homicide', 'investigator', 'state', 'woman, 52, lean, tall, fair skin, grey shoulder length hair, long face, camel long wool coat, black turtleneck, black trousers, black boots, badge on a chain, no glasses, no jewellery, hands in pockets, walks slowly, thoughtful'),
  R('farro', 'Dominic Farro', 'Detective, Major Crimes', 'investigator', 'state', 'man, 41, athletic, olive skin, black slicked back hair, stubble, oxblood leather jacket, open necked white shirt, slim black trousers, no tie, belt badge, sunglasses on head, gold watch, black boots, no glasses, swaggers, amused'),
  R('baek', 'Howard Baek', 'Inspector, Financial Crime', 'investigator', 'state', 'man, 58, thin, short, light skin, neat grey side part, clean shaven, silver rimmed small glasses, bottle green mustard argyle sweater vest, white shirt, brown bow tie, grey trousers, black oxfords, pocket pens, slightly stooped, hands behind back, composed'),
  R('haddad', 'Noor Haddad', 'Agent, National Bureau', 'investigator', 'state', 'woman, 38, medium build, light brown skin, black low bun, black tailored suit, white cashmere turtleneck, earpiece, lapel pin, black oxfords, no glasses, no jewellery, no bag, upright, hands clasped, calm'),
  R('reyes', 'Alma Reyes', 'Medical examiner', 'investigator', 'state', 'woman, 47, plump, medium brown skin, dark brown big curls, round huge tortoiseshell glasses, white coat, coral scrubs, yellow clogs, stethoscope, no bag, bouncy, cheerful'),
  R('vail', 'Constance Vail', 'District Attorney', 'state', 'state', 'woman, 49, slim, tall, pale skin, blonde blowout, sharp jaw, ivory skirt suit, white silk camisole, pearls, pearl earrings, ivory heels, no glasses, no bag, upright, glides, aloof'),
  R('adeyemi', 'Elias Adeyemi', 'Prosecutor', 'state', 'state', 'man, 45, solid, very dark brown skin, black coily crop, short beard, crumpled dark grey wool suit, white shirt, burgundy too long tie, black shoes, brown briefcase, no glasses, weary, walks slowly'),
  R('roque', 'Sterling Roque', 'Defence lawyer', 'defence', 'defence', 'man, 57, tall, broad shoulders, tan skin, silver pompadour, clean shaven, double breasted burgundy chalk stripe suit, cream shirt, gold windsor tie, gold pocket square, gold watch, black crocodile shoes, no glasses, struts, amused'),
  R('nakamura', 'Beatrix Nakamura', 'Public defender', 'defence', 'defence', 'woman, 36, short, slim, light skin, black messy bun, too big navy blazer with pushed up sleeves, cream t shirt, grey trousers, white trainers, olive backpack, no glasses, no jewellery, no bag, walks briskly, weary'),
  R('lovelace', 'Mr. Lovelace', 'He didn’t say', 'official', 'defence', 'man, 66, slim, dark brown skin, white short hair, thin moustache, light grey three piece suit, white shirt, silver windsor tie, watch chain, white gloves, cane, black shoes, no glasses, upright, glides, friendly'),
  R('moreau', 'Augustin Moreau', 'Bailiff', 'official', 'state', 'man, 55, towering, burly, brown skin, bald, grey moustache, bailiff uniform, ring of keys, no glasses, no jewellery, upright, hands clasped, stern'),
  R('varga', 'Cleo Varga', 'The Rumour Courier', 'official', 'state', 'woman, 44, lean, olive skin, oxblood sharp bob, open sand trench coat, black turtleneck, midnight jeans, brown boots, press pass, no glasses, no bag, sceptical'),
  R('pemberton', 'Gus Pemberton', 'The Whisper', 'official', 'defence', 'man, 51, stout, pale skin, ginger receding hair, ginger moustache, rust corduroy jacket with elbow patches, crumpled pink shirt, green loosened tie, beige trousers, brown shoes, camera, no glasses, slouched, amused'),
];
export const regular = (id: string) => REGULARS.find((r) => r.id === id);
