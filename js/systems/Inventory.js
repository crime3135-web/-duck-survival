import { WEAPONS, ITEM_NAMES } from '../config.js';

export class Inventory {
  constructor() {
    this.items = {};    // item_id -> qty
    this.weapons = [];  // array of weapon ids (unique owned)
    this.ammo = { '9mm': 100, '556': 0, '762': 0, '12g': 0 };
    this.currentWeapon = 'pistol';
    this.ownedWeapons = new Set(['pistol']);
    this.addItem('ammo_9mm', 100);
  }
  addItem(id, qty = 1) {
    if (id.startsWith('weapon_')) {
      const wid = id.replace('weapon_', '');
      if (!this.ownedWeapons.has(wid)) {
        this.ownedWeapons.add(wid);
        return true;
      }
      return false;
    }
    if (id.startsWith('ammo_')) {
      const type = id.replace('ammo_', '').replace('9mm', '9mm').replace('556', '556').replace('762', '762').replace('12g', '12g');
      this.ammo[type] = (this.ammo[type] || 0) + qty;
      return true;
    }
    this.items[id] = (this.items[id] || 0) + qty;
    return true;
  }
  getCount(id) { return this.items[id] || 0; }
  takeAmmo(type, qty) {
    if ((this.ammo[type] || 0) < qty) return false;
    this.ammo[type] -= qty;
    return true;
  }
  getAmmoFor(weaponId) {
    const w = WEAPONS[weaponId];
    return this.ammo[w.ammo] || 0;
  }
}