// The second day: the Great Hall, the doors, the walk in with every head turning, the hearing from the bench, and the gavel.
import * as THREE from 'three';
import { commission, Crowd, party, seated, wield, type Side, type Spot, type Wielding } from '../../../people';
import { ease, shot, type Shot } from '../../../voxel/film';
import { loadLoose, type Loose } from '../../../voxel/loose';
import type { Beat, GavelCase } from '../data';
import type { Breath } from '../director';
import { spot, type P3 } from './eye';
import own from './materials.json';
import { RAD, at, type FilmSet, type Mark, type Walker } from './set';

export const BENCH: P3 = [0, 2.35, 0]; /** Leaning over, to see the witness past your own lamp. */ const ROUND: P3 = [-0.5, 2.55, -0.45]; const FOLDER: P3 = [-0.05, 1.87, -0.85], BLOCK: P3 = [0.56, 1.86, -0.85], MAGS = 'mags', MOREAU = 'moreau';
/** Half past nine when it starts, two o'clock when the last word is said. */
const hourOf = (c: GavelCase, n: number) => 9.5 + 4.5 * Math.min(1, n / Math.max(1, c.hearing.length));
const clockOf = (h: number) => { const m = Math.round(h * 12) * 5, H = Math.floor(m / 60); return `${((H + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} in the ${H < 12 ? 'morning' : 'afternoon'}`; };

export class Court {
  private room: Crowd | null = null; private hallway: Crowd | null = null; private gavel: Loose | null = null; private base: Loose | null = null; private arm: Wielding | null = null; private stopArm: (() => void) | null = null; private seats = new Map<string, Mark>(); private face_: string | null = null; private flashes = 0; /** You're through the hall, and nobody goes back. */ private walked = false;
  constructor(private s: FilmSet, private c: GavelCase) {
    s.every((dt) => { this.room?.tick(dt); this.hallway?.tick(dt); if (this.flashes > 0) { this.flashes = Math.max(0, this.flashes - dt * 9); s.here?.level({ press: this.flashes }); } });
  }
  /** Fetches everything for the second day. Call it once the first day's afternoon has begun. */
  async ready() {
    const s = this.s, get = (name: string) => loadLoose(s.world, { base: s.o.base, name, own, where: 'sunny' }).then((l) => s.add(l), () => null); [this.gavel, this.base] = await Promise.all([get('gavel'), get('block')]); const R = this.reach; if (this.gavel) void wield(null, this.gavel.group, { home: [BLOCK[0], BLOCK[1] + R.height + R.rest, BLOCK[2] + R.reach] }).then((a) => { this.arm = a; }, (e) => { if (s.here) console.error('Gavel: no arm', e); });
    // Coming back in the night, the hall is next. Its crowd is made before the courtroom's, or you'd stand in the dark while fifty people you can't see yet are made first
    if (!this.walked) this.waiting(); await s.want('court'); this.seating(); if (this.walked) return; await s.want('hall'); if (!this.walked) this.waiting();
  }
  private everyone = (role: string) => this.c.people.filter((p) => p.role === role && !p.dead && this.s.looks.has(p.id)).map((p) => p.id);

