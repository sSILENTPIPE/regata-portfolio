/**
 * The field as the graphics card draws it. Every point carries where it belongs (position), the light that reaches it from
 * each lamp (aLit), its base brightness, a seed, whether it is sea, and its rank from north to south (aMisc), and its place
 * and brightness on the island (aIsl). uHold, uForm and uThin say how far the bay, the four other forms and the thin cloud
 * at the end have come, 0 to 1. With all of them at 0 there is only the cloud. aName is a place in the letters of the name:
 * where the points come from, when the page opens there (uFrom).
 */

/** The two characters: seconds in, brightness out. The same as in lights.ts. */
const LAMPS = /* glsl */ `
float gate(float t, float a, float b){ return smoothstep(a-.10,a+.10,t)*(1.-smoothstep(b-.10,b+.10,t)); }
float occ(float t){ t=mod(t-2.,8.); return 1.-gate(t,2.5,3.5)-gate(t,5.,6.); }
float puls(float t){ return t<0. ? 0. : (1.-exp(-t*30.))*(.82*exp(-t*3.2)+.18*exp(-t*.9)); }
float fla(float t){ t=mod(t,20.); float s=0.; for(int i=0;i<4;i++) s+=puls(t-3.*float(i)); return s; }
`;

/**
 * Noise, and a slow current. Neighbours move together, so the cloud has folds, and bright seams where it folds. The cove
 * (src/scene) gathers out of the same one.
 */
export const CURRENT = /* glsl */ `
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
vec3 current(vec2 q, float t){
  q+=vec2(sin(q.y*.61+t*.11),sin(q.x*.53-t*.09))*1.1;
  return vec3(sin(q.x*.83+t*.13)+.55*sin(q.y*1.31-t*.10+1.7)+.30*sin(q.x*2.1+q.y*1.6+t*.21),
    sin(q.y*.92-t*.12+.6)+.55*sin(q.x*1.17+t*.08+4.1)+.30*sin(q.y*2.3-q.x*1.4-t*.17),
    sin(q.x*.71-q.y*.58+t*.10)+.60*sin(q.x*1.5+q.y*1.1-t*.14));
}
`;

