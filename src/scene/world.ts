import * as THREE from "three";
import { zones, secretMark, type ZoneId } from "@/data/profile";
import { heightAt, COVE } from "./terrain";
import { createClothMaterial } from "./shaders";

/** Everything clickable carries userData.pick = { kind, zone? }. */
export type Pick = { kind: "buoy"; zone: ZoneId } | { kind: "lighthouse" } | { kind: "secret" };

const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true, ...extra });

function labelSprite(text: string, color: string) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(10,25,38,0.78)";
  g.beginPath(); g.roundRect(8, 24, 240, 80, 40); g.fill();
  g.fillStyle = color; g.beginPath(); g.arc(56, 64, 26, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#0a1926"; g.font = "700 30px ui-monospace, monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text.slice(0, 1), 56, 66);
  g.fillStyle = "#f4f1e8"; g.font = "600 34px ui-monospace, monospace"; g.textAlign = "left";
  g.fillText(text.slice(1), 96, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  s.scale.set(6, 3, 1);
  return s;
}

/** Walk outward from the cove centre through the zone until we hit land. */
function shorePoint(x: number, z: number) {
  const dx = x - COVE.cx, dz = z - COVE.cz;
  const len = Math.hypot(dx, dz) || 1;
  for (let r = 0; r < 140; r += 1) {
    const px = x + (dx / len) * r, pz = z + (dz / len) * r;
    if (heightAt(px, pz) > 1.2) return new THREE.Vector3(px, heightAt(px, pz), pz);
  }
  return new THREE.Vector3(x, 0, z);
}

export interface WorldProps {
  group: THREE.Group;
  pickables: THREE.Object3D[];
  rings: Map<ZoneId, THREE.Mesh>;
  buoys: Map<ZoneId, THREE.Group>;
  flags: THREE.MeshStandardMaterial[];
  lighthouseBeam: THREE.Mesh;
  lamps: THREE.PointLight[];
  ledMat: THREE.MeshStandardMaterial;
  secret: THREE.Group;
}

export function buildWorld(): WorldProps {
  const group = new THREE.Group();
  const pickables: THREE.Object3D[] = [];
  const rings = new Map<ZoneId, THREE.Mesh>();
  const buoys = new Map<ZoneId, THREE.Group>();
  const flags: THREE.MeshStandardMaterial[] = [];
  const lamps: THREE.PointLight[] = [];

  const ringGeo = new THREE.RingGeometry(0.92, 1, 64);
  ringGeo.rotateX(-Math.PI / 2);

  for (const z of zones) {
    const [x, zz] = z.position;
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 2.2, 12), std(z.buoyColor));
    body.position.y = 0.6;
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.2, 12), std("#1d2b36"));
    top.position.y = 2.3;
    const lampMat = new THREE.MeshStandardMaterial({ color: z.buoyColor, emissive: z.buoyColor, emissiveIntensity: 1.5 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lampMat);
    lamp.position.y = 3.05;
    b.add(body, top, lamp);
    const label = labelSprite(`${z.flag} 0${z.index}`, z.buoyColor);
    label.position.y = 5.6;
    b.add(label);
    b.position.set(x, 0, zz);
    b.userData.pick = { kind: "buoy", zone: z.id } satisfies Pick;
    b.traverse((o) => (o.userData.pick = b.userData.pick));
    group.add(b);
    pickables.push(b);
    buoys.set(z.id, b);

    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: z.buoyColor, transparent: true, opacity: 0.35, depthWrite: false })
    );
    ring.scale.setScalar(z.radius);
    ring.position.set(x, 0.35, zz);
    group.add(ring);
    rings.set(z.id, ring);
  }

  /* --- Start line: committee boat + pin --- */
  const committee = new THREE.Group();
  const ch = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 8), std("#e8e4da"));
  ch.position.y = 0.4;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 3), std("#2a4f6e"));
  cab.position.set(0, 1.6, 0.8);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5), std("#ddd"));
  pole.position.set(0, 3.2, -1.5);
  const orange = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9, 12, 4), createClothMaterial("#ff7a1a", 1));
  orange.position.set(0.7, 5.1, -1.5);
  flags.push(orange.material as THREE.MeshStandardMaterial);
  committee.add(ch, cab, pole, orange);
  committee.position.set(-16, 0, -4);
  committee.rotation.y = 0.2;
  group.add(committee);

  /* --- Marina: pier + moored dinghies --- */
  const marinaShore = shorePoint(...zones[1].position);
  const pier = new THREE.Group();
  const wood = std("#9c7a52");
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3, 0.25, 4), wood);
    plank.position.set(0, 0.9, i * 4);
    pier.add(plank);
    for (const sx of [-1.4, 1.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3), wood);
      post.position.set(sx, -0.3, i * 4);
      pier.add(post);
    }
    if (i % 2 === 1)
      for (const sx of [-4, 4]) {
        const moored = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 4), std(["#e4572e", "#3a86c8", "#f4f1e8"][i % 3]));
        moored.position.set(sx, 0.2, i * 4);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 5), std("#ccc"));
        m.position.set(sx, 2.8, i * 4 - 0.8);
        pier.add(moored, m);
      }
  }
  pier.position.set(marinaShore.x, 0, marinaShore.z);
  pier.lookAt(zones[1].position[0], 0, zones[1].position[1]);
  group.add(pier);
  // restaurant terrace hint (a nod to the case study): awning + warm lamps
  const terrace = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 6), std("#efe4cf"));
  const awning = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.2, 6.5), std("#e4572e"));
  awning.position.y = 3.2;
  terrace.add(floor, awning);
  for (const sx of [-4.5, 4.5]) for (const sz of [-2.7, 2.7]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3), std("#f4f1e8"));
    p.position.set(sx, 1.6, sz);
    terrace.add(p);
  }
  const warm = new THREE.PointLight("#ffb347", 0, 22, 2);
  warm.position.y = 2.6;
  terrace.add(warm);
  lamps.push(warm);
  const tp = shorePoint(marinaShore.x - 8, marinaShore.z - 2);
  terrace.position.copy(tp).setY(tp.y + 0.2);
  group.add(terrace);

  /* --- Chart table hut --- */
  const chartShore = shorePoint(...zones[2].position);
  const hut = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(7, 4, 6), std("#f4f1e8"));
  walls.position.y = 2;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.6, 4), std("#b5523b"));
  roof.position.y = 5.3;
  roof.rotation.y = Math.PI / 4;
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), new THREE.MeshStandardMaterial({ color: "#ffd88a", emissive: "#ffb347", emissiveIntensity: 0.2 }));
  win.position.set(0, 2.2, 3.01);
  hut.add(walls, roof, win);
  hut.position.copy(chartShore);
  hut.lookAt(zones[2].position[0], chartShore.y, zones[2].position[1]);
  group.add(hut);

  /* --- Electronics lab with blinking antenna --- */
  const labShore = shorePoint(...zones[3].position);
  const lab = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 7), std("#dfe6e9"));
  block.position.y = 2.5;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(8.05, 0.5, 7.05), std("#2bb673"));
  stripe.position.y = 4.4;
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 9, 6), std("#9aa5ab", { metalness: 0.5 }));
  ant.position.set(2.5, 9.5, 0);
  const ledMat = new THREE.MeshStandardMaterial({ color: "#ff3b3b", emissive: "#ff2020", emissiveIntensity: 2 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), ledMat);
  led.position.set(2.5, 14.1, 0);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), std("#f4f1e8", { side: THREE.DoubleSide }));
  dish.position.set(-2, 5.6, 0);
  dish.rotation.x = -0.9;
  lab.add(block, stripe, ant, led, dish);
  lab.position.copy(labShore);
  lab.lookAt(zones[3].position[0], labShore.y, zones[3].position[1]);
  group.add(lab);

  /* --- Signal mast with K + international code flags --- */
  const sigShore = shorePoint(...zones[4].position);
  const mast = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 14, 8), std("#f4f1e8"));
  m.position.y = 7;
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 7, 6), std("#f4f1e8"));
  yard.rotation.z = Math.PI / 2;
  yard.position.y = 11.5;
  mast.add(m, yard);
  const flagColors = [
    ["#f2c200", "#1d4fa0"], // K: yellow / blue
    ["#ffffff", "#d71920"],
    ["#1d4fa0", "#ffffff"],
    ["#d71920", "#f2c200"],
  ];
  flagColors.forEach(([a, bcol], i) => {
    const canvas = document.createElement("canvas");
    canvas.width = 64; canvas.height = 48;
    const g = canvas.getContext("2d")!;
    g.fillStyle = a; g.fillRect(0, 0, 32, 48);
    g.fillStyle = bcol; g.fillRect(32, 0, 32, 48);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = createClothMaterial("#ffffff", 1, { map: tex });
    flags.push(mat);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2, 12, 4), mat);
    f.geometry.translate(0.8, 0, 0);
    f.position.set(i < 2 ? -3.2 + i * 0.1 : 0.2, i < 2 ? 10.6 - i * 1.4 : 10.6 - (i - 2) * 1.4, 0);
    if (i >= 2) f.position.x = 0.3;
    mast.add(f);
  });
  mast.position.copy(sigShore);
  group.add(mast);

  /* --- Lighthouse on the eastern headland (click: night easter egg) --- */
  const lh = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 14, 14), std("#f4f1e8"));
  tower.position.y = 7;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.8, 2, 14), std("#c0392b"));
  band.position.y = 9;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.6, 12), new THREE.MeshStandardMaterial({ color: "#fff6c8", emissive: "#ffe38a", emissiveIntensity: 1.2 }));
  lantern.position.y = 14.8;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.6, 12), std("#1d2b36"));
  cap.position.y = 16.4;
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(4, 60, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: "#fff3b0", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  );
  beam.geometry.translate(0, -30, 0);
  beam.rotation.z = Math.PI / 2;
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 14.8;
  beamPivot.add(beam);
  lh.add(tower, band, lantern, cap, beamPivot);
  let lx = 150, lz = 70;
  for (let k = 0; k < 60 && heightAt(lx, lz) < 6; k++) { lx += 1.5; }
  lh.position.set(lx, heightAt(lx, lz) - 0.5, lz);
  lh.userData.pick = { kind: "lighthouse" } satisfies Pick;
  lh.traverse((o) => (o.userData.pick = lh.userData.pick));
  group.add(lh);
  pickables.push(lh);

  /* --- Secret beacon (not on the chart) --- */
  const secret = new THREE.Group();
  const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1.6, 10), std("#111", { emissive: "#7b2cff", emissiveIntensity: 0.4 }));
  sb.position.y = 0.4;
  const crown = new THREE.Mesh(new THREE.TorusKnotGeometry(0.5, 0.12, 48, 8), new THREE.MeshStandardMaterial({ color: "#c9a4ff", emissive: "#7b2cff", emissiveIntensity: 1.6 }));
  crown.position.y = 2;
  secret.add(sb, crown);
  secret.position.set(secretMark.position[0], 0, secretMark.position[1]);
  secret.userData.pick = { kind: "secret" } satisfies Pick;
  secret.traverse((o) => (o.userData.pick = secret.userData.pick));
  group.add(secret);
  pickables.push(secret);

  return { group, pickables, rings, buoys, flags, lighthouseBeam: beam, lamps, ledMat, secret };
}
