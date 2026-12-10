export class MobileControls {
  constructor(game) {
    this.game = game;
    this.root = document.createElement('div');
    this.root.id = 'mobile';
    document.body.appendChild(this.root);
    this.isTouch = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
    if (!this.isTouch) return;
    this.root.classList.add('active');
    this.build();
    this.bindJoystick();
  }

  build() {
    const svg = (path) => `<svg viewBox="0 0 24 24">${path}</svg>`;
    this.root.innerHTML = `
      <div class="joy" id="joy"><div class="joy-knob"></div></div>
      <button class="btn btn-fire b-fire" data-b="fire">${svg('<circle cx="12" cy="12" r="7"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/>')}</button>
      <button class="btn btn-aim b-aim" data-b="aim">${svg('<circle cx="12" cy="12" r="6"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/>')}</button>
      <button class="btn btn-jump b-jump" data-b="jump">${svg('<polyline points="6,15 12,9 18,15"/>')}</button>
      <button class="btn btn-crouch b-crouch" data-b="crouch">${svg('<polyline points="6,9 12,15 18,9"/>')}</button>
      <button class="btn btn-reload b-reload" data-b="reload">${svg('<polyline points="20,7 20,13 14,13"/><path d="M4 17a8 8 0 0 0 14 0"/>')}</button>
      <button class="btn btn-run b-run" data-b="run">${svg('<path d="M5 17l5-5-5-5"/><path d="M13 17l5-5-5-5"/>')}</button>
      <button class="btn btn-interact b-interact" data-b="interact">${svg('<rect x="4" y="4" width="16" height="16" rx="2"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>')}</button>
      <button class="btn btn-inv b-inv" data-b="inv">${svg('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>')}</button>
    `;
    this.root.querySelectorAll('[data-b]').forEach(el => {
      const key = el.dataset.b;
      const down = (e) => { e.preventDefault(); el.classList.add('held'); this.game.input.buttons[key] = true; };
      const up = (e) => { e.preventDefault(); el.classList.remove('held'); this.game.input.buttons[key] = false; };
      el.addEventListener('touchstart', down, { passive: false });
      el.addEventListener('touchend', up, { passive: false });
      el.addEventListener('touchcancel', up, { passive: false });
      // for continuous buttons like aim/crouch we hold; for edge buttons consume handles it
    });
    // fire button hold is a state; the game will see buttons.fire=true
    // but reload/interact/jump/inv are edge-triggered via consume; we keep them true while held, consume once
  }

  bindJoystick() {
    const joy = this.root.querySelector('#joy');
    const knob = joy.querySelector('.joy-knob');
    let id = null;
    const reset = () => {
      knob.style.transform = 'translate(-50%,-50%)';
      this.game.input.touchMove.x = 0;
      this.game.input.touchMove.y = 0;
      id = null;
    };
    joy.addEventListener('touchstart', e => {
      e.preventDefault();
      const t = e.changedTouches[0];
      id = t.identifier;
      this._update(t, joy, knob);
    }, { passive: false });
    joy.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const t of e.changedTouches) if (t.identifier === id) this._update(t, joy, knob);
    }, { passive: false });
    joy.addEventListener('touchend', e => {
      for (const t of e.changedTouches) if (t.identifier === id) reset();
    });
    joy.addEventListener('touchcancel', reset);
  }

  _update(touch, joy, knob) {
    const r = joy.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = touch.clientX - cx, dy = touch.clientY - cy;
    const max = r.width / 2 - 6;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    this.game.input.touchMove.x = dx / max;
    this.game.input.touchMove.y = dy / max;
  }
}