  // ————— who sits where —————
  /** Lawyers and the defendant at their tables, the families in front, everyone who will be called behind them, and strangers in whatever is left. */
  private plan() {
    if (this.seats.size) return; const m = this.s.marks('court'), taken = () => new Set([...this.seats.values()].map((v) => this.nameOf(v))), put = (id: string | undefined, mark: string) => { if (id && m[mark] && !this.seats.has(id)) this.seats.set(id, m[mark]); }, d = this.everyone('defendant')[0];
    put(d, 'defence1'); this.everyone('defence').slice(0, 2).forEach((id, i) => put(id, `defence${i + 2}`)); this.everyone('state').slice(0, 3).forEach((id, i) => put(id, `state${i + 1}`)); put(MAGS, 'clerk'); put(MOREAU, 'bailiff');
    const L: string[] = [], R: string[] = []; for (const p of this.c.people) if (!p.dead && this.s.looks.has(p.id) && !this.seats.has(p.id) && !['teddy', MAGS, MOREAU].includes(p.id)) (p.side === 'state' ? L : R).push(p.id); const row = (ids: string[], side: 'L' | 'R') => ids.slice(0, 10).forEach((id, i) => put(id, `row${1 + Math.floor(i / 5)}.${side}${1 + (i % 5)}`)); row(L, 'L'); row(R, 'R');
    // Whoever sits at the aisle is a metre from your elbow on the way in, so they're made as carefully as anybody in the case
    const free = ['row3', 'row4', 'row5', 'row6'].flatMap((r) => (['L', 'R'] as const).map((side) => Object.keys(m).filter((k) => k.startsWith(`${r}.${side}`) && !taken().has(k)).sort((a, b) => Math.abs(m[a][0]) - Math.abs(m[b][0]))[0]).filter(Boolean)); party(free.map((k) => ({ id: `gavel-${this.c.id}-${k}`, words: 'no cane, no bag' })), { set: 'court' }).forEach((p, i) => { this.s.looks.set(`aisle${i}`, seated(p)); put(`aisle${i}`, free[i]); });
  }
  private seat(id: string) { const m = this.seats.get(id); if (!m) return null; const p = this.s.person(id, m, id !== MOREAU); if (!p) return null; p.keep(null); p.look(null); if (/^(state|defence)/.test(this.nameOf(m))) p.table(0.76); return p; }
  private nameOf(m: Mark) { return Object.entries(this.s.marks('court')).find(([, x]) => x === m)?.[0] ?? ''; }
  /** Strangers in the seats nobody has a better claim to. */
  private seating() {
    const s = this.s, m = s.marks('court'); if (this.room || !m['row1.L1']) return; this.plan(); s.early(...this.seats.keys()); for (const id of this.seats.keys()) { const l = s.looks.get(id); if (l && seated(l) !== l) void commission(seated(l)).catch(() => {}); } const taken = new Set([...this.seats.values()]), spots: Spot[] = [];
    for (const [k, v] of Object.entries(m)) { if (taken.has(v)) continue; const r = /^row(\d)\.([LR])(\d)$/.exec(k); if (r) { if (+r[1] === 1 && +r[3] > 4) continue; spots.push({ at: v, sits: true, side: r[2] === 'L' ? 'state' : 'defence' }); } else if (/^press\d$/.test(k)) spots.push({ at: v, sits: false, side: 'press' }); }
    this.room = new Crowd(s.world, { id: `gavel-${this.c.id}`, spots: thin(spots, s.calm ? 30 : 45) }); void this.room.ready.catch((e) => { if (!s.gone) console.error('Gavel: no crowd', e); });
  }
  private waiting() {
    const s = this.s, m = s.marks('hall'), keys = Object.keys(m).filter((k) => /^(bench|stand)/.test(k)); if (this.hallway || !keys.length) return; const spots = keys.filter((k, i) => k.startsWith('stand') || i % 5 < 3).map((k): Spot => ({ at: m[k], sits: k.startsWith('bench'), side: k.startsWith('stand') && +k.slice(5) > 9 ? 'press' : 'state' }));
    this.hallway = new Crowd(s.world, { id: `gavel-hall-${this.c.id}`, spots: thin(spots, s.calm ? 18 : 30) }); void this.hallway.ready.catch((e) => { if (!s.gone) console.error('Gavel: no crowd', e); });
  }
  /** Nobody should walk into an empty courtroom. */
  private full = () => this.room?.ready ?? Promise.resolve();
  /** Everybody where they belong. */
  private fill() {
    const s = this.s; this.standing = false; this.risen.clear(); this.plan(); for (const id of this.seats.keys()) { /* a backpack comes off before its owner sits */ const l = s.looks.get(id); if (l && seated(l) !== l) { s.looks.set(id, seated(l)); s.cast.everyone.get(id)?.dispose(); s.cast.everyone.delete(id); } this.seat(id); } const d = this.everyone('defendant')[0], who = d ? s.cast.everyone.get(d) : null; who?.feel('tense', 0.5);
    this.seating(); if (this.room && s.here) this.room.into(s.here); this.props(); for (const k of ['doorL', 'doorR']) if (s.here?.parts[k]) s.here.parts[k].rotation.y = 0;
  }
  private props() { const s = this.s; this.arm?.into(null); this.stopArm?.(); this.stopArm = null; s.lay(...FOLDER, false); if (!s.here) return; this.base?.into(s.here).put(...BLOCK); const R = this.reach; this.gavel?.into(s.here).put(BLOCK[0] + 0.02, BLOCK[1] + R.rest, BLOCK[2] + R.reach + 0.12, 0.35); this.gavel?.lift(0); }
  private get reach() { const g = this.gavel?.room.head as unknown as { reach?: number; rest?: number } | undefined, b = this.base?.room.head as unknown as { height?: number } | undefined; return { reach: g?.reach ?? 0.205, rest: g?.rest ?? 0.0525, height: b?.height ?? 0.035 }; }
  private standing = false; /** Whoever is still on their way back to their chair. The last word waits for them: nobody walks across it. */ private returning: Promise<void> = Promise.resolve();
  /** Everybody with a name gets up, or sits down again, a heartbeat apart. */
  private up(on: boolean) { const s = this.s; this.standing = on; let i = 0; for (const id of this.seats.keys()) { const p = s.cast.everyone.get(id); if (!p || id === MOREAU) continue; void s.reel.wait(((i++ * 7) % 11) * 0.055).then(() => { if (on) { p.table(null); return p.rise(s.reel); } return p.settle(s.reel).then(() => { if (/^(state|defence)/.test(this.nameOf(this.seats.get(id)!))) p.table(0.76); }); }); } }
  private look(p: THREE.Vector3 | null) { this.room?.look(p); for (const id of this.seats.keys()) this.s.cast.everyone.get(id)?.look(p); }
  private flash() { if (this.s.reel.rushing) return; if (!this.s.calm) this.flashes = 1; this.s.sound.play('flash', 0.7); }