export const POINTS_VERT = /* glsl */ `
attribute vec2 aLit, aName;
attribute vec4 aMisc, aIsl;
uniform float uT, uLift, uDpr, uAmb, uGain, uStill, uBorn, uFocus, uHalo, uHold, uThin, uFrom, uVeil[6];
uniform vec4 uQuiet[6], uForm;
uniform vec3 uHere;
uniform vec2 uA, uF, uMid, uShade;
varying float vB, vW;

${CURRENT}
${LAMPS}
void main(){
  vec3 p=position; float sea=aMisc.z, seed=aMisc.y, rank=aMisc.w, go=1.-uStill;
  float dA=distance(p.xy,uA), dF=distance(p.xy,uF);

  // the bay: every point in its place, and the light it receives there. Light travels at a mile a second
  float sA=mix(occ(uT-dA),1.,uStill), sF=mix(fla(uT-dF),.22,uStill);
  float w=sin(p.x*5.1+uT*.42+p.y*2.3)*.5+sin(p.y*7.7-uT*.31+p.x*1.9)*.5;
  vec2 g=vec2(p.x*.9+p.y*.5+uT*.045*go, p.y*1.9-p.x*.35);
  float gust=vn(g*1.15)*.65+vn(g*2.9+7.)*.35; float paw=smoothstep(.30,.74,gust);
  float shimmer=mix(1.,(.16+1.35*paw)*(.62+.76*fract(seed*7.13+w*.22)),sea);
  float front=uBorn-dA, way=mix(1.,smoothstep(-2.8,0.,front),uFrom), born=max(smoothstep(0.,.55,front),uFrom*smoothstep(.7,1.,way)); vec3 any=vec3(fract(seed*13.71),fract(seed*71.37),fract(seed*37.17))-.5;
  float edge=(1.-smoothstep(0.,.42,abs(front-.2)))*(1.-smoothstep(4.5,8.,dA));
  float got=aLit.x*sA*.86*shimmer+aLit.y*sF*mix(1.15,mix(2.1,2.1*shimmer,.45),sea);
  float b=born*(uAmb*aMisc.x*mix(1.,.35+paw,sea)+uGain*got)+edge*go*(aMisc.x*.32+aLit.x*uGain*.5);
  float warm=aLit.y*sF*1.6, h=p.z; p.z=p.z*uLift+sea*w*.012*go;
  vec2 near=p.xy-uHere.xy; float here=uHere.z*exp(-dot(near,near)*1.5); b+=here*(.10+.4*aMisc.x)*mix(.7,1.,1.-sea);

  // the cloud: the same points let go. One in seven never settles, and a few go very far
  float order=.42*clamp(dA/9.+(seed-.5)*.22,0.,1.), lone=step(.86,fract(seed*57.31)), roam=pow(fract(seed*91.17),6.);
  float set=max(uHold,max(max(uForm.x,uForm.y),max(uForm.z,uForm.w))), hold=max(smoothstep(order,order+.58,uHold)*(1.-.92*lone),here); vec3 d=current(p.xy,uT*go+57.);
  vec3 air=vec3(uMid+vec2(.55,-.10)+(p.xy-uMid)*mix(.50,1.05,uThin),.25)+d*vec3(1.26,1.,.78)*mix(1.,1.4,uThin)+any*(.14+1.35*pow(fract(seed*47.9),3.)+6.5*roam+lone*set*vec3(6.,5.,2.4));
  float dust=aMisc.x*mix(.30,1.,born)*(.26+.38*fract(seed*23.9))+.62*got+edge*go*aMisc.x*.3; dust*=uGain*uGain/9.;
  p=mix(air,p,hold); b=mix(dust*mix(1.,.45,uThin),b,hold); float free=1.-hold;

  // the other forms. The change runs outwards from l'Avançada, and back into it
  vec4 f=smoothstep(vec4(order),vec4(order+.58),uForm)*(1.-.92*lone);
  float sum=f.x+f.y+f.z+f.w; if(sum>1.){ f/=sum; sum=1.; }
  if(sum>0.){
    vec3 q=p*(1.-sum), at; float c=b*(1.-sum), far=0.; vec2 m=position.xy;
    if(f.x>0.){
      // raster: one dot per cell, as bright as its height; a line reads it from north to south
      at=vec3((floor(m.x/.0759)+.5)*.0759,m.y,0.); float read=mod(5.9-m.y-uT*.55*go,11.8);
      q+=f.x*at; c+=f.x*(aMisc.x*born*(mix(.05+1.15*sqrt(h/.313),.035,sea)+.5*exp(-read*2.2)*go)+here*.5);
    }
    if(f.y>0.){
      // waves: two sources, one wavelength of a mile
      float s=(sin(6.2832*dA-uT*.9*go)/(1.+.30*dA)+sin(6.2832*dF-uT*.9*go)/(1.+.30*dF))*step(.001,aMisc.x);
      float hem=smoothstep(.02,.30,aMisc.x); q+=f.y*vec3(m,s*.13); c+=f.y*hem*(.07+.95*pow(clamp(s*.62+.42,0.,1.),3.))*mix(.62,1.,sea);
    }
    if(f.z>0.){
      // signal: every row is one receiver, a little farther from its light than the row before
      float k=rank*52., row=floor(k), u=fract(k), band=1.-step(26.,row), v=1.-(row-26.*(1.-band))/25.; float tau=uT-(1.-u)*30.-v*3.2;
      float s=mix(occ(tau),min(1.,fla(tau)*1.5),band), dv=mix(occ(tau+.2),min(1.,fla(tau+.2)*1.5),band)-s;
      at=vec3((u-.5)*15.,mix(-3.7,.9,band)+v*2.8,s*mix(.36,.62,band)); far=distance(at,p);
      q+=f.z*at; c+=f.z*smoothstep(0.,.22,u)*(1.-smoothstep(.80,1.,u))*(.13+.30*s+.55*abs(dv))*mix(.45,1.,sin(v*3.1416)); warm=mix(warm,band*s,f.z);
    }
    // island: every point has a place on it
    if(f.w>0.){ far=mix(far,distance(aIsl.xyz,p),f.w); q+=f.w*aIsl.xyz; c+=f.w*aIsl.w; }
    // on the way they are loose, large and faint
    float still=f.x*f.x+f.y*f.y+f.z*f.z+f.w*f.w+(1.-sum)*(1.-sum), loose=2.*(1.-still);
    q+=any*loose*min(1.6,.10+far*.22)*go;
    p=q; b=c; free=max(free*(1.-sum),min(1.,loose)*.8);
  }

  // nothing holds quite still, and those that never settle stay faint
  b*=1.-.55*lone*set; p+=(d*.022+any*.038)*(1.-free)*go;
  gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.));

  // out of the letters: unseen in them, and light as soon as it is clear of them
  if(way<1.){
    vec2 q=mix(aName,gl_Position.xy/gl_Position.w,way)+sin(way*3.1416)*(d.xy*vec2(.035,.05)+any.xy*vec2(.05,.09));
    gl_Position=vec4(q,-.99,1.)*gl_Position.w; free=1.-way;
    b=mix((.22+.5*fract(seed*23.9))*smoothstep(0.,.3,way),b,smoothstep(.75,1.,way));
  }

  // a tenth of the light behind the words
  vec2 s=gl_Position.xy/gl_Position.w*.5+.5;
  for(int i=0;i<6;i++){ vec2 e=max(abs(s-uQuiet[i].xy)-uQuiet[i].zw,0.)*vec2(1.,.62); b*=mix(1.,mix(.10,1.,smoothstep(0.,.15,length(e))),uVeil[i]); }
  // and less of it from the upper edge of the name down, where the points lie close: there is no letter in an even grey
  b*=mix(1.,uShade.y,way*(1.-smoothstep(uShade.x-.04,uShade.x+.02,s.y)));
  vW=clamp(warm,0.,1.);

  // depth of field: soft and wide away from the plane of focus, and a few points softer than the rest
  float blur=clamp(abs(gl_Position.w-uFocus)/uFocus*3.2-.25,0.,1.), grain=fract(seed*19.3), soft=free*(.30+3.4*pow(grain,5.)+lone*6.*pow(fract(seed*33.7),6.));
  float size=1.05+.75*clamp(b,0.,1.)+.35*(1.-sea)+1.7*blur; gl_PointSize=uDpr*(size+1.5*soft); vB=b/(1.+1.5*blur+1.1*soft);

  // the glow: the same points once more, wide and thin, and only where they are bright
  if(uHalo>0.){ gl_PointSize=uDpr*uHalo; vB=1.3*smoothstep(.34,1.1,b); if(vB<.01) gl_Position=vec4(2.,2.,2.,1.); }
}
`;

