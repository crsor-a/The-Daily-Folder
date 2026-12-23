// The regulars. They come back for months, so learning who to trust is a skill that carries from one day to the next.
// A case mentions one by id and gets the name, job and look from here. How each one talks, and what their tells are: docs/writing-a-case.md.
import type { Role, Side } from './data';

export interface Regular { id: string; name: string; job: string; role: Role; side: Side; look: string }
const R = (id: string, name: string, job: string, role: Role, side: Side, look: string): Regular => ({ id, name, job, role, side, look });

export const REGULARS: Regular[] = [
  R('mags', 'Mags Osei', 'Your clerk', 'official', 'state', 'woman, 63, short, stocky, dark brown skin, silver crop, round gold glasses, charcoal wool cardigan, white shirt, grey wool skirt, flat black shoes, upright, walks briskly, composed'),
  R('teddy', 'Teddy Sandoval', 'Junior assistant', 'official', 'state', 'man, 24, slim, tall, medium brown skin, messy black curls, pale blue shirt, loose navy tie, grey trousers, brown shoes, fidgety, walks quickly, cheerful'),
  R('calloway', 'Ruth Calloway', 'Lieutenant, Homicide', 'investigator', 'state', 'woman, 52, lean, tall, fair skin, grey shoulder length hair, long face, camel wool coat, black turtleneck, black trousers, black boots, no jewellery, hands in pockets, walks slowly, thoughtful'),
  R('farro', 'Dominic Farro', 'Detective, Major Crimes', 'investigator', 'state', 'man, 41, athletic, olive skin, black hair, slicked back, stubble, fitted navy suit, open necked white shirt, no tie, gold watch, brown loafers, swaggers, amused'),
  R('baek', 'Howard Baek', 'Inspector, Financial Crime', 'investigator', 'state', 'man, 58, thin, short, light skin, neat grey side part, thin black glasses, grey wool suit, brown cardigan, white shirt, bottle green tie, black oxfords, slightly stooped, hands behind back, composed'),
  R('haddad', 'Noor Haddad', 'Agent, National Bureau', 'investigator', 'state', 'woman, 38, medium build, light brown skin, black low bun, black tailored suit, white shirt, no jewellery, black oxfords, upright, hands clasped, calm'),
  R('reyes', 'Alma Reyes', 'Medical examiner', 'investigator', 'state', 'woman, 47, plump, medium brown skin, big dark curls, huge round brown glasses, white cotton coat, yellow jumper, blue trousers, white trainers, bouncy, cheerful'),
  R('vail', 'Constance Vail', 'District Attorney', 'state', 'state', 'woman, 49, slim, tall, pale skin, blonde blowout, sharp jaw, ivory tailored suit, pearl earrings, gold brooch, ivory heels, upright, glides, aloof'),
  R('adeyemi', 'Elias Adeyemi', 'Prosecutor', 'state', 'state', 'man, 45, solid, very dark brown skin, short black hair, short beard, dark grey wool suit, white shirt, burgundy tie, black oxfords, weary, walks slowly'),
  R('roque', 'Sterling Roque', 'Defence lawyer', 'defence', 'defence', 'man, 57, tall, broad shoulders, tan skin, silver quiff, double breasted midnight velvet suit, lilac shirt, purple silk tie, gold watch, crocodile shoes, struts, amused'),
  R('nakamura', 'Beatrix Nakamura', 'Public defender', 'defence', 'defence', 'woman, 36, short, slim, light skin, black messy bun, plain navy blazer, cream blouse, grey trousers, black loafers, big brown bag, walks briskly, weary'),
  R('lovelace', 'Mr. Lovelace', 'He didn’t say', 'official', 'defence', 'man, 66, slim, dark brown skin, white short hair, thin moustache, grey three piece suit, white shirt, silver tie, white gloves, cane, black oxfords, upright, glides, friendly'),
  R('moreau', 'Augustin Moreau', 'Bailiff', 'official', 'state', 'man, 55, towering, burly, brown skin, bald, grey moustache, black double breasted wool jacket, black shirt, black tie, black trousers, black boots, upright, hands clasped, stern'),
  R('varga', 'Cleo Varga', 'The Rumour Courier', 'official', 'state', 'woman, 44, lean, olive skin, dark red sharp bob, trench coat, black jumper, jeans, brown boots, sceptical'),
  R('pemberton', 'Gus Pemberton', 'The Whisper', 'official', 'defence', 'man, 51, stout, pale skin, ginger hair, receding, brown velvet jacket, mustard shirt, loose green tie, beige trousers, brown shoes, slouched, amused'),
];
export const regular = (id: string) => REGULARS.find((r) => r.id === id);