  // ————— the walk in —————
  async hall() {
    const s = this.s; void s.want('court');
    const ok = await s.cutTo('hall', 1, 9, () => { this.waiting(); this.hallway?.into(s.here!); this.hallway?.mood('state', 'murmur', 0.7); s.person(MOREAU, [1.7, 0, -33.9, -20]); s.cut('wide'); }, false, () => Promise.race([this.hallway?.ready ?? Promise.resolve(), new Promise((f) => setTimeout(f, 12000))]));
    if (ok) {
      s.title('The Great Hall', '9:00 the next morning'); await s.drift('wide', { ...s.shot('wide'), p: s.shot('wide').p.clone().add(new THREE.Vector3(0.5, 0.35, -1.2)) }, s.calm ? 2 : 3.6);
      if (!s.calm) { await s.drift('whisper', { ...s.shot('whisper'), fov: 33 }, 2.5); }
      const e = s.sit({ ...s.shot('eye'), p: spot([0, 1.62, -13.5]) }); e.look(spot([0, 2.3, -35]), 0.7); this.hallway?.look(spot([0, 1.62, -20])); s.sound.people(0.5, 1.4); const guard = s.cast.everyone.get(MOREAU); guard?.look(e.at.clone());
      const walk = e.walk([[0.1, 1.62, -20], [0, 1.62, -26], [0, 1.62, -32.4]], 2.3, { ends: ease.soft, seconds: s.calm ? 2.5 : undefined }); void s.reel.wait(2.2).then(() => this.hallway?.look(spot([0, 1.62, -28]))); void s.reel.wait(5.6).then(() => { s.sound.play('great', 0.6); void s.swing('doorL', -86, 1.9, ease.io); return s.swing('doorR', 86, 1.9, ease.io); }); await walk; this.hallway?.into(null);
    }
    this.walked = true; await this.walkIn(); this.hallway?.dispose(); this.hallway = null; s.drop('hall');
  }
  private async walkIn() {
    const s = this.s; const ok = await s.cutTo('court', 1, 9.5, () => { this.fill(); const m = s.mark('enter'); s.sit(shot([m[0], 1.62, m[2]], [0, 2.4, 0], 52, 80)); const p = s.here!.parts; if (p.doorL) p.doorL.rotation.y = -80 * RAD; if (p.doorR) p.doorR.rotation.y = 80 * RAD; }, false, this.full); if (!ok) return;
    s.title('Courtroom One', '9:30 in the morning'); const e = s.eye; e.look(spot([0, 2.5, 0]), 0.6); s.sound.play('rise'); this.room?.mood('state', 'stand'); this.room?.mood('defence', 'stand'); this.up(true); const heads = s.every(() => { if (Math.random() < 0.04) this.look(e.at.clone().setY(1.6)); }); this.look(e.at.clone()); s.sound.people(0.4);
    for (const w of [0.7, 1.25, 1.5, 2.6, 3.3, 4.4]) void s.reel.wait(w).then(() => this.flash());
    if (s.calm) await s.reel.wait(2); else { const gaze = async () => { await s.reel.wait(1.6); e.look(spot([-3, 1.6, -15]), 0.5); await s.reel.wait(1.7); e.look(spot([3.4, 1.55, -11]), 0.45); await s.reel.wait(1.8); e.look(spot([0, 2.5, 0]), 0.5); }; void gaze(); await e.walk([[0, 1.62, -23], [0, 1.62, -17], [0, 1.62, -12.4]], 2.25, { ends: ease.soft }); } heads();
    await this.sitDown(true);
  }
  /** You take your place, and then everybody else may. */
  private async sitDown(walked: boolean) {
    const s = this.s, view = s.shot('bench'); if (walked && !s.calm) { s.sit({ ...view, p: spot([0.3, 2.72, 0.35]) }).look(spot([0, 1.6, -12]), 0.8); this.look(spot(BENCH)); await s.reel.wait(0.5); void s.eye.shift(BENCH, 1.1); await s.reel.wait(0.8); s.sound.play('chair', 0.8); } else s.sit(view).look(spot([0, 1.5, -10]), 0.7);
    void s.reel.wait(0.5).then(() => { s.sound.play('great', 0.35); void s.swing('doorL', 0, 1.6, ease.io); return s.swing('doorR', 0, 1.7, ease.io); }); s.sound.play('rise', 0.7); this.room?.mood('state', 'hush'); this.room?.mood('defence', 'hush'); this.up(false); s.sound.people(0.35); s.eye.lean(46); await s.reel.wait(1.3);
  }

