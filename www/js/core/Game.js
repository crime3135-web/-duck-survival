import * as THREE from 'three';
import { CFG, WEAPONS, LOOT_TABLES } from '../config.js';
import { Input } from './Input.js';
import { AudioSys } from './Audio.js';
import { World } from '../world/World.js';
import { Duck } from '../entities/Duck.js';
import { Bot } from '../entities/Bot.js';
import { Inventory } from '../systems/Inventory.js';
import { HUD } from '../ui/HUD.js';
import { MobileControls } from '../ui/MobileControls.js';
import { Menus } from '../ui/Menus.js';

export class Game {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 500);
    this.camera.position.set(0, 4, 0);
    // Keep the camera in the scene graph so camera-attached first-person objects render reliably.
    this.scene.add(this.camera);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.setClearColor(0x8fb4d8, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('app').appendChild(this.renderer.domElement);

    // Lighting
    const sun = new THREE.DirectionalLight(0xfff5e0, 1.1);
    sun.position.set(40, 60, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -60; sun.shadow.camera.right = 60;
    sun.shadow.camera.top = 60; sun.shadow.camera.bottom = -60;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 150;
    this.scene.add(sun);
    this.scene.add(new THREE.HemisphereLight(0xdcecff, 0x526b45, 1.15));
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.35));

    this.clock = new THREE.Clock();
    this.input = new Input();
    this.audio = new AudioSys();
    this.inventory = new Inventory();
    this.bots = [];
    this.particles = [];
    this.paused = true;
    this.pointerDelta = null;
    this.dragging = false;
    this.lastPointer = null;

    this.setupPointer();
    this.world = new World(this);
    this.scene.background = new THREE.Color(0x8fb4d8);
    this.scene.fog = new THREE.Fog(0x8fb4d8, 90, 200);
    this.duck = new Duck(this);
    this.createFirstPersonView();
    this.hud = new HUD(this);
    this.mobile = new MobileControls(this);
    this.menus = new Menus(this);

    // Initialize the first-person camera immediately instead of waiting for the first unpaused frame.
    this.updateCamera(0);
    this.spawnBots();
    this.setupGlobalEvents();
    this.menus.showStart();

    this.onResize();
    this.loop();
  }

  setupPointer() {
    const canvas = this.renderer.domElement;
    const onDown = (e) => {
      if (e.button === 2) { this.input.buttons.aim = true; return; }
      this.dragging = true;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      if (e.button === 0) this.input.mouseDown = true;
    };
    const onUp = (e) => {
      if (e.button === 2) { this.input.buttons.aim = false; return; }
      this.dragging = false;
      this.input.mouseDown = false;
      this.lastPointer = null;
    };
    const onMove = (e) => {
      if (this.dragging && this.lastPointer && this.duck) {
        this.pointerDelta = { x: e.clientX - this.lastPointer.x, y: e.clientY - this.lastPointer.y };
        this.lastPointer = { x: e.clientX, y: e.clientY };
        // vertical look: adjust pitch offset
        this.cameraPitch = (this.cameraPitch || 0) - this.pointerDelta.y * 0.004;
        this.cameraPitch = Math.max(-1.2, Math.min(1.2, this.cameraPitch));
      }
    };
    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('mousemove', onMove);
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    // touch look (right half of screen)
    let touchId = null, touchLast = null;
    canvas.addEventListener('touchstart', e => {
      for (const t of e.changedTouches) {
        if (t.clientX > innerWidth * 0.35) { touchId = t.identifier; touchLast = { x: t.clientX, y: t.clientY }; break; }
      }
    });
    canvas.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === touchId && touchLast && this.duck) {
          const dx = t.clientX - touchLast.x;
          const dy = t.clientY - touchLast.y;
          this.duck.rotY -= dx * 0.006;
          this.cameraPitch = (this.cameraPitch || 0) - dy * 0.006;
          this.cameraPitch = Math.max(-1.2, Math.min(1.2, this.cameraPitch));
          touchLast = { x: t.clientX, y: t.clientY };
        }
      }
    }, { passive: true });
    canvas.addEventListener('touchend', e => {
      for (const t of e.changedTouches) if (t.identifier === touchId) { touchId = null; touchLast = null; }
    });
  }

  setupGlobalEvents() {
    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('keydown', e => {
      if (e.code === 'Escape' && !this.duck.dead) {
        this.paused = !this.paused;
        if (this.paused) this.menus.showPause(); else if (this.menus.pauseEl) { this.menus.pauseEl.remove(); this.menus.pauseEl = null; }
      }
      if (e.code === 'Tab') { e.preventDefault(); this.menus.openInventory(); }
    });
    // mobile inventory button
    setInterval(() => { if (this.input.consume('inv')) this.menus.openInventory(); }, 50);
  }

  onResize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
  }

  spawnBots() {
    const types = ['scav', 'scav', 'raider', 'raider', 'hunter'];
    for (let i = 0; i < 12; i++) {
      const t = types[Math.floor(Math.random() * types.length)];
      const p = this.world.randPos(CFG.worldSize * 0.8);
      p.y = this.world.getHeight(p.x, p.z);
      // don't spawn near player spawn
      if (p.distanceTo(this.duck.pos) < 25) { i--; continue; }
      this.bots.push(new Bot(this, t, new THREE.Vector3(p.x, p.y, p.z)));
    }
  }

  rollLoot(table) {
    const tbl = LOOT_TABLES[table] || LOOT_TABLES.common;
    const drops = [];
    const rolls = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < rolls; i++) {
      const totalW = tbl.reduce((s, e) => s + e.w, 0);
      let r = Math.random() * totalW;
      let pick = tbl[0];
      for (const e of tbl) { if (r < e.w) { pick = e; break; } r -= e.w; }
      const qty = pick.min + Math.floor(Math.random() * (pick.max - pick.min + 1));
      drops.push({ item: pick.item, qty });
    }
    return drops;
  }

  openCrate(crate) {
    if (crate.opened) return;
    crate.opened = true;
    this.audio.crate();
    // visual — tint box darker
    crate.mesh.traverse(o => { if (o.material) o.material.color.multiplyScalar(0.6); });
    const drops = this.rollLoot(crate.tier);
    for (const d of drops) this.inventory.addItem(d.item, d.qty);
    this.menus.openCrate(crate, drops);
    this.hud.refresh();
  }

  dropLoot(pos, drops) {
    // create pickup meshes on ground
    for (const d of drops) {
      const color = d.item.startsWith('weapon') ? 0xff8a3d : (d.item.startsWith('ammo') ? 0xffe27a : 0x6ac4ff);
      const geo = new THREE.BoxGeometry(0.35, 0.35, 0.35);
      const mat = new THREE.MeshBasicMaterial({ color });
      const m = new THREE.Mesh(geo, mat);
      const p = pos.clone();
      p.x += (Math.random() - 0.5) * 0.8;
      p.z += (Math.random() - 0.5) * 0.8;
      p.y = this.world.getHeight(p.x, p.z) + 0.3;
      m.position.copy(p);
      this.scene.add(m);
      const pickup = { mesh: m, item: d.item, qty: d.qty, pos: p };
      this.particles.push({ type: 'pickup', data: pickup });
    }
  }

  spawnHitParticles(pos, color) { this.spawnImpact(pos, color, false, 0.2); }

  spawnImpact(pos, color, far = false, sizeScale = 1) {
    if (far) return; // optimization
    const geo = new THREE.SphereGeometry(0.06 * sizeScale, 4, 4);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(pos);
    this.scene.add(m);
    this.particles.push({ type: 'impact', mesh: m, life: 0.35, vel: new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 3, (Math.random() - 0.5) * 2) });
  }

  onPlayerDeath() {
    this.paused = true;
    setTimeout(() => this.menus.showDeath(), 900);
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (p.type === 'impact') {
        p.life -= dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.vel.y -= 10 * dt;
        p.mesh.material.opacity = Math.max(0, p.life / 0.35);
        if (p.life <= 0) { this.scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); this.particles.splice(i, 1); }
      } else if (p.type === 'pickup') {
        const pk = p.data;
        // bob
        pk.mesh.position.y = this.world.getHeight(pk.pos.x, pk.pos.z) + 0.3 + Math.sin(performance.now() * 0.003) * 0.1;
        pk.mesh.rotation.y += dt * 2;
        // auto-pickup if close
        const d = pk.mesh.position.distanceTo(this.duck.pos);
        if (d < 1.4 && !this.duck.dead) {
          this.inventory.addItem(pk.item, pk.qty);
          this.audio.pickup();
          this.hud.refresh();
          this.scene.remove(pk.mesh);
          this.particles.splice(i, 1);
        }
      }
    }
  }

  updateInteractionPrompt() {
    const world = this.world;
    let near = null, best = 3;
    for (const c of [...world.resources, ...world.crates]) {
      if (c.opened) continue;
      const d = c.pos.distanceTo(this.duck.pos);
      if (d < best) { best = d; near = c; }
    }
    if (near) {
      const label = near.type === 'crate' ? 'Open Crate' : (near.type === 'tree' ? 'Chop Tree' : 'Mine Rock');
      this.hud.showPrompt(`<kbd>E</kbd>${label}`);
    } else this.hud.showPrompt(null);
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    const dt = Math.min(0.05, this.clock.getDelta());
    if (!this.paused) {
      this.duck.update(dt);
      for (const b of this.bots) b.update(dt);
      // remove dead bots from list after fall
      this.bots = this.bots.filter(b => !(b.dead && !b.mesh.parent));
      this.updateParticles(dt);
      // update camera
      this.updateCamera(dt);
      // interaction prompt
      this.updateInteractionPrompt();
    }
    this.renderer.render(this.scene, this.camera);
    // reset pointer delta
    this.pointerDelta = null;
  }

  createFirstPersonView() {
    // Simple first-person duck wing and tool silhouette attached to the camera.
    this.duck.mesh.visible = false;
    const view = new THREE.Group();
    const yellow = new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.8 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xf2994a, roughness: 0.65 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x303844, metalness: 0.35, roughness: 0.55 });

    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), yellow);
    wing.scale.set(0.8, 0.75, 1.35);
    wing.position.set(0.28, -0.24, -0.48);
    view.add(wing);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.22, 8), orange);
    cuff.rotation.z = Math.PI / 2;
    cuff.position.set(0.25, -0.28, -0.65);
    view.add(cuff);

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.32), dark);
    receiver.position.set(0.34, -0.18, -0.78);
    view.add(receiver);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), dark);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.34, -0.16, -1.04);
    view.add(barrel);

    view.traverse(o => {
      if (o.isMesh) {
        o.frustumCulled = false;
        o.renderOrder = 5;
      }
    });
    this.camera.add(view);
    this.firstPersonView = view;
  }

  updateCamera(dt) {
    if (!this.duck) return;
    const d = this.duck;
    const pitch = Math.max(-1.15, Math.min(1.15, this.cameraPitch || 0));
    const moving = Math.abs(d.vel.x) + Math.abs(d.vel.z) > 0.2 && d.onGround;
    const bob = moving ? Math.sin(performance.now() * 0.012) * 0.025 : 0;

    const groundY = this.world.getHeight(d.pos.x, d.pos.z);
    const eyeY = Math.max(d.pos.y + 1.48 + bob, groundY + 1.55);
    this.camera.position.set(d.pos.x, eyeY, d.pos.z);
    this.camera.rotation.order = 'YXZ';
    // Three.js cameras look toward -Z; add PI to match the player's +Z forward direction.
    this.camera.rotation.set(pitch, d.rotY + Math.PI, 0, 'YXZ');
    this.camera.updateMatrixWorld(true);

    if (this.firstPersonView) {
      this.firstPersonView.position.x = d.aiming ? 0.18 : 0;
      this.firstPersonView.position.y = d.aiming ? -0.3 : 0;
      this.firstPersonView.rotation.z = d.aiming ? -0.08 : 0;
    }
    this.hud.setAiming(d.aiming);
  }
}

