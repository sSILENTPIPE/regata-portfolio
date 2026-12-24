/**
 * Light on its way to the screen, on the high tier. The points add up in a buffer with room above white, so where many lie on
 * one another they do not burn out. And the brightest of them glow: once more in a small picture, half as fine as the page is
 * and never as fine as the screen, smeared once along and once across. It costs the same on every screen, and no point has to
 * be drawn wide. At the end both are laid on the screen together.
 */
import { BufferAttribute, BufferGeometry, HalfFloatType, Mesh, NearestFilter, NoBlending, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget, type Camera, type IUniform, type Scene, type Texture, type WebGLRenderer } from "three";
import { COVER_VERT, LIGHT_FRAG, smear } from "./glsl";

const PX = 2; // of the page, for one of the small picture
const WIDE = 2.4; // of the smear, in pixels of the small picture

export class Glow {
  private readonly cover = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  private readonly small = [0, 1].map((i) => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: !i })); // one is drawn in, both to smear there and back
  private readonly full = new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter });
  private readonly from: IUniform<Texture | null> = { value: null };
  private readonly step: IUniform<Vector2> = { value: new Vector2() };
  private readonly smear: Mesh;
  private readonly end: Mesh;
  /** To be compiled before they are needed. */
  readonly parts: Mesh<BufferGeometry, ShaderMaterial>[];

  constructor(private readonly renderer: WebGLRenderer, black: readonly [number, number, number]) {
    this.parts = [
      this.over(smear(WIDE), { uFrom: this.from, uStep: this.step }),
      this.over(LIGHT_FRAG, { uLight: { value: this.full.texture }, uGlow: { value: this.small[0].texture }, uVoid: { value: new Vector3(...black) } }),
    ];
    [this.smear, this.end] = this.parts;
  }

  private over(fragmentShader: string, uniforms: Record<string, IUniform>) {
    const mesh = new Mesh(this.cover, new ShaderMaterial({ vertexShader: COVER_VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending }));
    mesh.frustumCulled = false;
    return mesh;
  }

  /** Pixels of the page, pixels of it to one of the screen, and how much larger than usual the page is. */
  size(W: number, H: number, ratio: number, scale: number) {
    this.small.forEach((t) => t.setSize(Math.ceil(W / PX / scale), Math.ceil(H / PX / scale)));
    this.full.setSize(Math.floor(W * ratio), Math.floor(H * ratio));
  }

  /** `sparks` once in small, and smeared. */
  gather(sparks: Scene, camera: Camera) {
    const { from, renderer, small: [a, b], step } = this;
    renderer.setRenderTarget(a);
    renderer.render(sparks, camera);
    for (const [source, target, x, y] of [[a, b, 1, 0], [b, a, 0, 1]] as const) {
      from.value = source.texture;
      step.value.set(x / a.width, y / a.height);
      renderer.setRenderTarget(target);
      renderer.render(this.smear, camera);
    }
  }

  /** What is drawn from here on goes to the buffer; then, with the glow, to the screen. */
  open() {
    this.renderer.setRenderTarget(this.full);
  }
  close(camera: Camera) {
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.end, camera);
  }

  dispose() {
    [...this.small, this.full].forEach((t) => t.dispose());
    this.parts.forEach((m) => m.material.dispose());
    this.cover.dispose();
  }
}