  // ————— the hearing —————
  async bench(n: number) { const s = this.s; const ok = await s.cutTo('court', 1, hourOf(this.c, n), () => { this.fill(); s.sit('bench').look(spot([0, 1.5, -10]), 0.7); this.look(null); }, false, this.full); if (ok) await s.reel.wait(0.4); }
  /** Whoever this part belongs to gets up. */
  async beat(b: Beat, n: number) {
    const s = this.s; if (s.where !== 'court') return; s.hour = hourOf(this.c, n); s.world.at(1, s.hour); s.title(b.kind === 'charges' ? 'The charges' : b.kind === 'witness' ? 'Called to the stand' : b.kind === 'argument' ? 'To the court' : 'The last word', clockOf(s.hour)); const p = s.cast.everyone.get(b.who), e = s.see(); if (!p) return; const home = this.seats.get(b.who);
    if (b.kind === 'witness') {
      const m = s.mark('witness'); void p.rise(s.reel); p.table(null); e.look(() => s.face(p, -0.1), 0.7).lean(30); this.look(s.face(p)); s.sound.play('chair', 0.5); await s.reel.wait(0.75); if (home) { const z = home[2] + 0.55; void p.walk(s.reel, [[home[0] * 0.5, home[1], z], [0, 0, z + 0.2], [0, 0, -10.4]], { haste: 0.2 }); } await s.reel.wait(1.7);
      p.put(m[0], m[1], m[2], m[3] * RAD); p.table(1.0); const w = this.stand(p, m); s.cut(w); p.look(spot([1.4, 2.2, -1.2])); void p.do(s.reel, 'oath'); this.look(s.face(p)); await s.glide({ ...w, fov: w.fov * 0.9 }, 2.4, ease.line); s.sit({ ...s.shot('bench'), p: spot(ROUND) }).look(() => s.face(p, -0.16), 0.8).lean(24); await s.reel.wait(0.4);
    } else if (b.kind === 'argument' && home) {
      const m = s.mark('lectern'); void p.rise(s.reel); p.table(null); e.look(() => s.face(p, -0.1), 0.7).lean(33); this.look(s.face(p)); s.sound.play('chair', 0.5); await s.reel.wait(0.75); await p.walk(s.reel, [...this.round(home), [m[0], m[1], m[2]]], { haste: 0.25, to: m[3] * RAD }); p.table(1.08); s.meetEyes(p); e.lean(20).look(() => s.face(p, -0.08), 0.7); await s.reel.wait(0.3);
    } else if (b.kind === 'last') { e.look(() => s.face(p, -0.08), 0.7).lean(30); await this.returning; void p.rise(s.reel); p.table(null); s.sound.play('chair', 0.6); this.look(s.face(p)); e.look(() => s.face(p, -0.08), 0.6).lean(17); s.meetEyes(p); s.sound.people(0.05); await s.reel.wait(1.5); }
    else { void p.rise(s.reel); p.hold('papers'); e.look(() => s.face(p, -0.08), 0.7).lean(38); this.look(null); await s.reel.wait(0.9); }
  }
  /** The witness from close by, with room over their head however tall they are. */
  private stand(p: Walker, m: Mark): Shot { const w = this.s.shot('witness'), tall = p.body?.size?.tall ?? 1.72; return { ...shot([w.p.x, w.p.y, w.p.z], [m[0], m[1] + tall - 0.47, m[2]], w.fov, w.wide) }; }
  /** They go back to where they were, while you look at something else. */
  async rest(b: Beat) {
    const s = this.s, p = s.cast.everyone.get(b.who); if (!p || s.where !== 'court') return; p.look(null); p.hold(null); this.sitDownAgain();
    // Whoever it hurt is worth a look. After the defence's own witness that's the state's table, which also keeps the empty stand and the seat they go back to out of the picture
    const home = this.seats.get(b.who), hurt = b.kind === 'witness' && home && home[0] > 0 ? this.everyone('state')[0] : this.everyone('defendant')[0], away = hurt && hurt !== b.who ? s.cast.everyone.get(hurt) : null; if (away) s.see().look(() => s.face(away, -0.05), 0.6).lean(b.kind === 'witness' ? 21 : 28); else s.see().look(spot([0, 1.4, -13]), 0.6).lean(44);
    if (s.eye.at.distanceTo(spot(BENCH)) > 0.05) void s.eye.shift(BENCH, 0.9); this.look(null); this.room?.mood(Math.random() < 0.5 ? 'state' : 'defence', 'murmur', 0.4); s.sound.people(0.9); if (b.kind !== 'witness') this.returning = this.back(p, b.kind === 'argument'); await s.reel.wait(1.35); if (b.kind === 'witness') this.seat(b.who); this.room?.mood('state', 'hush'); this.room?.mood('defence', 'hush'); s.sound.people(0.35);
  }
  /** The way from a chair at the lawyers' tables to the open floor: past the end of the table from the nearest chair, behind their neighbours from the others. Never through the table. */
  private round(m: Mark): P3[] { const q = Math.sign(m[0]) || 1, x = Math.abs(m[0]), out: P3[] = [[q * 1.55, 0, m[2] + 0.2], [q * 1.2, 0, m[2] + 1.4]]; return x < 2.7 ? out : [[q * (x - 0.41), 0, m[2] - 0.08], [q * (x - 0.75), 0, m[2] - 0.72], [q * 1.65, 0, m[2] - 0.6], ...out]; }
  /** Back to their own chair, on foot if they went anywhere, and down into it. Stops short if they've been called away or the room is standing. */
  private async back(p: Walker, far: boolean) {
    const s = this.s, m = this.seats.get(p.who.id); if (!m) return; const yaw = m[3] * RAD, up: P3 = [m[0] + Math.sin(yaw) * 0.3, m[1], m[2] + Math.cos(yaw) * 0.3], near = () => s.where === 'court' && !this.standing && p.pose.gait === 'stand' && Math.hypot(p.at.x - up[0], p.at.z - up[2]) < 0.2;
    if (far) { p.table(null); await p.walk(s.reel, [...this.round(m).reverse(), up], { haste: 0.4, to: yaw }); } if (!near()) return; s.sound.play('chair', 0.3); await p.settle(s.reel); if (p.pose.gait === 'sit' && /^(state|defence)/.test(this.nameOf(m))) p.table(0.76);
  }
  /** Whoever stood up at their own chair to speak. They stay up until somebody else speaks, or this part is over: a line stays on screen for as long as the player likes, and nobody sits down in the middle of their own. */
  private risen = new Map<string, Walker>(); private sitting = new Map<string, Promise<void>>();
  private sitDownAgain(but?: string) { for (const [id, p] of [...this.risen]) if (id !== but) { this.risen.delete(id); const done = this.back(p, false).then(() => { if (this.sitting.get(id) === done) this.sitting.delete(id); }); this.sitting.set(id, done); } }
  private async getUp(id: string, p: Walker) { this.risen.set(id, p); await this.sitting.get(id); if (this.risen.get(id) !== p || p.pose.gait !== 'sit') return; p.table(null); this.s.sound.play('chair', 0.35); await p.rise(this.s.reel); }
  /** Whoever speaks from their chair stands up to do it, and you turn to them. */
  speaks(b: Breath | null) {
    const s = this.s; if (s.where !== 'court') return; const p = s.speak(b); if (!b) return; this.sitDownAgain(b.who); if (!p) return; const m = this.seats.get(b.who); if (m && p.at.distanceTo(spot(at(m))) < 0.4 && p.pose.gait === 'sit' && /^(state|defence)[23]?/.test(this.nameOf(m))) void this.getUp(b.who, p);
    const far = p.at.distanceTo(spot(BENCH)); s.see().look(() => s.face(p, -0.1), 0.7).lean(far > 7.5 ? 14.5 : far > 5 ? 17 : 19); s.meetEyes(p);
  }

