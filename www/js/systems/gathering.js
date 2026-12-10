import * as THREE from 'three';
import { ITEMS } from './items.js';
import { sfx } from '../core/audio.js';
import { makePickup, makeSleepBag } from '../entities/props.js';
import { heightAt } from '../world/terrain.js';
const REACH = 4.4, COOLDOWN = 0.55, COLORS = { common: 0xcfcfcf, rare: 0x3a9bff, epic: 0xb04aff };
const OFF = { tree: 1.6, rock: 0.5, ore: 0.5, crate: 0.4 };
// Добыча, открытие ящиков, предметы на земле, использование предметов.
export class Gathering {
  constructor(world, player, inv, say) {
    this.world = world; this.player = player; this.inv = inv; this.say = say;
    this.cool = 0; this.pickups = []; this.bag = null; this.target = null; this.fwd = new THREE.Vector3(); this.tp = new THREE.Vector3();
  }
  findTarget() {
    const cam = this.player.camera; cam.getWorldDirection(this.fwd); let best = null, bd = 0;
    for (const n of this.world.nodes) {
      if (n.state === 'gone' || n.state === 'falling' || (n.type === 'crate' && n.state === 'open')) continue;
      this.tp.set(n.x, n.h + OFF[n.type], n.z).sub(cam.position); const d = this.tp.length(); if (d > REACH + (n.type === 'tree' ? 0.8 : 0)) continue;
      const dot = this.tp.divideScalar(d).dot(this.fwd), need = d < 1.8 ? 0.55 : 0.9;
      if (dot > need && dot > bd) { best = n; bd = dot; }
    }
    this.target = best; return best;
  }
  label() {
    const n = this.target; if (!n) return '';
    if (n.type === 'crate') return (n.rarity === 'epic' ? '💜 Эпический' : n.rarity === 'rare' ? '💙 Редкий' : '📦') + ' ящик — [Взять ✋]';
    return { tree: '🌲 Дерево', rock: '🪨 Камень', ore: '🔩 Металлическая руда' }[n.type];
  }
  toolInfo() { const id = this.inv.held; return id && ITEMS[id].tool ? ITEMS[id] : null; }
  act() {
    const n = this.target; this.player.hit(); this.cool = COOLDOWN;
    const t = this.toolInfo();
    if (!n) { sfx.hitHand(); return; }
    if (n.type === 'crate') { this.openCrate(n); return; }
    if (n.type === 'tree') {
      const p = t && t.tool === 'axe' ? t.power : 1; n.hp -= p; sfx.chop(); this.give('wood', p);
      n.obj.rotation.z = (Math.random() - 0.5) * 0.05;
      if (n.hp <= 0) {
        n.state = 'falling'; n.fall = 0; sfx.treeFall(); this.give('wood', 8);
        const cam = this.player.camera, dx = n.x - cam.position.x, dz = n.z - cam.position.z; n.fallDir = Math.atan2(dz, dx); this.say('🌲 Дерево упало! +дерево');
      }
    } else { // rock / ore
      const p = t && t.tool === 'pick' ? t.power : 0; n.shake = 0.2;
      if (n.type === 'ore' && p < 3) { sfx.hitHand(); this.say('Нужна кирка'); return; }
      const hit = Math.max(p, 1); n.hp -= hit; sfx.mine();
      if (n.type === 'ore') this.give('metal', hit); else this.give('stone', hit);
      if (n.hp <= 0) { n.state = 'gone'; this.world.scene.remove(n.obj); this.say('Порода выработана'); }
    }
  }
  give(id, n) { const left = this.inv.add(id, n); if (left > 0) { this.drop(id, left); this.say('Рюкзак полон!'); } }
  openCrate(n) {
    if (n.state !== 'closed') return; n.state = 'opening'; sfx.open();
    for (const [id, c] of n.loot) this.give(id, c);
    this.say('📦 ' + n.loot.map(([id, c]) => ITEMS[id].icon + c).join(' '));
  }
  drop(id, n, dist = 1.8) {
    const cam = this.player.camera, d = new THREE.Vector3(); cam.getWorldDirection(d);
    const x = cam.position.x + d.x * dist, z = cam.position.z + d.z * dist, o = makePickup(COLORS[ITEMS[id].rarity]);
    o.position.set(x, heightAt(x, z), z); this.world.scene.add(o); this.pickups.push({ id, n, obj: o, x, z, t: 0, delay: 1.5 });
  }
  use() { // кнопка «взять/использовать»
    const n = this.target;
    if (n && n.type === 'crate') { this.openCrate(n); return; }
    const id = this.inv.held; if (!id) { this.say('В слоте пусто'); return; }
    const it = ITEMS[id];
    if (it.heal) { if (this.player.hp >= 100) { this.say('Здоровье полное'); return; } this.player.hp = Math.min(100, this.player.hp + it.heal); this.inv.takeFromSlot(this.inv.sel, 1); sfx.pickup(); this.say('+' + it.heal + ' HP'); }
    else if (it.place === 'sleepbag') {
      if (this.bag) this.world.scene.remove(this.bag);
      const p = this.player.pos; this.bag = makeSleepBag(); this.bag.position.set(p.x, p.y, p.z); this.bag.rotation.y = this.player.yaw; this.world.scene.add(this.bag);
      this.player.respawn = p.clone(); this.inv.takeFromSlot(this.inv.sel, 1); sfx.craft(); this.say('🛏️ Точка возрождения установлена');
    } else if (it.tool) this.say('Используйте кнопку ✊ у цели');
  }
  update(dt, inp) {
    this.cool -= dt; this.findTarget();
    if (inp.act && this.cool <= 0) this.act();
    if (inp.use) this.use();
    const p = this.player.pos;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i]; k.t += dt; k.obj.children[0].position.y = 0.35 + Math.sin(k.t * 3) * 0.08; k.obj.rotation.y += dt * 2;
      if (k.t > k.delay && Math.hypot(k.x - p.x, k.z - p.z) < 1.6) {
        const left = this.inv.add(k.id, k.n); sfx.pickup();
        if (left > 0) { k.n = left; k.t = 0; } else { this.world.scene.remove(k.obj); this.pickups.splice(i, 1); }
      }
    }
  }
}
