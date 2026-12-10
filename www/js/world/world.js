import * as THREE from 'three';
import { buildTerrain, heightAt, ISLAND_R, WATER_Y } from './terrain.js';
import { Sky } from './sky.js';
import { makeTree, makeRock, makeCrate, makeRuin } from '../entities/props.js';
import { rollLoot } from '../systems/items.js';
// Мир: рельеф, вода, деревья, камни, постройки, ящики. Все объекты добычи лежат в this.nodes.
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export class World {
  constructor(scene, quality) {
    this.scene = scene; this.q = quality; this.nodes = []; this.colliders = []; // {x,z,r}
    scene.add(buildTerrain(quality.terrainSeg));
    const wg = new THREE.PlaneGeometry(ISLAND_R * 8, ISLAND_R * 8); wg.rotateX(-Math.PI / 2);
    this.water = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ color: 0x2a86b8, transparent: true, opacity: 0.82 })); this.water.position.y = WATER_Y - 0.1; scene.add(this.water);
    this.sky = new Sky(scene, quality);
    this._populate();
  }
  _populate() {
    const rand = rng(1337);
    const place = (n, minH, maxH, fn) => {
      let tries = 0, placed = 0;
      while (placed < n && tries++ < n * 30) {
        const a = rand() * 6.283, r = Math.sqrt(rand()) * (ISLAND_R - 10), x = Math.cos(a) * r, z = Math.sin(a) * r, h = heightAt(x, z);
        if (h < minH || h > maxH) continue; fn(x, z, h); placed++;
      }
    };
    place(this.q.trees, 1.8, 15, (x, z, h) => {
      const s = 0.8 + rand() * 0.8, t = makeTree(s); t.position.set(x, h - 0.1, z); t.rotation.y = rand() * 6;
      this.scene.add(t); this.nodes.push({ type: 'tree', obj: t, hp: 10, x, z, h, state: 'alive', fall: 0, fallDir: rand() * 6.28, s }); this.colliders.push({ x, z, r: 0.5 * s, node: this.nodes[this.nodes.length - 1] });
    });
    place(this.q.rocks, 1.5, 26, (x, z, h) => {
      const ore = rand() < 0.3, s = 0.9 + rand() * 0.9, o = makeRock(ore, s); o.position.set(x, h - 0.1, z); this.scene.add(o);
      const node = { type: ore ? 'ore' : 'rock', obj: o, hp: ore ? 12 : 8, x, z, h, state: 'alive' }; this.nodes.push(node); this.colliders.push({ x, z, r: 1.1 * s, node });
    });
    // заброшенные здания и ящики
    const spots = [[-95, 40], [100, 55], [20, -110], [-30, 105], [110, -20], [-110, -30]];
    for (const [sx, sz] of spots) {
      const h = heightAt(sx, sz); if (h < 1.2) continue;
      const ruin = makeRuin(); ruin.position.set(sx, h - 0.2, sz); ruin.rotation.y = rand() * 6.28; this.scene.add(ruin);
      for (let i = 0; i < 2; i++) this.addCrate(sx + (rand() - 0.5) * 5, sz + (rand() - 0.5) * 5, i === 0 ? (rand() < 0.4 ? 'rare' : 'common') : 'common');
    }
    place(Math.round(this.q.trees / 8), 2, 20, (x, z) => this.addCrate(x, z, rand() < 0.15 ? 'epic' : rand() < 0.3 ? 'rare' : 'common'));
  }
  addCrate(x, z, rarity) {
    const h = heightAt(x, z); if (h < 0.8) return;
    const c = makeCrate(rarity); c.position.set(x, h, z); c.rotation.y = Math.random() * 6; this.scene.add(c);
    this.nodes.push({ type: 'crate', obj: c, x, z, h, state: 'closed', open: 0, rarity, loot: rollLoot(rarity === 'epic' ? 6 : rarity === 'rare' ? 4 : 3), hp: 1 });
  }
  /** Столкновение круга игрока с деревьями/камнями */
  collide(pos, radius) {
    for (const c of this.colliders) {
      if (c.node.state !== 'alive') continue;
      const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), m = c.r + radius;
      if (d < m && d > 0.0001) { pos.x = c.x + dx / d * m; pos.z = c.z + dz / d * m; }
    }
  }
  update(dt, playerPos) {
    this.sky.update(dt, playerPos);
    this.water.position.x = playerPos.x; this.water.position.z = playerPos.z;
    for (const n of this.nodes) {
      if (n.type === 'tree' && n.state === 'falling') {
        n.fall += dt; const k = Math.min(1, n.fall / 1.3), e = k * k; // ускоряется как падение
        n.obj.quaternion.setFromAxisAngle(new THREE.Vector3(Math.sin(n.fallDir), 0, -Math.cos(n.fallDir)), e * 1.5);
        if (n.fall > 3.2) { this.scene.remove(n.obj); n.state = 'gone'; } else if (n.fall > 2.2) n.obj.position.y -= dt * 1.2;
      } else if (n.type === 'crate' && n.state === 'opening') {
        n.open = Math.min(1, n.open + dt * 2.5); n.obj.userData.lid.rotation.x = -n.open * 1.8; if (n.open >= 1) n.state = 'open';
      } else if ((n.type === 'rock' || n.type === 'ore') && n.shake > 0) { n.shake -= dt; n.obj.rotation.z = Math.sin(n.shake * 50) * 0.03; if (n.shake <= 0) n.obj.rotation.z = 0; }
    }
  }
}
