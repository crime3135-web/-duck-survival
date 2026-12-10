import { Input } from './core/input.js';
import { Game } from './core/game.js';
import { bindSettingsUI } from './ui/menu.js';
import { initAudio, startMusic, sfx } from './core/audio.js';
const $ = id => document.getElementById(id);
const ctx = { playing: false, player: null };
const input = new Input($('game'));
bindSettingsUI(input, ctx);
let game;
try { game = new Game($('game'), input, ctx); }
catch (e) { document.querySelector('.menu-btns').innerHTML = '<p>Не удалось запустить WebGL: ' + e.message + '</p>'; throw e; }
$('btn-start').onclick = () => game.start();
$('btn-settings').onclick = () => { initAudio(); ctx.openSettings(); sfx.ui(); };
addEventListener('pointerdown', () => { initAudio(); if (!ctx.playing) startMusic(); }, { once: true });
$('btn-resume').onclick = () => game.togglePause();
$('btn-pause-settings').onclick = () => ctx.openSettings();
$('btn-quit').onclick = () => location.reload();
$('btn-inv-close').onclick = () => game.toggleInv();
$('btn-respawn').onclick = () => game.respawn();
document.addEventListener('contextmenu', e => e.preventDefault());
