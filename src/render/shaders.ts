import * as THREE from 'three';

export const MAX_OCC = 8, MAX_DYN = 6, MAX_SHAFT = 8;
/** Uniforms shared by every material in the chamber. */
export const U = {
  uTime: { value: 0 }, uWorldTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uLm: { value: null as THREE.Texture | null },
  uPA: { value: null as THREE.Data3DTexture | null }, uPB: { value: null as THREE.Data3DTexture | null }, uGO: { value: new THREE.Vector3() }, uGS: { value: new THREE.Vector3(1, 1, 1) },
  uEnv: { value: null as THREE.Texture | null }, uEnvP: { value: new THREE.Vector3() }, uEnv0: { value: new THREE.Vector3() }, uEnv1: { value: new THREE.Vector3() }, uEnvOn: { value: 0 },
  uSh: { value: null as THREE.Texture | null }, uShC: { value: new THREE.Vector4(0, 0, 0, 12) }, uShOn: { value: 0 }, uFine: { value: 1 },
  uOcc: { value: Array.from({ length: MAX_OCC }, () => new THREE.Vector4(0, -99, 0, 0)) }, uDP: { value: Array.from({ length: MAX_DYN }, () => new THREE.Vector4(0, -99, 0, 1)) }, uDC: { value: Array.from({ length: MAX_DYN }, () => new THREE.Vector3()) },
  uNA: { value: null as THREE.Texture | null }, uNB: { value: null as THREE.Texture | null }, uLight: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uAccent: { value: new THREE.Color() }, uAvg: { value: 1.2 },
  uS0: { value: Array.from({ length: MAX_SHAFT }, () => new THREE.Vector3(0, -99, 0)) }, uS1: { value: Array.from({ length: MAX_SHAFT }, () => new THREE.Vector3(0, -99, 0)) },
};
const COMMON = /* glsl */`
precision highp float; precision highp sampler3D;
uniform float uTime, uWorldTime; uniform vec3 uCam, uGO, uGS, uLight, uHaze, uAccent; uniform sampler3D uPA, uPB;
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h13(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y), mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 probe0(vec3 p){ vec3 a = texture(uPA, (p - uGO) / uGS).rgb; return a * a * 8.; }
vec3 probeE(vec3 p, vec3 n){ vec3 q = (p + n * .15 - uGO) / uGS, a = texture(uPA, q).rgb, d = texture(uPB, q).rgb * 2. - 1.; return a * a * 8. * max(.12, 1. + 1.9 * dot(d, n)); }
`;

