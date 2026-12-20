import * as THREE from "three";
import { zones, secretMark, type ZoneId } from "@/data/profile";
import { dispatch, getState, subscribe, pushTelemetry, type AppState, type Quality } from "@/state/machine";
import { QUALITY, MAX_STREAKS } from "./quality";
import { buildTerrain, buildHeightTexture, buildVegetation } from "./terrain";
import { createWaterMaterial, createSkyMaterial, createWindStreaks } from "./shaders";
import { Dinghy, type BoatInput } from "./boat";
import { buildWorld, type Pick, type WorldProps } from "./world";
import { Ambience } from "./audio";

const WORLD_SIZE = 560;
const DAY = { fog: new THREE.Color("#d7e6ea"), hemiSky: new THREE.Color("#cfe8f5"), hemiGround: new THREE.Color("#b49a6a"), sun: new THREE.Color("#FFE2B8") };
const NIGHT = { fog: new THREE.Color("#0b1426"), hemiSky: new THREE.Color("#2a3e66"), hemiGround: new THREE.Color("#0e1420"), sun: new THREE.Color("#9fb4d8") };
/** Low warm sun (matches the sky/water shader sun direction). */
const SUN_DIR = new THREE.Vector3(105, 84, -270).normalize();
/** The moon sits behind the boat's usual course for a cool rim light. */
const MOON_DIR = new THREE.Vector3(-0.55, 0.42, 0.72).normalize();
const coarsePointer = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/**
 * Direct Three.js engine (no R3F) so we fully control the loop, DPR and disposal.
 * The engine reads the app store and dispatches actions back; it owns no UI.
 */
