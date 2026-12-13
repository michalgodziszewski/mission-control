import { expect, test } from "vitest";
import { building, validate, blocked } from "./layout";

test("both vertical routes reach every shift stop through real openings", () => {
  expect(() => validate(building)).not.toThrow();
  for (const floor of building) {
    for (const door of floor.doors) expect(blocked(door, floor)).toBe(false);
    expect(blocked({ x: 12, z: 2 }, floor)).toBe(true);
  }
});
test("rejects duplicate plates and missing locations", () => {
  const copy = structuredClone(building);
  copy[2]!.stops.push({ id: "E-204", x: 4, z: 0 });
  expect(() => validate(copy)).toThrow("Duplicate");
  expect(() => validate(building.slice(0, 2))).toThrow("Missing");
});
test("rejects floating floors and broken lift and stair connections", () => {
  for (const id of ["stairs-1", "lift-1"]) {
    const copy = structuredClone(building);
    copy[1]!.doors = copy[1]!.doors.filter((d) => d.id !== id);
    expect(() => validate(copy)).toThrow("Orphan");
  }
  const copy = structuredClone(building);
  copy[1]!.elevation = 3;
  expect(() => validate(copy)).toThrow("Elevation");
});
test("detects an obstructed workstation even with its ID intact", () => {
  const copy = structuredClone(building);
  copy[1]!.solids.push({ kind: "wall", x: -3, z: 3, width: 2, depth: 2 });
  expect(() => validate(copy)).toThrow("Unreachable");
});