const SURF_V = /* glsl */`
${COMMON}
attribute vec4 aMask; attribute vec2 aLm;
varying vec3 vW, vO, vN, vNo; varying vec4 vM; varying vec2 vL;
uniform float uGlitch; uniform float uSeed;
void main(){
  vec3 p = position; vM = aMask; vL = aLm; vNo = normal;
  #ifdef WORLD
    vec4 w = vec4(p, 1.); vN = normal;
  #else
    vec4 w = modelMatrix * vec4(p, 1.); vN = normalize(mat3(modelMatrix) * normal);
    #ifdef HOLO
      float band = floor(w.y * 14. + uTime * 9.), k = step(1. - uGlitch * .5, h11(band + floor(uTime * 18.) * 7.3 + uSeed)); w.xz += (vec2(h11(band * 3.1 + floor(uTime * 20.)), h11(band * 5.7)) - .5) * k * .28 * uGlitch;
    #endif
  #endif
  vO = p; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
  #ifdef HAND
    gl_Position.z = (-1. + (gl_Position.z / gl_Position.w + 1.) * .04) * gl_Position.w;
  #endif
}`;
const SURF_F = /* glsl */`
${COMMON}
varying vec3 vW, vO, vN, vNo; varying vec4 vM; varying vec2 vL;
uniform sampler2D uLm, uNA, uNB, uSh; uniform vec4 uShC; uniform float uShOn, uFine; uniform samplerCube uEnv; uniform vec3 uEnvP, uEnv0, uEnv1, uGlow, uPaint; uniform float uEnvOn, uAvg, uGlitch, uFade, uSeed, uEmit;
uniform vec4 uOcc[${MAX_OCC}]; uniform vec4 uDP[${MAX_DYN}]; uniform vec3 uDC[${MAX_DYN}];
vec3 envAt(vec3 P, vec3 R, float lod){
  if (all(greaterThan(P, uEnv0)) && all(lessThan(P, uEnv1))) { vec3 t = max((uEnv1 - P) / R, (uEnv0 - P) / R); R = P + R * min(min(t.x, t.y), t.z) - uEnvP; }
  return textureLod(uEnv, R, lod).rgb;
}
void main(){
  int id = int(vM.z + .5); float edge = vM.x / 255., cav = vM.y / 255., rnd = vM.w / 255.;
  vec3 Ng = normalize(vN), No = normalize(vNo), N = Ng, V = normalize(uCam - vW);
  #ifdef HOLO
    float d = n3(vO * 38. + uSeed) * .6 + n3(vW * 9.) * .4; if (d > uFade * 1.15) discard; float rimD = smoothstep(.12, 0., uFade * 1.15 - d) * step(uFade, .995);
  #endif
  #ifdef WORLD
    vec3 q = vW; float S = 1.;
  #else
    vec3 q = vO * 1.7 + uSeed; float S = 1.9;
  #endif
  vec3 an = abs(No); vec2 uv = an.y > max(an.x, an.z) ? q.xz : an.x > an.z ? q.zy : q.xy; vec3 T = an.y > max(an.x, an.z) ? vec3(1,0,0) : an.x > an.z ? vec3(0,0,1) : vec3(1,0,0), B = an.y > max(an.x, an.z) ? vec3(0,0,1) : vec3(0,1,0);
  vec2 ru = uv + vec2(rnd * 7.3, rnd * 3.1); // each panel gets its own piece of the texture
  vec4 a = texture2D(uNA, ru * .5 * S), a2 = texture2D(uNA, uv * .11 + .37), b = texture2D(uNB, ru * .8 * S), b2 = texture2D(uNB, uv * .27);
  float grain = a.r, scr = a.g, grunge = a.b * .55 + a2.b * .45, brushed = a.a;
  // ---- layers: base coat, worn edges that show primer and metal, dirt in the recesses, dust on top
  vec3 col = vec3(.5); float rough = .5, metal = 0., bump = .25, coat = 1., dirt = 1.; vec3 emit = vec3(0.);
  if (id == 0) { col = mix(vec3(.80, .805, .80), vec3(.70, .71, .72), rnd * .75); col *= .93 + .09 * grain; rough = .46 + .22 * b.b; bump = .3; }
  else if (id == 1) { col = mix(vec3(.33, .34, .35), vec3(.27, .28, .295), rnd); col *= .9 + .14 * grain; rough = .27 + .16 * smoothstep(.3, .8, b2.b * .6 + b.b * .4); bump = .1; }
  else if (id == 2) { col = vec3(.062, .068, .078) * (.85 + .5 * rnd) * (.85 + .3 * grain); rough = .42 + .2 * b.b; metal = .35; bump = .35; }
  else if (id == 3 || id == 6) { vec2 g = abs(fract(uv * 12.) - .5); float pr = smoothstep(.5, .36, max(g.x, g.y)); emit = (id == 3 ? uLight * 5.2 : vec3(5., 3., 1.3)) * (.8 + .2 * pr) * uEmit; col = vec3(.1); coat = 0.; dirt = 0.; }
  else if (id == 4) { col = vec3(.34, .35, .37) * (.8 + .35 * brushed); rough = .3 + .2 * b.b; metal = .9; bump = .2; coat = .5; }
  else if (id == 10) { col = uPaint * (.95 + .08 * grain); rough = .34 + .2 * b.b; bump = .16; }
  else if (id == 11) { col = vec3(.085, .09, .1) * (.9 + .25 * grain); rough = .38 + .18 * b.b; metal = .5; bump = .25; }
  else if (id == 12) { col = vec3(.026, .027, .03); rough = .72 + .15 * grain; bump = .6; coat = .0; }
  else if (id == 13) { emit = uGlow; col = vec3(.03); rough = .3; coat = 0.; dirt = .3; }
  else if (id == 14) { col = vec3(.56, .57, .58) * (.75 + .4 * brushed); rough = .2 + .16 * b.b; metal = 1.; bump = .12; coat = 0.; }
  else if (id == 15) { col = mix(uAccent, vec3(1.), .05) * (.5 + .12 * grain); rough = .36 + .2 * b.b; bump = .2; }
  else if (id == 16) { col = vec3(.012, .014, .02); rough = .05; bump = 0.; coat = 0.; dirt = .25; }
  if (id < 2) edge *= .88; float wear = coat * smoothstep(.5, .64, edge * (.52 + .2 * rnd) + (grunge - .5) * .85 + (scr - .25) * .18 - .1), chip = coat * smoothstep(.66, .74, edge * .55 + (grunge - .5) * .95 + (grain - .5) * .25);
  col = mix(col, col * vec3(.62, .61, .59), wear * .75); col = mix(col, vec3(.42, .41, .40) * (.7 + .5 * brushed), chip); metal = mix(metal, .95, chip); rough = mix(rough, .33, chip * .8);
  float sc = scr * coat * smoothstep(.45, .7, a2.b + edge * .3); col = mix(col, col * .68 + .05, sc * .5); rough = clamp(rough + sc * .14, .04, 1.);
  float stain = dirt * clamp(cav * .9 + smoothstep(.55, .9, grunge) * (id < 2 ? .17 : .32), 0., 1.); col *= mix(vec3(1.), vec3(.4, .37, .33), stain * .8); rough = mix(rough, .82, stain * .6);
  float dust = dirt * smoothstep(.72, 1., Ng.y) * smoothstep(.42, .8, a2.b * .6 + grain * .25 + cav * .5); if (id != 1) { col = mix(col, vec3(.46, .44, .41), dust * .32); rough = mix(rough, .9, dust * .5); metal *= 1. - dust * .5; } else rough = mix(rough, .6, dust * .55);
  vec2 nm = (b.rg - .5) * bump + (texture2D(uNB, ru * 3.1 * S).rg - .5) * bump * .5; if (uFine > .5) { float nr = smoothstep(3.5, .6, length(uCam - vW)); if (nr > 0.) nm += (texture2D(uNB, ru * 9.7 * S).rg - .5) * bump * .3 * nr; }
  N = normalize(Ng + (T * nm.x + B * nm.y) * 1.1); vec3 nx = dFdx(Ng), ny = dFdy(Ng); rough = sqrt(min(1., rough * rough + min(.2, .5 * (dot(nx, nx) + dot(ny, ny))))); // no sparkling on far edges
  // ---- light
  #ifdef WORLD
    vec3 L = texture2D(uLm, vL).rgb; vec3 irr = L * L * 8. * (1. + dot(N - Ng, vec3(.25, .9, .15)) * .8);
  #else
    vec3 irr = probeE(vW, N);
  #endif
  float ao = 1. - cav * .7;
  #ifndef HAND
  for (int i = 0; i < ${MAX_OCC}; i++) { vec4 o = uOcc[i]; if (o.w <= 0.) continue; vec3 D = o.xyz - vW; float l2 = dot(D, D), l = sqrt(l2);
    #ifndef WORLD
      if (l < o.w * 1.5) continue;
    #endif
    ao *= 1. - clamp(dot(Ng, D / l) * o.w * o.w / max(l2, o.w * o.w * .6) * 1.15, 0., .88); }
  #endif
  irr *= ao;
  #ifndef HAND
  if (uShOn > .5) { float j = 6.283 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), sh = 0.; vec2 c0 = vW.xz - vW.y * vec2(.34, .22) - uShC.xy;
    if (max(abs(c0.x), abs(c0.y)) < uShC.w - .6) { float d0 = 0., n0 = 0.; for (int i = 0; i < 4; i++) { float a = j + float(i) * 1.571; float h = texture2D(uSh, (c0 + vec2(cos(a), sin(a)) * .22) / (2. * uShC.w) + .5).r + uShC.z - vW.y; if (h > .06) { d0 += h; n0++; } } float pen = .03 + .085 * (n0 > 0. ? d0 / n0 : .4);
      for (int i = 0; i < 12; i++) { float a = j + float(i) * 2.39996, q = sqrt((float(i) + .5) / 12.) * pen; float h = texture2D(uSh, (c0 + vec2(cos(a), sin(a)) * q) / (2. * uShC.w) + .5).r + uShC.z - vW.y; sh += h > .06 ? exp(-h * .22) : 0.; } irr *= 1. - sh / 12. * .68 * smoothstep(-.1, .5, Ng.y); } }
  #endif
  vec3 f0 = mix(vec3(.045), col, metal), dif = col * (1. - metal), R = reflect(-V, N); float nv = clamp(dot(N, V), 0.02, 1.);
  vec4 r = rough * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a004 = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; vec2 AB = vec2(-1.04, 1.04) * a004 + r.zw; vec3 F = f0 * AB.x + AB.y;
  float lumI = dot(irr, vec3(.3, .6, .1)), so = clamp(lumI / uAvg * 1.25, .04, 1.35); vec3 spec = vec3(0.);
  if (uEnvOn > .5) spec = envAt(vW, R, sqrt(rough) * 6.2) * so;
  #ifdef WORLD
    if (id == 1) { spec = spec * 1.5 + envAt(vW, R, 4.6) * so * .7; F = vec3(.075 + .5 * pow(1. - nv, 3.)) * (1. - rough * .5); } // a soft sheen under the lights, the same on every floor
  #endif
  vec3 dl = vec3(0.), sl = vec3(0.); float rr = max(rough * rough, .012);
  for (int i = 0; i < ${MAX_DYN}; i++) { vec3 D = uDP[i].xyz - vW; float l2 = dot(D, D), rd = uDP[i].w; if (l2 > rd * rd) continue; float l = sqrt(l2), w = 1. - l2 / (rd * rd); vec3 c = uDC[i] * w * w / (l2 + .12); D /= l; float nl = clamp(dot(N, D) * .85 + .15, 0., 1.); vec3 H = normalize(D + V); float nh = clamp(dot(N, H), 0., 1.), g = nh * nh * (rr * rr - 1.) + 1.; dl += c * nl; sl += c * nl * min(rr * rr / (3.14 * g * g), 40.) * .25; }
  vec3 c = dif * (irr * .3183 + dl * ao) + spec * F + sl * F * ao + emit;
  #ifdef HOLO
    float fr = pow(1. - nv, 2.4), scan = .5 + .5 * sin(vW.y * 170. - uTime * 7.); c = c * mix(vec3(.5), uGlow * .22, .45) + uGlow * (fr * .3 + .02 * scan + rimD * 3.);
  #endif
  #ifndef HAND
    float dist = length(uCam - vW), fg = 1. - exp(-dist * .009); c = mix(c, uHaze * uAvg * .12, fg);
  #endif
  gl_FragColor = vec4(min(c, vec3(60.)), 1.);
}`;

