import * as T from "three";
import { building, doorHeight, storey } from "./layout";

export type Signs = {
  brand: string;
  reception: string;
  operations: string;
  equipment: string;
  lift: string;
  stairs: string;
  entry: string;
};
const frame = 0x203042,
  teal = 0x47f5cc,
  gold = 0xffd49a,
  white = 0xe6faff;

export function architecture(signs: Signs) {
  const scene = new T.Scene();
  const cube = new T.BoxGeometry();
  const panels = new T.MeshLambertMaterial();
  const glass = new T.MeshBasicMaterial({
    color: 0x74d9ff,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const lit = new T.MeshBasicMaterial();
  const batches = new Map<
    T.Material,
    { matrix: T.Matrix4; color: T.Color }[]
  >();
  const doors = new Map<string, T.Group>();
  const textures: T.CanvasTexture[] = [];
  const shade = new T.MeshBasicMaterial({
    color: 0x091624,
    opacity: 0.17,
    transparent: true,
    depthWrite: false,
  });
  const materials: T.Material[] = [panels, glass, lit, shade];
  let base = 0;
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    material: T.Material = panels,
  ) {
    const batch = batches.get(material) ?? [];
    batch.push({
      matrix: new T.Matrix4().makeScale(w, h, d).setPosition(x, y + base, z),
      color: new T.Color(c),
    });
    batches.set(material, batch);
  }
  function label(
    text: string,
    x: number,
    y: number,
    z: number,
    width: number,
    color = "#a1ffe3",
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 112;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#102330";
    ctx.fillRect(0, 0, 768, 112);
    ctx.fillStyle = color;
    ctx.font = "bold 72px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(text, 384, 82, 720);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    textures.push(texture);
    const ink = new T.MeshBasicMaterial({ map: texture });
    materials.push(ink);
    const sign = new T.Mesh(cube, ink);
    sign.position.set(x, y + base, z);
    sign.scale.set(width, (width * 112) / 768, 0.035);
    scene.add(sign);
  }
  // Distant city blocks and lit office windows.
  for (let i = 0; i < 42; i++) {
    const a = i * 2.4,
      r = 43 + (i % 7) * 4,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      h = 9 + ((i * 17) % 32);
    box(x, h / 2, z, 7, h, 7, 0x263552);
    for (let row = 1; row < h; row += 2.4) {
      const hue = (i + Math.floor(row)) % 4 ? 0x6199c2 : gold;
      box(x, row, z - Math.sign(z) * 3.51, 5, 0.46, 0.02, hue, lit);
      box(x - Math.sign(x) * 3.51, row, z, 0.02, 0.46, 5, hue, lit);
    }
  }
  box(0, -0.24, 0, 120, 0.4, 120, 0x394659);
  for (let i = -9; i <= 9; i++)
    for (let j = 0; j < 12; j++)
      box(
        i * 2,
        -0.03,
        10 + j * 2,
        1.98,
        0.06,
        1.98,
        (i + j) % 3 ? 0x63768a : 0x687d91,
      );
  for (const side of [-1, 1]) {
    box(side * 2, 0.01, 18, 0.055, 0.02, 18, teal, lit);
    for (const z of [11, 15, 19, 23]) {
      box(side * 3, 0.37, z, 0.17, 0.74, 0.17, frame);
      box(side * 3, 0.7, z, 0.18, 0.1, 0.18, gold, lit);
    }
  }
  for (const floor of building) {
    base = floor.elevation;
    const level = floor.level;
    box(0, -0.09, 0, 24, 0.18, 18, level === 1 ? 0x465269 : 0x8897a5);
    for (let i = -11; i < 12; i++) box(i, 0.002, 0, 0.009, 0.004, 18, 0x586776);
    for (let i = -8; i < 9; i++) box(0, 0.002, i, 24, 0.004, 0.009, 0x586776);
    box(0, 3.8, 0, 24.5, 0.4, 18.55, frame);
    for (let i = -11; i <= 11; i += 2) {
      box(i, 1.8, 9, 0.09, 3.6, 0.24, frame);
      box(i, 3.53, 3.5, 0.075, 0.05, 10, level === 2 ? white : gold, lit);
    }
    for (const s of floor.solids) {
      const { x, z, width: w, depth: d } = s;
      if (s.kind !== "glass")
        for (let i = 1; i <= 5; i++)
          box(
            x,
            0.008 + i * 0.001,
            z,
            w + i * 0.14,
            0.001,
            d + i * 0.14,
            0xffffff,
            shade,
          );
      switch (s.kind) {
        case "glass":
          box(x, 1.8, z, w, 3.6, d, white, glass);
          break;
        case "wall":
          box(x, 1.8, z, w, 3.6, d, level === 2 ? 0x506079 : 0x314761);
          box(x, 0.15, z, w + 0.02, 0.3, d + 0.02, frame);
          box(x, 3.18, z, w + 0.01, 0.055, d + 0.01, teal, lit);
          break;
        case "desk":
          if (level === 1) {
            for (const side of [-1, 1]) {
              box(x + side * 1.29, 0.47, z, 0.08, 0.94, 0.85, frame);
              box(x + side * 1.29, 0.05, z, 0.17, 0.1, 0.97, 0x8999af);
            }
            box(x, 0.64, z, w - 0.3, 0.36, 0.05, frame);
            box(x, 0.98, z + 0.5, w, 0.045, 0.02, 0xae8657);
            box(x, 1.04, z + 0.36, 0.56, 0.035, 0.18, 0x18202d);
            for (let row = 0; row < 4; row++)
              for (let col = 0; col < 14; col++)
                box(
                  x - 0.25 + col * 0.038,
                  1.06,
                  z + 0.3 + row * 0.037,
                  0.031,
                  0.012,
                  0.03,
                  0x72889a,
                );
            box(x + 0.47, 1.05, z + 0.36, 0.07, 0.045, 0.12, frame);
          } else {
            box(x, 0.46, z, w - 0.1, 0.92, d - 0.1, 0x945a38);
            for (let u = -w / 2 + 0.1; u < w / 2; u += 0.13)
              box(x + u, 0.46, z + d / 2, 0.055, 0.92, 0.065, 0xd39860);
            box(x, 0.08, z + d / 2 + 0.04, w - 0.12, 0.04, 0.04, gold, lit);
          }
          box(x, 0.97, z, w, 0.1, d, 0x172636);

          for (const offset of [-0.56, 0.56]) {
            box(x + offset, 1.22, z, 0.07, 0.45, 0.08, frame);
            box(x + offset, 1.47, z, 1.03, 0.58, 0.07, frame);
            box(x + offset, 1.47, z + 0.04, 0.96, 0.52, 0.02, 0x102032, lit);
            for (let j = 0; j < 8; j++)
              box(
                x + offset - 0.36 + j * 0.1,
                1.4,
                z + 0.06,
                0.055,
                0.06 + ((j * 7) % 5) * 0.045,
                0.01,
                j === 3 ? gold : teal,
                lit,
              );
          }
          break;
        case "rack":
          box(x, 1.1, z, w, 2.2, d, 0x111921);
          for (let i = 0; i < 20; i++) {
            box(
              x,
              0.18 + i * 0.095,
              z + d / 2,
              w - 0.08,
              0.078,
              0.04,
              0x435467,
            );
            box(
              x + 0.33,
              0.18 + i * 0.095,
              z + d / 2 + 0.03,
              0.07,
              0.025,
              0.02,
              i === 8 ? gold : teal,
              lit,
            );
          }
          break;
        case "planter":
          box(x, 0.4, z, w, 0.8, d, frame);
          for (let j = 0; j < 23; j++)
            box(
              x - w / 2 + 0.12 + j * 0.17,
              0.87,
              z + Math.sin(j) * 0.31,
              0.27,
              0.4 + ((j * 17) % 9) * 0.055,
              0.46,
              j % 2 ? 0x2d836c : 0x458459,
            );
          break;
        case "seat":
          box(x, 0.34, z, w, 0.5, d, 0x198781);
          box(x, 0.72, z - 0.4, w, 0.68, 0.22, 0x196465);
      }
    }
    for (const door of floor.doors) {
      const { x, z, width: w, id } = door;
      if (level === 2) {
        for (const side of [-1, 1])
          box(x + (side * w) / 2, 0.017, -1, 0.05, 0.01, 2, gold, lit);
        box(x, 0.017, 0, w, 0.01, 0.05, gold, lit);
        box(x + w / 2 + 0.25, 1.28, z + 0.14, 0.22, 0.33, 0.09, frame);
        box(x + w / 2 + 0.25, 1.38, z + 0.19, 0.16, 0.03, 0.01, teal, lit);
      }
      const lift = door.access === "lift";
      const entry = door.access === "public";
      box(x, (3.6 + doorHeight) / 2, z, w, 3.6 - doorHeight, 0.2, frame);
      for (const side of [-1, 1])
        box(x + (side * w) / 2, 1.05, z, 0.075, doorHeight, 0.26, frame);
      const title = entry
        ? signs.entry
        : lift
          ? signs.lift
          : id.startsWith("stairs")
            ? signs.stairs
            : id;
      label(title, x, 2.47, z + 0.13, w + 0.22);
      const pivot = new T.Group();
      pivot.position.set(x - w / 2, base, z);
      const leaf = (
        offset: number,
        y: number,
        width: number,
        height: number,
        material: T.Material,
      ) => {
        const m = new T.Mesh(cube, material);
        m.position.set(offset, y, 0);
        m.scale.set(width, height, 0.08);
        pivot.add(m);
      };
      const metal = new T.MeshLambertMaterial({
        color: lift ? 0x95a6ba : 0x274159,
      });
      materials.push(metal);
      leaf(w / 2, 1.05, w, doorHeight, entry ? glass : metal);
      for (const offset of [0, w]) leaf(offset, 1.05, 0.065, doorHeight, metal);
      leaf(lift ? w / 2 : w - 0.2, 1, 0.045, lift ? 2 : 0.55, lit);
      scene.add(pivot);
      doors.set(id, pivot);
    }
    label(
      [signs.reception, signs.operations, signs.equipment][level]!,
      0,
      2.52,
      -1.85,
      4.7,
    );
    if (level === 0) label(signs.reception, -3, 0.58, 1.66, 2.6);
    if (level === 1) label("N-12", -3, 0.64, 1.04, 1.8);
  }
  base = 0;
  box(0, 3.15, 10.8, 10, 0.26, 4, frame);
  for (const x of [-4, -2, 0, 2, 4])
    box(x, 3, 10.8, 0.07, 0.04, 3.65, gold, lit);
  label(signs.brand, 0, 3.69, 12.85, 7.4);
  for (let i = 0; i < 6; i++) {
    const y = building.length * storey + i * 3.4;
    box(0, y + 1.7, 0, 23, 3.4, 17, 0x172a42);
    for (let j = -5; j <= 5; j++) {
      box(
        j * 2,
        y + 1.7,
        8.52,
        1.83,
        2.68,
        0.04,
        (i * 7 + j * 3) % 5 ? 0x365778 : gold,
        lit,
      );
      box(j * 2, y + 1.7, 8.57, 0.05, 2.72, 0.05, frame);
    }
  }
  for (const [material, batch] of batches) {
    const mesh = new T.InstancedMesh(cube, material, batch.length);
    batch.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    scene.add(mesh);
  }
  scene.add(new T.HemisphereLight(0xfff4ee, 0x99b3ce, 1.8));
  const sun = new T.DirectionalLight(0xffe6c6, 1.7);
  sun.position.set(-6, 8, 4);
  scene.add(sun);
  scene.fog = new T.FogExp2(0x9b90af, 0.018);
  return {
    scene,
    doors,
    dispose() {
      scene.traverse((m) => {
        if (m instanceof T.InstancedMesh) m.dispose();
      });
      cube.dispose();
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
