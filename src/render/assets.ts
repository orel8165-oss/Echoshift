import * as THREE from 'three';
export const unzip = async (url: string, seen?: (n: number) => void): Promise<ArrayBuffer> => {
  const r = await fetch(url); if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`);
  const first = new Uint8Array(await r.arrayBuffer()); seen?.(first.length);
  if (first[0] !== 0x1f || first[1] !== 0x8b) return first.buffer; // a server may have unpacked it already
  return new Response(new Blob([first]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
};
export type Models = Record<string, THREE.BufferGeometry>;
export async function loadModels(url: string): Promise<Models> {
  const buf = await unzip(url), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Record<string, { v: number; i: number; lo: number[]; s: number; at: number }>, base = 4 + n, out: Models = {}, pad = (x: number) => x + ((4 - (x % 4)) % 4);
  for (const [name, h] of Object.entries(head)) {
    let o = base + h.at; const g = new THREE.BufferGeometry(), q = new Uint16Array(buf, o, h.v * 3); o += pad(h.v * 6); const nor = new Int8Array(buf, o, h.v * 3); o += pad(h.v * 3); const mask = new Uint8Array(buf, o, h.v * 4); o += h.v * 4;
    const pos = new Float32Array(h.v * 3); for (let i = 0; i < pos.length; i++) pos[i] = h.lo[i % 3] + (q[i] / 65535) * h.s;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); g.setAttribute('aMask', new THREE.BufferAttribute(mask, 4)); g.setIndex(new THREE.BufferAttribute(h.v > 65535 ? new Uint32Array(buf, o, h.i) : new Uint16Array(buf, o, h.i), 1)); g.computeBoundingSphere(); out[name] = g;
  }
  return out;
}
export interface Baked { lm: THREE.DataTexture; pa: THREE.Data3DTexture; pb: THREE.Data3DTexture; size: [number, number, number] }
export async function loadBake(url: string): Promise<Baked> {
  const buf = await unzip(url), [w, h, x, y, z] = new Uint32Array(buf, 0, 5), n = x * y * z; let o = 20; const rgba = (k: number) => { const s = new Uint8Array(buf, o, k * 3), d = new Uint8Array(k * 4); o += k * 3; for (let i = 0; i < k; i++) { d[i * 4] = s[i * 3]; d[i * 4 + 1] = s[i * 3 + 1]; d[i * 4 + 2] = s[i * 3 + 2]; d[i * 4 + 3] = 255; } return d; };
  const lm = new THREE.DataTexture(rgba(w * h), w, h); lm.minFilter = lm.magFilter = THREE.LinearFilter; lm.needsUpdate = true;
  const t3 = () => { const t = new THREE.Data3DTexture(rgba(n), x, y, z); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const pa = t3(), pb = t3(); return { lm, pa, pb, size: [x, y, z] };
}