export interface SurfaceOptions { world?: boolean; holo?: boolean; hand?: boolean; paint?: [number, number, number]; glow?: [number, number, number]; seed?: number }
const own = ['uGlow', 'uPaint', 'uGlitch', 'uFade', 'uSeed', 'uEmit'] as const;
export type Surface = THREE.ShaderMaterial & { uniforms: Record<(typeof own)[number], THREE.IUniform> & Record<string, THREE.IUniform> };
export function surface(o: SurfaceOptions = {}): Surface {
  const defines: Record<string, string> = {}; if (o.world) defines.WORLD = ''; if (o.holo) defines.HOLO = ''; if (o.hand) defines.HAND = '';
  return new THREE.ShaderMaterial({ defines, vertexShader: SURF_V, fragmentShader: SURF_F, uniforms: { ...U, uGlow: { value: new THREE.Color(...(o.glow ?? [0.2, 0.9, 2])) }, uPaint: { value: new THREE.Color(...(o.paint ?? [0.76, 0.765, 0.77])) }, uGlitch: { value: 0 }, uFade: { value: 1 }, uSeed: { value: o.seed ?? 0 }, uEmit: { value: 1 } } }) as unknown as Surface;
}

/** See-through and glowing things. Each has its own small fragment. */
const FX_V = /* glsl */`
${COMMON}
varying vec3 vW, vN, vO; varying vec2 vU; attribute vec4 aData; varying vec4 vD;
void main(){ vec4 p = vec4(position, 1.);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  vO = position; vU = uv; vec4 w = modelMatrix * p; vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
#ifdef HASDATA
  vD = aData;
#endif
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const HEAD = /* glsl */`${COMMON} varying vec3 vW, vN, vO; varying vec2 vU; varying vec4 vD; uniform vec3 uColor; uniform float uA; uniform samplerCube uEnv; uniform float uEnvOn; uniform vec4 uP; uniform sampler2D uNA, uNB, uTex; `;
export const FRAG = {
  glass: `void main(){ vec3 V = normalize(uCam - vW), N = normalize(vN); if (dot(N, V) < 0.) N = -N; vec3 R = reflect(-V, N); float f = .04 + .7 * pow(1. - max(dot(N, V), 0.), 4.); vec4 b = texture2D(uNB, vW.zy * .35 + vW.x); vec3 e = uEnvOn > .5 ? textureLod(uEnv, R, 1. + b.b * 1.5).rgb : vec3(.3); gl_FragColor = vec4(e * f * 1.3 + vec3(.02, .035, .04) + smoothstep(.62, .9, b.b) * .025, f + .12); }`,
  decal: `void main(){ vec4 t = texture2D(uTex, vU); float w = texture2D(uNA, vU * uP.xy * .5).b * .6 + texture2D(uNA, vU * uP.xy * .8).r * .4; float a = t.a * mix(1., .3, smoothstep(.55, .85, w)) * uA; if (a < .01) discard; vec3 n = normalize(vN); gl_FragColor = vec4(t.rgb * uColor * probeE(vW, n) * .3183, a); }`,
  monitor: `void main(){ vec2 p = vU; float row = floor(p.y * 15.), w = h11(row + floor(uTime * .4 + uP.x) * 3.1 + uP.x * 17.); float l = step(.28, fract(p.y * 15.)) * step(.06, p.x) * step(p.x, .1 + .8 * w) * step(.35, h11(row * 3.7 + uP.x)); gl_FragColor = vec4(uColor * (.12 + l * 1.5) * (.9 + .1 * sin(p.y * 400.)), 1.); }`,
  goo: `float H(vec2 p){ return n3(vec3(p * .8, uWorldTime * .25)) * .6 + n3(vec3(p * 2.3 + 7., uWorldTime * .45)) * .3 + n3(vec3(p * 6., uWorldTime * .7)) * .1; }
  void main(){ vec2 p = vW.xz; float e = .06, h = H(p); vec3 N = normalize(vec3((h - H(p + vec2(e, 0.))) * 1.1 / e * .35, 1., (h - H(p + vec2(0., e))) * 1.1 / e * .35)), V = normalize(uCam - vW), R = reflect(-V, N); float f = .05 + .9 * pow(1. - max(dot(N, V), 0.), 4.);
  vec3 env = uEnvOn > .5 ? textureLod(uEnv, R, 1.2).rgb : vec3(.2); float vein = smoothstep(.56, .74, h), cells = smoothstep(.07, 0., abs(h - .5)); vec3 c = vec3(.012, .02, .008) + vec3(.16, .42, .05) * vein * .8 + vec3(.3, .75, .08) * cells * .22; c += env * f * .55; gl_FragColor = vec4(c, 1.); }`,
  bridge: `void main(){ vec2 p = vU * uP.xy; vec2 q = vec2(p.x * 2.6, p.y * 2.6); vec2 r = vec2(1., 1.732), a = mod(q, r) - r * .5, b = mod(q - r * .5, r) - r * .5, g = dot(a, a) < dot(b, b) ? a : b; float hx = max(dot(abs(g), normalize(vec2(1., 1.732))), abs(g.x)), line = smoothstep(.44, .5, hx);
  float side = smoothstep(.06, 0., min(p.x, uP.x - p.x)), flow = pow(.5 + .5 * sin(p.y * 2.2 - uWorldTime * 5.), 6.), grow = step(p.y, uA * uP.y), front = smoothstep(.5, 0., abs(p.y - uA * uP.y)) * step(uA, .995); if (uA < .01) discard;
  vec2 id = floor(q); float tw = h11(id.x * 7. + id.y * 13.) ; vec3 V = normalize(uCam - vW); float fr = pow(1. - abs(dot(V, vec3(0., 1., 0.))), 2.); float k = (.13 + line * .5 + side * 2.6 + flow * .16 + tw * .05 + fr * .3) * grow + front * 3.; gl_FragColor = vec4(uColor * k, clamp(.3 * grow + k * .25, 0., 1.)); }`,
  beam: `void main(){ float x = abs(vU.x - .5) * 2.; float core = smoothstep(.16, .04, x), glow = pow(1. - x, 3.); float n = .8 + .35 * n3(vW * 7. - vec3(uTime * 3.)) + .15 * sin(uTime * 60.); gl_FragColor = vec4((uColor * glow * .55 * n + mix(uColor, vec3(1.), .7) * core * 5.) * uA, 1.); }`,
  chip: `void main(){ float e = smoothstep(.5, .42, max(abs(vU.x - .5), abs(vU.y - .5))); vec3 off = vec3(.05, .22, .5), on = vec3(3.2, 1.25, .18); float p = .75 + .25 * sin(uTime * 5. - vD.x * .9); gl_FragColor = vec4(mix(off, on * p, step(vD.y, uA)) * e, 1.); }`,
  sign: `void main(){ vec4 t = texture2D(uTex, vU); gl_FragColor = vec4(t.rgb * uColor * uA * (.97 + .03 * sin(uTime * 50.)), 1.); }`,
  screen: `void main(){ vec4 t = texture2D(uTex, vU); gl_FragColor = vec4(t.rgb * 1.5 * (.85 + .15 * sin(vU.y * 320.)), 1.); }`,
  halo: `void main(){ vec2 p = vU * 2. - 1.; float r = length(p), ring = smoothstep(.08, 0., abs(r - .82)) + smoothstep(.03, 0., abs(r - .62)) * .5, arc = step(r, 1.) * step((atan(p.x, -p.y) / 6.28318 + .5), uP.x) * smoothstep(.05, 0., abs(r - .93)); gl_FragColor = vec4(uColor * (ring * .5 + arc * 2.5 + (1. - smoothstep(0., .9, r)) * .18) * uA, 1.); }`,
  column: `void main(){ float y = vU.y, n = n3(vec3(vO.x * 5., y * 6. - uWorldTime * 2.4 * uP.x, vO.z * 5.)); vec3 V = normalize(uCam - vW); float f = pow(abs(dot(V, normalize(vN))), 1.6); gl_FragColor = vec4(uColor * uA * f * pow(1. - y, 1.7) * (.25 + n * .9), 1.); }`,
};
export function fx(frag: keyof typeof FRAG, o: { color?: [number, number, number]; mode?: 'add' | 'blend' | 'solid'; side?: THREE.Side; data?: boolean; tex?: THREE.Texture } = {}) {
  const add = (o.mode ?? 'add') === 'add';
  return new THREE.ShaderMaterial({ defines: o.data ? { HASDATA: '' } : {}, vertexShader: FX_V, fragmentShader: HEAD + FRAG[frag], side: o.side ?? THREE.DoubleSide, transparent: o.mode !== 'solid', depthWrite: o.mode === 'solid', blending: add ? THREE.CustomBlending : THREE.NormalBlending, blendSrc: add ? THREE.OneFactor : THREE.SrcAlphaFactor, blendDst: add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...U, uColor: { value: new THREE.Color(...(o.color ?? [1, 1, 1])) }, uA: { value: 1 }, uP: { value: new THREE.Vector4() }, uTex: { value: o.tex ?? null } } });
}

// ---- points: dust in the air, and sparks
export const DUST_V = /* glsl */`${COMMON}
attribute float aR; uniform vec3 uS0[${MAX_SHAFT}]; uniform vec3 uS1[${MAX_SHAFT}]; uniform float uPx; varying vec4 vC;
void main(){ vec3 box = vec3(14., 9., 14.), p = position * box + vec3(sin(uWorldTime * .11 + aR * 40.), uWorldTime * (.03 + aR * .05), cos(uWorldTime * .09 + aR * 60.)) * vec3(.8, -1., .8); p = mod(p - uCam + box * .5, box) - box * .5 + uCam;
  float k = .22; for (int i = 0; i < ${MAX_SHAFT}; i++) { vec3 a = uS0[i], b = uS1[i]; vec2 m = smoothstep(vec2(-.5), vec2(.3), min(p.xz - a.xz, b.xz - p.xz)); k += m.x * m.y * step(a.y, p.y) * step(p.y, b.y) * 1.6; }
  vec4 v = viewMatrix * vec4(p, 1.); float d = -v.z, tw = .55 + .45 * sin(uTime * (1. + aR * 2.) + aR * 90.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uPx * (.004 + .007 * aR * aR) / max(d, .2), 1., 14.); vC = vec4(probe0(p) * k * tw * .55, smoothstep(.25, 1., d) * smoothstep(7., 4.5, d)); }`;
export const DUST_F = /* glsl */`precision highp float; varying vec4 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC.rgb * vC.a * pow(max(1. - r, 0.), 1.6), 1.); }`;
export const SPARK_V = /* glsl */`precision highp float; attribute vec4 aC; attribute float aS; uniform float uPx; varying vec4 vC; void main(){ vec4 v = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = aS <= 0. ? 0. : clamp(uPx * aS / max(-v.z, .2), 1., 90.); vC = aC; }`;
export const SPARK_F = /* glsl */`precision highp float; varying vec4 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC.rgb * vC.a * (pow(max(1. - r, 0.), 2.) + step(r, .35) * .8), 1.); }`;

// ---- full screen passes
export const QUAD_V = /* glsl */`varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
export const NOISE_F = /* glsl */`precision highp float; varying vec2 vU; uniform float uK;
float H(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float N(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(H(mod(i, per)), H(mod(i + vec2(1,0), per)), f.x), mix(H(mod(i + vec2(0,1), per)), H(mod(i + vec2(1,1), per)), f.x), f.y); }
float fbm(vec2 p, float per, float s){ float a = .5, r = 0.; for (int i = 0; i < 6; i++) { r += a * N(p * per + s, vec2(per)); per *= 2.; s += 17.; a *= .5; } return r; }
float scratch(vec2 u){ float r = 0.; for (int i = 0; i < 46; i++) { float k = float(i); vec2 c = vec2(H(vec2(k, 1.)), H(vec2(k, 2.))); float t = H(vec2(k, 3.)) * 6.283, l = .03 + .2 * pow(H(vec2(k, 4.)), 2.), w = .0005 + .0008 * H(vec2(k, 5.)); vec2 d = u - c; d -= floor(d + .5); d += (H(vec2(k, 8.)) - .5) * .8 * vec2(-d.y, d.x) * length(d); vec2 e = vec2(cos(t), sin(t)); float x = dot(d, e), y = abs(dot(d, vec2(-e.y, e.x))); r = max(r, smoothstep(w * 1.9, w * .5, y) * smoothstep(l, l * .5, abs(x)) * (.35 + .65 * H(vec2(k, 6.)))); } return r; }
float hgt(vec2 u){ return fbm(u, 24., 3.) * .55 + N(u * 190., vec2(190.)) * .3 + N(u * 90. + 5., vec2(90.)) * .15 - scratch(u) * .35; }
void main(){ vec2 u = vU; if (uK < .5) { float w = fbm(u, 5., 9.), g = fbm(u + (w - .5) * .22, 6., 31.); gl_FragColor = vec4(fbm(u, 48., 1.), scratch(u), smoothstep(.2, .78, g), N(u * vec2(6., 420.), vec2(6., 420.)) * .6 + N(u * vec2(14., 230.) + 3., vec2(14., 230.)) * .4); }
  else { float e = 1. / 1024., h = hgt(u); vec2 n = vec2(h - hgt(u + vec2(e, 0.)), h - hgt(u + vec2(0., e))) * 2.2; float sm = fbm(u + (fbm(u, 4., 5.) - .5) * .5, 4., 77.); gl_FragColor = vec4(n + .5, smoothstep(.25, .75, sm), N(u * 40., vec2(40.))); } }`;