export class Engine {
  private renderer!: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.5, 2000);
  private water!: THREE.Mesh<THREE.PlaneGeometry, ReturnType<typeof createWaterMaterial>>;
  private sky!: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private windFx!: ReturnType<typeof createWindStreaks>;
  private pines!: THREE.InstancedMesh;
  private hemi!: THREE.HemisphereLight;
  private sun!: THREE.DirectionalLight;
  private moon!: THREE.DirectionalLight;
  private lantern!: THREE.PointLight;
  private world!: WorldProps;
  private boat = new Dinghy();
  private audio: Ambience | null = null;

  private raf = 0;
  private running = false;
  private last = 0;
  private time = 0;
  private fpsAcc = { frames: 0, t: 0, value: 60 };
  private telemetryT = 0;
  private night = 0;
  /** Motion master (Sound & motion), eased 0..1, and the time that only runs while it's on. */
  private motion = 1;
  private mtime = 0;
  private sunView = new THREE.Vector3();

  private keys = new Set<string>();
  private input: BoatInput = { throttle: 0, rudder: 0, target: null };
  private autopilotZone: ZoneId | null = null;
  private dragging = false;
  private pointer = new THREE.Vector2();
  private ray = new THREE.Raycaster();
  private waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private camTarget = new THREE.Vector3();
  private camPos = new THREE.Vector3(60, 40, 80);
  private lastHover = 0;
  private unsub: (() => void) | null = null;
  private ro: ResizeObserver | null = null;
  private prev: AppState = getState();
  private windFrom = (300 * Math.PI) / 180;
  private windSpeed = 6;
  private disposed = false;

  constructor(private canvas: HTMLCanvasElement) {}

  /* ------------------------------------------------------------------ init */

  async init() {
    const st = getState();
    const preset = QUALITY[st.quality];
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: preset.antialias, powerPreference: "high-performance", alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, preset.dpr));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.canvas.addEventListener("webglcontextlost", this.onContextLost);
    this.resize();
    dispatch({ type: "PROGRESS", value: 0.15 });
    await nextFrame();
    if (this.disposed) return;

    this.scene.fog = new THREE.FogExp2(DAY.fog.clone(), 0.0042);
    this.scene.background = DAY.fog.clone();
    this.hemi = new THREE.HemisphereLight(DAY.hemiSky.clone(), DAY.hemiGround.clone(), 1.5);
    this.sun = new THREE.DirectionalLight(DAY.sun.clone(), 2.6);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -7;
    sc.right = sc.top = 7;
    sc.near = 20;
    sc.far = 110;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.moon = new THREE.DirectionalLight("#bcd2ff", 0);
    this.lantern = new THREE.PointLight("#ffb36b", 0, 9, 1.6);
    this.scene.add(this.hemi, this.sun, this.sun.target, this.moon, this.moon.target);

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), createSkyMaterial());
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1;
    this.scene.add(this.sky);
    dispatch({ type: "PROGRESS", value: 0.3 });
    await nextFrame();
    if (this.disposed) return;

    const terrain = buildTerrain(WORLD_SIZE, 200);
    this.scene.add(terrain);
    this.pines = buildVegetation(QUALITY.high.trees);
    this.scene.add(this.pines);
    dispatch({ type: "PROGRESS", value: 0.5 });
    await nextFrame();
    if (this.disposed) return;

    const heightTex = buildHeightTexture(WORLD_SIZE);
    const wm = createWaterMaterial(heightTex, WORLD_SIZE);
    this.water = new THREE.Mesh(this.waterGeometry(preset.waterSegments), wm);
    this.water.name = "water";
    this.scene.add(this.water);
    this.windFx = createWindStreaks(MAX_STREAKS);
    this.scene.add(this.windFx);
    dispatch({ type: "PROGRESS", value: 0.65 });
    await nextFrame();
    if (this.disposed) return;

    this.world = buildWorld();
    this.scene.add(this.world.group);
    this.boat.heading = 0;
    this.scene.add(this.boat.root);
    this.lantern.position.set(0, 1.1, 1.2); // a warm deck lantern over the cockpit, boat space
    this.boat.root.add(this.lantern);
    this.motion = st.soundAndMotion === "on" ? 1 : 0;
    this.boat.setMotion(st.soundAndMotion === "on");
    this.night = st.lights === "off" ? 1 : 0;
    this.applyQuality(st.quality);
    dispatch({ type: "PROGRESS", value: 0.8 });
    await nextFrame();
    if (this.disposed) return;

    // Compile every program up front so the first sail-away frame doesn't hitch.
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(0, 0, 0);
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
    dispatch({ type: "PROGRESS", value: 1 });

    this.bindInput();
    this.unsub = subscribe(this.onState);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.canvas.parentElement ?? this.canvas);
    this.start();
  }

  private waterGeometry(seg: number) {
    const g = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, seg, seg);
    g.rotateX(-Math.PI / 2);
    return g;
  }

  /* --------------------------------------------------------------- state */

  private onState = () => {
    const s = getState();
    const p = this.prev;
    this.prev = s;
    if (s.quality !== p.quality) this.applyQuality(s.quality);
    if (s.autopilot !== p.autopilot && s.autopilot) {
      const z = zones.find((z) => z.id === s.autopilot)!;
      this.autopilotZone = z.id;
      this.input.target = new THREE.Vector2(z.position[0], z.position[1]);
    }
    if (s.soundAndMotion !== p.soundAndMotion) this.boat.setMotion(s.soundAndMotion === "on");
    this.syncAudio(s, p);
    if (s.activeZone !== p.activeZone && s.activeZone && this.audio && s.soundAndMotion === "on") this.audio.chime(660 + zones.findIndex((z) => z.id === s.activeZone) * 110);
    if (s.activeDrawer !== "none" && p.activeDrawer === "none") {
      this.keys.clear();
      this.dragging = false;
    }
    if (s.phase === "editorial") this.stop();
  };

  /** Ambience plays only in the 3D cove and only while Sound & motion is on. */
  private syncAudio(s: AppState, p: AppState | null) {
    const on = (x: AppState) => x.soundAndMotion === "on" && x.phase !== "editorial" && x.phase !== "loading";
    const want = on(s);
    const had = p ? on(p) : false;
    if (!want) {
      if (this.audio && had) this.audio.setMuted(true);
      return;
    }
    // browsers only allow an AudioContext after a gesture; until then, wait for the next state change
    const activated = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive ?? true;
    if (!activated) return;
    if (!this.audio) {
      this.audio = new Ambience();
      this.audio.setMuted(false);
    } else if (!had) this.audio.setMuted(false);
  }

  private applyQuality(q: Quality) {
    const preset = QUALITY[q];
    const size = coarsePointer() ? Math.max(512, preset.shadowMap / 2) : preset.shadowMap;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, preset.dpr));
    this.resize();
    const old = this.water.geometry;
    if ((old.parameters?.widthSegments ?? 0) !== preset.waterSegments) {
      this.water.geometry = this.waterGeometry(preset.waterSegments);
      old.dispose();
    }
    this.water.material.uniforms.uWaves.value = preset.waves;
    this.pines.count = Math.min(this.pines.userData.maxCount as number, preset.trees);
    this.windFx.geometry.setDrawRange(0, preset.windStreaks * 2);
  }

  /* --------------------------------------------------------------- input */

  private bindInput() {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    this.canvas.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
  }
  private unbindInput() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
  }
  private steeringKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.steeringKeys.has(e.code)) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    const st = getState();
    if (st.phase !== "explore" || st.activeDrawer !== "none") return;
    if (e.code.startsWith("Arrow")) e.preventDefault();
    this.keys.add(e.code);
    // manual helm overrides click-steering and autopilot
    if (e.code !== "KeyW" && e.code !== "ArrowUp") this.cancelTarget();
  };
  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.code);
  private onBlur = () => this.keys.clear();

  private cancelTarget() {
    this.input.target = null;
    if (this.autopilotZone) {
      this.autopilotZone = null;
      dispatch({ type: "AUTOPILOT", zone: null });
    }
  }

  private setPointer(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.pointer, this.camera);
  }
  private pick(): Pick | null {
    const hit = this.ray.intersectObjects(this.world.pickables, true)[0];
    return (hit?.object.userData.pick as Pick) ?? null;
  }
  private waterPoint() {
    const p = new THREE.Vector3();
    return this.ray.ray.intersectPlane(this.waterPlane, p) ? new THREE.Vector2(p.x, p.z) : null;
  }

  private onPointerDown = (e: PointerEvent) => {
    const s = getState();
    if (s.phase !== "explore" || s.activeDrawer !== "none") return;
    // a gesture: let a suspended AudioContext start if sound is on
    if (s.soundAndMotion === "on") this.audio?.setMuted(false);
    this.setPointer(e);
    const pk = this.pick();
    if (pk?.kind === "buoy") {
      const z = zones.find((z) => z.id === pk.zone)!;
      const d = Math.hypot(this.boat.pos.x - z.position[0], this.boat.pos.y - z.position[1]);
      if (d < z.radius * 1.4) dispatch({ type: "OPEN_INSPECTOR", zone: z.id });
      else dispatch({ type: "AUTOPILOT", zone: z.id });
      return;
    }
    if (pk?.kind === "lighthouse") {
      dispatch({ type: "TOGGLE_LIGHTS" });
      return;
    }
    if (pk?.kind === "secret") {
      this.input.target = new THREE.Vector2(secretMark.position[0], secretMark.position[1]);
      return;
    }
    const wp = this.waterPoint();
    if (wp) {
      this.cancelTarget();
      this.input.target = wp;
      this.dragging = true;
      this.canvas.setPointerCapture?.(e.pointerId);
    }
  };
  private onPointerMove = (e: PointerEvent) => {
    if (!this.renderer) return;
    if (this.dragging) {
      this.setPointer(e);
      const wp = this.waterPoint();
      if (wp) this.input.target = wp;
      return;
    }
    const now = performance.now();
    if (now - this.lastHover < 80 || e.target !== this.canvas) return;
    this.lastHover = now;
    this.setPointer(e);
    this.canvas.style.cursor = this.pick() ? "pointer" : "crosshair";
  };
  private onPointerUp = () => {
    this.dragging = false;
  };

  /* ---------------------------------------------------------------- loop */

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const tick = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.frame(dt);
    };
    this.raf = requestAnimationFrame(tick);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private frame(dt: number) {
    const s = getState();
    this.time += dt;
    const t = this.time;
    this.motion = THREE.MathUtils.damp(this.motion, s.soundAndMotion === "on" ? 1 : 0, 2.2, dt);
    this.mtime += dt * this.motion;
    const mt = this.mtime;

    // wind: slow veer + gusts
    this.windFrom = (300 * Math.PI) / 180 + Math.sin(t * 0.045) * 0.16 + Math.sin(t * 0.17) * 0.04;
    this.windSpeed = 6.2 + Math.sin(t * 0.13) * 1.1 + Math.sin(t * 0.71 + 1.3) * 0.5;

    // helm input
    const k = this.keys;
    const exploring = s.phase === "explore" && s.activeDrawer === "none";
    this.input.throttle = exploring ? (k.has("KeyW") || k.has("ArrowUp") ? 1 : k.has("KeyS") || k.has("ArrowDown") ? -1 : 0) : -0.6;
    this.input.rudder = exploring ? (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0) : 0;
    const steerTo = exploring ? this.input.target : null;
    this.boat.update(dt, { ...this.input, target: steerTo }, this.windFrom, s.phase === "intro" || s.phase === "loading" ? 0 : this.windSpeed);
    this.boat.syncMesh(t);

    // arrival at steer target / autopilot destination
    if (this.input.target && exploring) {
      const d = this.boat.pos.distanceTo(this.input.target);
      if (this.autopilotZone) {
        const z = zones.find((z) => z.id === this.autopilotZone)!;
        if (d < z.radius * 0.55) {
          const id = this.autopilotZone;
          this.autopilotZone = null;
          this.input.target = null;
          dispatch({ type: "OPEN_INSPECTOR", zone: id });
        }
      } else if (d < 4 && !this.dragging) this.input.target = null;
    }

    // zone proximity
    let inZone: ZoneId | null = null;
    for (const z of zones) {
      const d = Math.hypot(this.boat.pos.x - z.position[0], this.boat.pos.y - z.position[1]);
      if (d < z.radius) inZone = z.id;
      const ring = this.world.rings.get(z.id)!;
      const active = s.activeZone === z.id || s.inspecting === z.id;
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, active ? 0.75 : 0.22 + Math.sin(t * 2 + z.index) * 0.08, 6, dt);
      ring.scale.setScalar(z.radius * (active ? 1 + Math.sin(t * 3) * 0.03 : 1));
      const b = this.world.buoys.get(z.id)!;
      b.position.y = Math.sin(t * 1.6 + z.index) * 0.18;
      b.rotation.z = Math.sin(t * 1.2 + z.index) * 0.06;
    }
    if (inZone !== s.activeZone) dispatch({ type: "ENTER_ZONE", zone: inZone });
    if (!s.secretFound && Math.hypot(this.boat.pos.x - secretMark.position[0], this.boat.pos.y - secretMark.position[1]) < secretMark.radius)
      dispatch({ type: "SECRET_FOUND" });
    this.world.secret.rotation.y = t * 0.8;
    this.world.secret.position.y = Math.sin(t * 2) * 0.2;

    // Lights on/off: warm low sun ↔ twilight with a moon rim and a deck lantern
    this.night = THREE.MathUtils.damp(this.night, s.lights === "off" ? 1 : 0, 1.8, dt);
    this.applyAtmosphere(t);

    // uniforms
    const wu = this.water.material.uniforms;
    wu.uTime.value = t;
    wu.uBoat.value.set(this.boat.pos.x, this.boat.pos.y, this.boat.heading);
    wu.uBoatSpeed.value = this.boat.speed;
    const windTo = new THREE.Vector2(-Math.sin(this.windFrom), Math.cos(this.windFrom));
    const wf = this.windFx.material.uniforms;
    wf.uTime.value = t;
    wf.uWind.value.copy(windTo);
    wf.uStrength.value = this.windSpeed / 6;
    wf.uCenter.value.set(this.boat.pos.x, 0, this.boat.pos.y);
    this.sky.material.uniforms.uTime.value = t;
    this.sky.position.copy(this.camera.position);
    for (const m of this.world.flags) {
      const u = m.userData.uniforms;
      u.uTime.value = mt;
      u.uGust.value = 0.8 + this.windSpeed / 15;
    }
    this.world.ledMat.emissiveIntensity = Math.sin(t * 4) > 0.3 ? 3 : 0.2;

    this.updateCamera(dt, s, mt);
    this.updateLights();
    this.renderer.render(this.scene, this.camera);

    // fps + telemetry at 10 Hz (HUD reads it outside React render)
    this.fpsAcc.frames++;
    this.fpsAcc.t += dt;
    if (this.fpsAcc.t >= 0.5) {
      this.fpsAcc.value = this.fpsAcc.frames / this.fpsAcc.t;
      this.fpsAcc.frames = 0;
      this.fpsAcc.t = 0;
    }
    this.telemetryT += dt;
    if (this.telemetryT > 0.1) {
      this.telemetryT = 0;
      const hdg = ((this.boat.heading * 180) / Math.PI + 360) % 360;
      pushTelemetry({
        kts: this.boat.speed * 1.94384,
        hdg,
        twa: (this.boat.twa * 180) / Math.PI,
        fps: this.fpsAcc.value,
        heel: (this.boat.heel * 180) / Math.PI,
        inIrons: exploring && this.boat.inIrons && this.boat.speed < 1.2,
        windFrom: ((this.windFrom * 180) / Math.PI + 360) % 360,
        windKts: this.windSpeed * 1.94384,
        x: this.boat.pos.x,
        z: this.boat.pos.y,
      });
      this.audio?.update(this.windSpeed, this.boat.speed);
    }
  }

  private applyAtmosphere(t: number) {
    const n = this.night;
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.copy(DAY.fog).lerp(NIGHT.fog, n);
    (this.scene.background as THREE.Color).copy(fog.color);
    this.hemi.color.copy(DAY.hemiSky).lerp(NIGHT.hemiSky, n);
    this.hemi.groundColor.copy(DAY.hemiGround).lerp(NIGHT.hemiGround, n);
    this.hemi.intensity = 1.5 - n * 1.15;
    this.sun.intensity = 2.6 - n * 2.45;
    this.sun.color.copy(DAY.sun).lerp(NIGHT.sun, n);
    this.moon.intensity = n * 0.9;
    this.lantern.intensity = n * 3.2;
    this.renderer.toneMappingExposure = 1.05 - n * 0.12;
    this.boat.setNight(n);
    const wu = this.water.material.uniforms;
    wu.uNight.value = n;
    wu.uFogColor.value.copy(fog.color);
    wu.uSky.value.set("#bfe3f0").lerp(new THREE.Color("#1a2a4a"), n);
    wu.uDeep.value.set("#0b4f6c").lerp(new THREE.Color("#03121f"), n);
    wu.uMid.value.set("#1f8aa6").lerp(new THREE.Color("#082a40"), n);
    wu.uShallow.value.set("#5fd3c8").lerp(new THREE.Color("#0f4a55"), n);
    this.sky.material.uniforms.uNight.value = n;
    this.windFx.material.uniforms.uNight.value = n;
    for (const l of this.world.lamps) l.intensity = n * 40;
    const beam = this.world.lighthouseBeam;
    (beam.material as THREE.MeshBasicMaterial).opacity = 0.05 + n * 0.22;
    beam.parent!.rotation.y = t * 0.6;
  }

  /** Keep the sun's shadow frustum and the moon on the boat; feed the sail's backlight. */
  private updateLights() {
    const bp = this.boat.root.position;
    this.sun.target.position.copy(bp);
    this.sun.position.copy(bp).addScaledVector(SUN_DIR, 60);
    this.moon.target.position.copy(bp);
    this.moon.position.copy(bp).addScaledVector(MOON_DIR, 40);
    this.camera.updateMatrixWorld();
    const n = this.night;
    // at night the backlight comes from the moon, softer and cooler
    const dir = this.sunView.copy(SUN_DIR).lerp(MOON_DIR, n).normalize().transformDirection(this.camera.matrixWorldInverse);
    this.boat.setSun(dir, this.sun.color, 0.55 - n * 0.3);
  }

  private updateCamera(dt: number, s: AppState, t: number) {
    const b = this.boat;
    const fwd = new THREE.Vector3(Math.sin(b.heading), 0, -Math.cos(b.heading));
    let desired: THREE.Vector3;
    let look: THREE.Vector3;
    if (s.phase === "loading" || s.phase === "intro") {
      const a = t * 0.06 + 0.6;
      desired = new THREE.Vector3(Math.sin(a) * 58, 24, b.pos.y + Math.cos(a) * 58);
      look = new THREE.Vector3(b.pos.x, 1.6, b.pos.y);
    } else if (s.phase === "inspecting") {
      desired = new THREE.Vector3(b.pos.x, 14, b.pos.y).addScaledVector(fwd, -30);
      look = new THREE.Vector3(b.pos.x, 2.5, b.pos.y).addScaledVector(fwd, 8);
      // the inspector covers the inline-end half: slide camera + target sideways so the boat sits in the free half
      const rtl = document.documentElement.dir === "rtl" ? -1 : 1;
      const right = new THREE.Vector3(-fwd.z, 0, fwd.x).multiplyScalar(11 * rtl);
      desired.add(right);
      look.add(right);
    } else {
      const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
      const windward = b.twa >= 0 ? 1 : -1; // the side the sailor hikes on
      const drift = new THREE.Vector3(Math.sin(t * 0.21) * 0.9, Math.sin(t * 0.17 + 1) * 0.4, Math.cos(t * 0.13) * 0.6);
      const base = new THREE.Vector3(b.pos.x, 0, b.pos.y);
      switch (s.cameraPreset) {
        case "profile": // broadside, from leeward so the belly and the sail number read
          desired = base.clone().addScaledVector(right, -windward * 11.5).addScaledVector(fwd, 1.1).setY(2.5);
          look = base.clone().setY(2.4);
          break;
        case "deck": // over the windward quarter, looking along the deck to the bow
          desired = base.clone().addScaledVector(fwd, -5.2).addScaledVector(right, windward * 2.6).setY(2.9);
          look = base.clone().addScaledVector(fwd, 1.6).setY(1.1);
          break;
        case "chart": // straight down, like the chart on the navigation table
          desired = base.clone().addScaledVector(fwd, -1.2).setY(34);
          look = base.clone().addScaledVector(fwd, 0.5);
          break;
        default: {
          // stern chase
          const dist = 15 + Math.min(6, b.speed * 0.9);
          desired = base.clone().addScaledVector(fwd, -dist).setY(6.8);
          look = base.clone().addScaledVector(fwd, 6).setY(2);
        }
      }
      if (s.cameraPreset !== "chart") desired.addScaledVector(drift, this.motion);
    }
    const k = s.phase === "explore" ? 2.6 : 1.2;
    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desired.x, k, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desired.y, k, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desired.z, k, dt);
    this.camTarget.lerp(look, 1 - Math.exp(-4 * dt));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
  }

  private resize() {
    if (!this.renderer) return;
    const el = this.canvas.parentElement ?? this.canvas;
    const w = el.clientWidth || window.innerWidth;
    const h = el.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 62 : 50; // portrait phones need a wider lens
    this.camera.updateProjectionMatrix();
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.stop();
    dispatch({ type: "FORCE_EDITORIAL", reason: "no-webgl" });
  };

  /* -------------------------------------------------------------- dispose */

  dispose() {
    this.disposed = true;
    this.stop();
    this.unbindInput();
    this.unsub?.();
    this.ro?.disconnect();
    this.canvas.removeEventListener("webglcontextlost", this.onContextLost);
    this.audio?.dispose();
    this.audio = null;
    this.boat.dispose();
    const textures = new Set<THREE.Texture>();
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      for (const m of mats) {
        for (const v of Object.values(m as unknown as Record<string, unknown>)) if (v instanceof THREE.Texture) textures.add(v);
        const u = (m as THREE.ShaderMaterial).uniforms;
        if (u) for (const val of Object.values(u)) if (val.value instanceof THREE.Texture) textures.add(val.value);
        m.dispose();
      }
    });
    textures.forEach((t) => t.dispose());
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.scene.clear();
  }
}
