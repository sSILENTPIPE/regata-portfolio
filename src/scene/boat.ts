/**
 * The boat: an ILCA 7, the original's, one to one, with nobody to be seen aboard. Her shapes, sail and lines are as they
 * were; her colours are the page's; and she lies on the waves that are really there. How she sails is in sailing.ts.
 *
 * Model space is metres, y up, bow at −z, starboard +x. Class dimensions: LOA 4.23, LWL 3.81, beam 1.39, draft 0.79 (board
 * down), mast 6.46 (lower 2.86, Ø 64 mm), boom 2.74, sail luff 5.13 / foot 2.74 / leech 5.57 / 7.06 m².
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildCockpit, buildDeck, buildFoil, buildHull, buildLip, beam, COCKPIT, deckY, gasket, LOA, rod, sheer, tAt, WATERLINE_Y, waterlineV, zAt } from "@/three/ilcaGeometry";
import { buildSail, chordAt, SAIL, sailY, Telltales, type SailParams, type SailUniforms } from "@/three/ilcaSail";
import { deckTextures, hullTextures, nonSkidTextures, sparTextures } from "@/three/ilcaTextures";
import { damp, type Sailing } from "./sailing";
import { swell } from "./swell";

const clamp = THREE.MathUtils.clamp;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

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
const BRIDLE_Z = LOA / 2 - 0.12; // the traveller, from one quarter to the other
const BRIDLE_X = beam(tAt(BRIDLE_Z)) * 0.82;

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

/** Shapes of one tone become one mesh: the whole boat is about twenty. */
class Kit {
  private readonly parts = new Map<THREE.Material, THREE.BufferGeometry[]>();

  /** `tone`: for the plain material, which has no picture of its own. */
  add(shape: THREE.BufferGeometry, material: THREE.Material, tone?: string, place?: THREE.Object3D) {
    const n = shape.attributes.position.count;
    if (!shape.index) shape.setIndex(Array.from({ length: n }, (_, i) => i));
    if (place) {
      place.updateMatrix();
      shape.applyMatrix4(place.matrix);
    }
    if (tone) {
      const { r, g, b } = new THREE.Color(tone);
      shape.setAttribute("color", new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [r, g, b][i % 3]), 3));
    }
    this.parts.set(material, [...(this.parts.get(material) ?? []), shape]);
  }

  into(group: THREE.Object3D) {
    for (const [material, shapes] of this.parts) {
      group.add(new THREE.Mesh(mergeGeometries(shapes), material));
      shapes.forEach((g) => g.dispose());
    }
  }
}

const at = (x: number, y: number, z: number) => {
  const o = new THREE.Object3D();
  o.position.set(x, y, z);
  return o;
};

export class Dinghy {
  readonly root = new THREE.Group();
  /** A lamp over the cockpit: it lights her sail and the water round her. */
  readonly lantern = new THREE.PointLight("#fff1dc", 0, 9, 1.6);
  private readonly hull = new THREE.Group();
  private readonly boom = new THREE.Group();
  private readonly rudder = new THREE.Group();
  private readonly stick = new THREE.Group();
  private readonly sail: { mesh: THREE.Mesh; uniforms: SailUniforms };
  private readonly telltales = new Telltales();
  private readonly mainsheet: Rope;
  private readonly traveller: THREE.Group;
  private readonly boomEnd = V(0, boomY(BOOM_END_Z - 0.12) - 0.04, BOOM_END_Z - 0.12);
  private readonly boomMid = V(0, boomY(1.35) - 0.04, 1.35);
  private readonly ratchet = V(0, COCKPIT.floor(tAt(0.95)) + 0.12, 0.95);
  private readonly tmp = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  private readonly shape: SailParams = { side: 1, draft: 0.1, twist: 0.1, luff: 1, motion: 1, time: 0 };
  private over = 0;
  private under = 0;
  private slack = 0.3;
  private stickSide = 1;
  private y = 0;
  private pitch = 0;
  private roll = 0;

  constructor() {
    /* tones: gelcoat, cloth and aluminium as they are, everything dark a neutral dark */
    const pictured = (color: string, set: ReturnType<typeof nonSkidTextures>, bumpScale: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, ...set, bumpScale, roughness: 1, metalness });
    const gelcoat = pictured("#F3F1EA", hullTextures(waterlineV), 0.6);
    const decking = pictured("#F1EFE7", deckTextures({ beam, cockpit: COCKPIT, fore: [tAt(-1.7), tAt(-1.15)] }), 0.9);
    const skid = pictured("#E9E6DC", nonSkidTextures(), 0.9);
    const spar = pictured("#C9CDD2", sparTextures(), 0.25, 0.7);
    const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
    const WHITE = "#EFEDE5", DARK = "#2B2F32", BLACK = "#1B1E20", STEEL = "#B7BCC2", WOOD = "#5F564B";
    const rope = new THREE.LineBasicMaterial({ color: "#5b6164" });

