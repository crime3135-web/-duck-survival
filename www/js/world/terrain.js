import * as THREE from 'three';
export const ISLAND_R = 170;
export const WATER_Y = 0;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
export function heightAt(x, z) {
  const r = Math.hypot(x, z) / ISLAND_R;
  const base = Math.max(0, 1 - r * r);
  const n = Math.sin(x * 0.05) * Math.cos(z * 0.045) * 0.5 + Math.sin(x * 0.13 + z * 0.09) * 0.25 + Math.sin(z * 0.21 - x * 0.17) * 0.12;
  let h = -3 + sm(0, 0.35, base) * 7 + base * 3 + n * base * 5;
  h += gauss(x, z, 60, -50, 30) * 28 + gauss(x, z, -70, -70, 22) * 16;   // горы
  h -= gauss(x, z, -40, 35, 20) * 9;                                      // озеро
  h -= gauss(x, z, 20, 60, 6) * 3 * sm(0.2, 0.6, base) * 0 + 0;
  // река от гор к морю
  const rx = 60 + (z + 50) * 0.35 + Math.sin(z * 0.08) * 8; const dr = Math.abs(x - rx);
  if (z > -40 && z < 150) h -= Math.max(0, 1 - dr / 5) * 4.5 * sm(0.05, 0.3, base);
  return h;
}
export function buildTerrain(seg) {
  const size = ISLAND_R * 2.4;
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = heightAt(x, z); p.setY(i, h);
    const j = Math.sin(x * 0.7) * Math.cos(z * 0.9) * 0.05;
    if (h < -0.4) c.setRGB(0.55, 0.5, 0.35);
    else if (h < 1.0) c.setRGB(0.88 + j, 0.8 + j, 0.52 + j);
    else if (h < 14) c.setRGB(0.28 + j * 2, 0.55 + j * 2, 0.22 + j);
    else if (h < 24) c.setRGB(0.45 + j, 0.42 + j, 0.4 + j);
    else c.setRGB(0.92, 0.94, 0.97);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.receiveShadow = true; return m;
}
export function findBeachSpawn() {
  for (let a = 0; a < 6.28; a += 0.3) for (let r = ISLAND_R; r > 60; r -= 2) {
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = heightAt(x, z);
    if (h > 0.9 && h < 1.8) return new THREE.Vector3(x, h, z);
  }
  return new THREE.Vector3(0, heightAt(0, 0), 0);
}
