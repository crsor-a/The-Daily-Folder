// Getting in and out of a car. Out: they swing round on the seat, put one foot over the sill and then the other, duck under the roof and stand up. In is the same thing backwards, which is how people really do it.
import * as THREE from 'three';
import type { Reel } from '../voxel/film';
import type { Person } from '../voxel/walkers';
import { clamp, mix, smooth, type P3 } from './sdf';

/** Where somebody sits or stands: x, y, z, and the way they face in degrees. A seat's y is the top of its cushion; everywhere else it's the ground. */
export type Seat = [number, number, number, number];
/** What a puppet needs to know while somebody is in a car, or on their way in or out of one. */
export interface Riding {
  /** 0 in the seat, 1 standing beside the car. */ k: number;
  /** Which side their door is: 1 on their left, -1 on their right. */ door: number;
  /** How high the cushion is above the ground, and how much room there is over it. */ seat: number; room: number;
  /** In the scene: where each foot goes (left, right) and which way it points, and where a hand pushes off from the cushion. */ feet: [THREE.Vector3, THREE.Vector3]; turn: [number, number]; push: THREE.Vector3;
  /** They're driving. */ wheel: boolean;
}
export interface Ride { /** Hands on the wheel. */ wheel?: boolean; /** Metres from the cushion to the roof. */ room?: number }
/** How long it takes. */
export const DOOR = 2.7;
/** How far from the middle of the seat they stand up: just clear of the side of the car. */
const CLEAR = 0.66;

const flat = (yaw: number) => new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Puts them somewhere between sitting in the car and standing beside it. */
function pose(p: Person<any>, seat: Seat, ground: number, door: number, k: number, o: Ride) {
  const ys = (seat[3] * Math.PI) / 180, on = flat(ys), out = flat(ys + (door * Math.PI) / 2), at = new THREE.Vector3(seat[0], ground, seat[2]), high = seat[1] - ground, mid = (a: number, b: number) => smooth(a, b, k), turn = mid(0.05, 0.42), yaw = ys + ((door * Math.PI) / 2) * turn, slide = 0.13 * mid(0.1, 0.42) + (CLEAR - 0.13) * mid(0.48, 0.84);
  const P = (ahead: number, side: number, y: number) => at.clone().addScaledVector(on, ahead).addScaledVector(out, side).setY(ground + y), old = p.pose.car, floor = Math.max(0.12, high - 0.31), car: Riding = old ?? { k, door, seat: high, room: 0.9, feet: [new THREE.Vector3(), new THREE.Vector3()], turn: [0, 0], push: new THREE.Vector3(), wheel: false };
  car.k = k; car.door = door; car.seat = high; car.room = o.room ?? 0.9; car.wheel = !!o.wheel; car.push.copy(P(-0.2, 0.06, high + 0.045));
  // The foot nearer the door goes first. It lands towards the back of the car, and the other in front of it
  [0, 1].forEach((i) => {
    const left = i === 0 ? 1 : -1, first = left === door, e = first ? mid(0.1, 0.34) : mid(0.25, 0.5), a: P3 = [0.66, first ? 0.11 : -0.11, floor], b: P3 = [first ? -0.1 : 0.1, CLEAR, 0], via: P3 = [0.5, 0.36, Math.max(floor, high * 0.72) + 0.4], u = 1 - e, w = [u * u, 2 * u * e, e * e], q = [0, 1, 2].map((n) => w[0] * a[n] + w[1] * via[n] + w[2] * b[n]);
    car.feet[i].copy(P(q[0], q[1], q[2])); car.turn[i] = ys + ((door * Math.PI) / 2) * e;
  });
  p.pose.car = car; p.pose.gait = 'car'; p.at.copy(P(0, slide, 0)); p.yaw = yaw;
}
const doorSide = (seat: Seat, beside: Seat) => { const ys = (seat[3] * Math.PI) / 180, l = flat(ys + Math.PI / 2); return (beside[0] - seat[0]) * l.x + (beside[2] - seat[2]) * l.z >= 0 ? 1 : -1; };
const foot = (seat: Seat, ground: number, door: number): P3 => { const o = flat((seat[3] * Math.PI) / 180 + (door * Math.PI) / 2); return [seat[0] + o.x * CLEAR, ground, seat[2] + o.z * CLEAR]; };

/** In the seat at once, and carried along with it: call it every frame while the car moves. */
export function ride(p: Person<any>, seat: Seat, o: Ride = {}) { p.stand(); p.put(seat[0], seat[1] - 0.55, seat[2], (seat[3] * Math.PI) / 180); pose(p, seat, seat[1] - 0.55, p.pose.car?.door ?? 1, 0, o); }
/** Out of the seat to a spot beside the car. The door has to be open already; which side it's on is worked out from the two places. */
export async function getOut(reel: Reel, p: Person<any>, seat: Seat, beside: Seat, o: Ride = {}) {
  const door = doorSide(seat, beside), ground = beside[1], to = (beside[3] * Math.PI) / 180, up = foot(seat, ground, door); p.put(seat[0], ground, seat[2], (seat[3] * Math.PI) / 180); pose(p, seat, ground, door, 0, o); const car = p.pose.car;
  await reel.move(DOOR, (k) => { if (p.pose.car === car) pose(p, seat, ground, door, k, o); }, (x) => x); if (p.pose.car !== car) return; p.pose.car = null; p.stand();
  if (Math.hypot(beside[0] - up[0], beside[2] - up[2]) > 0.12) await p.walk(reel, [[beside[0], beside[1], beside[2]]], { to }); else await p.face(reel, to, 0.25 + 0.3 * Math.abs(wrap(to - p.yaw)));
}
/** From wherever they stand to beside the car, round with their back to the seat, and in. */
export async function getIn(reel: Reel, p: Person<any>, seat: Seat, beside: Seat, o: Ride = {}) {
  const door = doorSide(seat, beside), ground = beside[1], up = foot(seat, ground, door), yaw = (seat[3] * Math.PI) / 180 + (door * Math.PI) / 2, far = Math.hypot(up[0] - p.at.x, up[2] - p.at.z);
  if (far > 0.05) await p.walk(reel, far > 1.2 ? [[beside[0], beside[1], beside[2]], up] : [up], { to: yaw }); else await p.face(reel, yaw, 0.25 + 0.3 * Math.abs(wrap(yaw - p.yaw)));
  pose(p, seat, ground, door, 1, o); const car = p.pose.car; await reel.move(DOOR, (k) => { if (p.pose.car === car) pose(p, seat, ground, door, 1 - k, o); }, (x) => x);
}
/** How the body goes with it: how far up from the seat, and how it leans, forwards and to its left. It leans back to fit under the roof, comes round low past the edge of it, and straightens outside. back: how far back they have to lean to fit. */
export function leaning(k: number, door: number, back: number) {
  const way = Math.PI * smooth(0.06, 0.4, k), much = mix(back, 1.02, smooth(0.2, 0.5, k)) * (1 - smooth(0.62, 0.95, k)), tuck = Math.sin(way);
  return { rise: smooth(0.5, 0.88, k), bend: -Math.cos(way) * much, list: door * tuck * Math.max(0.42, much) * 0.9, tuck: 0.55 * tuck + 0.2 * smooth(0.36, 0.5, k) * (1 - smooth(0.6, 0.8, k)), feet: smooth(0.84, 1, k), knees: 0.9 * clamp(1 - k * 1.9) + 0.25 };
}
