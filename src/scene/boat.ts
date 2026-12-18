import * as THREE from "three";
import { createClothMaterial } from "./shaders";
import { heightAt } from "./terrain";

/**
 * Procedural racing dinghy (single-hander, ~4.2 m) + sailing physics.
 * Convention: heading 0 = north (−z), clockwise positive. Forward = (sin h, −cos h).
 */

export const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Speed polar (fraction of hull max) as a function of |true wind angle| in radians. */
export function polar(twaAbs: number) {
  const d = (twaAbs * 180) / Math.PI;
  if (d < 32) return 0.06; // in irons: just drifting
  if (d < 45) return 0.06 + ((d - 32) / 13) * 0.6; // pinching → close-hauled
  if (d < 100) return 0.66 + ((d - 45) / 55) * 0.34; // up to beam reach, fastest
  return 1 - ((d - 100) / 80) * 0.32; // broad reach → run
}

function buildHull() {
  const L = 4.2, stations = 18, half = 8;
  const verts: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= stations; i++) {
    const t = i / stations; // 0 bow → 1 transom
    const z = -L / 2 + t * L;
    const beam = 0.78 * Math.pow(Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5), 0.8) * (t > 0.85 ? 1 - (t - 0.85) * 0.6 : 1);
    const depth = 0.38 * Math.pow(Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.5), 0.7) * (1 - t * 0.35);
    const sheer = 0.42 + Math.pow(1 - t, 3) * 0.18;
    for (let j = -half; j <= half; j++) {
      const s = j / half;
      const x = s * beam;
      const y = sheer - depth * (1 - Math.pow(Math.abs(s), 2.2));
      verts.push(x, y - 0.25, z);
    }
  }
  const row = half * 2 + 1;
  for (let i = 0; i < stations; i++)
    for (let j = 0; j < row - 1; j++) {
      const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildDeck() {
  const shape = new THREE.Shape();
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const beam = 0.78 * Math.pow(Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5), 0.8) * (t > 0.85 ? 1 - (t - 0.85) * 0.6 : 1);
    pts.push(new THREE.Vector2(beam * 0.98, -2.1 + t * 4.2));
  }
  shape.moveTo(0, -2.1);
  pts.forEach((p) => shape.lineTo(p.x, p.y));
  [...pts].reverse().forEach((p) => shape.lineTo(-p.x, p.y));
  const g = new THREE.ShapeGeometry(shape, 2);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0.17, 0);
  return g;
}

function buildSail() {
  // u: luff (0) → leech (1); v: foot (0) → head (1)
  const g = new THREE.PlaneGeometry(1, 1, 10, 14);
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const foot = 2.5, height = 5.4;
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const roach = Math.sin(v * Math.PI) * 0.35 * u;
    p.setXYZ(i, 0, 0.75 + v * height, u * (foot * (1 - v) + 0.25 * v + roach));
  }
  g.computeVertexNormals();
  // pivot: sail's local z axis runs aft along the boom, so rotating around y sheets it out
  return g;
}

export interface BoatInput {
  throttle: number; // −1 (ease) .. 1 (trim)
  rudder: number; // −1 port .. 1 starboard
  target: THREE.Vector2 | null; // steer-to point (click/drag or autopilot)
}

export class Dinghy {
  readonly root = new THREE.Group();
  private hullGroup = new THREE.Group();
  private boom = new THREE.Group();
  private sailMat: THREE.MeshStandardMaterial;
  private sailor: THREE.Mesh;
  private tiller: THREE.Mesh;
  pos = new THREE.Vector2(0, 14);
  heading = 0;
  speed = 0; // m/s
  heel = 0;
  twa = 0;
  inIrons = false;
  private tackSide = 1;
  private tackTimer = 0;

