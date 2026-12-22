/*
 * A cloud of points in a slow current. It can gather into the bay of Pollença at night, lit by its two lights, and into
 * four other forms: raster (the map as numbers), waves (two sources), signal (both lights against time), island (Mallorca).
 * Plain WebGL; the GLSL moves unchanged into a THREE.ShaderMaterial.
 */
(function () {
  "use strict";
  var M_PER_DEG = 60; // nautical miles per degree of latitude
  var LIGHTS = { a: [39.89972, 3.11056], f: [39.96096, 3.211849] };
  var CLUB = [39.9045, 3.0862]; // RCN Puerto de Pollença
  var PALMA = [39.5696, 2.6502];
  var ISLAND = { center: [39.612, 2.905], scale: 0.2 }; // where the island form is centred, and how small it is drawn

  // the two light characters, shared by every program: seconds in, brightness out
  var LAMPS = [
    "float gate(float t, float a, float b){ return smoothstep(a-.10,a+.10,t)*(1.-smoothstep(b-.10,b+.10,t)); }",
    // Oc(2) 8s: light 4.5, dark 1, light 1.5, dark 1 (shifted by 2 s so no eclipse sits on the seam)
    "float occ(float t){ t=mod(t-2.,8.); return 1.-gate(t,2.5,3.5)-gate(t,5.,6.); }",
    // Fl(4) 20s: four short flashes with a phosphor tail
    "float puls(float t){ return t<0. ? 0. : (1.-exp(-t*30.))*(.82*exp(-t*3.2)+.18*exp(-t*.9)); }",
    "float fla(float t){ t=mod(t,20.); float s=0.; for(int i=0;i<4;i++) s+=puls(t-3.*float(i)); return s; }",
  ].join("\n");
  var VERT = [
    "attribute vec3 aPos; attribute vec2 aLit; attribute vec4 aMisc; attribute vec4 aIsl;",
    "uniform mat4 uVP; uniform float uT, uC, uLift, uDpr, uAmb, uGain, uStill, uBorn, uLamp, uFocus, uHalo, uHold, uThin; uniform vec4 uQ[5]; uniform vec4 uForm; uniform vec3 uHere; uniform vec2 uA, uF, uMid;",
    "varying float vB; varying float vW;",
    "float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }",
    "float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }",
    LAMPS,
    // a slow current. Neighbours move together, so the cloud has folds, and bright seams where it folds
    "vec3 current(vec2 q, float t){ q+=vec2(sin(q.y*.61+t*.11),sin(q.x*.53-t*.09))*1.1;",
    "  return vec3(sin(q.x*.83+t*.13)+.55*sin(q.y*1.31-t*.10+1.7)+.30*sin(q.x*2.1+q.y*1.6+t*.21),",
    "    sin(q.y*.92-t*.12+.6)+.55*sin(q.x*1.17+t*.08+4.1)+.30*sin(q.y*2.3-q.x*1.4-t*.17),",
    "    sin(q.x*.71-q.y*.58+t*.10)+.60*sin(q.x*1.5+q.y*1.1-t*.14)); }",
    "void main(){",
    "  vec3 p=aPos; float sea=aMisc.z, seed=aMisc.y, rank=aMisc.w, go=1.-uStill;",
    "  float dA=distance(p.xy,uA), dF=distance(p.xy,uF);",
    // the bay: every point in its place, and the light it receives there
    "  float sA=mix(occ(uT-dA/uC),1.,uStill), sF=mix(fla(uT-dF/uC),.22,uStill);",
    "  float w=sin(p.x*5.1+uT*.42+p.y*2.3)*.5+sin(p.y*7.7-uT*.31+p.x*1.9)*.5;",
    "  vec2 g=vec2(p.x*.9+p.y*.5+uT*.045*go, p.y*1.9-p.x*.35);",
    "  float gust=vn(g*1.15)*.65+vn(g*2.9+7.)*.35; float paw=smoothstep(.30,.74,gust);",
    "  float shimmer=mix(1.,(.16+1.35*paw)*(.62+.76*fract(seed*7.13+w*.22)),sea);",
    "  float front=uBorn*uC-dA, born=smoothstep(0.,.55,front); vec3 any=vec3(fract(seed*13.71),fract(seed*71.37),fract(seed*37.17))-.5;",
    "  float edge=(1.-smoothstep(0.,.42,abs(front-.2)))*(1.-smoothstep(4.5,8.,dA));",
    "  float got=(aLit.x*sA*.86*shimmer+aLit.y*sF*mix(1.15,mix(2.1,2.1*shimmer,.45),sea))*uLamp;",
    "  float b=born*(uAmb*aMisc.x*mix(1.,.35+paw,sea)+uGain*got)+edge*go*(aMisc.x*.32+aLit.x*uGain*.5);",
    "  float warm=aLit.y*sF*1.6, h=p.z; p.z=p.z*uLift+sea*w*.012*go;",
    "  vec2 near=p.xy-uHere.xy; float here=uHere.z*exp(-dot(near,near)*1.5); b+=here*(.10+.4*aMisc.x)*mix(.7,1.,1.-sea);",
    // the cloud: the same points let go. One in seven never settles, and a few go very far
    "  float order=.42*clamp(dA/9.+(seed-.5)*.22,0.,1.), lone=step(.86,fract(seed*57.31)), roam=pow(fract(seed*91.17),6.);",
    "  float set=max(uHold,max(max(uForm.x,uForm.y),max(uForm.z,uForm.w))), hold=max(smoothstep(order,order+.58,uHold)*(1.-.92*lone),here); vec3 d=current(p.xy,uT*go+57.);",
    "  vec3 air=vec3(uMid+vec2(.55,-.10)+(p.xy-uMid)*mix(.50,1.05,uThin),.25)+d*vec3(1.26,1.,.78)*mix(1.,1.4,uThin)+any*(.14+1.35*pow(fract(seed*47.9),3.)+6.5*roam+lone*set*vec3(6.,5.,2.4));",
    "  float dust=aMisc.x*mix(.30,1.,born)*(.26+.38*fract(seed*23.9))+.62*got+edge*go*aMisc.x*.3; dust*=uGain*uGain/9.;",
    "  p=mix(air,p,hold); b=mix(dust*mix(1.,.45,uThin),b,hold); float free=1.-hold;",
    // the other forms. The change runs outwards from l'Avançada, and back into it
    "  vec4 f=smoothstep(vec4(order),vec4(order+.58),uForm)*(1.-.92*lone);",
    "  float sum=f.x+f.y+f.z+f.w; if(sum>1.){ f/=sum; sum=1.; }",
    "  if(sum>0.){",
    "    vec3 q=p*(1.-sum), at; float c=b*(1.-sum), far=0.; vec2 m=aPos.xy;",
    "    if(f.x>0.){",
    // raster: one dot per cell, as bright as its height; a line reads it from north to south
    "      at=vec3((floor(m.x/.0759)+.5)*.0759,m.y,0.); float read=mod(5.9-m.y-uT*.55*go,11.8);",
    "      q+=f.x*at; c+=f.x*(aMisc.x*born*(mix(.05+1.15*sqrt(h/.313),.035,sea)+.5*exp(-read*2.2)*go)+here*.5);",
    "    }",
    "    if(f.y>0.){",
    // waves: two sources, one wavelength of a mile
    "      float s=(sin(6.2832*dA-uT*.9*go)/(1.+.30*dA)+sin(6.2832*dF-uT*.9*go)/(1.+.30*dF))*step(.001,aMisc.x);",
    "      float hem=smoothstep(.02,.30,aMisc.x); q+=f.y*vec3(m,s*.13); c+=f.y*hem*(.07+.95*pow(clamp(s*.62+.42,0.,1.),3.))*mix(.62,1.,sea);",
    "    }",
    "    if(f.z>0.){",
    // signal: every row is one receiver, a little farther from its light than the row before
    "      float k=rank*52., row=floor(k), u=fract(k), band=1.-step(26.,row), v=1.-(row-26.*(1.-band))/25.; float tau=uT-(1.-u)*30.-v*3.2;",
    "      float s=mix(occ(tau),min(1.,fla(tau)*1.5),band), dv=mix(occ(tau+.2),min(1.,fla(tau+.2)*1.5),band)-s;",
    "      at=vec3((u-.5)*15.,mix(-3.7,.9,band)+v*2.8,s*mix(.36,.62,band)); far=distance(at,p);",
    "      q+=f.z*at; c+=f.z*smoothstep(0.,.22,u)*(1.-smoothstep(.80,1.,u))*(.13+.30*s+.55*abs(dv))*mix(.45,1.,sin(v*3.1416)); warm=mix(warm,band*s,f.z);",
    "    }",
    // island: every point has a place on it
    "    if(f.w>0.){ far=mix(far,distance(aIsl.xyz,p),f.w); q+=f.w*aIsl.xyz; c+=f.w*aIsl.w; }",
    // on the way they are loose, large and faint
    "    float mix2=f.x*f.x+f.y*f.y+f.z*f.z+f.w*f.w+(1.-sum)*(1.-sum), loose=2.*(1.-mix2);",
    "    q+=any*loose*min(1.6,.10+far*.22)*go;",
    "    p=q; b=c; free=max(free*(1.-sum),min(1.,loose)*.8);",
    "  }",
    // nothing holds quite still, and those that never settle stay faint
    "  b*=1.-.55*lone*set; p+=(d*.022+any*.038)*(1.-free)*go;",
    "  gl_Position=uVP*vec4(p,1.); vec2 s=gl_Position.xy/gl_Position.w*.5+.5;",
    "  for(int i=0;i<5;i++){ vec2 e=max(abs(s-uQ[i].xy)-uQ[i].zw,0.)*vec2(1.,.62); b*=mix(.10,1.,smoothstep(0.,.15,length(e))); }",
    "  vW=clamp(warm,0.,1.);",
    // depth of field: soft and wide away from the plane of focus, and a few points softer than the rest
    "  float blur=clamp(abs(gl_Position.w-uFocus)/uFocus*3.2-.25,0.,1.), grain=fract(seed*19.3), soft=free*(.30+3.4*pow(grain,5.)+lone*6.*pow(fract(seed*33.7),6.));",
    "  float size=1.05+.75*clamp(b,0.,1.)+.35*(1.-sea)+1.7*blur; gl_PointSize=uDpr*(size+1.5*soft); vB=b/(1.+1.5*blur+1.1*soft);",
    "  if(uHalo>0.){ gl_PointSize=uDpr*uHalo; vB=1.3*smoothstep(.34,1.1,b); if(vB<.01) gl_Position=vec4(2.,2.,2.,1.); }",
    "}",
  ].join("\n");
  var FRAG = [
    "precision mediump float; varying float vB; varying float vW; uniform float uSoft;",
    "void main(){ float r=length(gl_PointCoord-.5), a=mix(1.-smoothstep(.30,.52,r),pow(max(0.,1.-r*2.),2.)*.05,uSoft);",
    "  vec3 c=mix(vec3(.74,.79,.82),vec3(1.,.985,.95),vW); gl_FragColor=vec4(c*vB*a,1.); }",
  ].join("\n");

  var SIZE = 13; // numbers per point
  function shader(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function mul(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++)
      for (var r = 0; r < 4; r++)
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  function persp(fov, asp, n, f) {
    var t = 1 / Math.tan(fov / 2);
    return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
  }
  function look(e, c, u) {
    var z = nrm(sub(e, c)),
      x = nrm(cross(u, z)),
      y = cross(z, x);
    return new Float32Array([
      x[0],
      y[0],
      z[0],
      0,
      x[1],
      y[1],
      z[1],
      0,
      x[2],
      y[2],
      z[2],
      0,
      -dot(x, e),
      -dot(y, e),
      -dot(z, e),
      1,
    ]);
  }
  function sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function nrm(a) {
    var l = Math.sqrt(dot(a, a));
    return [a[0] / l, a[1] / l, a[2] / l];
  }
  /* a byte of the map as metres. Under 3 is sea: private modes blur what a page reads back, and no coast may move */
  function metres(v, top) {
    return v < 3 ? -1 : Math.pow((v - 1) / 254, 2) * top;
  }
  function rnd(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  }

  function Bay(canvas, map, o) {
    o = Object.assign(
      {
        center: [39.9035, 3.139],
        heading: 0,
        pitch: 33,
        dist: 17.5,
        fov: 26,
        row: 2.4,
        col: 0.42,
        sea: 0.5,
        c: 1,
        lift: 2.2,
        amb: 0.38,
        gain: 3,
        lamp: 1,
        halo: 30,
        radius: [7.6, 5.7, 6.1],
        axis: [0.35, 0.55],
        shift: [0, 0],
        lens: [0, 0],
        still: false,
      },
      o,
    );
    var self = this;
    this.o = o;
    this.map = map;
    var gl = (this.gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: !!o.keep,
    }));
    if (!gl) throw new Error("no webgl");
    var cos = Math.cos((o.center[0] * Math.PI) / 180);
    this.toXY = function (la, lo) {
      return [(lo - o.center[1]) * M_PER_DEG * cos, (la - o.center[0]) * M_PER_DEG];
    };
    this.toLL = function (x, y) {
      return [o.center[0] + y / M_PER_DEG, o.center[1] + x / M_PER_DEG / cos];
    };
    // --- points: rows along parallels of latitude, like scan lines
    var R = rnd(4711),
      v = [],
      W = map.w,
      H = map.h,
      d = map.px,
      n = 0;
    function at(x, y, k) {
      var i = Math.max(0, Math.min(W - 1.001, x)),
        j = Math.max(0, Math.min(H - 1.001, y)),
        a = i | 0,
        b = j | 0,
        u = i - a,
        w = j - b,
        q = (b * W + a) * 4 + k;
      return (d[q] * (1 - u) + d[q + 4] * u) * (1 - w) + (d[q + W * 4] * (1 - u) + d[q + W * 4 + 4] * u) * w;
    }
    this.height = function (la, lo) {
      var x = ((lo - map.west) / (map.east - map.west)) * W,
        y = ((map.north - la) / (map.north - map.south)) * H;
      if (x < 0 || y < 0 || x > W - 1 || y > H - 1) return null;
      var q = ((y | 0) * W + (x | 0)) * 4;
      return Math.max(0, metres(d[q], map.hmax));
    };
    for (var y = 1; y < H - 1; y += o.row)
      for (var x = 1; x < W - 1; x += o.col) {
        var jx = x + (R() - 0.5) * o.col * 0.7,
          s = d[((y | 0) * W + (jx | 0)) * 4] < 3 ? 1 : 0,
          keep = R();
        if (s && keep > o.sea) continue;
        var la = map.north + ((map.south - map.north) * y) / H,
          lo = map.west + ((map.east - map.west) * jx) / W,
          p = this.toXY(la, lo);
        var e = Math.sqrt(
            Math.pow((p[0] - o.axis[0]) / (p[0] < o.axis[0] ? o.radius[2] : o.radius[0]), 2) +
              Math.pow((p[1] - o.axis[1]) / o.radius[1], 2),
          ),
          fade = 1 - Math.max(0, Math.min(1, (e - 0.5) / 0.5));
        fade = fade * fade * (3 - 2 * fade);
        if (fade < 0.01) continue;
        var h = s ? 0 : Math.pow(Math.max(0, at(jx, y, 0) - 1) / 254, 2) * map.hmax,
          hl = s ? 0 : Math.pow(Math.max(0, at(jx - 1.4, y - 0.6, 0) - 1) / 254, 2) * map.hmax;
        var A = Math.pow(at(jx, y, 1) / 255, 2),
          F = Math.pow(at(jx, y, 2) / 255, 2),
          slope = Math.max(0, Math.min(1, 0.5 + (h - hl) / 55));
        v.push(p[0], p[1], h / 1852, A * fade, F * fade, (s ? 0.3 : 0.55 + 1.25 * slope) * fade, R(), s, 0, 0, 0, 0, 0);
        n++;
      }
    this.n = n;
    this.palma = this.toXY.apply(null, PALMA);
    var ic = this.toXY.apply(null, ISLAND.center),
      S = ISLAND.scale;
    this.isl = function (x, y) {
      return [(x - ic[0]) * S, (y - ic[1]) * S];
    };
    this.spread(v, n, S);
    var prog = (this.prog = gl.createProgram());
    gl.attachShader(prog, shader(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    // one point in eight, for the glow
    var few = [];
    for (var i = 0; i < n; i += 8) for (var j = 0; j < SIZE; j++) few.push(v[i * SIZE + j]);
    this.few = gl.createBuffer();
    this.nFew = few.length / SIZE;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.few);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(few), gl.STATIC_DRAW);
    this.at = [
      ["aPos", 3, 0],
      ["aLit", 2, 12],
      ["aMisc", 4, 20],
      ["aIsl", 4, 36],
    ].map(function (a) {
      return [gl.getAttribLocation(prog, a[0]), a[1], a[2]];
    });
    this.u = {};
    ["uVP", "uT", "uC", "uLift", "uDpr", "uAmb", "uGain", "uStill", "uBorn", "uLamp", "uQ", "uA", "uF", "uForm", "uFocus", "uHalo", "uSoft", "uHere", "uHold", "uThin", "uMid"].forEach(function (k) {
      self.u[k] = gl.getUniformLocation(prog, k);
    });
    this.a = this.toXY.apply(null, LIGHTS.a);
    this.f = this.toXY.apply(null, LIGHTS.f);
    this.club = this.toXY.apply(null, CLUB);
    this.buf = buf;
    this.none = new Float32Array(20).fill(-9);
    this.here = [0, 0, 0]; // the receiver, and how far it has come in
    this.form = { raster: 0, waves: 0, signal: 0, island: 0 }; // how far each has come, 0..1
    this.hold = 0; // how far the bay itself has, 0..1: at 0 there is only the cloud
    this.thin = 0; // how far the cloud has gone out into the dark
    this.hide = this.mesh(map, 2, function (p) { return p; });
    if (map.island) this.hideIsland = this.mesh(map.island, 2, function (p) { return self.isl(p[0], p[1]); }, S);
  }
  /* every point also gets a rank, and a place on the island: same order, rows from north to south */
  Bay.prototype.spread = function (v, n, S) {
    var m = this.map.island, runs = [], total = 0, row = 2.6, i, x, y;
    for (i = 0; i < n; i++) v[i * SIZE + 8] = (i + 0.5) / n;
    if (!m) return;
    function cell(x, y) {
      var q = m.px[(Math.max(0, Math.min(m.h - 1, y)) * m.w + Math.max(0, Math.min(m.w - 1, x))) * 4];
      return metres(q, m.hmax);
    }
    function h(x, y) {
      var a = Math.floor(x - 0.5), b = Math.floor(y - 0.5), u = x - 0.5 - a, w = y - 0.5 - b;
      return (Math.max(0, cell(a, b)) * (1 - u) + Math.max(0, cell(a + 1, b)) * u) * (1 - w) + (Math.max(0, cell(a, b + 1)) * (1 - u) + Math.max(0, cell(a + 1, b + 1)) * u) * w;
    }
    for (y = 1; y < m.h - 1; y += row)
      for (x = 0; x < m.w; x++)
        if (cell(x, y | 0) >= 0) {
          runs.push(x, y);
          total++;
        }
    for (i = 0; i < n; i++) {
      var f = ((i + 0.5) / n) * total, k = f | 0;
      x = runs[k * 2] + f - k;
      y = runs[k * 2 + 1];
      var here = h(x, y), p = this.toXY(m.north + ((m.south - m.north) * y) / m.h, m.west + ((m.east - m.west) * x) / m.w), t = this.isl(p[0], p[1]);
      var coast = [cell((x - 1.5) | 0, y | 0), cell((x + 1.5) | 0, y | 0), cell(x | 0, (y - 1.5) | 0), cell(x | 0, (y + 1.5) | 0)].some(function (a) { return a < 0; }) ? 1 : 0;
      var slope = Math.max(0, Math.min(1, 0.36 + (here - h(x - 1.6, y - 0.8)) / 300));
      var town = Math.hypot(p[0] - this.palma[0], p[1] - this.palma[1]);
      v[i * SIZE + 9] = t[0];
      v[i * SIZE + 10] = t[1];
      v[i * SIZE + 11] = (here / 1852) * S * 2.6;
      v[i * SIZE + 12] = 0.06 + 0.95 * slope * slope + 0.22 * coast + 0.75 * Math.exp(-town * town / 3.2);
    }
  };
  Bay.prototype.reach = function (x, y, k) {
    var ll = this.toLL(x, y),
      m = this.map,
      i = Math.round(((ll[1] - m.west) / (m.east - m.west)) * m.w),
      j = Math.round(((m.north - ll[0]) / (m.north - m.south)) * m.h);
    if (i < 1 || j < 1 || i > m.w - 2 || j > m.h - 2) return 0;
    var q = (j * m.w + i) * 4 + (k === "a" ? 1 : 2),
      v = Math.max(m.px[q], m.px[q + 4], m.px[q - 4], m.px[q + 4 * m.w], m.px[q - 4 * m.w]) / 255;
    return v * v;
  };
  Bay.prototype.camera = function (t) {
    var o = this.o,
      hd = ((o.heading + (o.still ? 0 : 2.6 * Math.sin(t / 34))) * Math.PI) / 180,
      pt = ((o.pitch + (o.still ? 0 : 1.1 * Math.sin(t / 47))) * Math.PI) / 180;
    var c = [o.shift[0], o.shift[1], 0],
      e = [c[0] - Math.sin(hd) * Math.cos(pt) * o.dist, c[1] - Math.cos(hd) * Math.cos(pt) * o.dist, Math.sin(pt) * o.dist];
    var cv = this.gl.canvas,
      z = nrm(sub(e, c)),
      x = nrm(cross([0, 0, 1], z));
    this.eye = e;
    this.basis = [x, cross(z, x), z];
    this.vp = mul(persp((o.fov * Math.PI) / 180, cv.width / cv.height, 1, 100), look(e, c, [0, 0, 1]));
    for (var i = 0; i < 4; i++) {
      this.vp[i * 4] += o.lens[0] * this.vp[i * 4 + 3];
      this.vp[i * 4 + 1] += o.lens[1] * this.vp[i * 4 + 3];
    }
    return this.vp;
  };
  Bay.prototype.project = function (x, y, z) {
    var m = this.vp,
      w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [
      ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w) * 0.5 + 0.5,
      0.5 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * 0.5,
    ];
  };
  Bay.prototype.unproject = function (sx, sy) {
    // screen (0..1) -> water plane, in miles from the centre
    var e = this.eye,
      b = this.basis,
      o = this.o,
      cv = this.gl.canvas,
      k = Math.tan((o.fov * Math.PI) / 360),
      ax = ((sx * 2 - 1 - o.lens[0]) * k * cv.width) / cv.height,
      ay = (1 - sy * 2 - o.lens[1]) * k,
      d = [0, 1, 2].map(function (i) {
        return b[0][i] * ax + b[1][i] * ay - b[2][i];
      });
    if (d[2] > -1e-4) return null;
    var t = -e[2] / d[2];
    return [e[0] + d[0] * t, e[1] + d[1] * t];
  };
  Bay.prototype.draw = function (t, dpr, born) {
    var gl = this.gl,
      u = this.u,
      o = this.o,
      vp = this.camera(t);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0.0157, 0.0196, 0.0235, 1);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    // ridges hide what is behind them, once the form they belong to has settled
    var f = this.form,
      gone = Math.min(1, (f.raster + f.waves + f.signal + f.island) * 4 + (1 - this.hold) * 6),
      come = Math.max(0, (f.island - 0.72) / 0.28);
    gl.useProgram(this.mprog);
    gl.colorMask(false, false, false, false);
    gl.uniformMatrix4fv(this.mu.vp, false, vp);
    gl.uniform2fv(this.mu.a, this.a);
    gl.uniform1f(this.mu.front, born === undefined ? 99 : born * o.c);
    if (gone < 1) this.cover(this.hide, o.lift, gone);
    gl.uniform1f(this.mu.front, 99);
    if (come > 0 && this.hideIsland) this.cover(this.hideIsland, 2.6, 1 - come);
    gl.colorMask(true, true, true, true);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniform1f(u.uT, t);
    gl.uniform1f(u.uC, o.c);
    gl.uniform1f(u.uLift, o.lift);
    gl.uniform1f(u.uDpr, dpr);
    gl.uniform1f(u.uAmb, o.amb);
    gl.uniform1f(u.uGain, o.gain);
    gl.uniform1f(u.uStill, o.still ? 1 : 0);
    gl.uniform1f(u.uBorn, born === undefined ? 99 : born);
    gl.uniform1f(u.uLamp, o.lamp);
    gl.uniform4fv(u.uQ, this.quiet || this.none);
    gl.uniform2fv(u.uA, this.a);
    gl.uniform2fv(u.uF, this.f);
    gl.uniform4f(u.uForm, f.raster, f.waves, f.signal, f.island);
    gl.uniform3fv(u.uHere, this.here);
    gl.uniform1f(u.uHold, this.hold);
    gl.uniform1f(u.uThin, this.thin);
    gl.uniform2fv(u.uMid, o.axis);
    gl.uniform1f(u.uFocus, o.dist);
    this.points(this.buf, this.n, 0);
    if (o.halo) this.points(this.few, this.nFew, o.halo);
  };
  Bay.prototype.points = function (buf, n, halo) {
    var gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    this.at.forEach(function (a) {
      gl.enableVertexAttribArray(a[0]);
      gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, SIZE * 4, a[2]);
    });
    gl.uniform1f(this.u.uHalo, halo);
    gl.uniform1f(this.u.uSoft, halo ? 1 : 0);
    gl.drawArrays(gl.POINTS, 0, n);
  };
  Bay.prototype.cover = function (m, lift, sink) {
    var gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vb);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
    gl.enableVertexAttribArray(this.ma);
    gl.vertexAttribPointer(this.ma, 3, gl.FLOAT, false, 0, 0);
    gl.uniform1f(this.mu.lift, lift);
    gl.uniform1f(this.mu.sink, sink);
    gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
  };
  /* near ridges hide far ones: a relief written to depth only, a little below the points */
  Bay.prototype.mesh = function (m, st, place, scale) {
    var gl = this.gl,
      W = Math.floor((m.w - 1) / st) + 1,
      H = Math.floor((m.h - 1) / st) + 1,
      v = new Float32Array(W * H * 3),
      ix = new Uint16Array((W - 1) * (H - 1) * 6),
      k = 0,
      i,
      j;
    for (j = 0; j < H; j++)
      for (i = 0; i < W; i++) {
        var r = m.px[(j * st * m.w + i * st) * 4],
          z = Math.max(0, metres(r, m.hmax)),
          p = place(this.toXY(m.north + ((m.south - m.north) * j * st) / m.h, m.west + ((m.east - m.west) * i * st) / m.w));
        v[k++] = p[0];
        v[k++] = p[1];
        v[k++] = ((z - 9) / 1852) * (scale || 1);
      }
    k = 0;
    for (j = 0; j < H - 1; j++)
      for (i = 0; i < W - 1; i++) {
        var a = j * W + i;
        ix[k++] = a;
        ix[k++] = a + W;
        ix[k++] = a + 1;
        ix[k++] = a + 1;
        ix[k++] = a + W;
        ix[k++] = a + W + 1;
      }
    if (!this.mprog) {
      var P = (this.mprog = gl.createProgram());
      gl.attachShader(
        P,
        shader(
          gl,
          gl.VERTEX_SHADER,
          "attribute vec3 aPos; uniform mat4 uVP; uniform float uLift, uSink, uFront; uniform vec2 uA; void main(){ float s=max(uSink,1.-smoothstep(0.,1.1,uFront-distance(aPos.xy,uA))); gl_Position=uVP*vec4(aPos.xy,aPos.z*uLift-.012-s*1.4,1.); }",
        ),
      );
      gl.attachShader(P, shader(gl, gl.FRAGMENT_SHADER, "void main(){ gl_FragColor=vec4(0.); }"));
      gl.linkProgram(P);
      this.mu = { vp: gl.getUniformLocation(P, "uVP"), lift: gl.getUniformLocation(P, "uLift"), sink: gl.getUniformLocation(P, "uSink"), front: gl.getUniformLocation(P, "uFront"), a: gl.getUniformLocation(P, "uA") };
      this.ma = gl.getAttribLocation(P, "aPos");
    }
    var o = { vb: gl.createBuffer(), ib: gl.createBuffer(), n: ix.length };
    gl.bindBuffer(gl.ARRAY_BUFFER, o.vb);
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    return o;
  };
  /* the same two characters as the shader, for the sources and the trace */
  function sst(a, b, x) {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  }
  function gate(t, a, b) {
    return sst(a - 0.1, a + 0.1, t) * (1 - sst(b - 0.1, b + 0.1, t));
  }
  Bay.occ = function (t) {
    t = (((t - 2) % 8) + 8) % 8;
    return 1 - gate(t, 2.5, 3.5) - gate(t, 5, 6);
  };
  Bay.fla = function (t) {
    t = ((t % 20) + 20) % 20;
    var s = 0;
    for (var i = 0; i < 4; i++) {
      var u = t - 3 * i;
      if (u >= 0) s += (1 - Math.exp(-u * 30)) * (0.82 * Math.exp(-u * 3.2) + 0.18 * Math.exp(-u * 0.9));
    }
    return s;
  };
  window.Bay = Bay;
  /* a map as numbers, untouched by colour management. The bay: R height, G and B light. The island: height */
  window.loadBay = async function (src, meta) {
    const picture = await createImageBitmap(await (await fetch(src)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const canvas = Object.assign(document.createElement("canvas"), { width: picture.width, height: picture.height });
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(picture, 0, 0);
    const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let i = 0; i < canvas.width; i += 16) if (px[i * 4] > 2) throw new Error("map unreadable"); // the northern edge is all sea
    return Object.assign({ px }, meta);
  };
})();
