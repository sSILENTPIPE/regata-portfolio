/** Places and distances. Everything the field knows of is in nautical miles from the middle of the picture: x east, y north. */
export type Point = [x: number, y: number];
export type Light = "a" | "f";

const PER_DEGREE = 60; // nautical miles per degree of latitude
const MIDDLE = [39.9035, 3.139] as const;
const COS = Math.cos((MIDDLE[0] * Math.PI) / 180);

export const toXY = (lat: number, lon: number): Point => [(lon - MIDDLE[1]) * PER_DEGREE * COS, (lat - MIDDLE[0]) * PER_DEGREE];
export const toLatLon = (x: number, y: number): [lat: number, lon: number] => [MIDDLE[0] + y / PER_DEGREE, MIDDLE[1] + x / PER_DEGREE / COS];

/** Punta de l'Avançada and Cap de Formentor, with their published characters. */
export const LIGHTS: Record<Light, { at: Point; height: number; character: string }> = {
  a: { at: toXY(39.89972, 3.11056), height: 29, character: "Oc(2) 8s 29m" },
  f: { at: toXY(39.96096, 3.211849), height: 210, character: "Fl(4) 20s 210m" },
};
export const CLUB = toXY(39.9045, 3.0862); // RCN Puerto de Pollença
export const PALMA = toXY(39.5696, 2.6502);

/** The island is drawn five times smaller, round its own middle. */
export const SMALL = 0.2;
const ISLAND = toXY(39.612, 2.905);
export const onIsland = ([x, y]: Point): Point => [(x - ISLAND[0]) * SMALL, (y - ISLAND[1]) * SMALL];

export function bearing(from: Point, to: Point) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  return { miles: Math.hypot(dx, dy), degrees: ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360 };
}
