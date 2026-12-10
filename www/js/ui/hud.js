import { ITEMS, RECIPES } from '../systems/items.js';
import { SLOTS, HOTBAR } from '../systems/inventory.js';
import { sfx } from '../core/audio.js';
const $ = id => document.getElementById(id);
function slotHtml(s, cls) { return `<div class="${cls} ${s ? 'r-' + ITEMS[s.id].rarity : ''}">${s ? ITEMS[s.id].icon + (s.n > 1 ? `<small>${s.n}</small>` : '') : ''}</div>`; }
export class Hud {
  constructor(inv, getGather) {
    this.inv = inv; this.selSlot = -1; this.msgT = 0;
    inv.listeners.push(() => this.refresh());
    $('inv-hot').onclick = () => { if (this.selSlot >= 0) { inv.swap(this.selSlot, inv.sel); sfx.ui(); this.selSlot = inv.sel; this.refresh(); } };
    $('inv-drop').onclick = () => {
      if (this.selSlot < 0) return; const t = inv.takeFromSlot(this.selSlot, 9999);
      if (t) { getGather().drop(t.id, t.n, 1.6); sfx.ui(); } this.selSlot = -1; this.refresh();
    };
    this.refresh();
  }
  say(t) { const m = $('msg'); m.textContent = t; m.style.opacity = 1; this.msgT = 2.5; }
  tick(dt, player, sky, label) {
    if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) $('msg').style.opacity = 0; }
    $('hp-bar').style.width = player.hp + '%'; $('clock').textContent = '🕒 ' + sky.clockText(); $('target').textContent = label || '';
  }
  refresh() {
    const inv = this.inv;
    let h = ''; for (let i = 0; i < HOTBAR; i++) h += slotHtml(inv.slots[i], 'slot' + (i === inv.sel ? ' sel' : '')).replace('<div', `<div data-i="${i}"`);
    $('hotbar').innerHTML = h;
    $('hotbar').querySelectorAll('.slot').forEach(e => e.onclick = () => { inv.sel = +e.dataset.i; sfx.ui(); this.refresh(); });
    let g = ''; for (let i = 0; i < SLOTS; i++) g += slotHtml(inv.slots[i], 'slot' + (i === this.selSlot ? ' sel' : '') + (i < HOTBAR ? ' hot' : '')).replace('<div', `<div data-i="${i}"`);
    $('inv-grid').innerHTML = g;
    $('inv-grid').querySelectorAll('.slot').forEach(e => e.onclick = () => { this.selSlot = +e.dataset.i; sfx.ui(); this.refresh(); });
    const s = this.selSlot >= 0 ? inv.slots[this.selSlot] : null; $('inv-sel').textContent = s ? `${ITEMS[s.id].name} ×${s.n}` : 'Выберите предмет';
    $('craft-list').innerHTML = RECIPES.map((r, i) => {
      const ok = inv.canCraft(r), cost = Object.entries(r.cost).map(([id, n]) => `${ITEMS[id].icon}${inv.count(id)}/${n}`).join(' ');
      return `<div class="rec ${ok ? '' : 'no'}"><span>${ITEMS[r.out].icon} ${ITEMS[r.out].name}<br><small>${cost}</small></span><button data-r="${i}">Создать</button></div>`;
    }).join('');
    $('craft-list').querySelectorAll('button').forEach(b => b.onclick = () => {
      const r = RECIPES[+b.dataset.r]; if (inv.craft(r)) { sfx.craft(); this.say('Создано: ' + ITEMS[r.out].name); } else this.say('Не хватает ресурсов');
    });
  }
}
