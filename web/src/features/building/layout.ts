export type Point = { x: number; z: number };
export type Block = Point & {
  width: number;
  depth: number;
  kind: "wall" | "glass" | "desk" | "rack" | "planter" | "seat" | "lamp";
};
type Stop = Point & { id: string };
export type Door = Stop & {
  width: number;
  access: "public" | "staff" | "lift";
};
export type Floor = {
  level: number;
  elevation: number;
  solids: Block[];
  doors: Door[];
  stops: Stop[];
};
export const storey = 4;
export const eyeHeight = 1.65;
export const doorHeight = 2.1;
export const radius = 0.32;
export const arrival = { x: 0, z: 23 };

function buildFloor(level: number): Floor {
  const solids: Block[] = [];
  const doors: Door[] = [];
  const stops: Stop[] = [];
  function box(
    kind: Block["kind"],
    x: number,
    z: number,
    width: number,
    depth: number,
  ) {
    solids.push({ kind, x, z, width, depth });
  }
  function partition(z: number, kind: Block["kind"], openings: Door[]) {
    let edge = -12;
    for (const door of openings) {
      const end = door.x - door.width / 2;
      box(kind, (edge + end) / 2, z, end - edge, 0.18);
      doors.push(door);
      edge = end + door.width;
    }
    box(kind, (12 + edge) / 2, z, 12 - edge, 0.18);
  }
  for (const x of [-12, 12]) box("glass", x, 0, 0.2, 18);
  box("wall", 0, -9, 24, 0.2);
  partition(
    9,
    "glass",
    level === 0
      ? [{ id: "entry", x: 0, z: 9, width: 1.8, access: "public" }]
      : [],
  );
  const equipment = level === 2;
  const service: Door[] = [];
  if (equipment) {
    box("wall", 0, -5.5, 0.2, 7);
    for (const x of [-4, 4]) {
      const id = x < 0 ? "E-204" : "E-206";
      service.push({ id, x, z: -2, width: 1.6, access: "staff" });
      stops.push({ id, x, z: -4 });
      for (const side of [-1, 1]) box("rack", x + side * 1.6, -6, 1, 4);
    }
  }
  for (const x of [-7, 7]) box("wall", x, -5.5, 0.2, 7);
  partition(-2, "wall", [
    { id: "stairs-" + level, x: -9, z: -2, width: 1.6, access: "staff" },
    ...service,
    { id: "lift-" + level, x: 9, z: -2, width: 2, access: "lift" },
  ]);
  for (const x of [-9, 9])
    stops.push({ id: (x < 0 ? "landing-" : "call-") + level, x, z: 0 });
  if (level === 0) {
    stops.push({ id: "arrival", ...arrival }, { id: "reception", x: -3, z: 3 });
    box("desk", -3, 1, 5, 1.15);
    for (const x of [-3, 3])
      for (const z of [11, 15, 19, 23]) box("lamp", x, z, 0.18, 0.18);
    for (const x of [-6, 6]) box("planter", x, 12, 4, 1.4);
    for (const z of [2, 6]) box("seat", 6, z, 3, 1);
  } else if (level === 1) {
    stops.push({ id: "N-12", x: -3, z: 3 });
    for (const x of [-8, -3, 3, 8])
      for (const z of [1, 6]) box("desk", x, z, 3, 1);
  }
  return { level, elevation: storey * level, solids, doors, stops };
}
export const building = [0, 1, 2].map(buildFloor);
export function blocked(point: Point, floor: Floor) {
  return (
    Math.abs(point.x) > 16 ||
    point.z > 28 ||
    point.z < -9 ||
    floor.solids.some(
      (b) =>
        Math.abs(point.x - b.x) < b.width / 2 + radius &&
        Math.abs(point.z - b.z) < b.depth / 2 + radius,
    )
  );
}

// Sample walkable space at half-metre intervals with unlocked doors open.
function reachable(floor: Floor, start: Point) {
  const key = ({ x, z }: Point) => x + ":" + z;
  const seen = new Set<string>();
  const queue = [start];
  for (const p of queue) {
    if (seen.has(key(p)) || blocked(p, floor)) continue;
    seen.add(key(p));
    for (const delta of [-0.5, 0.5])
      queue.push({ x: p.x + delta, z: p.z }, { x: p.x, z: p.z + delta });
  }
  return (point: Point) => seen.has(key(point));
}
export function validate(floors: Floor[]) {
  const ids = new Set<string>();
  for (const [index, floor] of floors.entries()) {
    if (floor.level !== index || floor.elevation !== index * storey)
      throw Error("Elevation mismatch");
    for (const stop of floor.stops) {
      if (ids.has(stop.id)) throw Error("Duplicate location");
      ids.add(stop.id);
    }
    const canReach = reachable(floor, { x: 0, z: 4 });
    for (const prefix of ["stairs", "lift"]) {
      const door = floor.doors.find((d) => d.id === prefix + "-" + index);
      const landing = floor.stops.find(
        (s) => s.id === (prefix === "stairs" ? "landing-" : "call-") + index,
      );
      if (
        !door ||
        !landing ||
        door.x !== landing.x ||
        !canReach({ x: door.x, z: door.z - 0.5 })
      )
        throw Error("Orphan landing");
    }
    if (!floor.stops.every(canReach)) throw Error("Unreachable location");
  }
  for (const id of ["arrival", "reception", "N-12", "E-204", "E-206"])
    if (!ids.has(id)) throw Error("Missing location");
}
