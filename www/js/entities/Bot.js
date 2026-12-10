import * as THREE from 'three';
import { BOT_TYPES, WEAPONS } from '../config.js';

export class Bot {
  constructor(game, type, pos) {
    this.game = game;
    this.type = type;
    this.cfg = BOT_TYPES[type];
    this.pos = pos.clone();
    this.vel = new THREE.Vector3();
    this.hp = this.cfg.hp;
    this.maxHp = this.cfg.hp;
    this.rotY = Math.random() * Math.PI * 2;
    this.state = 'patrol';
    this.target = new THREE.Vector3(pos.x + (Math.random() - 0.5) * 20, 0, pos.z + (Math.random() - 0.5) * 20);
    this.detectT = 0;
    this.fireCd = 0;
    this.losT = 0;
    this.dead = false;
    this.mesh = new THREE.Group();
    this.build();
    this.mesh.position.copy(this.pos);
    this.game.scene.add(this.mesh);
  }

  build() {
    const mat = new THREE.MeshLambertMaterial({ color: this.cfg.color, flatShading: true });
    const dark = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.9, 4, 8), mat);
    body.position.y = 1;
    body.castShadow = true;
    this.mesh.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), dark);
    head.position.y = 1.7; this.mesh.add(head);
    // arms
    this.armR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.7, 0.15), mat);
    this.armR.position.set(0.42, 1.05, 0); this.mesh.add(this.armR);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.7, 0.15), mat);
    armL.position.set(-0.42, 1.05, 0); this.mesh.add(armL);
    // legs
    this.legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.8, 0.18), mat);
    this.legL.position.set(-0.18, 0.4, 0); this.mesh.add(this.legL);
    this.legR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.8, 0.18), mat);
    this.legR.position.set(0.18, 0.4, 0); this.mesh.add(this.legR);
    // weapon (simple)
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.55), dark);
    gun.position.set(0, 1.05, 0.35); this.mesh.add(gun);
    this.animT = 0;
    this.mesh.scale.setScalar(this.type === 'hunter' ? 1.15 : (this.type === 'raider' ? 1.05 : 1));
  }

  update(dt) {
    if (this.dead) return;
    const duck = this.game.duck;
    if (duck.dead) { this.state = 'patrol'; return; }
    const dist = this.pos.distanceTo(duck.pos);
    this.fireCd -= dt;
    this.losT -= dt;

    // LOS check
    const toPlayer = duck.pos.clone().sub(this.pos);
    const dirPlayer = toPlayer.clone().normalize();
    let hasLOS = false;
    if (dist < this.cfg.detect) {
      const hit = this.game.world.raycast(this.pos.clone().setY(this.pos.y + 1.5), dirPlayer, dist + 2, []);
      hasLOS = !hit || hit.type !== 'obstacle';
    }

    // state transitions
    if ((this.state === 'patrol' || this.state === 'idle') && dist < this.cfg.detect && hasLOS) {
      this.state = 'chase';
    } else if (this.state === 'chase' && dist > this.cfg.detect * 1.8) {
      this.state = 'patrol';
      this.target = new THREE.Vector3(this.pos.x + (Math.random() - 0.5) * 25, 0, this.pos.z + (Math.random() - 0.5) * 25);
    }

    let moveVec = new THREE.Vector3();
    let targetRotY = this.rotY;

    if (this.state === 'patrol') {
      const d = this.target.clone().sub(this.pos); d.y = 0;
      if (d.length() < 1.5) {
        this.target = new THREE.Vector3(this.pos.x + (Math.random() - 0.5) * 30, 0, this.pos.z + (Math.random() - 0.5) * 30);
      } else {
        moveVec.copy(d.normalize()).multiplyScalar(this.cfg.speed * 0.5 * dt);
        targetRotY = Math.atan2(d.x, d.z);
      }
    } else if (this.state === 'chase') {
      const d = duck.pos.clone().sub(this.pos); d.y = 0;
      const dd = d.length();
      targetRotY = Math.atan2(d.x, d.z);
      if (dd > this.cfg.range * 0.6) {
        moveVec.copy(d.normalize()).multiplyScalar(this.cfg.speed * dt);
      } else if (dd < this.cfg.range * 0.3) {
        moveVec.copy(d.normalize()).multiplyScalar(-this.cfg.speed * 0.5 * dt);
      }
      // shoot
      if (this.fireCd <= 0 && hasLOS && dd < this.cfg.range) {
        this.fire(dd);
        this.fireCd = this.cfg.rate;
      }
    }

    // apply movement
    this.pos.x += moveVec.x;
    this.pos.z += moveVec.z;
    this.pos.y = this.game.world.getHeight(this.pos.x, this.pos.z);
    // collide with trees/rocks (simple)
    for (const c of this.game.world.colliders) {
      if (c.type === 'crate' || c.type === 'building') continue;
      const dx = this.pos.x - c.pos.x, dz = this.pos.z - c.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < c.radius + 0.5 && d > 0.01) {
        this.pos.x += (dx / d) * (c.radius + 0.5 - d);
        this.pos.z += (dz / d) * (c.radius + 0.5 - d);
      }
    }
    // smooth rotate
    let diff = targetRotY - this.rotY;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.rotY += diff * Math.min(1, dt * 6);
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.rotY;

    // walk animation
    if (moveVec.lengthSq() > 0.0001) {
      this.animT += dt * 10;
      this.legL.rotation.x = Math.sin(this.animT) * 0.6;
      this.legR.rotation.x = -Math.sin(this.animT) * 0.6;
    } else {
      this.legL.rotation.x *= 0.9;
      this.legR.rotation.x *= 0.9;
    }
    if (this.state === 'chase') this.armR.rotation.x = -1.4; // aim

    // die animation
    if (this.hp <= 0) this.die();
  }

  fire(dist) {
    const w = WEAPONS[this.cfg.weapon];
    this.game.audio.shot(this.cfg.weapon);
    // chance to miss based on dist
    const hitChance = Math.max(0.15, 1 - dist / (this.cfg.range * 1.3));
    if (Math.random() < hitChance * 0.8) {
      this.game.duck.takeDamage(this.cfg.dmg);
    } else {
      // miss — spawn impact near player
      const p = this.game.duck.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 1, (Math.random() - 0.5) * 3));
      this.game.spawnImpact(p, 0xdddddd);
    }
    // muzzle flash
    const flashPos = this.pos.clone(); flashPos.y += 1.2;
    this.game.spawnImpact(flashPos, 0xffaa33, false, 0.1);
  }

  takeDamage(dmg, by) {
    if (this.dead) return;
    this.hp -= dmg;
    // aggro
    if (this.state !== 'chase') this.state = 'chase';
    // hit flash
    this.mesh.traverse(o => { if (o.material) { const c = o.material.color?.clone(); if (c) { o.material.color.setHex(0xff5555); setTimeout(() => { o.material.color.copy(c); }, 80); } } });
    if (this.hp <= 0) this.die();
  }

  die() {
    this.dead = true;
    this.state = 'dead';
    // fall over
    let t = 0;
    const fall = () => {
      t += 0.05;
      this.mesh.rotation.x = Math.min(Math.PI / 2, t * 3);
      if (t < 1) requestAnimationFrame(fall);
      else setTimeout(() => {
        if (this.mesh.parent) this.mesh.parent.remove(this.mesh);
        this.spawnLoot();
      }, 1500);
    };
    fall();
    // remove from bots list after delay handled by game (checks dead flag)
  }

  spawnLoot() {
    const table = this.type === 'hunter' ? 'rare' : (this.type === 'raider' ? 'military' : 'common');
    const drops = this.game.rollLoot(table);
    this.game.dropLoot(this.pos.clone(), drops);
  }
}