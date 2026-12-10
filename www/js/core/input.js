import { settings, saveSettings } from './settings.js';
// Сенсорное управление + клавиатура (для проверки на ПК).
export class Input {
  constructor(canvas) {
    this.moveX = 0; this.moveY = 0; this.lookDX = 0; this.lookDY = 0;
    this.jump = false; this.run = false; this.crouch = false; this.actHeld = false; this.usePressed = false;
    this.onInventory = null; this.onPause = null; this.onHotbar = null; this.enabled = false; this.editing = false;
    this.keys = {}; this.joyId = null; this.lookId = null; this.lastLook = null;
    this._joy(); this._look(canvas); this._buttons(); this._keys(); this.applyHudLayout();
  }
  _joy() {
    const joy = document.getElementById('joy'), knob = document.getElementById('joy-knob');
    const upd = e => {
      const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
      const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
      this.moveX = Math.abs(dx) < 0.08 ? 0 : dx; this.moveY = Math.abs(dy) < 0.08 ? 0 : dy;
      knob.style.transform = `translate(${dx * 35}px,${dy * 35}px)`;
    };
    joy.addEventListener('pointerdown', e => { if (this.editing) return; this.joyId = e.pointerId; joy.setPointerCapture(e.pointerId); upd(e); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === this.joyId) upd(e); });
    const end = e => { if (e.pointerId === this.joyId) { this.joyId = null; this.moveX = this.moveY = 0; knob.style.transform = ''; } };
    joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  }
  _look(canvas) {
    canvas.addEventListener('pointerdown', e => { if (!this.enabled || this.lookId !== null) return; this.lookId = e.pointerId; this.lastLook = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerId !== this.lookId) return;
      this.lookDX += e.clientX - this.lastLook[0]; this.lookDY += e.clientY - this.lastLook[1]; this.lastLook = [e.clientX, e.clientY];
    });
    const end = e => { if (e.pointerId === this.lookId) this.lookId = null; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  }
  _buttons() {
    document.querySelectorAll('.hb').forEach(b => {
      const k = b.dataset.k;
      b.addEventListener('pointerdown', e => {
        e.stopPropagation(); b.setPointerCapture(e.pointerId);
        if (this.editing) { b._drag = { id: e.pointerId, ox: e.clientX - b.offsetLeft, oy: e.clientY - b.offsetTop }; return; }
        this.press(k, true, b);
      });
      b.addEventListener('pointermove', e => {
        if (this.editing && b._drag && b._drag.id === e.pointerId) {
          b.style.left = Math.max(0, Math.min(innerWidth - b.offsetWidth, e.clientX - b._drag.ox)) + 'px';
          b.style.top = Math.max(0, Math.min(innerHeight - b.offsetHeight, e.clientY - b._drag.oy)) + 'px';
          b.style.right = 'auto'; b.style.bottom = 'auto';
        }
      });
      const up = e => {
        if (this.editing) { if (b._drag) { settings.hud[b.id] = [b.offsetLeft / innerWidth, b.offsetTop / innerHeight]; saveSettings(); b._drag = null; } return; }
        this.press(k, false, b);
      };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    });
  }
  press(k, down, b) {
    if (k === 'act') this.actHeld = down;
    else if (!down) return;
    else if (k === 'jump') this.jump = true;
    else if (k === 'run') { this.run = !this.run; b && b.classList.toggle('on', this.run); }
    else if (k === 'crouch') { this.crouch = !this.crouch; b && b.classList.toggle('on', this.crouch); }
    else if (k === 'use') this.usePressed = true;
    else if (k === 'inv') this.onInventory && this.onInventory();
    else if (k === 'pause') this.onPause && this.onPause();
  }
  applyHudLayout() {
    for (const id in settings.hud) {
      const b = document.getElementById(id), p = settings.hud[id]; if (!b || !p) continue;
      b.style.left = p[0] * innerWidth + 'px'; b.style.top = p[1] * innerHeight + 'px'; b.style.right = 'auto'; b.style.bottom = 'auto';
    }
  }
  resetHudLayout() {
    settings.hud = {}; saveSettings();
    document.querySelectorAll('.hb').forEach(b => { b.style.left = b.style.top = b.style.right = b.style.bottom = ''; });
  }
  setEditing(v) {
    this.editing = v; document.querySelectorAll('.hb').forEach(b => b.classList.toggle('editing', v));
    document.getElementById('edit-bar').classList.toggle('hidden', !v);
  }
  _keys() {
    addEventListener('keydown', e => {
      this.keys[e.code] = true;
      if (!this.enabled) return;
      if (e.code === 'Space') this.jump = true;
      if (e.code === 'KeyE') this.usePressed = true;
      if (e.code === 'KeyI') this.onInventory && this.onInventory();
      if (e.code === 'Escape') this.onPause && this.onPause();
      if (/^Digit[1-6]$/.test(e.code)) this.onHotbar && this.onHotbar(+e.code.slice(5) - 1);
    });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
  }
  poll() {
    const k = this.keys; let mx = this.moveX, my = this.moveY;
    if (k.KeyA) mx -= 1; if (k.KeyD) mx += 1; if (k.KeyW) my -= 1; if (k.KeyS) my += 1;
    const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    const out = { mx, my, dx: this.lookDX, dy: this.lookDY, jump: this.jump, run: this.run || !!k.ShiftLeft, crouch: this.crouch || !!k.ControlLeft || !!k.KeyC, act: this.actHeld || !!k.KeyF, use: this.usePressed };
    this.lookDX = this.lookDY = 0; this.jump = false; this.usePressed = false; return out;
  }
}
