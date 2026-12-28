/** Draws the 3D animals and things with WebGL: soft fur in layers, wet eyes, warm light from the window. */
import { ident, len, type M4, sub, times, type V3 } from "./math";
import type { Skin } from "./sculpt";

type GL = WebGLRenderingContext;

export const MAX_BONES = 34;

const COMMON = `
uniform vec4 uBone[${MAX_BONES * 3}];
uniform mat4 uCam;
vec3 carry(vec4 r0, vec4 r1, vec4 r2, vec3 p, float w){ vec4 q=vec4(p,w); return vec3(dot(r0,q),dot(r1,q),dot(r2,q)); }
`;

const LIGHT = `
uniform vec3 uKey, uKeyCol, uSky, uGround, uEye;
vec3 film(vec3 c){ c*=0.92; c=(c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
`;

const FUR_V = `
attribute vec3 aPos, aNor, aComb; attribute vec4 aBone, aHold, aCol; attribute vec3 aMore;
${COMMON}
uniform float uH, uLen, uLay, uDroop, uPuff, uMudR; uniform vec2 uWind; uniform vec4 uMud[12];
varying vec3 vP, vN, vC, vW; varying vec4 vCol; varying vec3 vMore;
void main(){
  vec4 r0=vec4(0.),r1=vec4(0.),r2=vec4(0.);
  for(int i=0;i<4;i++){ int b=int((i==0?aBone.x:i==1?aBone.y:i==2?aBone.z:aBone.w)+.5)*3; float w=i==0?aHold.x:i==1?aHold.y:i==2?aHold.z:aHold.w;
    r0+=uBone[b]*w; r1+=uBone[b+1]*w; r2+=uBone[b+2]*w; }
  vec3 P=carry(r0,r1,r2,aPos,1.), N=normalize(carry(r0,r1,r2,aNor,0.)), C=normalize(carry(r0,r1,r2,aComb,0.));
  float L=aMore.x*uLen;
  float lay=uLay*(1.-uPuff);
  vec3 d=N*(1.-lay*.72)+C*lay*(.35+uH*.65)+vec3(uWind.x,-uDroop*(.25+.75*uH)*smoothstep(3.,14.,L),uWind.y)*uH;
  vec3 W=P+d*L*uH;
  vP=aPos; vN=N; vC=normalize(C*(.5+lay)+N*(1.-lay)*.6+vec3(0.,-uDroop*.4,0.)); vW=W; vCol=aCol;
  // How deep in dirt this point is. The far side has the same places a little further back.
  float mud=0.;
  if(uMudR>0.){ vec3 h=vec3(aPos.x+(aPos.z<0.?uMudR*.7:0.),aPos.y,abs(aPos.z));
    for(int i=0;i<12;i++){ float s=uMud[i].w; if(s>0.) mud=max(mud,(1.-distance(h,uMud[i].xyz)/(uMudR*(.45+.55*s)))*min(1.,s*1.6)); } }
  vMore=vec3(aMore.yz,mud);
  gl_Position=uCam*vec4(W,1.);
}`;