export const DOWN_F = /* glsl */`precision highp float; varying vec2 vU; uniform sampler2D uT; uniform vec2 uPix; uniform float uFirst;
vec3 g(vec2 o){ vec3 c = texture2D(uT, vU + o * uPix).rgb; if (uFirst > .5) { c = min(c, vec3(30.)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.85, 2.2, l); c /= 1. + l * .04; } return c; }
void main(){ vec3 c = g(vec2(0.)) * .25; c += (g(vec2(-1.)) + g(vec2(1.)) + g(vec2(-1., 1.)) + g(vec2(1., -1.))) * .125; c += (g(vec2(-2., 0.)) + g(vec2(2., 0.)) + g(vec2(0., -2.)) + g(vec2(0., 2.))) * .0625; gl_FragColor = vec4(c, 1.); }`;
export const UP_F = /* glsl */`precision highp float; varying vec2 vU; uniform sampler2D uT, uB; uniform vec2 uPix; uniform float uK; void main(){ vec3 c = texture2D(uT, vU).rgb * .25; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) if (x != 0 || y != 0) c += texture2D(uT, vU + vec2(x, y) * uPix).rgb * (x == 0 || y == 0 ? .125 : .0625); gl_FragColor = vec4(texture2D(uB, vU).rgb + c * uK, 1.); }`;
/** Light scattered by haze and dust, marched through the baked probes, the light shafts and the moving lights. */
export const VOL_F = /* glsl */`${COMMON}
varying vec2 vU; uniform highp sampler2D uDepth; uniform mat4 uInv; uniform vec3 uS0[${MAX_SHAFT}]; uniform vec3 uS1[${MAX_SHAFT}]; uniform vec4 uDP[${MAX_DYN}]; uniform vec3 uDC[${MAX_DYN}]; uniform int uShafts; uniform float uFrame;
void main(){ float z = texture2D(uDepth, vU).r; vec4 h = uInv * vec4(vU * 2. - 1., z * 2. - 1., 1.); vec3 e = h.xyz / h.w, D = e - uCam; float L = min(length(D), 34.); D = normalize(D); float st = L / float(STEPS), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uFrame * .618); vec3 s = vec3(0.);
  for (int i = 0; i < STEPS; i++) { float t = (float(i) + j) * st; vec3 p = uCam + D * t; float k = .35; for (int q = 0; q < ${MAX_SHAFT}; q++) { if (q >= uShafts) break; vec3 a = uS0[q], b = uS1[q]; if (p.y < a.y || p.y > b.y) continue; float sp = (b.y - p.y) * .05; vec2 m = smoothstep(vec2(-.25 - sp), vec2(.35), min(p.xz - a.xz, b.xz - p.xz)); k += m.x * m.y * 2.1 * exp(-(b.y - p.y) * .13); }
    float n = n3(p * vec3(.9, .6, .9) + vec3(uWorldTime * .09, -uWorldTime * .05, uWorldTime * .07)) * .6 + n3(p * 2.7 - vec3(uWorldTime * .12, 0., 0.)) * .4; k *= .35 + 1.3 * n * n * 1.6; vec3 l = probe0(p) * k * uHaze;
    for (int q = 0; q < ${MAX_DYN}; q++) { vec3 d = uDP[q].xyz - p; float l2 = dot(d, d), r = uDP[q].w; if (l2 < r * r) { float w = 1. - l2 / (r * r); l += uDC[q] * w * w / (l2 + .35) * .5; } }
    s += l * st; }
  gl_FragColor = vec4(s * .0066, 1.); }`;
