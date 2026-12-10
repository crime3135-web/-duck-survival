import { ITEM_NAMES, WEAPONS } from '../config.js';

export class Menus {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById('ui');
    this.startEl = null;
    this.pauseEl = null;
    this.buildStart();
  }

  buildStart() {
    this.startEl = document.createElement('div');
    this.startEl.className = 'menu-bg';
    this.startEl.innerHTML = `
      <div class="menu-title">DUCK SURVIVAL</div>
      <div class="menu-sub">SURVIVE - LOOT - SHOOT</div>
      <button class="menu-btn" id="btn-play">PLAY</button>
      <button class="menu-btn" id="btn-settings">SETTINGS</button>
      <button class="menu-btn" id="btn-controls-info">CONTROLS</button>
    `;
    this.root.appendChild(this.startEl);
    this.startEl.querySelector('#btn-play').onclick = () => this.startGame();
    this.startEl.querySelector('#btn-settings').onclick = () => this.showSettings();
    this.startEl.querySelector('#btn-controls-info').onclick = () => this.showControls();
  }

  startGame() {
    this.game.audio.init();
    this.startEl.classList.add('hidden');
    this.game.paused = false;
    this.game.hud.refresh();
  }

  showStart() {
    this.startEl.classList.remove('hidden');
    this.game.paused = true;
  }

  showSettings() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="modal-box">
        <h2>SETTINGS</h2>
        <div class="menu-slider">
          <label>Master Volume</label>
          <input type="range" min="0" max="1" step="0.05" value="${this.game.audio.volume.master}" id="vol-master">
        </div>
        <div class="menu-slider">
          <label>SFX Volume</label>
          <input type="range" min="0" max="1" step="0.05" value="${this.game.audio.volume.sfx}" id="vol-sfx">
        </div>
        <div class="menu-slider">
          <label>Ambient Volume</label>
          <input type="range" min="0" max="1" step="0.05" value="${this.game.audio.volume.ambient}" id="vol-amb">
        </div>
        <button class="close-btn" id="btn-close">CLOSE</button>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#vol-master').oninput = e => this.game.audio.setVolume('master', +e.target.value);
    modal.querySelector('#vol-sfx').oninput = e => this.game.audio.setVolume('sfx', +e.target.value);
    modal.querySelector('#vol-amb').oninput = e => this.game.audio.setVolume('ambient', +e.target.value);
    modal.querySelector('#btn-close').onclick = () => modal.remove();
  }

  showControls() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="modal-box">
        <h2>CONTROLS</h2>
        <div class="loot-row"><span>Move</span><span class="qty">WASD / Joystick</span></div>
        <div class="loot-row"><span>Look</span><span class="qty">Mouse Drag / Touch</span></div>
        <div class="loot-row"><span>Shoot</span><span class="qty">LMB / Fire</span></div>
        <div class="loot-row"><span>Aim</span><span class="qty">RMB / Aim</span></div>
        <div class="loot-row"><span>Jump</span><span class="qty">Space / Jump</span></div>
        <div class="loot-row"><span>Crouch</span><span class="qty">Ctrl / Crouch</span></div>
        <div class="loot-row"><span>Reload</span><span class="qty">R / Reload</span></div>
        <div class="loot-row"><span>Interact</span><span class="qty">E / Interact</span></div>
        <div class="loot-row"><span>Inventory</span><span class="qty">Tab / Inv</span></div>
        <div class="loot-row"><span>Pause</span><span class="qty">Esc</span></div>
        <button class="close-btn" id="btn-close">CLOSE</button>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#btn-close').onclick = () => modal.remove();
  }

  showPause() {
    if (this.pauseEl) this.pauseEl.remove();
    this.pauseEl = document.createElement('div');
    this.pauseEl.className = 'menu-bg';
    this.pauseEl.innerHTML = `
      <div class="menu-title">PAUSED</div>
      <div class="menu-sub">TAKE A BREATH</div>
      <button class="menu-btn" id="btn-resume">RESUME</button>
      <button class="menu-btn" id="btn-pause-settings">SETTINGS</button>
      <button class="menu-btn" id="btn-quit">QUIT</button>
    `;
    this.root.appendChild(this.pauseEl);
    this.pauseEl.querySelector('#btn-resume').onclick = () => { this.pauseEl.remove(); this.pauseEl = null; this.game.paused = false; };
    this.pauseEl.querySelector('#btn-pause-settings').onclick = () => this.showSettings();
    this.pauseEl.querySelector('#btn-quit').onclick = () => location.reload();
  }

  showDeath() {
    const el = document.createElement('div');
    el.className = 'menu-bg';
    el.innerHTML = `
      <div class="menu-title" style="background:linear-gradient(90deg,#ff5252,#a00000)">YOU DIED</div>
      <div class="menu-sub">RESPAWN TO CONTINUE</div>
      <button class="menu-btn" id="btn-respawn">RESPAWN</button>
    `;
    this.root.appendChild(el);
    el.querySelector('#btn-respawn').onclick = () => location.reload();
  }

  openCrate(crate, drops) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    let itemsHtml = '';
    for (const d of drops) {
      itemsHtml += `<div class="loot-row"><span>${ITEM_NAMES[d.item] || d.item}</span><span class="qty">x${d.qty}</span></div>`;
    }
    if (!drops.length) itemsHtml = '<div class="loot-row"><span>Empty</span></div>';
    modal.innerHTML = `<div class="modal-box"><h2>CRATE - ${crate.tier.toUpperCase()}</h2>${itemsHtml}<button class="close-btn" id="btn-close">COLLECT</button></div>`;
    document.body.appendChild(modal);
    modal.querySelector('#btn-close').onclick = () => modal.remove();
  }

  openInventory() {
    const inv = this.game.inventory;
    const modal = document.createElement('div');
    modal.className = 'modal';
    let html = '<div class="modal-box"><h2>INVENTORY</h2>';
    html += '<div style="font-size:11px;letter-spacing:2px;opacity:.6;margin-bottom:6px">RESOURCES</div>';
    let any = false;
    for (const [id, qty] of Object.entries(inv.items)) {
      if (qty <= 0) continue;
      html += `<div class="inv-item"><span>${ITEM_NAMES[id] || id}</span><span class="qty">x${qty}</span></div>`;
      any = true;
    }
    if (!any) html += '<div class="inv-item"><span>Empty</span></div>';
    html += '<div style="font-size:11px;letter-spacing:2px;opacity:.6;margin:12px 0 6px">AMMO</div>';
    for (const [type, qty] of Object.entries(inv.ammo)) {
      if (qty <= 0) continue;
      html += `<div class="inv-item"><span>${type.toUpperCase()}</span><span class="qty">x${qty}</span></div>`;
    }
    html += '<div style="font-size:11px;letter-spacing:2px;opacity:.6;margin:12px 0 6px">WEAPONS</div>';
    for (const wid of inv.ownedWeapons) {
      const sel = inv.currentWeapon === wid ? ' style="border:1px solid #ffe27a"' : '';
      html += `<div class="inv-item"${sel} data-w="${wid}"><span>${WEAPONS[wid].name}</span><span class="qty">EQUIP</span></div>`;
    }
    html += '<button class="close-btn" id="btn-close">CLOSE</button></div>';
    modal.innerHTML = html;
    document.body.appendChild(modal);
    modal.querySelectorAll('[data-w]').forEach(el => {
      el.style.cursor = 'pointer';
      el.onclick = () => {
        const wid = el.dataset.w;
        this.game.duck.setupWeapon(wid);
        this.game.inventory.currentWeapon = wid;
        this.game.hud.refresh();
        modal.remove();
      };
    });
    modal.querySelector('#btn-close').onclick = () => modal.remove();
  }
}