const FUR_F = `
precision highp float;
varying vec3 vP, vN, vC, vW; varying vec4 vCol; varying vec3 vMore;
uniform float uH, uDense, uCurl, uMudR; uniform vec4 uMudCol;
${LIGHT}
float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
  vec3 N=normalize(vN), T=normalize(vC), V=normalize(uEye-vW), L=normalize(uKey);
  float furry=vCol.a;
  vec3 q=mat3(.80,.36,-.48, -.60,.48,-.64, 0.,.80,.60)*vP*uDense+n3(vP*.9)*.8;
  if(uCurl>0.) q+=uCurl*(vec3(n3(vP*.42+3.),n3(vP*.42+11.),n3(vP*.42+27.))-.5)*(2.+uH*5.);
  float tuft=n3(vP*.55+uH*.6);
  if(uH>0.){
    if(furry<.04) discard;
    float s=h3(floor(q)+7.);
    vec3 f=fract(q)-.5;
    float r=dot(f,f);
    float tall=mix(.42,1.,s)*mix(.62,1.12,tuft);
    if(uH>tall || r>.62*(1.-uH/tall)+.05) discard;
  }
  float strand=n3(q*.5+uH*vec3(.3,.1,.2));
  float root=mix(1.,mix(.5,1.08,uH),furry);
  float deep=mix(.45,1.,vMore.y);
  vec3 col=vCol.rgb*vCol.rgb;
  col*=root*mix(1.,mix(.72,1.2,strand)*mix(.84,1.12,tuft),furry);
  if(vMore.z>0.){
    // Splashes with ragged edges, thicker in the middle, clinging to the tips of the hair.
    float e=vMore.z*1.5+(n3(vP*(3.4/uMudR))-.5)*.9+(n3(vP*(9./uMudR))-.5)*.55;
    float m=smoothstep(.22,.5,e)*uMudCol.a;
    col=mix(col,uMudCol.rgb*mix(.62,1.25,n3(vP*(6./uMudR)+5.))*mix(.8,1.1,strand),m);
  }
  float nl=dot(N,L);
  float wrap=clamp((nl+.38)/1.38,0.,1.); wrap*=wrap;
  float up=N.y*.5+.5;
  vec3 lit=uKeyCol*wrap*deep+mix(uGround,uSky,up)*deep*deep;
  vec3 H=normalize(L+V);
  float th=dot(T,H), sp=pow(max(0.,sqrt(1.-th*th)),mix(60.,26.,furry))*clamp(nl+.35,0.,1.);
  float skin=pow(max(0.,dot(N,H)),30.);
  float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec3 o=col*lit;
  o+=uKeyCol*mix(skin*.25,sp*.10*(.3+uH),furry)*vMore.x*deep*mix(vec3(1.),sqrt(col+.02),.6);
  o+=(uSky+uKeyCol*.35)*rim*.30*(col+.03)*deep*mix(.4,1.,uH);
  gl_FragColor=vec4(film(o),1.);
}`;

const HARD_V = `
attribute vec3 aPos, aNor; attribute vec4 aCol; attribute vec4 aHow;
${COMMON}
uniform mat4 uPlace; uniform float uB, uMudR; uniform vec4 uMud[12];
varying vec3 vN, vW, vO; varying vec4 vCol, vHow;
void main(){
  int b=int((uB<0.?aHow.w:uB)+.5)*3; vec4 l=uPlace*vec4(aPos,1.); vec3 n=(uPlace*vec4(aNor,0.)).xyz;
  vec3 W=carry(uBone[b],uBone[b+1],uBone[b+2],l.xyz,1.); vN=carry(uBone[b],uBone[b+1],uBone[b+2],n,0.);
  vW=W; vO=aPos; vCol=aCol; vHow=aHow;
  float mud=0.;
  if(uMudR>0.){ vec3 h=vec3(aPos.x+(aPos.z<0.?uMudR*.7:0.),aPos.y,abs(aPos.z));
    for(int i=0;i<12;i++){ float s=uMud[i].w; if(s>0.) mud=max(mud,(1.-distance(h,uMud[i].xyz)/(uMudR*(.45+.55*s)))*min(1.,s*1.6)); } }
  vHow.w=mud; gl_Position=uCam*vec4(W,1.);
}`;