/** Darkness where surfaces meet, from the depth of the picture. */
export const AO_F = /* glsl */`precision highp float; varying vec2 vU; uniform highp sampler2D uDepth; uniform mat4 uPI; uniform vec2 uPix; uniform float uScale;
vec3 P(vec2 u){ u = (floor(u / uPix) + .5) * uPix; vec4 h = uPI * vec4(u * 2. - 1., texture2D(uDepth, u).r * 2. - 1., 1.); return h.xyz / h.w; }
void main(){ if (texture2D(uDepth, vU).r < .045) { gl_FragColor = vec4(1.); return; } vec3 p = P(vU); vec3 a = P(vU + vec2(uPix.x, 0.)) - p, b = p - P(vU - vec2(uPix.x, 0.)), c = P(vU + vec2(0., uPix.y)) - p, d = p - P(vU - vec2(0., uPix.y)); vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), R = .55, o = 0.; vec2 rad = vec2(uScale * uPix.x / uPix.y, uScale) * R / max(-p.z, .3); rad = min(rad, vec2(.16 * uPix.x / uPix.y, .16));
  for (int i = 0; i < 14; i++) { float t = (float(i) + j) / 14., an = (float(i) + j * 3.) * 2.39996; vec2 u = vU + vec2(cos(an), sin(an)) * rad * t; if (texture2D(uDepth, u).r < .045) continue; vec3 v = P(u) - p; float l = dot(v, v); o += max(dot(v, n) - .03 - .009 * -p.z, 0.) / (l + .012) * max(1. - l / (R * R), 0.) * .36; }
  gl_FragColor = vec4(vec3(pow(max(1. - o * 2. / 14. * 1.5, 0.), 1.2)), 1.); }`;
