/* The bay of Pollença as a signal field. Plain WebGL; the GLSL moves unchanged into a THREE.ShaderMaterial. */
(function () {
  "use strict";
  var M_PER_DEG = 60; // nautical miles per degree of latitude
  var LIGHTS = { a: [39.89972, 3.11056], f: [39.96096, 3.211849] };
  var CLUB = [39.9045, 3.0862];

  var VERT = [
    "attribute vec3 aPos; attribute vec2 aLit; attribute vec3 aMisc;",
    "uniform mat4 uVP; uniform float uT, uC, uLift, uDpr, uAmb, uGain, uStill, uBorn, uLamp; uniform vec4 uQ[4]; uniform vec2 uA, uF;",
    "varying float vB; varying float vW;",
    "float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }",
    "float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }",
    "float gate(float t, float a, float b){ return smoothstep(a-.10,a+.10,t)*(1.-smoothstep(b-.10,b+.10,t)); }",
    // Oc(2) 8s: light 4.5, dark 1, light 1.5, dark 1 (shifted by 2 s so no eclipse sits on the seam)
    "float occ(float t){ t=mod(t-2.,8.); return 1.-gate(t,2.5,3.5)-gate(t,5.,6.); }",
    // Fl(4) 20s: four short flashes with a phosphor tail
    "float puls(float t){ return t<0. ? 0. : (1.-exp(-t*30.))*(.82*exp(-t*3.2)+.18*exp(-t*.9)); }",
    "float fla(float t){ t=mod(t,20.); float s=0.; for(int i=0;i<4;i++) s+=puls(t-3.*float(i)); return s; }",
    "void main(){",
    "  vec3 p=aPos; float sea=aMisc.z, seed=aMisc.y;",
    "  float dA=distance(p.xy,uA), dF=distance(p.xy,uF);",
    "  float sA=mix(occ(uT-dA/uC),1.,uStill), sF=mix(fla(uT-dF/uC),.22,uStill);",
    "  float w=sin(p.x*5.1+uT*.42+p.y*2.3)*.5+sin(p.y*7.7-uT*.31+p.x*1.9)*.5;",
    "  p.z=p.z*uLift+sea*w*.012*(1.-uStill);",
    "  vec2 g=vec2(p.x*.9+p.y*.5+uT*.045*(1.-uStill), p.y*1.9-p.x*.35);",
    "  float gust=vn(g*1.15)*.65+vn(g*2.9+7.)*.35; float paw=smoothstep(.30,.74,gust);",
    "  float shimmer=mix(1.,(.16+1.35*paw)*(.62+.76*fract(seed*7.13+w*.22)),sea);",
    "  float born=smoothstep(0.,.55,uBorn*uC-dA);",
    "  float edge=(1.-smoothstep(0.,.42,abs(uBorn*uC-dA-.2)))*(1.-smoothstep(4.5,8.,dA));",
    "  float b=born*(uAmb*aMisc.x*mix(1.,.35+paw,sea)+uGain*(aLit.x*sA*.86*shimmer+aLit.y*sF*mix(1.15,mix(2.1,2.1*shimmer,.45),sea))*uLamp)+edge*(1.-uStill)*(aMisc.x*.32+aLit.x*uGain*.5);",
    "  gl_Position=uVP*vec4(p,1.); vec2 s=gl_Position.xy/gl_Position.w*.5+.5;",
    "  for(int i=0;i<4;i++){ vec2 d=max(abs(s-uQ[i].xy)-uQ[i].zw,0.)*vec2(1.,.62); b*=mix(.10,1.,smoothstep(0.,.075,length(d))); }",
    "  vB=b; vW=clamp(aLit.y*sF*1.6,0.,1.);",
    "  gl_PointSize=uDpr*(1.05+.75*clamp(b,0.,1.)+.35*(1.-sea));",
    "}",
  ].join("\n");
  var FRAG = [
    "precision mediump float; varying float vB; varying float vW;",
    "void main(){ vec2 q=gl_PointCoord-.5; float a=1.-smoothstep(.30,.52,length(q));",
    "  vec3 c=mix(vec3(.74,.79,.82),vec3(1.,.985,.95),vW); gl_FragColor=vec4(c*vB*a,1.); }",
  ].join("\n");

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
        amb: 0.2,
        gain: 2.2,
        lamp: 1,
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
      return d[q] === 0 ? 0 : Math.pow((d[q] - 1) / 254, 2) * map.hmax;
    };
    for (var y = 1; y < H - 1; y += o.row)
      for (var x = 1; x < W - 1; x += o.col) {
        var jx = x + (R() - 0.5) * o.col * 0.7,
          s = d[((y | 0) * W + (jx | 0)) * 4] === 0 ? 1 : 0,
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
        v.push(p[0], p[1], h / 1852, A * fade, F * fade, (s ? 0.3 : 0.55 + 1.25 * slope) * fade, R(), s);
        n++;
      }
    this.n = n;
    var prog = (this.prog = gl.createProgram());
    gl.attachShader(prog, shader(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    this.at = [
      ["aPos", 3, 0],
      ["aLit", 2, 12],
      ["aMisc", 3, 20],
    ].map(function (a) {
      return [gl.getAttribLocation(prog, a[0]), a[1], a[2]];
    });
    this.u = {};
    ["uVP", "uT", "uC", "uLift", "uDpr", "uAmb", "uGain", "uStill", "uBorn", "uLamp", "uQ", "uA", "uF"].forEach(function (k) {
      self.u[k] = gl.getUniformLocation(prog, k);
    });
    this.a = this.toXY.apply(null, LIGHTS.a);
    this.f = this.toXY.apply(null, LIGHTS.f);
    this.club = this.toXY.apply(null, CLUB);
    this.buf = buf;
    this.none = new Float32Array([-9, -9, 0, 0, -9, -9, 0, 0, -9, -9, 0, 0, -9, -9, 0, 0]);
    this.mesh();
  }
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
    gl.useProgram(this.mprog);
    gl.colorMask(false, false, false, false);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.mvb);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.mib);
    gl.enableVertexAttribArray(this.ma);
    gl.vertexAttribPointer(this.ma, 3, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(this.mu.vp, false, vp);
    gl.uniform1f(this.mu.lift, o.lift);
    gl.drawElements(gl.TRIANGLES, this.mn, gl.UNSIGNED_SHORT, 0);
    gl.colorMask(true, true, true, true);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(this.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    this.at.forEach(function (a) {
      gl.enableVertexAttribArray(a[0]);
      gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 32, a[2]);
    });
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
    gl.drawArrays(gl.POINTS, 0, this.n);
  };
  /* near ridges hide far ones: the relief is written to depth only, a little below the points */
  Bay.prototype.mesh = function () {
    var gl = this.gl,
      m = this.map,
      st = 2,
      W = Math.floor((m.w - 1) / st) + 1,
      H = Math.floor((m.h - 1) / st) + 1,
      v = new Float32Array(W * H * 3),
      ix = new Uint16Array((W - 1) * (H - 1) * 6),
      k = 0;
    for (var j = 0; j < H; j++)
      for (var i = 0; i < W; i++) {
        var q = (j * st * m.w + i * st) * 4,
          r = m.px[q],
          z = r === 0 ? 0 : Math.pow((r - 1) / 254, 2) * m.hmax,
          p = this.toXY(m.north + ((m.south - m.north) * j * st) / m.h, m.west + ((m.east - m.west) * i * st) / m.w);
        v[k++] = p[0];
        v[k++] = p[1];
        v[k++] = (z - 9) / 1852;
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
    var P = (this.mprog = gl.createProgram());
    gl.attachShader(
      P,
      shader(
        gl,
        gl.VERTEX_SHADER,
        "attribute vec3 aPos; uniform mat4 uVP; uniform float uLift; void main(){ gl_Position=uVP*vec4(aPos.xy,aPos.z*uLift-.012,1.); }",
      ),
    );
    gl.attachShader(P, shader(gl, gl.FRAGMENT_SHADER, "void main(){ gl_FragColor=vec4(0.); }"));
    gl.linkProgram(P);
    this.mvb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.mvb);
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    this.mib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.mib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    this.mn = ix.length;
    this.mu = { vp: gl.getUniformLocation(P, "uVP"), lift: gl.getUniformLocation(P, "uLift") };
    this.ma = gl.getAttribLocation(P, "aPos");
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
  /* the map as numbers, untouched by colour management: R height, G and B light */
  window.loadBay = async function (src, meta) {
    const picture = await createImageBitmap(await (await fetch(src)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const canvas = Object.assign(document.createElement("canvas"), { width: picture.width, height: picture.height });
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(picture, 0, 0);
    return Object.assign({ px: ctx.getImageData(0, 0, canvas.width, canvas.height).data }, meta);
  };
})();