    /* hull, deck, cockpit */
    const hull = new Kit();
    hull.add(buildHull(), gelcoat);
    hull.add(buildDeck(), decking);
    const pit = buildCockpit();
    hull.add(pit.walls, plain, WHITE);
    hull.add(pit.floor, skid);
    hull.add(buildLip(), plain, WHITE);
    // transom drain lip (the moulded bailer flange)
    hull.add(new THREE.BoxGeometry(0.22, 0.03, 0.025), plain, WHITE, at(0, COCKPIT.floor(COCKPIT.u1) + 0.02, LOA / 2 + 0.008));
    // hiking strap along the cockpit floor, tied at the forward wall and the aft end
    const zs0 = zAt(COCKPIT.u0) + 0.05, zs1 = zAt(COCKPIT.u1) - 0.12;
    const strap = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      V(0, COCKPIT.floor(COCKPIT.u0) + 0.02, zs0),
      V(0, COCKPIT.floor(tAt((zs0 + zs1) / 2)) + 0.09, (zs0 + zs1) / 2),
      V(0, COCKPIT.floor(COCKPIT.u1) + 0.02, zs1),
    ]), 24, 0.018, 4, false);
    strap.scale(2.2, 0.45, 1); // flat webbing
    hull.add(strap, plain, DARK);

    /* daggerboard: trunk gasket on deck, foil through the slot, handle on top */
    const boardDeck = deckAt(BOARD_Z + 0.15);
    hull.add(buildFoil({ chordRoot: 0.3, chordTip: 0.28, span: 0.2 + boardDeck - (WATERLINE_Y - DRAFT), thickness: 0.09, rings: 8 }), plain, WHITE, at(0, boardDeck + 0.2, BOARD_Z));
    hull.add(gasket(0.06, 0.34, 0.02, 0.012), plain, DARK, at(0, boardDeck + 0.002, BOARD_Z + 0.15));
    hull.add(rod(V(0, boardDeck + 0.2, BOARD_Z + 0.06), V(0, boardDeck + 0.2, BOARD_Z + 0.24), 0.012), plain, DARK);

    /* rudder: gudgeons on the transom, pintles, cheek plates, blade, tiller */
    const transomY = (a: number) => sheer(1) * a - 0.2 * (1 - a), helm = new Kit(), stick = new Kit();
    for (const y of [transomY(0.35), transomY(0.85)]) {
      hull.add(new THREE.BoxGeometry(0.06, 0.025, 0.07), plain, DARK, at(0, y, LOA / 2 + 0.03));
      helm.add(rod(V(0, y - 0.05, 0), V(0, y + 0.05, 0), 0.007), plain, STEEL);
    }
    for (const s of [-1, 1]) helm.add(new THREE.BoxGeometry(0.008, 0.38, 0.17), plain, DARK, at(s * 0.022, 0.12, 0.05));
    helm.add(buildFoil({ chordRoot: 0.22, chordTip: 0.19, span: 0.66, thickness: 0.1, sweep: 0.05, rings: 8 }), plain, WHITE, at(0, 0, -0.015));
    helm.add(rod(V(0, 0.26, 0.04), V(0, 0.31, -TILLER_LEN), 0.019, 0.016), plain, WOOD);
    stick.add(rod(V(0, 0, 0), V(0, 0.9, 0), 0.011), plain, DARK);
    stick.add(rod(V(0, 0.64, 0), V(0, 0.9, 0), 0.019), plain, BLACK);
    stick.add(new THREE.SphereGeometry(0.02, 10, 8), plain, BLACK);
    stick.into(this.stick);
    helm.into(this.rudder);
    this.stick.position.set(0, 0.31, -TILLER_LEN + 0.02);
    this.rudder.position.set(0, 0, RUDDER_Z);
    this.rudder.add(this.stick);

    /* mast: two-piece, tapered top section, sleeve at the joint, deck collar, cap */
    const mastDeck = deckAt(MAST_Z), foot = mastDeck - STEP_DEPTH, joint = foot + MAST_LOWER, top = foot + MAST_LEN, mast = at(0, 0, MAST_Z);
    hull.add(rod(V(0, foot, 0), V(0, joint, 0), MAST_R, MAST_R, 16), spar, undefined, mast);
    hull.add(rod(V(0, joint - 0.08, 0), V(0, top - 0.03, 0), 0.0255, 0.019, 16), spar, undefined, mast);
    hull.add(rod(V(0, joint - 0.02, 0), V(0, joint + 0.07, 0), MAST_R + 0.0025, MAST_R + 0.0025, 16), plain, DARK, mast);
    hull.add(rod(V(0, top - 0.03, 0), V(0, top, 0), 0.02, 0.015, 12), plain, BLACK, mast);
    const collar = at(0, mastDeck + 0.006, MAST_Z);
    collar.rotation.x = Math.PI / 2;
    hull.add(new THREE.TorusGeometry(MAST_R + 0.008, 0.012, 8, 24), plain, DARK, collar);

    /* boom: it turns about the mast, with its blocks, the vang, the outhaul, the clew lashing and the cunningham */
    const boom = new Kit();
    const block = (kit: Kit, p: THREE.Vector3, size = 1) => {
      const shell = at(p.x, p.y, p.z), wheel = at(p.x, p.y, p.z);
      shell.scale.set(0.7 * size, size, size);
      wheel.scale.setScalar(size);
      wheel.rotation.y = Math.PI / 2;
      kit.add(new THREE.SphereGeometry(0.03, 10, 8), plain, BLACK, shell);
      kit.add(new THREE.TorusGeometry(0.02, 0.006, 6, 14), plain, STEEL, wheel);
    };
    this.boom.position.set(0, 0, MAST_Z);
    boom.add(rod(V(0, boomY(0.04), 0.04), V(0, boomY(BOOM_END_Z), BOOM_END_Z), 0.028, 0.028, 14), spar);
    boom.add(rod(V(0, boomY(0.02), 0.02), V(0, boomY(0.06), 0.06), 0.03), plain, BLACK);
    boom.add(rod(V(0, boomY(BOOM_END_Z - 0.01), BOOM_END_Z - 0.01), V(0, boomY(BOOM_END_Z + 0.04), BOOM_END_Z + 0.04), 0.03, 0.026), plain, BLACK);
    boom.add(new THREE.BoxGeometry(0.05, 0.07, 0.07), plain, DARK, at(0, BOOM_Y, 0));
    const vA = V(0, mastDeck + 0.14, 0.05), vB = V(0, boomY(0.62) - 0.05, 0.62);
    [this.boomEnd, this.boomMid, vA, vB].forEach((p) => block(boom, p));
    boom.into(this.boom);
    const tie = (n: number, anchors: THREE.Vector3[], sag = 0) => {
      const r = new Rope(n, rope);
      r.set(anchors, sag);
      return r;
    };
    const clewZ = SAIL.luffZ + chordAt(0), lash = Math.min(clewZ - 0.05, BOOM_END_Z), under = boomY(clewZ - 0.05) - 0.03;
    this.boom.add(
      ...[-1.5, -0.5, 0.5, 1.5].map((i) => tie(2, [V(i * 0.009, vA.y, vA.z), V(i * 0.009, vB.y, vB.z)]).line), // a 4-part tackle
      tie(12, [V(0, sailY(1, 0) + 0.01, clewZ - 0.02), V(0, boomY(BOOM_END_Z) + 0.03, BOOM_END_Z - 0.01), V(0.03, boomY(0.25), 0.25), V(0.03, BOOM_Y - 0.06, 0.1)], 0.01).line,
      tie(6, [V(0.01, sailY(1, 0), clewZ - 0.03), V(0.03, under, lash), V(-0.03, under, lash), V(-0.01, sailY(1, 0), clewZ - 0.03)]).line,
      tie(6, [V(0, SAIL.y0 + 0.2, SAIL.luffZ + 0.03), V(0.02, mastDeck + 0.3, 0.06), V(0.04, mastDeck + 0.08, 0.1)], 0.02).line,
    );
    this.sail = buildSail();
    this.boom.add(this.sail.mesh, this.telltales.group);

    /* mainsheet: the traveller across the transom → boom end → boom middle → ratchet block */
    block(hull, this.ratchet, 1.5);
    hull.into(this.hull);
    const bridle = tie(14, [V(-BRIDLE_X, deckAt(BRIDLE_Z, BRIDLE_X) + 0.01, BRIDLE_Z), V(0, deckAt(BRIDLE_Z) + 0.045, BRIDLE_Z), V(BRIDLE_X, deckAt(BRIDLE_Z, BRIDLE_X) + 0.01, BRIDLE_Z)]);
    const ride = new Kit();
    this.traveller = new THREE.Group();
    block(ride, V(0, 0, 0));
    ride.into(this.traveller);
    this.mainsheet = new Rope(40, rope);

    this.lantern.position.set(0, 1.1, 1.2);
    this.hull.add(this.rudder, this.boom, bridle.line, this.traveller, this.mainsheet.line, this.lantern);
    this.root.add(this.hull);
  }

  /** The moon, seen from the camera: it shines through the sail when it stands behind it. */
  moon(direction: THREE.Vector3, light: number) {
    this.sail.uniforms.uSunDirView.value.copy(direction);
    this.sail.uniforms.uTrans.value = light;
  }

  /** Sail, lines, tiller, and how she lies in the water. `live`, 0 to 1: how much of the small restless movements there is. */
  show(dt: number, t: number, s: Sailing, gust: number, calm: number, live: number) {
    const side = s.twa >= 0 ? 1 : -1, ta = Math.abs(s.twa), hauled = (s.trim - 0.72) / 0.28, { boom, shape: p, sail: { uniforms: u } } = this;

    /* trim → boom, sail, tell-tales, lines */
    // the sheet is played a touch with each puff
    const play = (Math.sin(t * 0.7) * 0.02 + Math.sin(t * 1.63 + 0.4) * 0.008) * live;
    boom.rotation.y = damp(boom.rotation.y, -side * clamp((ta - 0.35) * 0.62 + play, 0.06, 1.35) * (1.15 - hauled * 0.2), 4, dt);
    const actual = Math.abs(boom.rotation.y), err = (clamp((ta - 0.35) * 0.6, 0.06, 1.35) - actual) / 0.25; // + hauled in too far, − let out too far
    this.over = damp(this.over, s.inIrons ? 0 : clamp(err, 0, 1), 3, dt);
    this.under = damp(this.under, s.inIrons ? 0 : clamp(-err, 0, 1), 3, dt);
    const open = clamp(actual / 1.35, 0, 1);
    p.side = damp(p.side, side, 3, dt);
    p.draft = damp(p.draft, 0.08 + 0.05 * open, 2, dt);
    p.twist = damp(p.twist, 0.05 + 0.28 * open + 0.06 * gust, 2, dt);
    p.luff = damp(p.luff, s.inIrons ? 1 : hauled < -0.3 ? 0.45 : this.under * 0.25 + 0.03, 5, dt);
    p.motion = live;
    p.time = t;
    [u.uT.value, u.uSide.value, u.uDraft.value, u.uTwist.value, u.uLuff.value, u.uMotion.value] = [t, p.side, p.draft, p.twist, p.luff, live];
    this.telltales.update(p, this.over, this.under);

    // the slack grows as the boom swings out against an eased sheet, and the traveller block slides along under the boom's end
    this.slack = damp(this.slack, clamp(0.02 + (1 - s.trim) * 0.25 + p.luff * 0.12, 0, 0.3), 3, dt);
    boom.updateMatrix();
    const end = this.tmp[0].copy(this.boomEnd).applyMatrix4(boom.matrix), mid = this.tmp[1].copy(this.boomMid).applyMatrix4(boom.matrix), tx = clamp(end.x * 0.6, -BRIDLE_X * 0.8, BRIDLE_X * 0.8), ridge = deckAt(BRIDLE_Z) + 0.045;
    this.traveller.position.set(tx, ridge + (deckAt(BRIDLE_Z, BRIDLE_X) + 0.01 - ridge) * (Math.abs(tx) / BRIDLE_X) + 0.03, BRIDLE_Z);
    this.mainsheet.set([this.tmp[2].copy(this.traveller.position), end, mid, this.ratchet], this.slack * 0.35);
    this.rudder.rotation.y = -s.helm * 0.5;
    // the tiller extension lies forward along the tiller, swung a little to windward
    this.stickSide = damp(this.stickSide, side, 1.5, dt);
    this.stick.rotation.set(-1.42, 0, -this.stickSide * 0.22);

    /* the water under her: ahead, astern, and to each side */
    const fx = Math.sin(s.heading), fz = -Math.cos(s.heading), high = (along: number, off: number) => swell(s.x + fx * along - fz * off, s.z + fz * along + fx * off, t, calm);
    const [bow, stern, right, left] = [high(1.5, 0), high(-1.5, 0), high(0, 0.6), high(0, -0.6)];
    this.y = damp(this.y, (bow + stern + right + left) / 4, 9, dt); // she is heavier than water that moves this fast
    this.pitch = damp(this.pitch, Math.atan2(bow - stern, 3) * 0.85 + Math.min(0.025, s.speed * 0.004), 7, dt);
    this.roll = damp(this.roll, Math.atan2(right - left, 1.2) * 0.6, 7, dt);
    this.root.position.set(s.x, this.y - WATERLINE_Y, s.z);
    this.root.rotation.set(0, -s.heading, 0);
    this.hull.rotation.set(this.pitch, 0, s.heel + this.roll);
  }

  /** What the scene cannot see when it is taken down. */
  dispose() {
    this.sail.uniforms.uDecal.value.dispose();
  }
}
