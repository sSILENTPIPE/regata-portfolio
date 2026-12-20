import * as THREE from "three";
import { heightAt } from "./terrain";
import {
  LOA,
  zAt,
  tAt,
  beam,
  sheer,
  deckY,
  COCKPIT,
  waterlineV,
  WATERLINE_Y,
  buildHull,
  buildDeck,
  buildCockpit,
  buildLip,
  buildFoil,
  rod,
  gasket,
} from "@/three/ilcaGeometry";
import { hullTextures, deckTextures, nonSkidTextures, sparTextures } from "@/three/ilcaTextures";
import { buildSail, Telltales, SAIL, chordAt, sailY, type SailParams, type SailUniforms } from "@/three/ilcaSail";

/**
 * ILCA 7 single-hander, sailed by an autopilot helm (no crew model), and its physics.
 * Convention: heading 0 = north (−z), clockwise positive. Forward = (sin h, −cos h).
 * Model space is metres at 1:1, y up, bow at −z, starboard +x. Class dimensions:
 * LOA 4.23, LWL 3.81, beam 1.39, draft 0.79 (board down), mast 6.46 (lower 2.86, Ø 64 mm),
 * boom 2.74, sail luff 5.13 / foot 2.74 / leech 5.57 / 7.06 m².
 */

export const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Speed polar (fraction of hull max) as a function of |true wind angle| in radians. */
export function polar(twaAbs: number) {
  const d = (twaAbs * 180) / Math.PI;
  if (d < 32) return 0.06; // in irons: just drifting
  if (d < 45) return 0.06 + ((d - 32) / 13) * 0.6; // pinching → close-hauled
  if (d < 100) return 0.66 + ((d - 45) / 55) * 0.34; // up to beam reach, fastest
  return 1 - ((d - 100) / 80) * 0.32; // broad reach → run
}

export interface BoatInput {
  throttle: number; // −1 (ease) .. 1 (trim)
  rudder: number; // −1 port .. 1 starboard
  target: THREE.Vector2 | null; // steer-to point (click/drag or autopilot)
}

/* ------------------------------------------------------------------ fixed positions */

const MAST_Z = -0.95;
const MAST_LEN = 6.46; // assembled
const MAST_LOWER = 2.86;
const MAST_R = 0.032; // Ø 64 mm
const STEP_DEPTH = 0.3; // mast foot sits in the deck tube
const BOOM_Y = 0.92; // gooseneck height
const BOOM_LEN = 2.74;
/** The ILCA's foot rises aft (see SAIL.rise): the boom follows it, cocked up ≈5.7°. */
const BOOM_SLOPE = SAIL.rise / SAIL.foot;
const boomY = (z: number) => BOOM_Y + z * BOOM_SLOPE;
const BOOM_END_Z = BOOM_LEN / Math.hypot(1, BOOM_SLOPE);
const DRAFT = 0.79; // board down, below the waterline
const BOARD_Z = -0.47; // daggerboard leading edge
const RUDDER_Z = LOA / 2 + 0.06; // rudder stock axis, just aft of the transom
const TILLER_LEN = 0.95;
const deckAt = (z: number, x = 0) => deckY(tAt(z), x);

/** Rope: a THREE.Line whose points are rewritten each frame (catenary-ish sag). */
class Rope {
  readonly line: THREE.Line;
  private pts: Float32Array;
  constructor(private n: number, material: THREE.LineBasicMaterial) {
    this.pts = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pts, 3));
    this.line = new THREE.Line(g, material);
    this.line.frustumCulled = false;
  }
  /** Through a list of anchor points; each span sags by `sag` × its length. */
  set(anchors: THREE.Vector3[], sag: number) {
    const spans = anchors.length - 1;
    const per = Math.floor((this.n - 1) / spans);
    let k = 0;
    for (let s = 0; s < spans; s++) {
      const a = anchors[s], b = anchors[s + 1];
      const L = a.distanceTo(b);
      const steps = s === spans - 1 ? this.n - 1 - k : per;
      for (let i = 0; i < steps; i++) {
        const f = i / steps;
        const drop = 4 * f * (1 - f) * sag * L;
        this.pts[k * 3] = a.x + (b.x - a.x) * f;
        this.pts[k * 3 + 1] = a.y + (b.y - a.y) * f - drop;
        this.pts[k * 3 + 2] = a.z + (b.z - a.z) * f;
        k++;
      }
    }
    const e = anchors[anchors.length - 1];
    this.pts[k * 3] = e.x;
    this.pts[k * 3 + 1] = e.y;
    this.pts[k * 3 + 2] = e.z;
    (this.line.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }
}

