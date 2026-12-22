// What a kind of weather *is*, as physical amounts. Nothing here draws; every other file in the kit
// reads these numbers. A new kind of weather is one new row in WEATHER.

export interface Conditions {
  // Clouds
  cover: number;      // 0–1: how much of the sky the cloud layer fills
  build: number;      // 0 flat sheet · 0.5 heaped cumulus · 1 storm towers
  base: number;       // km: height of the cloud base
  deep: number;       // km: thickness of the layer
  thick: number;      // 0–2: how solid the cloud is (1 = ordinary)
  wisps: number;      // 0–1: thin ice cloud, very high up
  // Air
  haze: number;       // ×: fine particles in the whole atmosphere (1 = clean country air)
  fog: number;        // per km: extinction at ground level (4 ≈ "can't see past 1 km")
  fogTop: number;     // m: height over which the fog thins out
  dust: number;       // 0–1: how sandy the air is
  heat: number;       // 0–1: shimmer over hot ground
  // Falling
  rain: number;       // 0–1 (1 = cloudburst)
  snow: number;       // 0–1 (1 = whiteout)
  hail: number;       // 0–1
  leaves: number;     // 0–1: things the wind has picked up
  // Ground
  wet: number;        // 0–1: how soaked surfaces are
  puddles: number;    // 0–1: how much of the flat ground is standing water
  settled: number;    // 0–1: lying snow
  frost: number;      // 0–1: ice crystals on everything
  // Movement and events
  wind: number;       // m/s
  gusts: number;      // 0–1: how unsteady the wind is
  lightning: number;  // strikes per minute
  aurora: number;     // 0–1: only ever visible at night
  rainbow: number;    // 0–1: only ever visible opposite a low sun
}

const CALM: Conditions = {
  cover: 0, build: 0.4, base: 1.4, deep: 0.9, thick: 1, wisps: 0,
  haze: 1, fog: 0, fogTop: 60, dust: 0, heat: 0,
  rain: 0, snow: 0, hail: 0, leaves: 0,
  wet: 0, puddles: 0, settled: 0, frost: 0,
  wind: 2, gusts: 0.3, lightning: 0, aurora: 0, rainbow: 0,
};
const w = (c: Partial<Conditions>): Conditions => ({ ...CALM, ...c });

