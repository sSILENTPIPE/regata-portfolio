import * as THREE from "three";

import { fbm, hash, heightAt, smooth, COVE } from "./height";
export { heightAt, COVE };

/* ---------------- geometry ---------------- */

const SAND = new THREE.Color("#e9d7a8");
const SCRUB = new THREE.Color("#8d9a55");
const PINE = new THREE.Color("#4d6b3a");
const ROCK = new THREE.Color("#b9ab93");
const ROCK_DARK = new THREE.Color("#8f826e");
const SEABED = new THREE.Color("#c9bb8c");

export function buildTerrain(size = 560, seg = 220) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const n = fbm(x * 0.08, z * 0.08, 2);
    if (h < -0.6) c.copy(SEABED);
    else if (h < 1.6) c.copy(SAND);
    else if (h < 9) c.copy(SCRUB).lerp(PINE, n);
    else if (h < 30) c.copy(PINE).lerp(ROCK, smooth(14, 30, h) * 0.8 + n * 0.2);
    else c.copy(ROCK).lerp(ROCK_DARK, n);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "terrain";
  return mesh;
}

/** Height texture used by the water shader for shallows + shoreline foam. */
export function buildHeightTexture(size = 560, res = 192) {
  const data = new Uint8Array(res * res * 4);
  for (let j = 0; j < res; j++) {
    for (let i = 0; i < res; i++) {
      const x = (i / (res - 1) - 0.5) * size;
      const z = (j / (res - 1) - 0.5) * size;
      const h = heightAt(x, z);
      // encode height range [-12, 4] into 0..255
      const v = Math.round(Math.min(1, Math.max(0, (h + 12) / 16)) * 255);
      const k = (j * res + i) * 4;
      data[k] = v; data[k + 1] = v; data[k + 2] = v; data[k + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, res, res, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Instanced pines + rocks scattered on plausible slopes. `count` can be lowered later via mesh.count. */
export function buildVegetation(max: number) {
  const pineGeo = new THREE.ConeGeometry(1.6, 6, 6);
  pineGeo.translate(0, 3, 0);
  const pineMat = new THREE.MeshStandardMaterial({ color: "#3f5d33", flatShading: true, roughness: 1 });
  const pines = new THREE.InstancedMesh(pineGeo, pineMat, max);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const tint = new THREE.Color();
  let n = 0, tries = 0;
  while (n < max && tries < max * 40) {
    tries++;
    const x = (hash(tries, 1.3) - 0.5) * 520;
    const z = (hash(tries, 7.9) - 0.5) * 520;
    const h = heightAt(x, z);
    if (h < 2.2 || h > 34) continue;
    if (fbm(x * 0.03 + 4, z * 0.03) < 0.42) continue; // clustered groves
    const k = 0.6 + hash(tries, 3.3) * 0.9;
    p.set(x, h - 0.4, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(tries, 5.1) * 6.28);
    s.set(k, k * (0.8 + hash(tries, 2.2) * 0.6), k);
    m.compose(p, q, s);
    pines.setMatrixAt(n, m);
    pines.setColorAt(n, tint.set("#3f5d33").offsetHSL((hash(tries, 9) - 0.5) * 0.05, 0, (hash(tries, 4) - 0.5) * 0.12));
    n++;
  }
  pines.count = n;
  pines.userData.maxCount = n;
  pines.computeBoundingSphere(); // keeps frustum culling correct for instanced meshes
  pines.name = "pines";
  return pines;
}
