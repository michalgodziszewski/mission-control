import { PerspectiveCamera, WebGLRenderer } from "three";
import { architecture, type Signs } from "./architecture";
import { arrival, eyeHeight, storey } from "./layout";

export const views = [
  { ...arrival, level: 0, yaw: 0, pitch: 0.16 },
  { x: 1, z: 7, level: 0, yaw: 0.41, pitch: 0 },
  { x: -0.5, z: 5, level: 1, yaw: 0.34, pitch: -0.08 },
  { x: 0, z: 5, level: 2, yaw: 0, pitch: 0 },
];
export type View = (typeof views)[number];
export function createView(canvas: HTMLCanvasElement, signs: Signs) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const world = architecture(signs);
  const camera = new PerspectiveCamera(65, 1, 0.04, 150);
  let current = views[0]!;
  function draw(view: View, angle?: number) {
    if (angle !== undefined) world.doors.get("entry")!.rotation.y = angle;
    current = view;
    camera.position.set(view.x, view.level * storey + eyeHeight, view.z);
    camera.rotation.set(view.pitch, view.yaw, 0, "YXZ");
    renderer.render(world.scene, camera);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    draw(current);
  }
  try {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    resize();
  } catch (error) {
    world.dispose();
    renderer.dispose();
    throw error;
  }
  window.addEventListener("resize", resize);
  return {
    draw,
    dispose() {
      window.removeEventListener("resize", resize);
      world.dispose();
      renderer.dispose();
    },
  };
}