export const POINTS_FRAG = /* glsl */ `
precision mediump float;
varying float vB, vW;
uniform float uSoft;
void main(){
  float r=length(gl_PointCoord-.5), a=mix(1.-smoothstep(.30,.52,r),pow(max(0.,1.-r*2.),2.)*.05,uSoft);
  vec3 c=mix(vec3(.74,.79,.82),vec3(1.,.985,.95),vW);
  gl_FragColor=vec4(c*vB*a,1.);
}
`;

/** The letters themselves, when the page moves on: uGo, 0 to 1, comes from the scroll. The points stand where the type was, let go, and drift off. */
export const DUST_VERT = /* glsl */ `
attribute vec2 aName;
attribute vec4 aMisc;
uniform float uT, uDpr, uGo;
varying float vB, vW;
${CURRENT}
void main(){
  float seed=aMisc.y, order=.40*fract(seed*43.1)+.10*(1.-aName.y), k=smoothstep(order,order+.5,uGo); vec2 any=vec2(fract(seed*13.71),fract(seed*71.37))-.5;
  vec2 d=current(aName*vec2(3.1,1.7)+9.,uT+57.).xy;
  gl_Position=vec4(aName+k*k*(d*vec2(.10,.13)+any*vec2(.20,.34)+vec2(.03,.12)),0.,1.);
  gl_PointSize=uDpr*(1.5+1.4*k); vW=0.;
  vB=smoothstep(0.,.12,uGo)*(1.-smoothstep(.4,1.,k))*(.5+.6*fract(seed*23.9));
}
`;

/** The land, written to depth only, a little below the points: near ridges hide far ones. It rises where the light has been. */
export const LAND_VERT = /* glsl */ `
uniform float uLift, uSink, uFront;
uniform vec2 uA;
void main(){
  float s=max(uSink,1.-smoothstep(0.,1.1,uFront-distance(position.xy,uA)));
  gl_Position=projectionMatrix*(viewMatrix*vec4(position.xy,position.z*uLift-.012-s*1.4,1.));
}
`;
export const LAND_FRAG = /* glsl */ `void main(){ gl_FragColor=vec4(0.); }`;
