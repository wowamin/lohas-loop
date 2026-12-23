import { Vector3 } from 'three';

// One game day lasts twelve minutes. World axes are +X east, -X west,
// and +Z south, matching the map projection.
export const SKY_DAY_SECONDS = 12 * 60;
export type SkyClock = { skyHour: number; skyStartedAt: number; skyAutomatic: boolean };
export const skyNow = () => performance.now();
export const wrapSkyHour = (hour: number) => ((hour % 24) + 24) % 24;
export const timeOfDayAt = (hour: number): 'day' | 'night' => {
  const wrapped = wrapSkyHour(hour);
  return wrapped >= 6 && wrapped < 18 ? 'day' : 'night';
};
export function currentSkyHour(clock: SkyClock, now = skyNow()): number {
  const elapsed = clock.skyAutomatic ? Math.max(0, now - clock.skyStartedAt) / 1000 : 0;
  return wrapSkyHour(clock.skyHour + elapsed * 24 / SKY_DAY_SECONDS);
}
export function formatSkyHour(hour: number): string {
  const minutes = Math.floor(wrapSkyHour(hour) * 60 + 1e-6);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

const smoothstep = (a: number, b: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export type CelestialState = {
  hour: number; sun: Vector3; moon: Vector3; daylight: number; twilight: number;
};
export function updateCelestialState(hour: number, target: CelestialState): CelestialState {
  target.hour = wrapSkyHour(hour);
  const angle = (target.hour - 6) / 12 * Math.PI;
  const altitude = Math.sin(angle);
  target.sun.set(Math.cos(angle), altitude * .8, altitude * .25).normalize();
  target.moon.copy(target.sun).negate();
  target.daylight = smoothstep(-.12, .1, target.sun.y);
  target.twilight = (1 - smoothstep(.04, .36, Math.abs(target.sun.y))) * smoothstep(-.18, .02, target.sun.y);
  return target;
}
export function createCelestialState(hour: number): CelestialState {
  return updateCelestialState(hour, { hour, sun: new Vector3(), moon: new Vector3(), daylight: 1, twilight: 0 });
}
