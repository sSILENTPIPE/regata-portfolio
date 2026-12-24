/**
 * The sea: rows of points along the crests of the waves, so across the wind. They stay where they are and only rise and
 * fall; when the boat moves on, the grid is laid down again round her, a whole number of cells farther. A little
 * farther out the grid is twice as coarse, and so on: five in all.
 */
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, Vector2 } from "three";
import { PLAIN } from "./quality";
import { FIRST, glow, hider, points, type Uniforms } from "./shaders";
import { WAVES } from "./swell";

const REACH = 16; // metres, to the edge of the finest grid
const ROWS = 40; // to each side
const LEVELS = 5;
const INNER = 0.33; // of a grid, where the finer one lies in it

const VERT = /* glsl */ `
uniform float uScale;
uniform vec2 uCell;
const vec2 dir=vec2(${WAVES[0].x.toFixed(5)},${WAVES[0].z.toFixed(5)});
vec2 turn(vec2 p){ return vec2(p.y*dir.x-p.x*dir.y,dot(p,dir)); }
vec2 back(vec2 q){ return vec2(q.y*dir.x-q.x*dir.y,q.x*dir.x+q.y*dir.y); }
void main(){
  float size=exp2(position.z); vec2 cell=uCell*size, k=floor(turn(uAt)/cell)+position.xy;
  float seed=h2(k*.0731+position.z*7.3), more=h2(k.yx*.0377+3.1);
  // on the chart the fine grids would run together: no more than a point for every twelve pixels
  float room=cell.x*cell.y*pow(uScale/cameraPosition.y,2.)/12.; if(fract(seed*57.3+more*3.1)>mix(1.,room,uHigh)){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vec2 q=back((k+vec2(seed,.5+.24*(more-.5)))*cell);
  float r=distance(q,uAt)/(${REACH.toFixed(1)}*size);
  float share=(1.-smoothstep(.70,.97,r))*(position.z<.5?1.:smoothstep(.35,.485,r));
  float under=deep(q); if(share<.01||under<.02||(position.z<.5&&aboard(q)>.5)){ gl_Position=vec4(2.,2.,2.,1.); return; }

  vec3 n, p=vec3(q.x,0.,q.y)+swell(q,smoothstep(0.,5.,under),n), eye=cameraPosition-p; float far=length(eye); eye/=far;
  float paw=gust(q), crest=smoothstep(-.30,.42,p.y), face=smoothstep(-.10,.14,dot(n.xz,-eye.xz)); // the side of a wave that is turned to the eye is dark
  // ripples turn every point a little, more of them in a gust: the moon finds those that face it
  float a=uTime*(1.1+1.7*seed)+seed*6.28; n=normalize(n+vec3(sin(a),0.,cos(a*1.13+more*6.28))*(.10+.10*paw)+vec3(seed-.5,0.,more-.5)*.16);
  float moon=pow(max(dot(n,normalize(uMoon+eye)),0.),150.);
  float shore=smoothstep(1.1,.0,under+(more-.5)*.8)*(.55+.45*sin(uTime*1.1+q.x*.13+q.y*.09));
  float b=(.28+1.05*crest*crest*(.35+.65*face))*(.66+2.0*paw)+2.0*moon+.55*shore+.95*beam(q)*(.25+crest);
  float near=exp(-dot(q-uAt,q-uAt)/40.); b+=near*(.20+.5*fract(more*7.7)*fract(more*7.7)); // her lantern
  b*=share*(.35+.65*fract(seed*23.9+more))*exp(-far*far*(1.-uHigh)/62000.);
  float blur=clamp((13.-far)/11.,0.,1.);
  show(p,b/(1.+.9*blur),clamp(.9*beam(q)+moon*.3,0.,1.),1.15+.85*clamp(b,0.,1.)+.5*exp(-far/26.),2.2*blur,seed);
}
`;

/** What the waves hide behind them, and the boat below the waterline. */
const UNDER = /* glsl */ `
void main(){
  vec2 q=uAt+position.xz; vec3 n, p=vec3(q.x,-.06,q.y)+swell(q,smoothstep(0.,5.,deep(q)),n);
  p.y-=.22*cockpit(q); gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.));
}
`;

/** Of about so many points. With fewer there are fewer rows too, so that they still are rows. */
export function buildSea(uniforms: Uniforms, many: number) {
  const cells: number[] = [], rows = Math.round(ROWS * Math.sqrt(many / PLAIN.sea)), perRow = Math.round(many / (Math.PI * rows * (1 + (LEVELS - 1) * (1 - INNER ** 2))));
  for (let level = 0; level < LEVELS; level++)
    for (let j = -rows; j < rows; j++)
      for (let i = -perRow; i < perRow; i++) {
        const r = Math.hypot((i + 0.5) / perRow, (j + 0.5) / rows);
        if (r < 1 && (level === 0 || r > INNER)) cells.push(i, j, level);
      }
  const water = points(cells, { position: 3 }, glow({ ...uniforms, uCell: { value: new Vector2(REACH / perRow, REACH / rows) } }, VERT));

  // a disc round the boat, finer towards her
  const spokes = 96, rings = 74, disc = new Float32Array(spokes * rings * 3), index: number[] = [];
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < spokes; i++) {
      const r = j ? 0.6 * 1.092 ** (j - 1) : 0, a = ((i + (j % 2) / 2) / spokes) * Math.PI * 2;
      disc.set([Math.cos(a) * r, 0, Math.sin(a) * r], (j * spokes + i) * 3);
      const inner = (j - 1) * spokes, outer = j * spokes, next = (i + 1) % spokes;
      if (j) index.push(inner + i, inner + next, outer + i, inner + next, outer + next, outer + i);
    }
  const under = new Mesh(new BufferGeometry().setAttribute("position", new BufferAttribute(disc, 3)).setIndex(index), hider(uniforms, UNDER));
  under.material.side = DoubleSide;
  under.frustumCulled = false;
  under.renderOrder = FIRST;
  return { water, under };
}