export const WEATHER = {
  clear: w({ wisps: 0.12, wind: 1.6 }),
  fair: w({ cover: 0.34, build: 0.5, base: 1.3, deep: 0.95, wisps: 0.22, wind: 3 }),
  cloudy: w({ cover: 0.6, build: 0.42, base: 1.2, deep: 1.1, wisps: 0.3, haze: 1.3, wind: 4 }),
  overcast: w({ cover: 0.96, build: 0.12, base: 0.9, deep: 0.75, thick: 0.9, haze: 2, fog: 0.05, fogTop: 400, wind: 3 }),
  windy: w({ cover: 0.5, build: 0.36, base: 1.1, deep: 0.8, wisps: 0.5, haze: 1.2, leaves: 1, wind: 14, gusts: 0.9 }),
  mist: w({ cover: 0.12, build: 0.3, wisps: 0.35, haze: 3, fog: 9, fogTop: 7, wet: 0.35, wind: 0.6, gusts: 0.1 }),
  fog: w({ cover: 0.5, build: 0.1, base: 0.6, deep: 0.4, thick: 0.5, haze: 4, fog: 22, fogTop: 90, wet: 0.5, wind: 0.8, gusts: 0.15 }),
  drizzle: w({ cover: 0.98, build: 0.1, base: 0.6, deep: 0.8, haze: 3, fog: 0.8, fogTop: 200, rain: 0.16, wet: 0.75, puddles: 0.22, wind: 2, gusts: 0.2 }),
  rain: w({ cover: 0.97, build: 0.22, base: 0.7, deep: 1.4, thick: 1.1, haze: 3, fog: 0.8, fogTop: 220, rain: 0.5, wet: 1, puddles: 0.5, wind: 5, gusts: 0.5 }),
  downpour: w({ cover: 1, build: 0.35, base: 0.6, deep: 2.2, thick: 1.2, haze: 4, fog: 2.8, fogTop: 190, rain: 1, wet: 1, puddles: 0.78, wind: 7, gusts: 0.6 }),
  thunderstorm: w({ cover: 0.93, build: 0.85, base: 0.7, deep: 3.6, thick: 1.4, haze: 2.6, fog: 0.7, fogTop: 200, rain: 0.72, wet: 1, puddles: 0.62, wind: 11, gusts: 0.95, lightning: 7 }),
  sunshower: w({ cover: 0.5, build: 0.62, base: 1.0, deep: 1.7, thick: 1.1, haze: 1.8, fog: 0.3, fogTop: 300, rain: 0.36, wet: 0.95, puddles: 0.42, wind: 4, gusts: 0.4, rainbow: 1 }),
  clearing: w({ cover: 0.42, build: 0.55, base: 1.0, deep: 1.3, wisps: 0.4, haze: 0.8, fog: 1.1, fogTop: 22, wet: 0.85, puddles: 0.5, wind: 3, rainbow: 0.5 }),
  hail: w({ cover: 0.9, build: 0.9, base: 0.8, deep: 3.2, thick: 1.4, haze: 2, fog: 0.7, fogTop: 220, rain: 0.22, hail: 1, wet: 1, puddles: 0.3, settled: 0.12, wind: 9, gusts: 0.9, lightning: 1.5 }),
  sleet: w({ cover: 1, build: 0.15, base: 0.6, deep: 1.2, haze: 3, fog: 2.6, fogTop: 300, rain: 0.34, snow: 0.34, wet: 1, puddles: 0.45, settled: 0.2, wind: 7, gusts: 0.6 }),
  flurries: w({ cover: 0.72, build: 0.25, base: 0.9, deep: 0.9, wisps: 0.3, haze: 1.3, fog: 0.4, fogTop: 300, snow: 0.22, settled: 0.42, frost: 0.4, wind: 2.2, gusts: 0.4 }),
  snow: w({ cover: 0.98, build: 0.12, base: 0.7, deep: 0.9, thick: 0.9, haze: 2, fog: 2.4, fogTop: 350, snow: 0.55, settled: 0.86, frost: 0.3, wind: 2.4, gusts: 0.3 }),
  blizzard: w({ cover: 1, build: 0.2, base: 0.4, deep: 1.2, haze: 3, fog: 17, fogTop: 220, snow: 1, settled: 1, frost: 0.4, wind: 16, gusts: 1 }),
  frost: w({ cover: 0.08, build: 0.3, wisps: 0.4, haze: 0.7, fog: 0.5, fogTop: 3, frost: 1, settled: 0.1, wind: 0.8, gusts: 0.1, aurora: 1 }),
  heatwave: w({ cover: 0.08, build: 0.6, base: 2.2, deep: 0.8, wisps: 0.1, haze: 5, dust: 0.12, heat: 1, wind: 1.2, gusts: 0.2 }),
  duststorm: w({ cover: 0.25, build: 0.2, haze: 9, fog: 15, fogTop: 320, dust: 1, heat: 0.2, leaves: 0.25, wind: 17, gusts: 1 }),
} satisfies Record<string, Conditions>;

export type WeatherId = keyof typeof WEATHER;
export const WEATHER_IDS = Object.keys(WEATHER) as WeatherId[];
export const CONDITION_KEYS = Object.keys(CALM) as (keyof Conditions)[];
export const isWeather = (s: string): s is WeatherId => Object.prototype.hasOwnProperty.call(WEATHER, s);

/** Partway between two kinds of weather. Fog is mixed as visibility, so it lifts evenly instead of all at the end. */
export function mixConditions(a: Conditions, b: Conditions, t: number): Conditions {
  if (t <= 0) return { ...a };
  if (t >= 1) return { ...b };
  const out = {} as Conditions;
  for (const k of CONDITION_KEYS) out[k] = a[k] + (b[k] - a[k]) * t;
  const e = 0.02;
  out.fog = Math.exp(Math.log(a.fog + e) * (1 - t) + Math.log(b.fog + e) * t) - e;
  return out;
}