/** Shadows of everything that moves: the height of the topmost thing, seen along a slanted light. */
export const SHADOW_V = /* glsl */`precision highp float; uniform vec4 uShC; varying float vH; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vec2 q = (w.xz - w.y * vec2(.34, .22) - uShC.xy) / uShC.w; vH = w.y - uShC.z; gl_Position = vec4(q, -vH * .05, 1.); }`;
export const SHADOW_F = /* glsl */`precision highp float; varying float vH; void main(){ gl_FragColor = vec4(vH, 0., 0., 1.); }`;
/** Smooth edges, then a little sharpening. */
export const AA_F = /* glsl */`precision highp float; varying vec2 vU; uniform sampler2D uT; uniform vec2 uPix; uniform float uSharp; float L(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
void main(){ vec3 m = texture2D(uT, vU).rgb, n = texture2D(uT, vU + vec2(0., uPix.y)).rgb, s = texture2D(uT, vU - vec2(0., uPix.y)).rgb, e = texture2D(uT, vU + vec2(uPix.x, 0.)).rgb, w = texture2D(uT, vU - vec2(uPix.x, 0.)).rgb; float nw = L(texture2D(uT, vU + vec2(-uPix.x, uPix.y)).rgb), ne = L(texture2D(uT, vU + uPix).rgb), sw = L(texture2D(uT, vU - uPix).rgb), se = L(texture2D(uT, vU + vec2(uPix.x, -uPix.y)).rgb), lm = L(m), ln = L(n), ls = L(s), le = L(e), lw = L(w), lo = min(lm, min(min(ln, ls), min(le, lw))), hi = max(lm, max(max(ln, ls), max(le, lw)));
  vec3 c; if (hi - lo < max(.045, hi * .11)) { vec3 mn = min(m, min(min(n, s), min(e, w))), mx = max(m, max(max(n, s), max(e, w))); vec3 k = sqrt(clamp(min(mn, 1. - mx) / max(mx, vec3(.001)), 0., 1.)) * -uSharp; c = clamp((m + (n + s + e + w) * k) / (1. + 4. * k), 0., 1.); }
  else { vec2 d = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se)); float q = 1. / (min(abs(d.x), abs(d.y)) + max((nw + ne + sw + se) * .03125, .0078)); d = clamp(d * q, -8., 8.) * uPix; vec3 a = .5 * (texture2D(uT, vU + d * (1. / 3. - .5)).rgb + texture2D(uT, vU + d * (2. / 3. - .5)).rgb), b = a * .5 + .25 * (texture2D(uT, vU - d * .5).rgb + texture2D(uT, vU + d * .5).rgb); float lb = L(b); c = lb < lo || lb > hi ? a : b; } gl_FragColor = vec4(c, 1.); }`;
