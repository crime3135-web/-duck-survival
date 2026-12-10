import * as THREE from 'three';
import { heightAt, WATER_Y } from '../world/terrain.js';
import { sfx } from '../core/audio.js';
import { ITEMS } from '../systems/items.js';
const EYE = 1.45, EYE_CROUCH = 0.95, GRAV = 22;
const yellow = new THREE.MeshLambertMaterial({ color: 0xffd23a }), white = new THREE.MeshLambertMaterial({ color: 0xfff6dc }), orange = new THREE.MeshLambertMaterial({ color: 0xff8c1a });
const brown = new THREE.MeshLambertMaterial({ color: 0x6b4423 }), grey = new THREE.MeshLambertMaterial({ color: 0xb8bcc4 }), metalM = new THREE.MeshLambertMaterial({ color: 0xd0d6de });
// Вид от первого лица: крылья, клюв и предмет в «руке» прикреплены к камере.
export class Player {
  constructor(camera, world, inv) {
    this.camera = camera; this.world = world; this.inv = inv;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.pitch = 0;
    this.onGround = true; this.hp = 100; this.eye = EYE; this.bob = 0; this.swing = 0; this.stepT = 0; this.drown = 0; this.dead = false; this.deathReason = '';
    this.respawn = null; this.view = new THREE.Group(); camera.add(this.view); this._buildView(); this.heldId = '__none__';
  }
  _buildView() {
    const v = this.view;
    const wing = side => {
      const g = new THREE.Group();
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), white); m.scale.set(0.5, 0.35, 1.5); g.add(m);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), yellow); tip.scale.set(0.5, 0.35, 1.2); tip.position.set(0, 0, -0.32); g.add(tip);
      g.position.set(side * 0.55, -0.55, -0.7); g.rotation.set(0.1, side * -0.3, side * 0.25); return g;
    };
    this.wingL = wing(-1); this.wingR = wing(1); v.add(this.wingL, this.wingR);
    this.beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 8), orange); this.beak.rotation.x = -Math.PI / 2 - 0.35; this.beak.position.set(0, -0.36, -0.55); v.add(this.beak);
    this.tool = new THREE.Group(); this.tool.position.set(0.5, -0.5, -0.8); v.add(this.tool);
    this.camera.near = 0.05;
  }
  _setTool(id) {
    this.heldId = id; this.tool.clear();
    if (!id) return;
    const t = ITEMS[id]; if (!t) return; 
    const mat = id.endsWith('2') ? metalM : grey;
    if (t.tool === 'axe' || t.tool === 'pick') {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.6, 6), brown); h.rotation.x = 0.4; this.tool.add(h);
      const head = new THREE.Mesh(new THREE.BoxGeometry(t.tool === 'pick' ? 0.4 : 0.22, 0.08, t.tool === 'pick' ? 0.07 : 0.17), mat); head.position.set(0, 0.26, -0.1); this.tool.add(head);
    } else {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), id === 'sleepbag' ? orange : yellow); this.tool.add(b);
    }
  }
  hit() { if (this.swing <= 0) this.swing = 0.32; }
  die(why) { if (this.dead) return; this.dead = true; this.deathReason = why; sfx.hurt(); }
  damage(n, why) { this.hp = Math.max(0, this.hp - n); sfx.hurt(); if (this.hp <= 0) this.die(why); }
  spawnAt(v) { this.pos.copy(v); this.vel.set(0, 0, 0); this.hp = 100; this.dead = false; this.drown = 0; }
  update(dt, inp) {
    if (this.inv.held !== this.heldId) this._setTool(this.inv.held);
    const sens = 0.0042 * (this.sens || 1);
    this.yaw -= inp.dx * sens; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - inp.dy * sens));
    const ground = heightAt(this.pos.x, this.pos.z), inWater = ground < WATER_Y - 0.3;
    const speed = (inp.crouch ? 2.2 : inp.run ? 7.2 : 4.2) * (inWater ? 0.55 : 1);
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const wx = inp.mx * cos + inp.my * sin, wz = -inp.mx * sin + inp.my * cos;
    this.vel.x += (wx * speed - this.vel.x) * Math.min(1, dt * 12); this.vel.z += (wz * speed - this.vel.z) * Math.min(1, dt * 12);
    if (inp.jump && this.onGround && !inp.crouch) { this.vel.y = 7.2; this.onGround = false; sfx.jump(); }
    this.vel.y -= GRAV * dt;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.pos.y += this.vel.y * dt;
    this.world.collide(this.pos, 0.35);
    const g = Math.max(heightAt(this.pos.x, this.pos.z), WATER_Y - 2.2);
    if (this.pos.y <= g) { this.pos.y = g; this.vel.y = 0; this.onGround = true; } else if (this.pos.y > g + 0.15) this.onGround = false;
    const moving = Math.hypot(this.vel.x, this.vel.z), eyeT = inp.crouch ? EYE_CROUCH : EYE; this.eye += (eyeT - this.eye) * Math.min(1, dt * 10);
    // шаги и покачивание
    if (this.onGround && moving > 0.5) {
      this.bob += dt * moving * 1.9; this.stepT -= dt * moving;
      if (this.stepT <= 0) { this.stepT = 3.2; (inWater ? sfx.stepWater : sfx.step)(); }
    } else this.bob *= 0.9;
    // тонет в глубокой воде
    if (this.pos.y < WATER_Y - 1.4) { this.drown += dt; if (this.drown > 1) { this.drown = 0; this.damage(8, 'Утка слишком долго плавала в глубокой воде.'); } } else this.drown = 0;
    if (this.pos.y < -2.3 || Math.hypot(this.pos.x, this.pos.z) > 205) this.damage(100, 'Утку унесло в открытое море.');
    // камера
    const bobY = Math.sin(this.bob * 2) * 0.04 * Math.min(1, moving / 3), bobX = Math.cos(this.bob) * 0.025 * Math.min(1, moving / 3);
    this.camera.position.set(this.pos.x, this.pos.y + this.eye + bobY, this.pos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    // анимации крыльев: ходьба, бег, удар
    const run = inp.run ? 1.4 : 1, w = Math.sin(this.bob * run) * 0.08 * Math.min(1, moving / 3);
    this.wingL.position.y = -0.55 + w - (this.onGround ? 0 : 0.08); this.wingR.position.y = -0.55 - w - (this.onGround ? 0 : 0.08);
    this.wingL.rotation.z = -0.25 - (this.onGround ? 0 : 0.5); this.wingR.rotation.z = 0.25 + (this.onGround ? 0 : 0.5); this.view.position.x = bobX;
    if (this.swing > 0) { this.swing -= dt; const k = 1 - Math.max(0, this.swing) / 0.32, a = Math.sin(k * Math.PI); this.tool.rotation.x = -a * 1.0; this.tool.position.z = -0.8 - a * 0.25; this.wingR.rotation.x = 0.1 - a * 0.9; }
    else { this.tool.rotation.x = 0; this.tool.position.z = -0.8; this.wingR.rotation.x = 0.1; }
  }
}
