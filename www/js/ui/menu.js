import { settings, saveSettings } from '../core/settings.js';
import { applyVolumes, sfx } from '../core/audio.js';
const $ = id => document.getElementById(id);
export function bindSettingsUI(input, ctx) {
  const q = $('set-quality'), s = $('set-sens'), v = $('set-vol'), m = $('set-music'), f = $('set-sfx');
  q.value = settings.quality; s.value = settings.sens; v.value = settings.vol; m.value = settings.music; f.value = settings.sfx;
  q.onchange = () => { settings.quality = q.value; saveSettings(); };
  s.oninput = () => { settings.sens = +s.value; if (ctx.player) ctx.player.sens = settings.sens; saveSettings(); };
  v.oninput = m.oninput = f.oninput = () => { settings.vol = +v.value; settings.music = +m.value; settings.sfx = +f.value; applyVolumes(); saveSettings(); };
  $('btn-hud-reset').onclick = () => { input.resetHudLayout(); sfx.ui(); };
  let back = null;
  ctx.openSettings = from => { back = from; $('settings').classList.remove('hidden'); };
  $('btn-settings-close').onclick = () => { $('settings').classList.add('hidden'); sfx.ui(); };
  $('btn-hud-edit').onclick = () => { // режим перетаскивания кнопок HUD
    $('settings').classList.add('hidden'); $('hud').classList.remove('hidden'); input.setEditing(true);
  };
  $('btn-edit-done').onclick = () => {
    input.setEditing(false); if (!ctx.playing) $('hud').classList.add('hidden'); $('settings').classList.remove('hidden');
  };
}
