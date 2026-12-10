import { ITEMS } from './items.js';
export const SLOTS = 24, HOTBAR = 6;
export class Inventory {
  constructor() { this.slots = new Array(SLOTS).fill(null); this.sel = 0; this.listeners = []; }
  changed() { this.listeners.forEach(f => f()); }
  add(id, n) { // возвращает остаток, не поместившийся
    const max = ITEMS[id].stack;
    for (const s of this.slots) if (s && s.id === id && s.n < max && n > 0) { const a = Math.min(n, max - s.n); s.n += a; n -= a; }
    for (let i = 0; i < SLOTS && n > 0; i++) if (!this.slots[i]) { const a = Math.min(n, max); this.slots[i] = { id, n: a }; n -= a; }
    this.changed(); return n;
  }
  count(id) { return this.slots.reduce((s, x) => s + (x && x.id === id ? x.n : 0), 0); }
  remove(id, n) {
    for (let i = SLOTS - 1; i >= 0 && n > 0; i--) { const s = this.slots[i]; if (s && s.id === id) { const a = Math.min(n, s.n); s.n -= a; n -= a; if (s.n <= 0) this.slots[i] = null; } }
    this.changed();
  }
  takeFromSlot(i, n = 1) { const s = this.slots[i]; if (!s) return null; const a = Math.min(n, s.n); s.n -= a; const id = s.id; if (s.n <= 0) this.slots[i] = null; this.changed(); return { id, n: a }; }
  swap(a, b) { const t = this.slots[a]; this.slots[a] = this.slots[b]; this.slots[b] = t; this.changed(); }
  get held() { const s = this.slots[this.sel]; return s ? s.id : null; }
  canCraft(r) { return Object.entries(r.cost).every(([id, n]) => this.count(id) >= n); }
  craft(r) { if (!this.canCraft(r)) return false; for (const [id, n] of Object.entries(r.cost)) this.remove(id, n); this.add(r.out, r.n); return true; }
}
