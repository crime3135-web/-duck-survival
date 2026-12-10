import * as THREE from 'three';
import { CFG, WEAPONS } from '../config.js';
import { WeaponView } from './Weapon.js';

export class Duck {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.pos = new THREE.Vector3(0, 0, 0);
    this.vel = new THREE.Vector3();
    this.rotY = 0;
    this.hp = 100;
    this.maxHp = 100;
    this.onGround = true;
    this.crouch = false;
    this.aiming = false;
    this.running = false;
    this.weapon = 'pistol';
    this.mag = WEAPONS.pistol.mag;
    this.reloading = false;
    this.reloadT = 0;
    this.fireCd = 0;
    this.animT = 0;
    this.damageCd = 0;
    this.dead = false;
    this.stepCd = 0;
    this.build();
    this.setupWeapon('pistol');
    // spawn at random pos
    const p = this.game.world.randPos(CFG.worldSize * 0.4);
    this.pos.set(p.x, this.game.world.getHeight(p.x, p.z), p.z);
    this.mesh.position.copy(this.pos);
  }

  build() {
    this.mesh = new THREE.Group();
    const yellow = new THREE.MeshLambertMaterial({ color: 0xf2c94c, flatShading: true });
    const orange = new THREE.MeshLambertMaterial({ color: 0xf2994a, flatShading: true });
    const white = new THREE.MeshLambertMaterial({ color: 0xfafafa });
    const black = new THREE.MeshLambertMaterial({ color: 0x111111 });

    // body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), yellow);
    body.scale.set(1, 0.85, 1.15); body.position.y = 0.9; body.castShadow = true;
    this.mesh.add(body); this.body = body;

    // neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.45, 8), yellow);
    neck.position.set(0, 1.45, 0.25); neck.castShadow = true; this.mesh.add(neck);

    // head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), yellow);
    head.position.set(0, 1.85, 0.3); head.castShadow = true;
    this.mesh.add(head); this.head = head;

    // beak
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.28), orange);
    beak.position.set(0, 1.78, 0.6); this.mesh.add(beak);

    // eyes
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), black);
      eye.position.set(s * 0.14, 1.95, 0.48); this.mesh.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), white);
      pupil.position.set(s * 0.14, 1.95, 0.53); this.mesh.add(pupil);
    }

    // wings (arms)
    this.wings = [];
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), yellow);
      wing.scale.set(0.5, 0.9, 1.1);
      wing.position.set(s * 0.5, 0.95, 0.05);
      wing.castShadow = true;
      this.mesh.add(wing);
      this.wings.push({ mesh: wing, side: s });
    }

    // legs
    this.legs = [];
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 6), orange);
      leg.position.set(s * 0.18, 0.28, 0);
      leg.castShadow = true;
      this.mesh.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.3), orange);
      foot.position.set(s * 0.18, 0.06, 0.08);
      this.mesh.add(foot);
      this.legs.push({ mesh: leg, foot, side: s, baseY: 0.28 });
    }

    // tail
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.35, 6), yellow);
    tail.rotation.x = -Math.PI / 2.4;
    tail.position.set(0, 1.05, -0.55); this.mesh.add(tail);

    this.scene.add(this.mesh);
    this.mesh.position.copy(this.pos);
  }

  setupWeapon(id) {
    if (this.weaponView) { this.wings[1].mesh.remove(this.weaponView.mesh); }
    this.weapon = id;
    this.weaponView = new WeaponView(id);
    this.weaponView.mesh.position.set(0, 0.05, 0.35);
    this.weaponView.mesh.rotation.set(0, 0, 0);
    this.wings[1].mesh.add(this.weaponView.mesh);
    this.mag = Math.min(this.mag, WEAPONS[id].mag);
    if (this.mag <= 0) this.mag = WEAPONS[id].mag;
  }

  update(dt) {
    if (this.dead) return;
    const input = this.game.input;
    const world = this.game.world;
    this.damageCd = Math.max(0, this.damageCd - dt);

    // rotation with touch drag on screen / mouse
    if (this.game.pointerDelta) {
      this.rotY -= this.game.pointerDelta.x * 0.004;
    }

    // movement
    const mv = input.getMoveVector();
    this.running = input.isDown('ShiftLeft') || input.isDown('ShiftRight') || input.buttons.run;
    this.crouch = input.isDown('ControlLeft') || input.isDown('KeyC') || input.buttons.crouch;
    this.aiming = input.isDown('MouseRight') || input.buttons.aim;

    let speed = this.crouch ? CFG.crouchSpeed : (this.running ? CFG.runSpeed : CFG.walkSpeed);
    if (this.aiming) speed *= 0.55;

    const forward = new THREE.Vector3(Math.sin(this.rotY), 0, Math.cos(this.rotY));
    const right = new THREE.Vector3(Math.cos(this.rotY), 0, -Math.sin(this.rotY));
    const wish = new THREE.Vector3();
    wish.addScaledVector(forward, -mv.y);
    wish.addScaledVector(right, mv.x);
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed);

    // apply gravity
    this.vel.x = wish.x;
    this.vel.z = wish.z;
    this.vel.y -= CFG.gravity * dt;

    if (input.isDown('Space') || input.buttons.jump) {
      if (this.onGround) {
        this.vel.y = CFG.jumpForce;
        this.onGround = false;
        this.game.audio.footstep();
        input.buttons.jump = false;
      }
    }

    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    this.pos.y += this.vel.y * dt;

    // ground collide
    const groundY = world.getHeight(this.pos.x, this.pos.z);
    const targetY = this.crouch ? groundY + 0.6 : groundY + 0.9;
    if (this.pos.y <= groundY + 0.01) {
      this.pos.y = groundY;
      this.vel.y = 0;
      this.onGround = true;
    }

    // collision with colliders
    for (const c of world.colliders) {
      if (c.type === 'building') {
        const dx = this.pos.x - c.pos.x, dz = this.pos.z - c.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < c.radius + 0.4 && dist > 0.01) {
          const push = (c.radius + 0.4 - dist);
          this.pos.x += (dx / dist) * push;
          this.pos.z += (dz / dist) * push;
        }
      } else {
        const dx = this.pos.x - c.pos.x, dz = this.pos.z - c.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < c.radius + 0.45 && d > 0.01) {
          this.pos.x += (dx / d) * (c.radius + 0.45 - d);
          this.pos.z += (dz / d) * (c.radius + 0.45 - d);
        }
      }
    }

    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.rotY;

    // crouch visual
    this.mesh.scale.y = this.crouch ? 0.7 : 1;

    // run/jump animation
    const moving = (Math.abs(mv.x) + Math.abs(mv.y)) > 0.1;
    this.animT += dt * (moving ? (this.running ? 14 : 8) : 2);
    const swing = moving && this.onGround ? Math.sin(this.animT) * 0.5 : 0;
    const swingAmt = this.running ? 0.7 : 0.35;
    this.legs.forEach(l => {
      l.mesh.rotation.x = swing * swingAmt * (l.side > 0 ? 1 : -1);
      l.foot.position.z = 0.08 + (swing * swingAmt * (l.side > 0 ? 1 : -1)) * 0.15;
    });
    // body bob
    if (moving && this.onGround) {
      this.body.position.y = 0.9 + Math.abs(Math.sin(this.animT * 2)) * 0.05;
    }
    // wings swing
    this.wings.forEach((w, i) => {
      if (i === 1) return; // right wing holds weapon
      w.mesh.rotation.x = -swing * 0.6;
    });
    // weapon update
    this.weaponView.update(dt);

    // footsteps
    if (moving && this.onGround) {
      this.stepCd -= dt;
      if (this.stepCd <= 0) {
        this.game.audio.footstep();
        this.stepCd = this.running ? 0.28 : 0.45;
      }
    }

    // shooting
    this.fireCd -= dt;
    const fireDown = input.isDown('Mouse0') || input.mouseDown || input.buttons.fire;
    if (fireDown && this.fireCd <= 0 && !this.reloading && this.mag > 0) {
      if (WEAPONS[this.weapon].auto || !this._lastFireDown) {
        this.shoot();
        this.fireCd = WEAPONS[this.weapon].rate;
      }
    }
    this._lastFireDown = fireDown;

    // reload
    if ((input.isDown('KeyR') || input.consume('reload')) && !this.reloading && this.mag < WEAPONS[this.weapon].mag) {
      this.startReload();
    }
    if (this.reloading) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) this.finishReload();
    }

    // interact
    if (input.consume('interact') || input.isDown('KeyE')) {
      this.tryInteract();
    }
  }

  tryInteract() {
    const world = this.game.world;
    const origin = this.pos.clone(); origin.y += 1.2;
    const forward = new THREE.Vector3(Math.sin(this.rotY), 0, Math.cos(this.rotY));
    // find nearest resource within 2.5m
    let target = null, bestDist = 3;
    for (const c of [...world.resources, ...world.crates]) {
      const d = c.pos.distanceTo(this.pos);
      if (d < bestDist) { bestDist = d; target = c; }
    }
    if (!target) return;
    if (target.type === 'crate') {
      if (target.opened) return;
      this.game.openCrate(target);
    } else if (target.type === 'tree' || target.type === 'rock') {
      // mine (auto picks correct tool)
      const drop = world.hitResource(target, 1, target.type);
      if (target.type === 'tree') this.game.audio.chop(); else this.game.audio.mine();
      // particles
      this.game.spawnHitParticles(target.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xa08040);
      if (drop) this.game.inventory.addItem(drop, Math.ceil(Math.random() * 3) + 1);
      this.game.hud.refresh();
    }
  }

  startReload() {
    if (this.reloading) return;
    if (this.game.inventory.getAmmoFor(this.weapon) <= 0) return;
    this.reloading = true;
    this.reloadT = WEAPONS[this.weapon].reload;
    this.game.audio.reload();
    // anim: wing up
    this.wings[1].mesh.rotation.x = -0.6;
  }

  finishReload() {
    const w = WEAPONS[this.weapon];
    const need = w.mag - this.mag;
    const have = this.game.inventory.getAmmoFor(this.weapon);
    const take = Math.min(need, have);
    if (take > 0) {
      this.game.inventory.takeAmmo(w.ammo, take);
      this.mag += take;
    }
    this.reloading = false;
    this.wings[1].mesh.rotation.x = 0;
    this.game.hud.refresh();
  }

  shoot() {
    const w = WEAPONS[this.weapon];
    this.mag--;
    this.game.audio.shot(this.weapon);
    this.weaponView.fireVisual();
    this.game.hud.refresh();

    const cam = this.game.camera;
    const origin = this.pos.clone(); origin.y += this.crouch ? 1.1 : 1.4;
    const forward = new THREE.Vector3();
    cam.getWorldDirection(forward);
    // aim from camera so crosshair is accurate
    origin.copy(cam.position);

    const pellets = w.pellets || 1;
    for (let i = 0; i < pellets; i++) {
      const dir = forward.clone();
      dir.x += (Math.random() - 0.5) * w.spread * (this.aiming ? 0.4 : 1);
      dir.y += (Math.random() - 0.5) * w.spread * (this.aiming ? 0.4 : 1);
      dir.z += (Math.random() - 0.5) * w.spread * (this.aiming ? 0.4 : 1);
      dir.normalize();
      const hit = this.game.world.raycast(origin, dir, w.range, this.game.bots);
      if (hit) {
        this.game.spawnHitParticles(hit.point, hit.type === 'bot' ? 0xff4444 : 0xcccccc);
        if (hit.type === 'bot') {
          hit.bot.takeDamage(w.dmg, this);
          this.game.audio.hit();
        }
        this.game.spawnImpact(hit.point, hit.type === 'bot' ? 0xff4444 : 0xdddddd);
      } else {
        // no hit within range
        const farPoint = origin.clone().add(dir.multiplyScalar(w.range));
        this.game.spawnImpact(farPoint, 0xaaaaaa, true);
      }
    }
  }

  takeDamage(dmg) {
    if (this.dead || this.damageCd > 0) return;
    this.hp -= dmg;
    this.damageCd = 0.1;
    this.game.audio.hurt();
    this.game.hud.flashDamage();
    this.game.hud.refresh();
    // brief stagger
    this.mesh.rotation.z = 0.15;
    setTimeout(() => { this.mesh.rotation.z = 0; }, 80);
    if (this.hp <= 0) { this.hp = 0; this.die(); }
  }

  die() {
    this.dead = true;
    this.mesh.rotation.x = Math.PI / 2;
    this.game.onPlayerDeath();
  }

  heal(amt) {
    this.hp = Math.min(this.maxHp, this.hp + amt);
    this.game.hud.refresh();
  }
}