import { expect, test } from "vitest";
import { walk } from "./walk";
const home = { level: 0, x: 0, z: 16, pitch: 0, yaw: 0 };
test("same distance at 30 and 120 fps, including diagonal motion", () => {
  for (const frames of [30, 120]) {
    for (const diagonal of [false, true]) {
      const player = walk(home);
      player.keys.add("KeyW");
      if (diagonal) player.keys.add("KeyD");
      for (let i = 0; i < frames; i++) player.tick(1 / frames);
      expect(Math.hypot(player.pose.x, player.pose.z - 16)).toBeCloseTo(2.7, 5);
    }
  }
});
test("a long frame cannot skip a door, and closing reverses before the player", () => {
  const player = walk(home);
  player.interact();
  expect(player.prompt()).toBeUndefined();
  player.keys.add("KeyW");
  player.tick(4);
  expect(player.pose.z).toBeGreaterThan(9.32);
  expect(player.prompt()).toBe("openDoor");
  player.keys.clear();
  player.interact();
  player.tick(1);
  expect(player.angle).toBeCloseTo(Math.PI / 2);
  player.keys.add("KeyW");
  player.tick(0.28);
  player.keys.clear();
  expect(player.pose.z).toBeLessThan(9);
  player.interact();
  player.tick(1);
  expect(player.angle).toBeCloseTo(Math.PI / 2);
  player.keys.add("KeyW");
  player.tick(0.65);
  player.keys.clear();
  player.interact();
  player.tick(1);
  expect(player.angle).toBe(0);
  expect(player.tick(1)).toBe(false);
});
test("glass corners, lamps, access restrictions and look bounds", () => {
  const p = walk({ ...home, x: 10, z: 7 });
  p.keys.add("KeyD");
  p.keys.add("KeyS");
  p.tick(3);
  expect(p.pose.x).toBeLessThan(11.7);
  expect(p.pose.z).toBeLessThan(8.7);
  p.look(1, 8);
  expect(p.pose.pitch).toBeLessThan(Math.PI / 2);
  const staff = walk({ ...home, level: 2, x: 4, z: 0 });
  expect(staff.prompt()).toBe("locked");
  staff.interact();
  staff.keys.add("KeyW");
  staff.tick(2);
  expect(staff.pose.z).toBeGreaterThan(-2);
  const lamp = walk({ ...home, x: 3 });
  lamp.keys.add("KeyW");
  lamp.tick(1);
  expect(lamp.pose.z).toBeGreaterThan(15);
});