const HARD_F = `
precision highp float;
varying vec3 vN, vW, vO; varying vec4 vCol, vHow;
uniform float uMode; uniform vec3 uIris, uIris2; uniform vec3 uPupil; uniform vec4 uTint; uniform float uMudR; uniform vec4 uMudCol;
${LIGHT}
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 N=normalize(vN), V=normalize(uEye-vW), L=normalize(uKey), H=normalize(L+V);
  if(!gl_FrontFacing) N=-N;
  vec3 col=vCol.rgb*vCol.rgb*uTint.rgb; float gloss=vHow.x; float open=vHow.y;
  float a=vCol.a*uTint.a;
  if(uMode>.5){
    // An eye: +x looks out. White, a darker ring, the iris with its spokes, the pupil.
    vec3 o=normalize(vO); float r=length(o.yz); float ang=atan(o.y,o.z);
    float spokes=n2(vec2(ang*9.,r*5.))*.6+n2(vec2(ang*23.,r*9.))*.4;
    vec3 iris=mix(uIris2,uIris,smoothstep(.12,.62,r))*mix(.72,1.3,spokes);
    float R=uPupil.z;
    iris*=1.-.72*smoothstep(R-.16,R,r);
    vec3 white=vec3(.55,.47,.42);
    col=mix(iris,white,smoothstep(R-.02,R+.05,r));
    if(o.x<0.) col=white;
    float p=length(vec2(o.z/uPupil.x,o.y/uPupil.y));
    col=mix(vec3(.004),col,smoothstep(.9,1.08,p));
    // Shade from the lid above.
    col*=mix(.42,1.,smoothstep(.75,.1,o.y));
    vec3 lit=uKeyCol*(.35+.5*clamp(dot(N,L),0.,1.))+uSky*.75;
    vec3 c=col*lit;
    vec3 RR=reflect(-V,N);
    float win=smoothstep(.90,.93,dot(RR,normalize(vec3(-.42,.62,.66))));
    c+=vec3(1.05,1.08,1.1)*win*.95;
    c+=uSky*.30*smoothstep(.1,.9,RR.y)*(.25+pow(1.-clamp(dot(N,V),0.,1.),3.));
    c+=uGround*.12*smoothstep(0.,-.8,RR.y);
    gl_FragColor=vec4(film(c),1.); return;
  }
  if(vHow.w>0.){
    vec2 s=(vO.xy+vO.z*vec2(.71,.63))/uMudR;
    float e=vHow.w*1.5+(n2(s*3.4)-.5)*.9+(n2(s*9.)-.5)*.55, m=smoothstep(.22,.5,e)*uMudCol.a;
    col=mix(col,uMudCol.rgb*mix(.35,.9,n2(s*7.)),m); gloss*=1.-.8*m;
  }
  float nl=clamp((dot(N,L)+.25)/1.25,0.,1.);
  vec3 lit=uKeyCol*nl*open+mix(uGround,uSky,N.y*.5+.5)*open;
  float sp=pow(max(0.,dot(N,H)),mix(8.,90.,gloss))*gloss*1.2;
  float fr=pow(1.-clamp(dot(N,V),0.,1.),4.)*gloss;
  vec3 o=col*lit+uKeyCol*sp*.7*open+uSky*fr*.45+col*vHow.z*2.;
  gl_FragColor=vec4(film(o),1.)*a;
}`;

function program(gl: GL, v: string, f: string, names: string[]) {
  const p = gl.createProgram()!;
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
    const h = gl.createShader(t)!;
    gl.shaderSource(h, s);
    gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h) ?? "shader");
    gl.attachShader(p, h);
  }
  names.forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? "link");
  const u = new Map<string, WebGLUniformLocation | null>();
  return { p, at: (n: string) => (u.has(n) ? u.get(n)! : (u.set(n, gl.getUniformLocation(p, n)), u.get(n)!)) };
}

/** Skin plus its paint: colour (the painter's own, 0 to 1), how furry, how shiny. */
export interface Coat {
  skin: Skin;
  col: Uint8Array;
  shine: Float32Array;
}

/** Plain meshes: noses, claws, beaks, feathers, furniture. `how` is gloss, open to light, glow, bone. */
export interface Solid {
  pos: number[];
  nor: number[];
  col: number[];
  how: number[];
  tris: number[];
}

export interface FurLook {
  layers: number;
  /** Times the length each point was given. */
  length: number;
  lay: number;
  droop: number;
  dense: number;
  curl: number;
}

export interface EyeLook {
  bone: number;
  p: V3;
  r: number;
  /** Where it looks: turned out from straight ahead, and up. */
  out: number;
  up: number;
  iris: V3;
  iris2: V3;
  /** Half width, half height of the pupil and the edge of the iris, 0 to 1. */
  pupil: V3;
}

