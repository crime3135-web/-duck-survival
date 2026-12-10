import * as THREE from 'three';
import { CFG, LOOT_TABLES } from '../config.js';

export class World {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.size = CFG.worldSize;
    this.colliders = [];       // {mesh, radius, type, hp, ...}
    this.resources = [];       // trees, rocks, crates
    this.crates = [];
    this.build();
  }

  build() {
    // Ground
    const groundGeo = new THREE.PlaneGeometry(this.size * 2, this.size * 2, 40, 40);
    // displace vertices for gentle hills
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const h = Math.sin(x * 0.04) * 0.8 + Math.cos(y * 0.05) * 0.6 + Math.sin((x + y) * 0.02) * 0.4;
      pos.setZ(i, h);
    }
    groundGeo.computeVertexNormals();
    const groundMat = new THREE.MeshLambertMaterial({ color: 0x4a6b3a, flatShading: true });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.ground = ground;

    // Sample ground height helper
    this.getHeight = (x, z) => Math.sin(x * 0.04) * 0.8 + Math.cos(z * 0.05) * 0.6 + Math.sin((x + z) * 0.02) * 0.4;

    // Trees
    for (let i = 0; i < 60; i++) this.spawnTree();
    // Rocks
    for (let i = 0; i < 40; i++) this.spawnRock();
    // Crates
    for (let i = 0; i < 20; i++) this.spawnCrate();
    // Abandoned buildings
    for (let i = 0; i < 6; i++) this.spawnBuilding();

    // Sky
    this.scene.background = new THREE.Color(0x8fb4d8);
    this.scene.fog = new THREE.Fog(0x8fb4d8, 90, 200);
  }

  rand(min, max) { return min + Math.random() * (max - min); }
  randPos(radius = this.size * 0.85) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    return { x: Math.cos(a) * r, z: Math.sin(a) * r };
  }

  spawnTree() {
    const p = this.randPos();
    const h = this.getHeight(p.x, p.z);
    const g = new THREE.Group();
    const trunkH = this.rand(2.5, 4.5);
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, trunkH, 6);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5a3d24, flatShading: true });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    g.add(trunk);
    const crownGeo = new THREE.ConeGeometry(this.rand(1.3, 2.2), this.rand(2, 3.5), 6);
    const crownMat = new THREE.MeshLambertMaterial({ color: 0x2e5c2e, flatShading: true });
    const crown = new THREE.Mesh(crownGeo, crownMat);
    crown.position.y = trunkH + 1;
    crown.castShadow = true;
    g.add(crown);
    g.position.set(p.x, h, p.z);
    this.scene.add(g);
    const col = { mesh: g, radius: 0.8, type: 'tree', hp: 5, maxHp: 5, pos: new THREE.Vector3(p.x, h, p.z), resource: 'wood' };
    this.colliders.push(col);
    this.resources.push(col);
  }

  spawnRock() {
    const p = this.randPos();
    const h = this.getHeight(p.x, p.z);
    const s = this.rand(0.7, 1.6);
    const geo = new THREE.DodecahedronGeometry(s, 0);
    const mat = new THREE.MeshLambertMaterial({ color: 0x6a6a72, flatShading: true });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(p.x, h + s * 0.5, p.z);
    m.rotation.set(Math.random(), Math.random(), Math.random());
    m.castShadow = true; m.receiveShadow = true;
    this.scene.add(m);
    const col = { mesh: m, radius: s, type: 'rock', hp: 4, maxHp: 4, pos: m.position.clone(), resource: 'stone' };
    this.colliders.push(col);
    this.resources.push(col);
  }

  spawnCrate() {
    const p = this.randPos();
    const h = this.getHeight(p.x, p.z);
    const types = ['common', 'military', 'rare', 'weapon'];
    const weights = [0.5, 0.25, 0.15, 0.1];
    let r = Math.random(), tier = 'common';
    for (let i = 0; i < types.length; i++) { if (r < weights[i]) { tier = types[i]; break; } r -= weights[i]; }
    const colorMap = { common: 0x8a6a3a, military: 0x4a5a3a, rare: 0x6a3a7a, weapon: 0x7a3a3a };
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1),
      new THREE.MeshLambertMaterial({ color: colorMap[tier], flatShading: true }));
    box.castShadow = true; box.receiveShadow = true;
    g.add(box);
    // bands
    for (const off of [-0.35, 0.35]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.1, 1.14),
        new THREE.MeshLambertMaterial({ color: 0x2a2a2a }));
      band.position.y = off; g.add(band);
    }
    g.position.set(p.x, h + 0.55, p.z);
    g.rotation.y = Math.random() * Math.PI;
    this.scene.add(g);
    const col = { mesh: g, radius: 0.8, type: 'crate', tier, pos: g.position.clone(), opened: false };
    this.colliders.push(col);
    this.crates.push(col);
  }

  spawnBuilding() {
    const p = this.randPos(this.size * 0.7);
    const h = this.getHeight(p.x, p.z);
    const g = new THREE.Group();
    const w = this.rand(4, 7), d = this.rand(4, 7), bh = this.rand(3, 4.5);
    const mat = new THREE.MeshLambertMaterial({ color: 0x6a6a6a, flatShading: true });
    // walls
    const walls = [
      { s: [w, bh, 0.2], p: [0, bh / 2, -d / 2] },
      { s: [w, bh, 0.2], p: [0, bh / 2, d / 2] },
      { s: [0.2, bh, d], p: [-w / 2, bh / 2, 0] },
      { s: [0.2, bh, d], p: [w / 2, bh / 2, 0] },
    ];
    walls.forEach(wd => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...wd.s), mat);
      m.position.set(...wd.p); m.castShadow = true; m.receiveShadow = true; g.add(m);
    });
    // roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), mat);
    roof.position.y = bh; roof.castShadow = true; g.add(roof);
    g.position.set(p.x, h, p.z);
    this.scene.add(g);
    // simple collider (outer box)
    const col = { mesh: g, radius: Math.max(w, d) * 0.45, type: 'building', pos: g.position.clone(), solid: true };
    this.colliders.push(col);
  }

  // damage a resource node
  hitResource(col, dmg, tool) {
    if (col.type === 'tree') {
      col.hp -= dmg;
      if (col.hp <= 0) { this.removeResource(col); return 'wood'; }
      return null;
    }
    if (col.type === 'rock') {
      col.hp -= dmg;
      if (col.hp <= 0) { this.removeResource(col); return 'stone'; }
      return null;
    }
    return null;
  }

  removeResource(col) {
    if (col.mesh.parent) col.mesh.parent.remove(col.mesh);
    const i = this.colliders.indexOf(col); if (i >= 0) this.colliders.splice(i, 1);
    const j = this.resources.indexOf(col); if (j >= 0) this.resources.splice(j, 1);
  }

  // raycast for hits (obstacles + bots + crates)
  raycast(origin, dir, maxDist, botList) {
    const ray = new THREE.Raycaster(origin, dir, 0, maxDist);
    const all = [this.ground, ...this.colliders.map(c => c.mesh)];
    const hits = ray.intersectObjects(all, true);
    let obstacle = null;
    if (hits.length) {
      for (const h of hits) {
        let obj = h.object;
        while (obj && !this.colliders.find(c => c.mesh === obj)) obj = obj.parent;
        if (obj) { obstacle = { dist: h.distance, point: h.point, collider: this.colliders.find(c => c.mesh === obj) }; break; }
        if (h.object === this.ground) { obstacle = { dist: h.distance, point: h.point, collider: null }; break; }
      }
    }
    // bots
    let botHit = null;
    for (const b of botList) {
      if (b.dead) continue;
      const bRay = new THREE.Raycaster(origin, dir, 0, maxDist);
      const hit = bRay.intersectObject(b.mesh, true)[0];
      if (hit && (!obstacle || hit.distance < obstacle.dist)) {
        botHit = { dist: hit.distance, point: hit.point, bot: b };
      }
    }
    return botHit ? { type: 'bot', ...botHit } : (obstacle ? { type: 'obstacle', ...obstacle } : null);
  }
}