export const ITEMS = {
  wood:    { name: 'Дерево', icon: '🪵', rarity: 'common', stack: 200 },
  stone:   { name: 'Камень', icon: '🪨', rarity: 'common', stack: 200 },
  metal:   { name: 'Металл', icon: '🔩', rarity: 'common', stack: 200 },
  cloth:   { name: 'Ткань', icon: '🧵', rarity: 'common', stack: 100 },
  bread:   { name: 'Хлеб (+30 HP)', icon: '🍞', rarity: 'common', stack: 20, heal: 30 },
  honey:   { name: 'Мёд (+60 HP)', icon: '🍯', rarity: 'rare', stack: 10, heal: 60 },
  feather: { name: 'Золотое перо', icon: '🪶', rarity: 'epic', stack: 10 },
  axe:       { name: 'Каменный топор', icon: '🪓', rarity: 'common', stack: 1, tool: 'axe', power: 3 },
  pickaxe:   { name: 'Каменная кирка', icon: '⛏️', rarity: 'common', stack: 1, tool: 'pick', power: 3 },
  axe2:      { name: 'Металлический топор', icon: '🪓', rarity: 'rare', stack: 1, tool: 'axe', power: 6 },
  pickaxe2:  { name: 'Металлическая кирка', icon: '⛏️', rarity: 'rare', stack: 1, tool: 'pick', power: 6 },
  sleepbag:  { name: 'Спальный мешок', icon: '🛏️', rarity: 'rare', stack: 1, place: 'sleepbag' }
};
export const RECIPES = [
  { out: 'axe', n: 1, cost: { wood: 5, stone: 3 } },
  { out: 'pickaxe', n: 1, cost: { wood: 5, stone: 5 } },
  { out: 'axe2', n: 1, cost: { wood: 5, metal: 6 } },
  { out: 'pickaxe2', n: 1, cost: { wood: 5, metal: 8 } },
  { out: 'sleepbag', n: 1, cost: { cloth: 8, wood: 4 } }
];
// таблица лута: [id, вес, мин, макс]
export const LOOT = [
  ['wood', 30, 5, 15], ['stone', 25, 4, 12], ['metal', 15, 2, 8], ['cloth', 18, 2, 6],
  ['bread', 14, 1, 3], ['honey', 5, 1, 2], ['axe', 4, 1, 1], ['pickaxe', 4, 1, 1], ['sleepbag', 3, 1, 1], ['feather', 1.5, 1, 1]
];
export function rollLoot(rolls = 3) {
  const total = LOOT.reduce((s, l) => s + l[1], 0), out = [];
  for (let i = 0; i < rolls; i++) {
    let r = Math.random() * total; for (const l of LOOT) { if ((r -= l[1]) <= 0) { out.push([l[0], l[2] + Math.floor(Math.random() * (l[3] - l[2] + 1))]); break; } }
  }
  return out;
}