/** Dirt on a coat: twelve places (the middle, and how much of it there is, 0 to 1), how wide one is, and its colour. */
export interface Mud {
  at: Float32Array;
  r: number;
  col: [number, number, number, number];
}

export interface Lamp {
  key: V3;
  col: V3;
  sky: V3;
  ground: V3;
}
export const DAYLIGHT: Lamp = { key: [-0.5, 0.78, 0.62], col: [2.25, 2.08, 1.82], sky: [0.62, 0.68, 0.78], ground: [0.34, 0.27, 0.21] };

export const packed = (bones: M4[]) => {
  const o = new Float32Array(MAX_BONES * 12);
  bones.forEach((m, b) => {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[b * 12 + r * 4 + c] = m[c * 4 + r]!;
  });
  return o;
};

export const solid = (): Solid => ({ pos: [], nor: [], col: [], how: [], tris: [] });

/** Adds a mesh made of rings of points, closed at both ends when they shrink to nothing. */
export function lathe(s: Solid, rings: V3[][], col: V3 | ((r: number, i: number, p: V3) => V3), gloss: number, bone: number, open = 1, alpha = 1) {
  const base = s.pos.length / 3;
  const m = rings[0]!.length;
  rings.forEach((ring, r) => ring.forEach((p, i) => {
    const q = ring[(i + 1) % m]!, o = ring[(i + m - 1) % m]!;
    const up = rings[Math.min(rings.length - 1, r + 1)]![i]!, dn = rings[Math.max(0, r - 1)]![i]!;
    const a = sub(q, o), b = sub(up, dn);
    let n: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = len(n);
    if (l < 1e-6) {
      const mid = ring.reduce((t, v) => [t[0] + v[0] / m, t[1] + v[1] / m, t[2] + v[2] / m] as V3, [0, 0, 0] as V3);
      n = r === 0 ? sub(mid, rings[1]![0]!) : sub(mid, rings[r - 1]![0]!);
    }
    const k = 1 / (len(n) || 1);
    s.pos.push(...p);
    s.nor.push(n[0] * k, n[1] * k, n[2] * k);
    const c = typeof col === "function" ? col(r, i, p) : col;
    s.col.push(c[0], c[1], c[2], alpha);
    s.how.push(gloss, open, 0, bone);
  }));
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < m; i++) {
    const a = base + r * m + i, b = base + r * m + ((i + 1) % m), c = a + m, d = b + m;
    s.tris.push(a, b, d, a, d, c);
  }
}

/** A ball, squashed as told. */
export function orb(s: Solid, p: V3, r: V3, col: V3, gloss: number, bone: number, open = 1, seg = 10) {
  const rings: V3[][] = [];
  for (let i = 0; i <= seg; i++) {
    const t = (i / seg) * Math.PI;
    rings.push(Array.from({ length: seg + 2 }, (_, j) => {
      const a = (j / (seg + 2)) * Math.PI * 2;
      return [p[0] + Math.sin(t) * Math.cos(a) * r[0], p[1] - Math.cos(t) * r[1], p[2] - Math.sin(t) * Math.sin(a) * r[2]] as V3;
    }));
  }
  lathe(s, rings, col, gloss, bone, open);
}

/** A bendy tube through points. */
export function tube(s: Solid, line: V3[], radii: number[], col: V3 | ((r: number, i: number, p: V3) => V3), gloss: number, bone: number, sides = 8, open = 1) {
  const rings = line.map((p, i) => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!;
    const d = sub(b, a);
    const l = len(d) || 1;
    const t: V3 = [d[0] / l, d[1] / l, d[2] / l];
    const h: V3 = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u: V3 = [t[1] * h[2] - t[2] * h[1], t[2] * h[0] - t[0] * h[2], t[0] * h[1] - t[1] * h[0]];
    const ul = len(u);
    const U: V3 = [u[0] / ul, u[1] / ul, u[2] / ul];
    const W: V3 = [t[1] * U[2] - t[2] * U[1], t[2] * U[0] - t[0] * U[2], t[0] * U[1] - t[1] * U[0]];
    return Array.from({ length: sides }, (_, j) => {
      const q = (j / sides) * Math.PI * 2;
      const c = Math.cos(q) * radii[i]!, e = Math.sin(q) * radii[i]!;
      return [p[0] + U[0] * c + W[0] * e, p[1] + U[1] * c + W[1] * e, p[2] + U[2] * c + W[2] * e] as V3;
    });
  });
  lathe(s, rings, col, gloss, bone, open);
}

