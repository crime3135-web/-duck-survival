import * as THREE from 'three';
import { World } from '../world/world.js';
import { Player } from '../entities/player.js';
import { Inventory } from '../systems/inventory.js';
import { Gathering } from '../systems/gathering.js';
import { Hud } from '../ui/hud.js';
import { findBeachSpawn } from '../world/terrain.js';
import { currentQuality, settings } from './settings.js';
import { initAudio, startAmbient, stopAmbient, stopMusic, setNightAmbient, sfx } from './audio.js';
const $ = id => document.getElementById(id);
export class Game {
  constructor(canvas, input, ctx) {
    this.canvas = canvas; this.input = input; this.ctx = ctx; this.state = 'menu'; this.q = currentQuality();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.q.pixelRatio > 1.2, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.q.pixelRatio)); this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = this.q.shadows; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, this.q.view + 40); this.scene.add(this.camera);
    addEventListener('resize', () => { this.renderer.setSize(innerWidth, innerHeight); this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); input.applyHudLayout(); });
    this.clock = new THREE.Clock(); this.started = false;
  }
  start() {
    initAudio(); stopMusic();
    $('menu').classList.add('hidden'); $('loading').classList.remove('hidden');
    setTimeout(() => { // даём браузеру показать «Загрузка»
      this.world = new World(this.scene, this.q); this.inv = new Inventory();
      this.player = new Player(this.camera, this.world, this.inv); this.player.sens = settings.sens; this.ctx.player = this.player;
      this.hud = new Hud(this.inv, () => this.gather); this.gather = new Gathering(this.world, this.player, this.inv, t => this.hud.say(t));
      this.spawn = findBeachSpawn(); this.player.spawnAt(this.spawn); this.player.yaw = Math.atan2(this.spawn.x, this.spawn.z);
      this.input.onInventory = () => this.toggleInv(); this.input.onPause = () => this.togglePause(); this.input.onHotbar = i => { this.inv.sel = i; this.hud.refresh(); };
      this.camera.rotation.set(0, this.player.yaw, 0, 'YXZ');
      $('loading').classList.add('hidden'); $('hud').classList.remove('hidden'); this.ctx.playing = true; this.input.enabled = true; this.state = 'play';
      startAmbient(); this.hud.say('Добро пожаловать! Рубите деревья ✊, собирайте ящики 📦'); sfx.quack();
      this.clock.getDelta(); if (!this.started) { this.started = true; this.loop(); }
    }, 60);
  }
  toggleInv() { if (this.state === 'play') { this.state = 'inv'; $('inventory').classList.remove('hidden'); this.hud.refresh(); } else if (this.state === 'inv') { this.state = 'play'; $('inventory').classList.add('hidden'); } }
  togglePause() {
    if (this.state === 'play') { this.state = 'paused'; $('pause').classList.remove('hidden'); } else if (this.state === 'paused') { this.state = 'play'; $('pause').classList.add('hidden'); }
  }
  respawn() {
    const p = this.player, at = p.respawn || this.spawn; p.spawnAt(at); $('death').classList.add('hidden'); this.state = 'play'; this.hud.say(p.respawn ? '🛏️ Возрождение у спального мешка' : 'Возрождение на берегу');
  }
  loop() {
    requestAnimationFrame(() => this.loop());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (this.state === 'play') {
      const inp = this.input.poll(); this.player.update(dt, inp); this.gather.update(dt, inp); this.world.update(dt, this.player.pos);
      this.hud.tick(dt, this.player, this.world.sky, this.gather.label()); setNightAmbient(this.world.sky.isNight);
      if (this.player.dead) { this.state = 'dead'; $('death-why').textContent = this.player.deathReason; $('death').classList.remove('hidden'); }
    } else if (this.state !== 'menu') { this.input.poll(); this.world.update(dt * 0.0, this.player.pos); }
    if (this.started) this.renderer.render(this.scene, this.camera);
  }
}