export const FINAL_F = /* glsl */`precision highp float; varying vec2 vU; uniform sampler2D uT, uBl, uV, uAO; uniform vec2 uAP; uniform float uAOk; uniform float uTime, uExp, uSlow, uFlash, uDark, uCA, uBloom, uVol; uniform vec3 uFlashC; uniform vec2 uVP;
vec3 tone(vec3 c){ c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
float H(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){ vec2 d = vU - .5; float r2 = dot(d, d), ca = (uCA + uSlow * .006 + uFlash * .02) * r2 * 4.; vec3 c; c.r = texture2D(uT, vU - d * ca).r; c.g = texture2D(uT, vU).g; c.b = texture2D(uT, vU + d * ca).b;
  if (uAOk > 0.) { float ao = (texture2D(uAO, vU + uAP * vec2(.5, .5)).r + texture2D(uAO, vU + uAP * vec2(-.5, .5)).r + texture2D(uAO, vU + uAP * vec2(.5, -1.5)).r + texture2D(uAO, vU + uAP * vec2(-1.5, -.5)).r) * .25; c *= mix(1., ao, uAOk * (1. - smoothstep(.9, 2.6, max(c.r, max(c.g, c.b))))); }
  vec3 v = (texture2D(uV, vU).rgb * 2. + texture2D(uV, vU + uVP).rgb + texture2D(uV, vU - uVP).rgb + texture2D(uV, vU + vec2(uVP.x, -uVP.y)).rgb + texture2D(uV, vU - vec2(uVP.x, -uVP.y)).rgb) / 6.; c += v * uVol; c += texture2D(uBl, vU).rgb * uBloom; c *= uExp;
  c = tone(c); c = mix(c, c * c * (3. - 2. * c), .38); float g = dot(c, vec3(.3, .6, .1)); c = mix(c, vec3(g) * vec3(.72, .8, 1.15), uSlow * .5); c += uFlashC * uFlash * (.35 + r2 * 1.5); c *= 1. - smoothstep(.12, .62, r2) * (.5 + uSlow * .35); c *= 1. - uDark;
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (H(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .022; gl_FragColor = vec4(c, 1.); }`;