interface Buf {
  n: number;
  idx: WebGLBuffer;
  list: [WebGLBuffer, number, number, boolean][]; // buffer, size, type, normalised
}

export class Easel {
  gl: GL;
  private fur;
  private hard;
  private ball: Buf;
  private made = new WeakMap<object, Buf>();

  constructor(gl: GL) {
    this.gl = gl;
    if (!gl.getExtension("OES_element_index_uint")) throw new Error("no big meshes");
    this.fur = program(gl, FUR_V, FUR_F, ["aPos", "aNor", "aComb", "aBone", "aHold", "aCol", "aMore"]);
    this.hard = program(gl, HARD_V, HARD_F, ["aPos", "aNor", "aCol", "aHow"]);
    const s = solid();
    orb(s, [0, 0, 0], [1, 1, 1], [1, 1, 1], 1, 0, 1, 18);
    this.ball = this.solidBuf(s);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  private buf(tris: Uint32Array, list: [ArrayBufferView, number, number, boolean][]): Buf {
    const gl = this.gl;
    const idx = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tris, gl.STATIC_DRAW);
    return {
      n: tris.length,
      idx,
      list: list.map(([d, size, type, norm]) => {
        const b = gl.createBuffer()!;
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
        return [b, size, type, norm];
      }),
    };
  }

  private solidBuf(s: Solid): Buf {
    const F = this.gl.FLOAT;
    return this.buf(new Uint32Array(s.tris), [[new Float32Array(s.pos), 3, F, false], [new Float32Array(s.nor), 3, F, false], [new Float32Array(s.col), 4, F, false], [new Float32Array(s.how), 4, F, false]]);
  }

