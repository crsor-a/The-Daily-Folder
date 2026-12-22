// Where the sun, moon and stars are for the player's clock. Real astronomy (good to a fraction of a degree
// for the sun, about half a degree for the moon), so the moon's phase and the constellations are the true ones tonight.
//
// The place is made up: 44° north, everywhere. Only the clock is the player's own; no location is ever asked for.
export interface Vec { x: number; y: number; z: number } // +x east, +y up, −z north
export interface Heavens {
  sun: Vec; moon: Vec;
  sunAlt: number; moonAlt: number;  // degrees
  phase: number;                    // 0 new · 0.5 full · 1 new again
  moonLit: number;                  // 0–1: share of the disc in sunlight
  /** Turns a star's catalogue direction into a direction in the sky (column-major 3×3). */
  stars: number[];
}

export const LATITUDE = 44;
const R = Math.PI / 180;
const wrap = (d: number) => ((d % 360) + 360) % 360;

/** Hours since local midnight on standard time (summer time taken off), so noon is noon all year. */
export function solarClock(now: Date): number {
  const y = now.getFullYear();
  const std = Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset());
  const summer = (std - now.getTimezoneOffset()) / 60;
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600 + now.getMilliseconds() / 3.6e6 - summer;
}

const horizontal = (ha: number, dec: number, lat: number): Vec => {
  const sh = Math.sin(ha), ch = Math.cos(ha), sd = Math.sin(dec), cd = Math.cos(dec), sl = Math.sin(lat), cl = Math.cos(lat);
  return { x: -cd * sh, y: sl * sd + cl * cd * ch, z: -(cl * sd - sl * cd * ch) };
};

export function heavens(now: Date, latitude = LATITUDE): Heavens {
  const d = now.getTime() / 86400000 - 10957.5; // days since J2000
  const lat = latitude * R, obl = 23.439 * R;
  // Sun
  const g = wrap(357.529 + 0.98560028 * d) * R, q = wrap(280.459 + 0.98564736 * d);
  const lon = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R;
  const sunRA = Math.atan2(Math.cos(obl) * Math.sin(lon), Math.cos(lon)), sunDec = Math.asin(Math.sin(obl) * Math.sin(lon));
  const eqt = ((q * R - sunRA) / R + 540) % 360 - 180;               // equation of time, in degrees
  const sunHA = ((solarClock(now) - 12) * 15 + eqt) * R;
  const lst = sunRA + sunHA;                                          // sidereal angle of the made-up place
  // Moon (the largest few terms of the standard series)
  const L = wrap(218.316 + 13.176396 * d), M = wrap(134.963 + 13.064993 * d) * R, F = wrap(93.272 + 13.22935 * d) * R;
  const D = wrap(297.85 + 12.190749 * d) * R;
  const ml = (L + 6.289 * Math.sin(M) - 1.274 * Math.sin(M - 2 * D) + 0.658 * Math.sin(2 * D) - 0.186 * Math.sin(g) + 0.214 * Math.sin(2 * M)) * R;
  const mb = (5.128 * Math.sin(F) + 0.281 * Math.sin(M + F) + 0.278 * Math.sin(M - F)) * R;
  const moonRA = Math.atan2(Math.sin(ml) * Math.cos(obl) - Math.tan(mb) * Math.sin(obl), Math.cos(ml));
  const moonDec = Math.asin(Math.sin(mb) * Math.cos(obl) + Math.cos(mb) * Math.sin(obl) * Math.sin(ml));
  const sun = horizontal(sunHA, sunDec, lat), moon = horizontal(lst - moonRA, moonDec, lat);
  const phase = wrap((ml - lon) / R) / 360;
  // Stars: catalogue axes (x to the spring equinox, z to the north celestial pole) turned into the sky
  const c = Math.cos(lst), s = Math.sin(lst), sl = Math.sin(lat), cl = Math.cos(lat);
  return {
    sun, moon, phase, sunAlt: Math.asin(sun.y) / R, moonAlt: Math.asin(moon.y) / R,
    moonLit: (1 - Math.cos(phase * 2 * Math.PI)) / 2,
    stars: [-s, cl * c, sl * c, c, cl * s, sl * s, 0, sl, -cl],
  };
}
