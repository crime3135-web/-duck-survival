export const CFG = {
  gravity: 22,
  walkSpeed: 4.2,
  runSpeed: 7.5,
  crouchSpeed: 2.4,
  jumpForce: 8.5,
  playerHeight: 1.6,
  worldSize: 240,
};

export const WEAPONS = {
  pistol: {
    id: 'pistol', name: 'Pistol', dmg: 18, rate: 0.32, mag: 12, reload: 1.2,
    spread: 0.015, range: 90, ammo: '9mm', recoil: 0.03, auto: false,
    pellets: 1, rarity: 'common'
  },
  rifle: {
    id: 'rifle', name: 'Assault Rifle', dmg: 26, rate: 0.1, mag: 30, reload: 2.0,
    spread: 0.03, range: 140, ammo: '556', recoil: 0.05, auto: true,
    pellets: 1, rarity: 'rare'
  },
  shotgun: {
    id: 'shotgun', name: 'Shotgun', dmg: 14, pellets: 8, rate: 0.85, mag: 6,
    reload: 2.4, spread: 0.09, range: 45, ammo: '12g', recoil: 0.1, auto: false,
    rarity: 'rare'
  },
  sniper: {
    id: 'sniper', name: 'Sniper', dmg: 95, rate: 1.4, mag: 5, reload: 2.8,
    spread: 0.004, range: 320, ammo: '762', recoil: 0.13, auto: false,
    pellets: 1, rarity: 'epic'
  },
  improvised: {
    id: 'improvised', name: 'Improvised', dmg: 22, rate: 0.45, mag: 8, reload: 1.7,
    spread: 0.06, range: 70, ammo: '9mm', recoil: 0.06, auto: false,
    pellets: 1, rarity: 'common'
  },
};

export const BOT_TYPES = {
  scav:    { hp: 50,  speed: 3.2, dmg: 8,  range: 40, rate: 1.0, detect: 18, weapon: 'pistol', color: 0x6a7f4a },
  raider:  { hp: 90,  speed: 3.8, dmg: 14, range: 70, rate: 0.5, detect: 25, weapon: 'rifle', color: 0x8a4a3a },
  hunter:  { hp: 140, speed: 4.2, dmg: 28, range: 120, rate: 1.2, detect: 35, weapon: 'sniper', color: 0x3a3a6a },
};

export const LOOT_TABLES = {
  common: [
    { item: 'wood', min: 5, max: 15, w: 8 },
    { item: 'stone', min: 4, max: 12, w: 8 },
    { item: 'metal', min: 2, max: 6, w: 5 },
    { item: 'ammo_9mm', min: 10, max: 30, w: 6 },
  ],
  military: [
    { item: 'ammo_556', min: 20, max: 60, w: 8 },
    { item: 'ammo_762', min: 5, max: 15, w: 4 },
    { item: 'weapon_rifle', min: 1, max: 1, w: 4 },
    { item: 'medkit', min: 1, max: 2, w: 5 },
  ],
  rare: [
    { item: 'weapon_sniper', min: 1, max: 1, w: 3 },
    { item: 'weapon_shotgun', min: 1, max: 1, w: 4 },
    { item: 'ammo_12g', min: 8, max: 20, w: 6 },
    { item: 'medkit', min: 1, max: 2, w: 4 },
  ],
  weapon: [
    { item: 'weapon_pistol', min: 1, max: 1, w: 2 },
    { item: 'weapon_rifle', min: 1, max: 1, w: 3 },
    { item: 'weapon_shotgun', min: 1, max: 1, w: 2 },
    { item: 'weapon_improvised', min: 1, max: 1, w: 4 },
    { item: 'ammo_9mm', min: 20, max: 40, w: 5 },
  ],
};

export const AMMO_TO_WEAPON = {
  '9mm': ['pistol', 'improvised'],
  '556': ['rifle'],
  '762': ['sniper'],
  '12g': ['shotgun'],
};

export const ITEM_NAMES = {
  wood: 'Wood', stone: 'Stone', metal: 'Metal',
  ammo_9mm: '9mm Ammo', ammo_556: '5.56 Ammo', ammo_762: '7.62 Ammo', ammo_12g: '12g Ammo',
  medkit: 'Medkit',
  weapon_pistol: 'Pistol', weapon_rifle: 'Assault Rifle', weapon_shotgun: 'Shotgun',
  weapon_sniper: 'Sniper Rifle', weapon_improvised: 'Improvised Gun',
};