  private use(b: Buf) {
    const gl = this.gl;
    b.list.forEach(([buf, size, type, norm], i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, type, norm, 0, 0);
    });
    for (let i = b.list.length; i < 7; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.idx);
  }

  drop(o: object) {
    const b = this.made.get(o);
    if (!b) return;
    this.gl.deleteBuffer(b.idx);
    b.list.forEach(([x]) => this.gl.deleteBuffer(x));
    this.made.delete(o);
  }

  begin(w: number, h: number, clear = true) {
    const gl = this.gl;
    gl.viewport(0, 0, w, h);
    if (clear) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    }
  }

  private lights(at: (n: string) => WebGLUniformLocation | null, cam: M4, eye: V3, lamp: Lamp) {
    const gl = this.gl;
    gl.uniformMatrix4fv(at("uCam"), false, cam);
    gl.uniform3fv(at("uEye"), eye);
    gl.uniform3fv(at("uKey"), lamp.key);
    gl.uniform3fv(at("uKeyCol"), lamp.col);
    gl.uniform3fv(at("uSky"), lamp.sky);
    gl.uniform3fv(at("uGround"), lamp.ground);
  }

  private dirty(at: (n: string) => WebGLUniformLocation | null, mud?: Mud) {
    const gl = this.gl;
    gl.uniform1f(at("uMudR"), mud?.r ?? 0);
    if (!mud) return;
    gl.uniform4fv(at("uMud[0]"), mud.at);
    gl.uniform4fv(at("uMudCol"), mud.col);
  }

  coat(c: Coat, look: FurLook, bones: Float32Array, cam: M4, eye: V3, lamp: Lamp, puff = 0, wind: [number, number] = [0, 0], mud?: Mud) {
    const gl = this.gl;
    let b = this.made.get(c);
    if (!b) {
      const s = c.skin;
      const more = new Float32Array(s.n * 3);
      for (let i = 0; i < s.n; i++) more.set([s.fur[i]!, c.shine[i]!, s.open[i]!], i * 3);
      b = this.buf(s.tris, [[s.pos, 3, gl.FLOAT, false], [s.nor, 3, gl.FLOAT, false], [s.comb, 3, gl.FLOAT, false], [s.bone, 4, gl.UNSIGNED_BYTE, false], [s.hold, 4, gl.UNSIGNED_BYTE, true], [c.col, 4, gl.UNSIGNED_BYTE, true], [more, 3, gl.FLOAT, false]]);
      this.made.set(c, b);
    }
    const { p, at } = this.fur;
    gl.useProgram(p);
    this.lights(at, cam, eye, lamp);
    gl.uniform4fv(at("uBone[0]"), bones);
    gl.uniform1f(at("uLen"), look.length * (1 + puff * 0.5));
    gl.uniform1f(at("uLay"), look.lay);
    gl.uniform1f(at("uDroop"), look.droop);
    gl.uniform1f(at("uDense"), look.dense);
    gl.uniform1f(at("uCurl"), look.curl);
    gl.uniform1f(at("uPuff"), puff);
    gl.uniform2fv(at("uWind"), wind);
    this.dirty(at, mud);
    gl.disable(gl.BLEND);
    this.use(b);
    for (let i = 0; i <= look.layers; i++) {
      gl.uniform1f(at("uH"), i / Math.max(1, look.layers));
      gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_INT, 0);
    }
  }

  private tough(bones: Float32Array, cam: M4, eye: V3, lamp: Lamp) {
    const gl = this.gl;
    const { p, at } = this.hard;
    gl.useProgram(p);
    this.lights(at, cam, eye, lamp);
    gl.uniform4fv(at("uBone[0]"), bones);
    return at;
  }

  /** A plain mesh. `place` moves it inside its bone. */
  solid(s: Solid, bones: Float32Array, cam: M4, eye: V3, lamp: Lamp, how: { bone?: number; place?: M4; tint?: [number, number, number, number]; both?: boolean; see?: boolean; mud?: Mud } = {}) {
    const gl = this.gl;
    let b = this.made.get(s);
    if (!b) this.made.set(s, (b = this.solidBuf(s)));
    const at = this.tough(bones, cam, eye, lamp);
    gl.uniform1f(at("uMode"), 0);
    this.dirty(at, how.mud);
    gl.uniform1f(at("uB"), how.bone ?? -1);
    gl.uniform4fv(at("uTint"), how.tint ?? [1, 1, 1, 1]);
    gl.uniformMatrix4fv(at("uPlace"), false, how.place ?? ident());
    if (how.both) gl.disable(gl.CULL_FACE);
    if (how.see) {
      gl.enable(gl.BLEND);
      gl.depthMask(false);
    }
    this.use(b);
    gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_INT, 0);
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
  }

  eye(e: EyeLook, place: M4, bones: Float32Array, cam: M4, eye: V3, lamp: Lamp) {
    const gl = this.gl;
    const at = this.tough(bones, cam, eye, lamp);
    gl.uniform1f(at("uMode"), 1);
    this.dirty(at);
    gl.uniform1f(at("uB"), e.bone);
    gl.uniform4fv(at("uTint"), [1, 1, 1, 1]);
    gl.uniformMatrix4fv(at("uPlace"), false, times(place, new Float32Array([e.r, 0, 0, 0, 0, e.r, 0, 0, 0, 0, e.r, 0, 0, 0, 0, 1])));
    gl.uniform3fv(at("uIris"), e.iris);
    gl.uniform3fv(at("uIris2"), e.iris2);
    gl.uniform3fv(at("uPupil"), e.pupil);
    this.use(this.ball);
    gl.drawElements(gl.TRIANGLES, this.ball.n, gl.UNSIGNED_INT, 0);
  }
}
