import { blocked, building, radius, type Point, type Door } from "./layout";
import type { View } from "./view";

const open = Math.PI / 2;
const speed = 2.7;
function touches(p: Point, door: Door, angle: number) {
  const x = p.x - door.x + door.width / 2,
    z = p.z - door.z;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const along = Math.min(door.width, Math.max(0, x * cos - z * sin));
  return Math.hypot(x - along * cos, z + along * sin) < radius + 0.05;
}
export function walk(start: View) {
  const pose = { ...start };
  const floor = building[pose.level]!;
  const entry = floor.doors.find((d) => d.access === "public");
  const keys = new Set<string>();
  let angle = 0,
    target = 0;
  function nearby() {
    return floor.doors.find(
      (d) => Math.hypot(d.x - pose.x, d.z - pose.z) < 2.3,
    );
  }
  function prompt() {
    const door = nearby();
    if (!door) return;
    if (door !== entry) return "locked";
    return target ? "closeDoor" : "openDoor";
  }
  function interact() {
    if (entry && nearby() === entry) target = target ? 0 : open;
  }
  function clear(p: Point) {
    return (
      !blocked(p, floor) &&
      !floor.doors.some((d) => touches(p, d, d === entry ? angle : 0))
    );
  }
  function look(yaw: number, pitch: number) {
    pose.yaw += yaw;
    pose.pitch = Math.max(-1.35, Math.min(1.35, pose.pitch + pitch));
  }
  const axis = (a: string, b: string) =>
    Number(keys.has(a)) - Number(keys.has(b));
  function tick(seconds: number) {
    if (!keys.size && angle === target) return false;
    const forward = axis("KeyW", "KeyS"),
      right = axis("KeyD", "KeyA");
    const length = Math.max(1, Math.hypot(forward, right));
    // Small time slices keep both the player and the leaf on the near side of a collision.
    const steps = Math.ceil(seconds * 120);
    for (let i = 0; i < steps; i++) {
      const dt = seconds / steps;
      look(
        axis("ArrowLeft", "ArrowRight") * dt * 1.7,
        axis("ArrowUp", "ArrowDown") * dt * 1.2,
      );
      if (entry && angle !== target) {
        const next =
          angle +
          Math.sign(target - angle) *
            Math.min(Math.abs(target - angle), dt * 2);
        if (touches(pose, entry, next)) target = target === 0 ? open : angle;
        else angle = next;
      }
      const cos = Math.cos(pose.yaw),
        sin = Math.sin(pose.yaw);
      const distance = (speed * dt) / length;
      const x = pose.x + (right * cos - forward * sin) * distance;
      const z = pose.z - (right * sin + forward * cos) * distance;
      if (clear({ x, z: pose.z })) pose.x = x;
      if (clear({ x: pose.x, z })) pose.z = z;
    }
    return true;
  }
  return {
    pose,
    keys,
    tick,
    look,
    prompt,
    interact,
    get angle() {
      return angle;
    },
  };
}
