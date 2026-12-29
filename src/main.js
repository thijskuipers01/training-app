import { h, render } from 'preact';
import { App } from './app.js';

const KEY = 'training-v1';
// Everything worth keeping. Screens and half-typed results are kept too, so a workout survives the iPhone closing the app.
const KEEP = ['sessions', 'own', 'water', 'weights', 'showBw', 'backed', 'clocks', 'drafts', 'restEnd', 'scr', 'tab', 'back', 'curId', 'ex', 'w', 'r', 'si', 'd', 'f', 'q', 'order', 'bkey'];
const DATA = ['sessions', 'own', 'water', 'weights', 'showBw'];
const pick = (s, keys) => Object.fromEntries(keys.map((k) => [k, s[k]]));
let last = null, current = null, broken = null;

const SPORTS = ['strength', 'run', 'swim', 'crossfit'], SCREENS = ['today', 'week', 'sport', 'setup', 'strength', 'log', 'runlog', 'swimlog', 'wod', 'progress', 'best', 'settings'];
const obj = (x) => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, list = (x) => Array.isArray(x) ? x : [], n0 = (x, d = 0) => Number.isFinite(+x) ? +x : d;
const valid = (x) => !!x && Array.isArray(x.sessions);
// Fills in anything missing, so odd or older data can never blank the app. Used for loading and restoring.
function clean(x) {
  const seen = new Set();
  const sessions = list(x.sessions).filter((s) => s && Number.isFinite(s.day) && SPORTS.includes(s.sport)).map((s, i) => {
    const y = { ...s, id: Number.isFinite(s.id) && !seen.has(s.id) ? s.id : Date.now() + i, time: typeof s.time === 'string' ? s.time : '12:00' };
    seen.add(y.id);
    if (y.sport === 'strength') { y.items = list(s.items).filter((k) => k && typeof k.n === 'string').map((k) => ({ n: k.n, sets: Math.max(1, n0(k.sets, 3)) })); y.log = Object.fromEntries(Object.entries(obj(s.log)).map(([k, v]) => [k, list(v).filter(Boolean).map((z) => ({ w: n0(z.w), r: n0(z.r, 1) }))])); Object.keys(y.log).forEach((k) => { if (y.log[k].length && !y.items.some((z) => z.n === k)) delete y.log[k]; }); }
    if (y.sport === 'run') { y.kind = y.kind || 'Easy'; y.km = y.km || '5'; y.reps = n0(y.reps, 6); y.dist = n0(y.dist, 400); }
    if (y.sport === 'swim') { y.pool = n0(y.pool, 25) || 25; y.lengths = n0(y.lengths, 40); }
    if (y.sport === 'crossfit') y.wod = y.wod || 'own';
    if (y.done) { const r = obj(s.res), ok = y.sport === 'strength' ? true : y.sport === 'run' ? r.avg > 0 || r.t > 0 : y.sport === 'swim' ? r.t > 0 : r.t > 0 || r.rounds >= 0; if (ok) y.res = y.sport === 'strength' ? { dur: n0(r.dur) } : r; else { y.done = false; delete y.res; } }
    return y;
  });
  return { ...x, sessions, own: list(x.own).filter((o) => o && typeof o.n === 'string'), water: obj(x.water), weights: list(x.weights).filter((w) => w && Number.isFinite(w.d) && w.v > 0), showBw: x.showBw !== false, clocks: obj(x.clocks), drafts: obj(x.drafts), restEnd: n0(x.restEnd), backed: n0(x.backed) };
}
let damaged = false;
function load() {
  let raw = null, x = null;
  try { raw = localStorage.getItem(KEY); if (raw) x = JSON.parse(raw); } catch (e) { x = null; }
  if (raw && !valid(x)) { damaged = true; try { localStorage.setItem(KEY + '-damaged', raw); } catch (e) { /* no room: the message below still shows */ } return {}; }
  if (!x) return {};
  const idle = Date.now() - (x.at || 0) > 3 * 36e5;
  x = clean(x); delete x.at;
  if (idle || !SCREENS.includes(x.scr)) {
    ['scr', 'tab', 'back', 'si', 'f', 'q', 'order', 'restEnd'].forEach((k) => delete x[k]);
    x.sessions = x.sessions.filter((s) => !s.temp || Object.values(s.log || {}).some((l) => l.length) || x.drafts[s.id]).map((s) => ({ ...s, temp: false }));
  }
  ['f', 'order', 'd', 'tab', 'back', 'q', 'bkey', 'w', 'r', 'ex'].forEach((k) => { if (x[k] === null || x[k] === undefined) delete x[k]; });
  return x;
}
let skip = false;
function save(state) {
  current = state;
  if (last && KEEP.every((k) => last[k] === state[k])) return;
  last = pick(state, KEEP);
  if (skip) { skip = false; return; }
  try { localStorage.setItem(KEY, JSON.stringify({ ...last, at: Date.now() })); if (broken) { broken.remove(); broken = null; } } catch (e) { if (!broken || !broken.isConnected) broken = alertBar('This phone could not save your last change. Save a backup in Settings.'); }
}
function alertBar(text) { const d = document.createElement('div'); d.setAttribute('role', 'alert'); d.textContent = text; d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:100px;padding:14px 16px;border-radius:14px;background:#12161C;color:#fff;font:600 16px/22px Barlow,sans-serif'; d.onclick = () => d.remove(); document.body.append(d); return d; }

async function backup() {
  const n = new Date(), name = 'training-backup-' + n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0') + '.json';
  const file = new File([JSON.stringify({ app: 'training', version: 1, saved: n.toISOString(), ...pick(current, DATA) })], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true;
}
async function readFile(file) { try { const x = JSON.parse(await file.text()); return { data: x && x.app === 'training' && valid(x) ? clean(x) : null }; } catch (e) { return { data: null }; } }
function restore(x) { const s = { own: [], water: {}, weights: [], showBw: true, ...pick(x, DATA.filter((k) => x[k] !== undefined)), clocks: {}, drafts: {}, backed: Date.parse(x.saved) || 0 }; start(s); }
const paste = async () => { try { return await navigator.clipboard.readText(); } catch (e) { return null; } };

// Screen stays on while a timer runs; a beep when it ends.
let lock = null, wanting = false, sound = null, beepAt = 0, beepT = 0;
async function wake() { if (wanting && !lock && document.visibilityState === 'visible' && navigator.wakeLock) { try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); if (!wanting) lock.release(); } catch (e) { lock = null; } } }
function beep() { if (!sound) return; [0, 0.25, 0.5].forEach((d) => { const o = sound.createOscillator(), g = sound.createGain(); o.frequency.value = 880; g.gain.value = 0.3; o.connect(g).connect(sound.destination); o.start(sound.currentTime + d); o.stop(sound.currentTime + d + 0.14); }); }
function timers(ends) {
  wanting = ends.length > 0; if (wanting) wake(); else if (lock) lock.release();
  const next = Math.min(...ends);
  if (next !== beepAt) { clearTimeout(beepT); beepAt = next; if (Number.isFinite(next)) beepT = setTimeout(beep, next - Date.now()); }
}
document.addEventListener('visibilitychange', wake);
const unlock = () => { const A = window.AudioContext || window.webkitAudioContext; if (A && !sound) sound = new A(); if (sound && sound.state !== 'running') sound.resume().catch(() => {}); };
['touchend', 'click'].forEach((k) => document.addEventListener(k, unlock));

const el = document.getElementById('app'); let round = 0;
function start(saved) { last = null; render(h(App, { key: ++round, saved, onChange: save, onTimers: timers, onBackup: backup, onRead: readFile, onRestore: restore, onPaste: paste }), el); }
start(load());
if (damaged) alertBar('Your saved data was damaged, so the app started empty. Restore your last backup in Settings.');
// The same app open in a second tab: take over what was saved there.
window.addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { skip = true; start(load()); } });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