  constructor() {
    const hullMat = new THREE.MeshStandardMaterial({ color: "#f6f3ea", roughness: 0.45, side: THREE.DoubleSide });
    const hull = new THREE.Mesh(buildHull(), hullMat);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.06, 3.8),
      new THREE.MeshStandardMaterial({ color: "#e4572e", roughness: 0.6 })
    );
    stripe.position.y = 0.12;
    stripe.scale.set(0.98, 1, 1);
    const deck = new THREE.Mesh(buildDeck(), new THREE.MeshStandardMaterial({ color: "#d9d2c2", roughness: 0.7, side: THREE.DoubleSide }));
    const spar = new THREE.MeshStandardMaterial({ color: "#c9ccd1", metalness: 0.6, roughness: 0.35 });
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 6.4, 8), spar);
    mast.position.set(0, 3.3, -0.9);
    const boomBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 8), spar);
    boomBar.rotation.x = Math.PI / 2;
    boomBar.position.set(0, 0.75, 1.3);
    this.sailMat = createClothMaterial("#fbfaf5", 0, { transparent: true, opacity: 0.96 });
    const sail = new THREE.Mesh(buildSail(), this.sailMat);
    const number = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.7),
      new THREE.MeshBasicMaterial({ color: "#1f3b57", side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    number.position.set(0.02, 4.2, 0.8);
    number.rotation.y = Math.PI / 2;
    this.boom.position.set(0, 0, -0.9);
    this.boom.add(boomBar, sail);
    const foil = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.0, 0.35), new THREE.MeshStandardMaterial({ color: "#222" }));
    foil.position.set(0, -0.55, -0.3);
    this.tiller = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.1), new THREE.MeshStandardMaterial({ color: "#8a6a45" }));
    this.tiller.position.set(0, 0.32, 1.6);
    this.sailor = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.55, 4, 8), new THREE.MeshStandardMaterial({ color: "#f2b134", roughness: 0.7 }));
    this.sailor.position.set(0.6, 0.6, 0.7);
    this.sailor.rotation.z = -0.9;
    this.hullGroup.add(hull, deck, stripe, mast, this.boom, foil, this.tiller, this.sailor);
    this.root.add(this.hullGroup);
    this.root.scale.setScalar(1.35);
    this.root.name = "dinghy";
  }

  /**
   * Physics step. windFrom: compass radians where wind comes from; windSpeed in m/s.
   * Returns true while auto-tacking toward an upwind target.
   */
  update(dt: number, input: BoatInput, windFrom: number, windSpeed: number, t: number) {
    let rudder = input.rudder;
    let throttle = input.throttle;

    if (input.target) {
      const dx = input.target.x - this.pos.x, dz = input.target.y - this.pos.y;
      let bearing = Math.atan2(dx, -dz);
      const upwind = wrapPi(windFrom - bearing);
      // Can't sail straight upwind: tack on ±50° and alternate every few seconds.
      if (Math.abs(upwind) < (44 * Math.PI) / 180) {
        this.tackTimer -= dt;
        if (this.tackTimer <= 0) {
          this.tackSide *= -1;
          this.tackTimer = 6 + Math.hypot(dx, dz) * 0.04;
        }
        bearing = windFrom + this.tackSide * (50 * Math.PI) / 180;
      }
      const err = wrapPi(bearing - this.heading);
      rudder = Math.max(-1, Math.min(1, err * 2.2));
      throttle = Math.max(throttle, 0.9);
    }

    // steering authority grows with speed, with a little residual steerage
    const authority = 0.35 + Math.min(1, this.speed / 3.5) * 0.85;
    this.heading = wrapPi(this.heading + rudder * 1.05 * authority * dt);

    this.twa = wrapPi(windFrom - this.heading);
    const ta = Math.abs(this.twa);
    this.inIrons = ta < (32 * Math.PI) / 180;
    const trim = 0.72 + throttle * 0.28; // sheet in (1) vs eased (0.44)
    const target = windSpeed * 1.05 * polar(ta) * trim;
    const accel = target > this.speed ? 0.55 : 0.32; // momentum: slow to stop
    this.speed += (target - this.speed) * (1 - Math.exp(-accel * dt));
    // turning bleeds speed
    this.speed *= 1 - Math.abs(rudder) * 0.06 * dt;

    const fx = Math.sin(this.heading), fz = -Math.cos(this.heading);
    const nx = this.pos.x + fx * this.speed * dt;
    const nz = this.pos.y + fz * this.speed * dt;
    // shore collision: bounce gently off anything shallower than 0.6 m
    if (heightAt(nx * 1, nz * 1) > -0.6 || Math.hypot(nx, nz) > 240) {
      this.speed *= -0.25;
      this.heading = wrapPi(this.heading + Math.PI * 0.08 * (this.twa > 0 ? 1 : -1));
    } else {
      this.pos.set(nx, nz);
    }

    // visuals
    const side = this.twa >= 0 ? 1 : -1; // wind from starboard (+) or port (−)
    const sheet = THREE.MathUtils.clamp((ta - 0.35) * 0.62, 0.06, 1.35) * (1.15 - throttle * 0.2);
    this.boom.rotation.y = THREE.MathUtils.damp(this.boom.rotation.y, -side * sheet, 4, dt);
    const heelTarget = side * Math.sin(ta) * Math.min(1, this.speed / 5) * 0.32 * trim;
    this.heel = THREE.MathUtils.damp(this.heel, heelTarget, 2.5, dt);
    const u = this.sailMat.userData.uniforms;
    u.uTime.value = t;
    u.uLuff.value = THREE.MathUtils.damp(u.uLuff.value, this.inIrons ? 1 : throttle < -0.3 ? 0.45 : 0.04, 5, dt);
    u.uBelly.value = THREE.MathUtils.damp(u.uBelly.value, side, 3, dt);
    this.sailor.position.x = THREE.MathUtils.damp(this.sailor.position.x, side * 0.62, 2, dt);
    this.sailor.rotation.z = -side * (0.6 + Math.min(1, this.speed / 5) * 0.5);
    this.tiller.rotation.y = -rudder * 0.5;
  }

  /** Bob on the swell: sample a cheap approximation of the water height. */
  syncMesh(t: number) {
    const bob = Math.sin(t * 1.4 + this.pos.x * 0.2) * 0.08 + Math.sin(t * 2.3 + this.pos.y * 0.3) * 0.04;
    this.root.position.set(this.pos.x, 0.18 + bob, this.pos.y);
    this.root.rotation.set(0, -this.heading, 0);
    this.hullGroup.rotation.z = this.heel; // heel to leeward
    this.hullGroup.rotation.x = Math.sin(t * 1.1) * 0.025 - Math.min(0.05, this.speed * 0.006);
  }
}
