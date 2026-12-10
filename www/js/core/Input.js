export class Input {
  constructor() {
    this.keys = {};
    this.touchMove = { x: 0, y: 0 };
    this.buttons = {
      fire: false, aim: false, jump: false, crouch: false,
      reload: false, interact: false, run: false, inv: false,
    };
    this.mouseDown = false;
    this.mouseAim = false;
    window.addEventListener('keydown', e => this.keys[e.code] = true);
    window.addEventListener('keyup', e => this.keys[e.code] = false);
  }
  // called each frame; buttons are edge-triggered
  isDown(k) { return !!this.keys[k]; }
  consume(btn) {
    if (this.buttons[btn]) { this.buttons[btn] = false; return true; }
    return false;
  }
  getMoveVector() {
    let x = 0, y = 0;
    if (this.isDown('KeyW')) y -= 1;
    if (this.isDown('KeyS')) y += 1;
    if (this.isDown('KeyA')) x -= 1;
    if (this.isDown('KeyD')) x += 1;
    x += this.touchMove.x;
    y += this.touchMove.y;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y, len: Math.min(len, 1) };
  }
}