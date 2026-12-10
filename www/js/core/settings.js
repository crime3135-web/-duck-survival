const KEY = 'duck_settings_v1';
export const QUALITY = {
  low:    { pixelRatio: 1,   shadows: false, shadowSize: 0,    view: 80,  trees: 70,  rocks: 25, terrainSeg: 90  },
  medium: { pixelRatio: 1.25, shadows: true,  shadowSize: 1024, view: 130, trees: 130, rocks: 40, terrainSeg: 130 },
  high:   { pixelRatio: 1.75, shadows: true,  shadowSize: 2048, view: 200, trees: 220, rocks: 60, terrainSeg: 180 }
};
const DEFAULTS = { quality: 'medium', sens: 1, vol: 0.8, music: 0.5, sfx: 0.8, hud: {} };
export const settings = Object.assign({}, DEFAULTS, safeLoad());
function safeLoad() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
export function saveSettings() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) {} }
export function currentQuality() { return QUALITY[settings.quality] || QUALITY.medium; }