/** Contact shadow under the hull on the water (the water shader does not receive shadow maps). */
function contactShadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,0.85)");
  grad.addColorStop(0.55, "rgba(0,0,0,0.4)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Dinghy {
  readonly root = new THREE.Group();
  private hullGroup = new THREE.Group();
  private boom = new THREE.Group();
  private rudder = new THREE.Group();
  private stick = new THREE.Group();
  private sail: { mesh: THREE.Mesh; uniforms: SailUniforms };
  private telltales = new Telltales();
  private mainsheet: Rope;
  private bridle: Rope;
  private vang: Rope[] = [];
  private contact: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private travellerBlock: THREE.Object3D;
  private boomEndBlock = V(0, boomY(BOOM_END_Z - 0.12) - 0.04, BOOM_END_Z - 0.12);
  private boomMidBlock = V(0, boomY(1.35) - 0.04, 1.35);
  private ratchet = V(0, COCKPIT.floor(tAt(0.95)) + 0.12, 0.95);

  pos = new THREE.Vector2(0, 14);
  heading = 0;
  speed = 0; // m/s
  heel = 0;
  twa = 0;
  inIrons = false;
  private tackSide = 1;
  private tackTimer = 0;
  private motion = 1;
  private motionTarget = 1;
  private mtime = 0;
  private params: SailParams = { side: 1, draft: 0.1, twist: 0.1, luff: 0, motion: 1, time: 0 };
  private over = 0;
  private under = 0;
  private sheetSlack = 0.3;
  /** Autopilot helm: the course it holds, the tiller angle it actually has, and yaw from the swell. */
  private holdHeading: number | null = null;
  private helm = 0;
  private yawRate = 0;
  private stickSide = 1;
  private tmp = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];

  constructor() {
    /* materials */
    const hullTx = hullTextures(waterlineV);
    const gelcoat = new THREE.MeshPhysicalMaterial({
      color: "#F3F1EA",
      map: hullTx.map,
      bumpMap: hullTx.bumpMap,
      bumpScale: 0.6,
      roughnessMap: hullTx.roughnessMap,
      roughness: 1, // the map holds the value: ≈0.27 on clean gelcoat, ≈0.47 along the scum line
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    });
    const plainGel = new THREE.MeshPhysicalMaterial({ color: "#EFEDE5", roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2 });
    const deckTx = deckTextures({ beam, cockpit: COCKPIT, fore: [tAt(-1.7), tAt(-1.15)] });
    const deckMat = new THREE.MeshPhysicalMaterial({
      color: "#F1EFE7",
      map: deckTx.map,
      bumpMap: deckTx.bumpMap,
      bumpScale: 0.9,
      roughnessMap: deckTx.roughnessMap,
      roughness: 1,
      clearcoat: 0.25,
      clearcoatRoughness: 0.4,
    });
    const skidTx = nonSkidTextures();
    const skid = new THREE.MeshStandardMaterial({ color: "#E9E6DC", map: skidTx.map, bumpMap: skidTx.bumpMap, bumpScale: 0.9, roughnessMap: skidTx.roughnessMap, roughness: 1 });
    const sparTx = sparTextures();
    const spar = new THREE.MeshStandardMaterial({ color: "#C9CDD2", map: sparTx.map, bumpMap: sparTx.bumpMap, bumpScale: 0.25, roughnessMap: sparTx.roughnessMap, roughness: 1, metalness: 0.85 });
    const darkAlu = new THREE.MeshStandardMaterial({ color: "#2B2F33", metalness: 0.7, roughness: 0.4 });
    const foilMat = new THREE.MeshPhysicalMaterial({ color: "#EDEBE4", roughness: 0.24, clearcoat: 0.7, clearcoatRoughness: 0.15 });
    const blockMat = new THREE.MeshStandardMaterial({ color: "#1B1F24", roughness: 0.55 });
    const sheave = new THREE.MeshStandardMaterial({ color: "#B7BCC2", metalness: 0.9, roughness: 0.3 });
    const rubber = new THREE.MeshStandardMaterial({ color: "#23272b", roughness: 0.85 });
    const strapMat = new THREE.MeshStandardMaterial({ color: "#1F3A4D", roughness: 0.8 });
    const foam = new THREE.MeshStandardMaterial({ color: "#2a2d31", roughness: 0.95 });
    const rope = new THREE.LineBasicMaterial({ color: "#20303d" });
    const ropeRed = new THREE.LineBasicMaterial({ color: "#9E3B2B" });

    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, cast = true, receive = true) => {
      const o = new THREE.Mesh(g, m);
      o.castShadow = cast;
      o.receiveShadow = receive;
      return o;
    };

    /* hull, deck, cockpit */
    const hull = mesh(buildHull(), gelcoat);
    const deck = mesh(buildDeck(), deckMat);
    const pit = buildCockpit();
    const walls = mesh(pit.walls, plainGel, false);
    const floor = mesh(pit.floor, skid, false);
    const lip = mesh(buildLip(), plainGel);
    // transom drain lip (the moulded bailer flange)
    const drain = mesh(new THREE.BoxGeometry(0.22, 0.03, 0.025), plainGel, false);
    drain.position.set(0, COCKPIT.floor(COCKPIT.u1) + 0.02, LOA / 2 + 0.008);
    // hiking strap along the cockpit floor, tied at the forward wall and the aft end
    const zs0 = zAt(COCKPIT.u0) + 0.05, zs1 = zAt(COCKPIT.u1) - 0.12;
    const strapCurve = new THREE.CatmullRomCurve3([
      V(0, COCKPIT.floor(COCKPIT.u0) + 0.02, zs0),
      V(0, COCKPIT.floor(tAt((zs0 + zs1) / 2)) + 0.09, (zs0 + zs1) / 2),
      V(0, COCKPIT.floor(COCKPIT.u1) + 0.02, zs1),
    ]);
    const strapG = new THREE.TubeGeometry(strapCurve, 24, 0.018, 4, false);
    strapG.scale(2.2, 0.45, 1); // flat webbing
    const strap = mesh(strapG, strapMat, false);

    /* daggerboard: trunk gasket on deck, foil through the slot, handle on top */
    const boardDeck = deckAt(BOARD_Z + 0.15);
    const board = mesh(buildFoil({ chordRoot: 0.3, chordTip: 0.28, span: 0.2 + boardDeck - (WATERLINE_Y - DRAFT), thickness: 0.09, rings: 8 }), foilMat);
    board.position.set(0, boardDeck + 0.2, BOARD_Z);
    const boardGasket = mesh(gasket(0.06, 0.34, 0.02, 0.012), rubber, false);
    boardGasket.position.set(0, boardDeck + 0.002, BOARD_Z + 0.15);
    const handle = mesh(rod(V(0, boardDeck + 0.2, BOARD_Z + 0.06), V(0, boardDeck + 0.2, BOARD_Z + 0.24), 0.012), rubber);

    /* rudder assembly: gudgeons on the transom, pintles + cheek plates + blade + tiller pivot */
    const transomY = (a: number) => sheer(1) * a + (-0.2) * (1 - a);
    for (const y of [transomY(0.35), transomY(0.85)]) {
      const g = mesh(new THREE.BoxGeometry(0.06, 0.025, 0.07), darkAlu, false);
      g.position.set(0, y, LOA / 2 + 0.03);
      this.hullGroup.add(g);
    }
    this.rudder.position.set(0, 0, RUDDER_Z);
    const head = new THREE.Group();
    for (const s of [-1, 1]) {
      const plate = mesh(new THREE.BoxGeometry(0.008, 0.38, 0.17), darkAlu);
      plate.position.set(s * 0.022, 0.12, 0.05);
      head.add(plate);
    }
    for (const y of [transomY(0.35), transomY(0.85)]) head.add(mesh(rod(V(0, y - 0.05, 0), V(0, y + 0.05, 0), 0.007), sheave, false));
    const blade = mesh(buildFoil({ chordRoot: 0.22, chordTip: 0.19, span: 0.66, thickness: 0.1, sweep: 0.05, rings: 8 }), foilMat);
    blade.position.set(0, 0.0, -0.015);
    const tiller = mesh(rod(V(0, 0.26, 0.04), V(0, 0.31, -TILLER_LEN), 0.019, 0.016), new THREE.MeshStandardMaterial({ color: "#6E4F33", roughness: 0.55 }));
    this.stick.position.set(0, 0.31, -TILLER_LEN + 0.02);
    const stickRod = mesh(rod(V(0, 0, 0), V(0, 0.9, 0), 0.011), darkAlu);
    const grip = mesh(rod(V(0, 0.64, 0), V(0, 0.9, 0), 0.019), foam);
    const joint = mesh(new THREE.SphereGeometry(0.02, 10, 8), rubber);
    this.stick.add(stickRod, grip, joint);
    this.rudder.add(head, blade, tiller, this.stick);

    /* mast: two-piece, tapered top section, sleeve at the joint, deck collar, cap */
    const mastDeck = deckAt(MAST_Z);
    const mFoot = mastDeck - STEP_DEPTH, mJoint = mFoot + MAST_LOWER, mTop = mFoot + MAST_LEN;
    const mast = new THREE.Group();
    mast.position.set(0, 0, MAST_Z);
    mast.add(
      mesh(rod(V(0, mFoot, 0), V(0, mJoint, 0), MAST_R, MAST_R, 16), spar),
      mesh(rod(V(0, mJoint - 0.08, 0), V(0, mTop - 0.03, 0), 0.0255, 0.019, 16), spar),
      mesh(rod(V(0, mJoint - 0.02, 0), V(0, mJoint + 0.07, 0), MAST_R + 0.0025, MAST_R + 0.0025, 16), darkAlu),
      mesh(rod(V(0, mTop - 0.03, 0), V(0, mTop, 0), 0.02, 0.015, 12), blockMat)
    );
    const collar = mesh(new THREE.TorusGeometry(MAST_R + 0.008, 0.012, 8, 24), rubber, false);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, mastDeck + 0.006, 0);
    mast.add(collar);

    /* boom group pivots on the mast axis */
    this.boom.position.set(0, 0, MAST_Z);
    const boomBar = mesh(rod(V(0, boomY(0.04), 0.04), V(0, boomY(BOOM_END_Z), BOOM_END_Z), 0.028, 0.028, 14), spar);
    const capF = mesh(rod(V(0, boomY(0.02), 0.02), V(0, boomY(0.06), 0.06), 0.03), blockMat);
    const capA = mesh(rod(V(0, boomY(BOOM_END_Z - 0.01), BOOM_END_Z - 0.01), V(0, boomY(BOOM_END_Z + 0.04), BOOM_END_Z + 0.04), 0.03, 0.026), blockMat);
    const goose = mesh(new THREE.BoxGeometry(0.05, 0.07, 0.07), darkAlu);
    goose.position.set(0, BOOM_Y, 0.0);
    const blockAt = (p: THREE.Vector3) => {
      const b = new THREE.Group();
      const shell = mesh(new THREE.SphereGeometry(0.03, 10, 8), blockMat);
      shell.scale.set(0.7, 1, 1);
      const wheel = mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 14), sheave, false);
      wheel.rotation.y = Math.PI / 2;
      b.add(shell, wheel);
      b.position.copy(p);
      return b;
    };
    this.boom.add(boomBar, capF, capA, goose, blockAt(this.boomEndBlock), blockAt(this.boomMidBlock));
    // vang: 4-part tackle from the mast base to a third of the way along the boom
    const vA = V(0, mastDeck + 0.14, 0.05), vB = V(0, boomY(0.62) - 0.05, 0.62);
    this.boom.add(blockAt(vA), blockAt(vB));
    for (let i = 0; i < 4; i++) {
      const r = new Rope(2, rope);
      const o = (i - 1.5) * 0.009;
      r.set([V(o, vA.y, vA.z), V(o, vB.y, vB.z)], 0);
      this.vang.push(r);
      this.boom.add(r.line);
    }
    // outhaul: clew → boom end sheave → forward along the boom to the gooseneck cleat
    const out = new Rope(12, rope);
    const clewZ = SAIL.luffZ + chordAt(0);
    out.set([V(0, sailY(1, 0) + 0.01, clewZ - 0.02), V(0, boomY(BOOM_END_Z) + 0.03, BOOM_END_Z - 0.01), V(0.03, boomY(0.25), 0.25), V(0.03, BOOM_Y - 0.06, 0.1)], 0.01);
    // clew tie-down: a short lashing from the clew cringle round the boom
    const tie = new Rope(6, rope);
    tie.set([V(0.01, sailY(1, 0), clewZ - 0.03), V(0.03, boomY(clewZ - 0.05) - 0.03, Math.min(clewZ - 0.05, BOOM_END_Z)), V(-0.03, boomY(clewZ - 0.05) - 0.03, Math.min(clewZ - 0.05, BOOM_END_Z)), V(-0.01, sailY(1, 0), clewZ - 0.03)], 0);
    // cunningham: tack cringle down to the deck
    const cun = new Rope(6, ropeRed);
    cun.set([V(0, SAIL.y0 + 0.2, SAIL.luffZ + 0.03), V(0.02, mastDeck + 0.3, 0.06), V(0.04, mastDeck + 0.08, 0.1)], 0.02);
    this.boom.add(out.line, cun.line, tie.line);

    this.sail = buildSail();
    this.boom.add(this.sail.mesh, this.telltales.group);

    /* mainsheet: traveller bridle across the transom → boom end → boom middle → ratchet block */
    this.bridle = new Rope(14, rope);
    const zb = LOA / 2 - 0.12;
    const bx = beam(tAt(zb)) * 0.82;
    // the traveller: a taut rope between the aft quarters, the lower mainsheet block rides on it
    this.bridle.set([V(-bx, deckAt(zb, bx) + 0.01, zb), V(0, deckAt(zb) + 0.045, zb), V(bx, deckAt(zb, bx) + 0.01, zb)], 0);
    const travellerGroup = blockAt(V(0, deckAt(zb) + 0.075, zb));
    this.travellerBlock = travellerGroup;
    this.mainsheet = new Rope(40, rope);
    const ratchet = blockAt(this.ratchet);
    ratchet.scale.setScalar(1.5);

    /* contact shadow on the water, under the boat (root space: not heeled) */
    this.contact = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 4.6),
      new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, opacity: 0.32, depthWrite: false, color: "#0a1a24" })
    );
    this.contact.rotation.x = -Math.PI / 2;
    this.contact.position.y = WATERLINE_Y + 0.003;
    this.contact.renderOrder = 1;

    this.hullGroup.add(hull, deck, walls, floor, lip, drain, strap, board, boardGasket, handle, this.rudder, mast, this.boom, this.bridle.line, travellerGroup, this.mainsheet.line, ratchet);
    this.root.add(this.hullGroup, this.contact);
    this.root.name = "dinghy";
  }

  /** Sound & motion: flutter, tell-tales, helm hunting and course drift ease to a stop when off. */
  setMotion(on: boolean) {
    this.motionTarget = on ? 1 : 0;
  }

  /** Sun direction in view space (for the sail's backlight) and its colour / strength. */
  setSun(dirView: THREE.Vector3, color: THREE.Color, translucency: number) {
    const u = this.sail.uniforms;
    u.uSunDirView.value.copy(dirView);
    u.uSunColor.value.copy(color);
    u.uTrans.value = translucency;
  }

  /** 0..1 night blend for the contact shadow. */
  setNight(n: number) {
    this.contact.material.opacity = 0.32 - n * 0.14;
  }

  /**
   * Physics step. windFrom: compass radians where wind comes from; windSpeed in m/s.
   */
  update(dt: number, input: BoatInput, windFrom: number, windSpeed: number) {
    let rudder = input.rudder;
    let throttle = input.throttle;
    this.motion = damp(this.motion, this.motionTarget, 2.2, dt);
    this.mtime += dt * this.motion;
    const mt = this.mtime;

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
      this.holdHeading = null;
    } else if (rudder !== 0) {
      this.holdHeading = null; // a hand on the helm
    } else {
      // Autopilot: hold the last course, never closer than 48° to the wind; a slow
      // wandering of the course (as a helmsman would) and small corrections against swell yaw.
      if (this.holdHeading === null) this.holdHeading = this.heading;
      const off = wrapPi(this.holdHeading - windFrom);
      const minAngle = (48 * Math.PI) / 180;
      if (Math.abs(off) < minAngle) this.holdHeading = wrapPi(windFrom + (off >= 0 ? 1 : -1) * minAngle);
      const wander = (Math.sin(mt * 0.045) * 0.06 + Math.sin(mt * 0.11 + 1.7) * 0.025) * this.motion;
      const err = wrapPi(this.holdHeading + wander - this.heading);
      rudder = clamp(err * 1.8 - this.yawRate * 0.45, -0.55, 0.55);
    }

    // the tiller can't snap: the helm eases toward the command
    this.helm = damp(this.helm, rudder, 7, dt);
    // swell yaw: the stern is pushed around a little by each wave (paused with Sound & motion)
    this.yawRate = (Math.sin(mt * 0.83 + this.pos.x * 0.05) * 0.035 + Math.sin(mt * 1.91) * 0.014) * this.motion;
    // steering authority grows with speed, with a little residual steerage
    const authority = 0.35 + Math.min(1, this.speed / 3.5) * 0.85;
    this.heading = wrapPi(this.heading + (this.helm * 1.05 * authority + this.yawRate) * dt);

    this.twa = wrapPi(windFrom - this.heading);
    const ta = Math.abs(this.twa);
    this.inIrons = ta < (32 * Math.PI) / 180;
    const trim = 0.72 + throttle * 0.28; // sheet in (1) vs eased (0.44)
    const target = windSpeed * 1.05 * polar(ta) * trim;
    const accel = target > this.speed ? 0.55 : 0.32; // momentum: slow to stop
    this.speed += (target - this.speed) * (1 - Math.exp(-accel * dt));
    this.speed *= 1 - Math.abs(this.helm) * 0.06 * dt; // turning bleeds speed

    const fx = Math.sin(this.heading), fz = -Math.cos(this.heading);
    const nx = this.pos.x + fx * this.speed * dt;
    const nz = this.pos.y + fz * this.speed * dt;
    // shore collision: bounce gently off anything shallower than 0.6 m
    if (heightAt(nx, nz) > -0.6 || Math.hypot(nx, nz) > 240) {
      this.speed *= -0.25;
      this.heading = wrapPi(this.heading + Math.PI * 0.08 * (this.twa > 0 ? 1 : -1));
    } else {
      this.pos.set(nx, nz);
    }

    /* trim → sail shape, boom, lines */
    const side = this.twa >= 0 ? 1 : -1; // wind from starboard (+) or port (−)
    const sheetFactor = 1.15 - throttle * 0.2;
    const ideal = clamp((ta - 0.35) * 0.6, 0.06, 1.35);
    // the autopilot plays the sheet a touch with each puff
    const play = (Math.sin(mt * 0.7) * 0.02 + Math.sin(mt * 1.63 + 0.4) * 0.008) * this.motion;
    const sheet = clamp((ta - 0.35) * 0.62 + play, 0.06, 1.35) * sheetFactor;
    this.boom.rotation.y = damp(this.boom.rotation.y, -side * sheet, 4, dt);
    const actual = Math.abs(this.boom.rotation.y);
    const err = (ideal - actual) / 0.25; // + over-sheeted, − eased too far
    this.over = damp(this.over, this.inIrons ? 0 : clamp(err, 0, 1), 3, dt);
    this.under = damp(this.under, this.inIrons ? 0 : clamp(-err, 0, 1), 3, dt);

    const heelTarget = side * Math.sin(ta) * Math.min(1, this.speed / 5) * 0.32 * trim;
    this.heel = damp(this.heel, heelTarget, 2.5, dt);

    const p = this.params;
    const sheetN = clamp(actual / 1.35, 0, 1);
    p.side = damp(p.side, side, 3, dt);
    p.draft = damp(p.draft, 0.08 + 0.05 * sheetN, 2, dt);
    p.twist = damp(p.twist, 0.05 + 0.28 * sheetN + (windSpeed > 6.8 ? 0.04 : 0), 2, dt);
    p.luff = damp(p.luff, this.inIrons ? 1 : throttle < -0.3 ? 0.45 : this.under * 0.25 + 0.03, 5, dt);
    p.motion = this.motion;
    p.time = this.mtime;
    const u = this.sail.uniforms;
    u.uT.value = p.time;
    u.uSide.value = p.side;
    u.uDraft.value = p.draft;
    u.uTwist.value = p.twist;
    u.uLuff.value = p.luff;
    u.uMotion.value = p.motion;
    this.telltales.update(p, this.over, this.under);

    // mainsheet: slack grows as the boom swings out against an eased sheet
    this.sheetSlack = damp(this.sheetSlack, clamp(0.02 + (1 - trim) * 0.25 + p.luff * 0.12, 0, 0.3), 3, dt);
    this.boom.updateMatrix();
    const [end, mid] = [this.tmp[0].copy(this.boomEndBlock).applyMatrix4(this.boom.matrix), this.tmp[1].copy(this.boomMidBlock).applyMatrix4(this.boom.matrix)];
    // the traveller block slides along the bridle under the boom end
    const zb = LOA / 2 - 0.12;
    const bx = beam(tAt(zb)) * 0.82;
    const tx = clamp(end.x * 0.6, -bx * 0.8, bx * 0.8);
    const ridge = deckAt(zb) + 0.045 + (deckAt(zb, bx) + 0.01 - deckAt(zb) - 0.045) * (Math.abs(tx) / bx);
    this.travellerBlock.position.set(tx, ridge + 0.03, zb);
    this.mainsheet.set([this.tmp[2].copy(this.travellerBlock.position), end, mid, this.ratchet], this.sheetSlack * 0.35);

    this.rudder.rotation.y = -this.helm * 0.5;
    // no crew aboard: the tiller extension lies forward along the tiller, swung a little to windward
    this.stickSide = damp(this.stickSide, side, 1.5, dt);
    this.stick.rotation.set(-1.42, 0, -this.stickSide * 0.22);
  }

  /** Resources the engine's scene traversal can't see: the decal uniform and the shadow-pass material. */
  dispose() {
    this.sail.uniforms.uDecal.value.dispose();
    this.sail.mesh.customDepthMaterial?.dispose();
  }

  /** Bob on the swell: sample a cheap approximation of the water height. */
  syncMesh(t: number) {
    const bob = Math.sin(t * 1.4 + this.pos.x * 0.2) * 0.08 + Math.sin(t * 2.3 + this.pos.y * 0.3) * 0.04;
    // 1:1 scale: the hull floats with its design waterline on the sea surface (y = 0)
    this.root.position.set(this.pos.x, -WATERLINE_Y + bob, this.pos.y);
    this.root.rotation.set(0, -this.heading, 0);
    // heel to leeward, plus roll and pitch from the swell (bow lifts, then drops into the trough)
    const roll = Math.sin(t * 1.27 + this.pos.y * 0.21) * 0.022 + Math.sin(t * 0.61 + 2.1) * 0.012;
    const pitch = Math.sin(t * 1.4 + this.pos.x * 0.2 + 0.9) * 0.03 + Math.sin(t * 2.3 + this.pos.y * 0.3 + 0.7) * 0.012;
    this.hullGroup.rotation.z = this.heel + roll;
    this.hullGroup.rotation.x = pitch - Math.min(0.04, this.speed * 0.005);
    this.contact.position.y = WATERLINE_Y + 0.003 - bob; // stays on the water while the hull bobs
  }
}
