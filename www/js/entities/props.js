import * as THREE from 'three';
// Общие геометрии/материалы — меньше draw-call'ов и памяти.
const M = {
  trunk: new THREE.MeshLambertMaterial({ color: 0x6b4423 }),
  leaf1: new THREE.MeshLambertMaterial({ color: 0x2f7d3a, flatShading: true }),
  leaf2: new THREE.MeshLambertMaterial({ color: 0x3f9a47, flatShading: true }),
  rock: new THREE.MeshLambertMaterial({ color: 0x8a8a90, flatShading: true }),
  ore: new THREE.MeshLambertMaterial({ color: 0xb06a4a, flatShading: true }),
  crate: new THREE.MeshLambertMaterial({ color: 0xb8803a }),
  crateTrim: new THREE.MeshLambertMaterial({ color: 0x4a2f12 }),
  crateRare: new THREE.MeshLambertMaterial({ color: 0x3a7bd8 }),
  crateEpic: new THREE.MeshLambertMaterial({ color: 0x9a3ad8 }),
  wall: new THREE.MeshLambertMaterial({ color: 0x9b8b72 }),
  roof: new THREE.MeshLambertMaterial({ color: 0x7a3b2a }),
  bag: new THREE.MeshLambertMaterial({ color: 0xd85a5a })
};
const G = {
  trunk: new THREE.CylinderGeometry(0.22, 0.32, 3, 6), cone1: new THREE.ConeGeometry(1.6, 2.6, 7), cone2: new THREE.ConeGeometry(1.2, 2.2, 7),
  rock: new THREE.DodecahedronGeometry(1, 0), box: new THREE.BoxGeometry(1, 1, 1)
};
export { M, G };
export function makeTree(scale = 1) {
  const root = new THREE.Group(); // pivot у основания
  const t = new THREE.Mesh(G.trunk, M.trunk); t.position.y = 1.5; t.castShadow = true;
  const a = new THREE.Mesh(G.cone1, M.leaf1); a.position.y = 3.6; a.castShadow = true;
  const b = new THREE.Mesh(G.cone2, M.leaf2); b.position.y = 5.1; b.castShadow = true;
  root.add(t, a, b); root.scale.setScalar(scale); return root;
}
export function makeRock(ore, scale = 1) {
  const m = new THREE.Mesh(G.rock, ore ? M.ore : M.rock); m.scale.set(1.3 * scale, 0.9 * scale, 1.1 * scale);
  m.rotation.set(Math.random(), Math.random() * 6, 0); m.castShadow = true; m.position.y = 0.5 * scale; const g = new THREE.Group(); g.add(m); return g;
}
export function makeCrate(rarity) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(G.box, rarity === 'epic' ? M.crateEpic : rarity === 'rare' ? M.crateRare : M.crate); body.scale.set(1.1, 0.7, 0.75); body.position.y = 0.35; body.castShadow = true;
  const lid = new THREE.Group(); lid.position.set(0, 0.7, -0.37);
  const lm = new THREE.Mesh(G.box, M.crateTrim); lm.scale.set(1.15, 0.1, 0.8); lm.position.set(0, 0.05, 0.37); lid.add(lm);
  const band = new THREE.Mesh(G.box, M.crateTrim); band.scale.set(0.15, 0.72, 0.78); band.position.y = 0.35;
  g.add(body, lid, band); g.userData.lid = lid; return g;
}
export function makeRuin() {
  const g = new THREE.Group();
  const w = (x, z, sx, sz, h) => { const m = new THREE.Mesh(G.box, M.wall); m.scale.set(sx, h, sz); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); };
  w(0, -3, 6, 0.4, 2.6); w(-3, 0, 0.4, 6, 2.6); w(3, 0.8, 0.4, 4.4, 1.4); w(0.8, 3, 4.4, 0.4, 2);
  const r = new THREE.Mesh(G.box, M.roof); r.scale.set(3.2, 0.2, 3.4); r.position.set(-1.4, 2.7, -1.5); g.add(r);
  return g;
}
export function makeSleepBag() { const m = new THREE.Mesh(G.box, M.bag); m.scale.set(0.8, 0.15, 1.8); m.position.y = 0.08; const g = new THREE.Group(); g.add(m); return g; }
export function makePickup(color) { const m = new THREE.Mesh(G.box, new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.25 })); m.scale.setScalar(0.35); m.position.y = 0.3; const g = new THREE.Group(); g.add(m); return g; }