  // ————— the ruling —————
  /** The defendant's face, as they look when nobody is talking. Taken in the dark on the way down to the folder. */
  private portrait() {
    const s = this.s, id = this.everyone('defendant')[0], p = id ? s.cast.everyone.get(id) : null; if (!p?.body || this.face_) return; const was = s.last, { doing, feel, gaze } = p.pose, pass = () => { for (let i = 0; i < 32; i++) p.tick(1 / 20); };
    // Chin up for the photograph, whatever the last hour has been like: a second and a half goes by, unseen. Then find the face, and have it look at the camera
    p.pose.doing = null; if (feel) p.pose.feel = { ...feel, much: Math.min(feel.much, 0.35) }; p.look(null); pass(); const f = s.face(p), yaw = p.yaw, eye: P3 = [f.x + Math.sin(yaw + 0.22) * 1.02, f.y + 0.02, f.z + Math.cos(yaw + 0.22) * 1.02]; p.look(spot(eye)); p.pose.still = true; pass();
    const view: Shot = { ...shot(eye, [f.x, f.y - 0.045, f.z], 26, 0), sway: 0 };
    s.cut(view); s.world.settle(6, 1 / 20); s.world.picture(460, 460, (canvas) => { const h = canvas.height, w = Math.min(canvas.width, h * 0.8), o = document.createElement('canvas'); o.width = 368; o.height = 460; const g = o.getContext('2d'); if (!g) return; g.drawImage(canvas, (canvas.width - w) / 2, 0, w, h, 0, 0, 368, 460); this.face_ = o.toDataURL('image/jpeg', 0.9); }); p.pose.still = false; p.pose.doing = doing; p.pose.feel = feel; p.look(gaze); pass(); s.cut(was);
  }
  face() { return this.face_; }
  async order() {
    const s = this.s; const ok = s.where === 'court' && !s.atPage; let late = false;
    // The dark only waits so long. If everybody turns up after that, the ruling goes ahead without a photograph: the camera is already on the folder
    if (!ok || !this.face_) { await s.cutTo('court', 1, 14.5, () => { this.fill(); s.sit('bench').look(spot([0, 1.5, -10]), 0.7); }, false, async () => { await this.full(); await s.cast.everyone.get(this.everyone('defendant')[0])?.dressed; if (s.where === 'court' && !late) { this.portrait(); s.sit('bench').look(spot([0, 1.5, -10]), 0.7); } }); late = true; if (s.where !== 'court') return; } s.title('Your ruling', clockOf(14.5)); this.look(spot(BENCH)); s.sound.people(0.12); const e = s.see(); e.look(spot(FOLDER), 0.5); await s.reel.wait(0.9); s.lay(...FOLDER); s.sound.play('folder', 0.6); await s.read(1.2);
  }
  async rise() {
    const s = this.s; if (s.where !== 'court') await s.cutTo('court', 1, 14.75, () => { this.fill(); s.sit('bench'); }, false, this.full); if (s.where !== 'court') return; s.reading = false; s.lay(...FOLDER, false); const e = s.see(); e.look(spot([0, 1.5, -11]), 0.6).lean(48); void e.shift([0, 2.5, -0.02], 1.2); s.sound.play('rise'); this.room?.mood('state', 'stand'); this.room?.mood('defence', 'stand'); this.up(true); this.look(spot(BENCH)); s.sound.people(0.05); await s.reel.wait(1.5);
    const d = s.cast.everyone.get(this.everyone('defendant')[0] ?? ''); if (d) { d.feel('fear', 0.7); s.meetEyes(d); e.look(() => s.face(d, -0.08), 0.55).lean(25); await s.reel.wait(1.0); }
  }
  /** The gavel, held over its block. */
  async block() {
    const s = this.s, g = this.gavel; if (s.where !== 'court' || !g) return; await s.black(true); this.hold(1); this.arm?.into(s.here); if (this.arm) this.stopArm ??= s.every((dt) => this.arm?.tick(dt)); s.cut(shot([-0.12, 2.24, -0.22], [0.62, 1.99, -1.0], 42, 60)); await s.black(false); void s.glide(shot([-0.05, 2.16, -0.3], [0.56, 2.0, -0.98], 40, 56), 7, ease.out);
  }
  /** How far up it is: 0 on the block, 1 raised. */
  private hold(k: number) { const g = this.gavel, R = this.reach; if (!g) return; g.group.rotation.order = 'YXZ'; g.put(BLOCK[0], BLOCK[1] + R.height + R.rest + k * 0.085, BLOCK[2] + R.reach, 0); g.group.rotation.x = k * 0.42; g.lift(k * 0.13 + R.height); }
  async strike(guilty: boolean) {
    const s = this.s; if (s.where !== 'court') return; await s.reel.move(0.34, (k) => this.hold(1 + k * 0.3), ease.out); await s.reel.move(0.085, (k) => this.hold(1.3 * (1 - k)), (x) => x * x); if (!s.reel.rushing) s.sound.play('gavel'); this.flash(); void s.reel.move(0.3, (k) => this.hold(Math.sin(k * Math.PI) * 0.05 * (1 - k)), ease.line); await s.reel.wait(0.75);
    // Half the room, whichever half it is, gets the same amount of joy, and the other half the same amount of the opposite
    const up: Side = guilty ? 'state' : 'defence', down: Side = guilty ? 'defence' : 'state'; this.look(null); this.room?.mood(up, 'cheer', 1); this.room?.mood(down, 'dismay', 1); s.sound.play('gasp'); s.sound.people(4, 0.5); void s.reel.wait(0.35).then(() => { if (!s.reel.rushing) { s.sound.play('cheer'); s.sound.play('dismay', 0.8); } });
    const get = (ids: string[]) => ids.map((id) => s.cast.everyone.get(id)).filter((p): p is Walker => !!p?.shown), d = get(this.everyone('defendant'))[0], law = get(this.everyone('defence'))[0], fam = get(this.everyone('family')), da = get(this.everyone('state')); if (d) { if (guilty) { d.feel('shock', 1); d.keep('slump'); law?.feel('weary', 0.9); if (law) law.keep('comfort', d); } else { d.feel('relief', 1); law?.feel('triumph', 0.8); if (law) void d.embrace(s.reel, law); } } fam.forEach((p, i) => { p.feel(guilty ? 'relief' : 'grief', 1); p.keep(guilty && i % 2 ? 'applaud' : null); if (!guilty) void s.reel.wait(i ? 0.8 : 7.6).then(() => p.keep(i % 2 ? 'slump' : 'head-in-hands'));   // you see the first one's face before they cover it
      }); da.forEach((p) => p.feel(guilty ? 'triumph' : 'contempt', 0.7));
    // Everyone else with a name takes it the way their side does, and no two neighbours alike
    const works = new Set([...this.everyone('investigator'), ...this.everyone('state'), ...this.everyone('defence')]); let i = 0; for (const [id, m] of this.seats) { const p = s.cast.everyone.get(id), row = /^row\d\.([LR])/.exec(this.nameOf(m)); if (!p || !row || fam.includes(p)) continue; const won = (row[1] === 'L') === guilty, k = i++ % 4; p.feel(works.has(id) ? (won ? 'triumph' : k % 2 ? 'contempt' : 'weary') : won ? (['triumph', 'relief', 'triumph', 'calm'] as const)[k] : (['shock', 'grief', 'contempt', 'grief'] as const)[k], 0.9); void s.reel.wait(0.1 + ((i * 5) % 7) * 0.11).then(() => p.keep(works.has(id) ? (won && k % 2 ? 'applaud' : null) : won ? 'applaud' : (['head-in-hands', null, 'slump', null] as const)[k])); }
    for (const w of [0.2, 0.7, 1.4, 1.9, 2.7]) void s.reel.wait(w).then(() => this.flash()); await s.drift(shot([0, 3.7, -5.4], [0, 1.0, -13.2], 44, 74), shot([0, 2.9, -7.0], [0, 1.15, -13.4], 42, 72), 3.6);
    if (d) { const f = s.face(d); await s.drift(shot([f.x - 1.15, f.y + 0.1, f.z + 2.3], [f.x + 0.15, f.y - 0.12, f.z], 32, 46), shot([f.x - 1.0, f.y + 0.06, f.z + 2.05], [f.x + 0.15, f.y - 0.12, f.z], 31, 45), 2.5); }
    if (fam[0]) { const f = s.face(fam[0]); await s.drift(shot([f.x + 0.9, f.y + 0.15, f.z + 1.9], [f.x, f.y - 0.1, f.z], 30, 44), shot([f.x + 0.75, f.y + 0.12, f.z + 1.75], [f.x, f.y - 0.1, f.z], 29, 43), 2.8); }
  }
  dispose() { this.stopArm?.(); this.arm?.dispose(); this.room?.dispose(); this.hallway?.dispose(); }
}
/** Takes spots away evenly until there are few enough. */
function thin<T>(all: T[], most: number): T[] { if (all.length <= most) return all; return all.filter((_, i) => Math.floor(((i + 1) * most) / all.length) > Math.floor((i * most) / all.length)); }
