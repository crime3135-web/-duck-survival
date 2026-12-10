import { ITEM_NAMES, WEAPONS } from '../config.js';

export class HUD {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById('ui');
    this.build();
    this.refresh();
  }

  build() {
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-bars">
          <div class="bar hp"><div class="bar-fill" style="width:100%"></div><span class="bar-label">HP</span></div>
        </div>
        <div class="hud-right">
          <div class="wname">PISTOL</div>
          <div class="ammo">12<small> / 0</small></div>
        </div>
        <div class="minimap"><canvas width="110" height="110"></canvas></div>
      </div>
      <div class="crosshair"></div>
      <div class="prompt hidden"><kbd>E</kbd>Interact</div>
      <div class="flash" id="dmgflash"></div>
    `;
    this.hpBar = this.root.querySelector('.bar.hp .bar-fill');
    this.wname = this.root.querySelector('.wname');
    this.ammoEl = this.root.querySelector('.ammo');
    this.prompt = this.root.querySelector('.prompt');
    this.flash = this.root.querySelector('#dmgflash');
    this.minimapCanvas = this.root.querySelector('.minimap canvas');
    this.mmCtx = this.minimapCanvas.getContext('2d');
    this.crosshair = this.root.querySelector('.crosshair');
    this.startMinimap();
  }

  startMinimap() {
    setInterval(() => this.drawMinimap(), 200);
  }

  drawMinimap() {
    const c = this.mmCtx;
    const w = 110, h = 110;
    c.fillStyle = '#0d1117'; c.fillRect(0, 0, w, h);
    const world = this.game.world;
    const duck = this.game.duck;
    if (!duck) return;
    const range = 90;
    const scale = w / (range * 2);
    const cx = w / 2, cy = h / 2;
    const toMap = (x, z) => ({ x: cx + (x - duck.pos.x) * scale, y: cy + (z - duck.pos.z) * scale });
    // resources
    c.fillStyle = '#2e5c2e';
    for (const r of world.resources) {
      if (r.type !== 'tree') continue;
      const p = toMap(r.pos.x, r.pos.z);
      if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue;
      c.fillRect(p.x - 1, p.y - 1, 2, 2);
    }
    c.fillStyle = '#8a8a92';
    for (const r of world.resources) {
      if (r.type !== 'rock') continue;
      const p = toMap(r.pos.x, r.pos.z);
      if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue;
      c.fillRect(p.x - 1, p.y - 1, 2, 2);
    }
    // crates
    c.fillStyle = '#ffe27a';
    for (const cr of world.crates) {
      if (cr.opened) continue;
      const p = toMap(cr.pos.x, cr.pos.z);
      if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue;
      c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    // bots
    c.fillStyle = '#ff4444';
    for (const b of this.game.bots) {
      if (b.dead) continue;
      const p = toMap(b.pos.x, b.pos.z);
      if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue;
      c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    // player
    c.fillStyle = '#3ddc84';
    c.beginPath(); c.arc(cx, cy, 3, 0, Math.PI * 2); c.fill();
    // facing
    c.strokeStyle = '#3ddc84'; c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.sin(duck.rotY) * 8, cy + Math.cos(duck.rotY) * 8);
    c.stroke();
  }

  refresh() {
    if (!this.game.duck) return;
    const d = this.game.duck;
    this.hpBar.style.width = (d.hp / d.maxHp * 100) + '%';
    const w = WEAPONS[d.weapon];
    this.wname.textContent = w.name.toUpperCase();
    const ammo = d.reloading ? 'RELOAD' : d.mag;
    this.ammoEl.innerHTML = `${ammo}<small> / ${this.game.inventory.getAmmoFor(d.weapon)}</small>`;
  }

  flashDamage() {
    this.flash.classList.add('on');
    setTimeout(() => this.flash.classList.remove('on'), 120);
  }

  showPrompt(text) {
    if (text) { this.prompt.classList.remove('hidden'); this.prompt.innerHTML = text; }
    else this.prompt.classList.add('hidden');
  }

  setAiming(isAim) {
    this.crosshair.style.transform = `translate(-50%,-50%) scale(${isAim ? 0.5 : 1})`;
    this.game.camera.fov = isAim ? 45 : 75;
    this.game.camera.updateProjectionMatrix();
  }
}