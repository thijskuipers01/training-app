import { Component } from 'preact';
import { view } from './view.js';
import { request, toRows, goodLink } from './calendar.js';
import { WODS, findWod } from './wods.js';
import { pullWeek } from './pullups.js';
import { MEALS, foodVals, fromOff, mealNow } from './food.js';
const SPORT = {
strength: { name: 'Strength', color: '#12161C', icon: 'M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10' },
run: { name: 'Run', color: '#1D4FB8', icon: 'M14 4a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M13 8l-2 5l4 3l-1 5M11 13l-2 4H5M13 8l-4 1l-2 3M13 8l3 3l3-1' },
swim: { name: 'Swim', color: '#0E6F78', icon: 'M2 17c2 0 2 1.5 4 1.5S8 17 10 17s2 1.5 4 1.5S16 17 18 17s2 1.5 4 1.5M16 9a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0M4 13l6-6l6 6.500' },
crossfit: { name: 'CrossFit', color: '#B42A24', icon: 'M8.500 10a6.500 6.500 0 1 0 7 0M9 10l-1-4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2l-1 4z' }
};
const FOODICON = 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-8M17 13c-2 0-3-2-3-5s1-5 3-5z';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// Day numbers count from Monday 28 December 2026.
const dayOf = (t) => { const n = new Date(t); return Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(2026, 11, 28)) / 864e5); };
const dayNow = () => dayOf(Date.now());
let TODAY = dayNow();
const weekNow = () => Math.floor(TODAY / 7);
const clockNow = () => { const x = new Date(); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); };
const setText = (w, r) => w ? w + ' kg × ' + r : r + (r === 1 ? ' rep' : ' reps');
const setMini = (x) => x.w ? x.r + ' (' + x.w + ' kg)' : x.r + (x.r === 1 ? ' rep' : ' reps');
// 4 equal sets become "4 × 10 (25 kg)"; a different set gets its own part.
const setsText = (list) => { const g = []; list.forEach((x) => { const y = g[g.length - 1]; if (y && y.w === x.w && y.r === x.r) y.n++; else g.push({ ...x, n: 1 }); }); return g.map((x) => x.n + '\u00a0×\u00a0' + x.r + (x.w ? '\u00a0(' + x.w + '\u00a0kg)' : '')).join(', '); };
const MAX_SETS = 20;
const many = (n, one) => n + ' ' + one + (n === 1 ? '' : 's');
const OFF = '#D5DBE1', GO = '#FFC61A';
const at = (d) => new Date(2026, 11, 28 + d);
const wd = (d) => ((d % 7) + 7) % 7;
const short = (d) => at(d).getDate() + ' ' + MON[at(d).getMonth()] + (at(d).getFullYear() === new Date().getFullYear() || Math.abs(d - TODAY) < 120 ? '' : ' ' + at(d).getFullYear());
const longDate = (d) => LONG[wd(d)] + ' ' + at(d).getDate() + ' ' + MONTH[at(d).getMonth()];
const mmss = (v) => { const t = Math.round(v), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), x = String(t % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x; };
const num = (v) => Math.max(0, parseFloat(String(v === undefined ? '' : v).replace(',', '.')) || 0);
const typed = (v) => { const p = String(v || '').split(/[:.,]/); if (p.length > 1) return num(p[0]) * 60 + num(p[1]); const n = num(v); return Math.floor(n / 100) * 60 + n % 100; };
const mins = (t) => num(String(t).split(':')[0]) * 60 + num(String(t).split(':')[1]);
const LIB = [['Bench press', 'bar'], ['Incline bench press', 'bar'], ['Dumbbell bench press', 'dumbbell'], ['Incline dumbbell press', 'dumbbell'], ['Chest press', 'machine'], ['Cable fly', 'machine'], ['Push-up', 'body'], ['Dip', 'body'], ['Overhead press', 'bar'], ['Dumbbell shoulder press', 'dumbbell'], ['Lateral raise', 'dumbbell'], ['Face pull', 'machine'], ['Pull-up', 'body'], ['Chin-up', 'body'], ['Lat pulldown', 'machine'], ['Barbell row', 'bar'], ['Dumbbell row', 'dumbbell'], ['Seated row', 'machine'], ['Deadlift', 'bar'], ['Romanian deadlift', 'bar'], ['Back squat', 'bar'], ['Front squat', 'bar'], ['Goblet squat', 'dumbbell'], ['Leg press', 'machine'], ['Leg extension', 'machine'], ['Leg curl', 'machine'], ['Lunge', 'dumbbell'], ['Bulgarian split squat', 'dumbbell'], ['Hip thrust', 'bar'], ['Calf raise', 'machine'], ['Biceps curl', 'dumbbell'], ['Barbell curl', 'bar'], ['Hammer curl', 'dumbbell'], ['Triceps pushdown', 'machine'], ['Skull crusher', 'bar'], ['Power clean', 'bar'], ['Clean and jerk', 'bar'], ['Snatch', 'bar'], ['Thruster', 'bar'], ['Kettlebell swing', 'dumbbell'], ['Sit-up', 'body'], ['Hanging leg raise', 'body'], ['Back extension', 'body']].map(([n, kind]) => ({ n, kind }));
// 5.03 km counts as a 5 km run; 5.4 km does not.
const runName = (km) => (Math.abs(km - Math.round(km)) <= km * 0.02 && km >= 1 ? Math.round(km) : Math.round(km * 10) / 10) + ' km';
const guessKind = (n) => /barbell|squat|deadlift/i.test(n) ? 'bar' : /dumbbell|kettlebell|curl|raise/i.test(n) ? 'dumbbell' : /up$|ups$|dip|body/i.test(n) ? 'body' : 'machine';
const NOCAL = { url: '', events: [], at: 0, sent: '', err: '' };
export class App extends Component {
constructor(props) {
super(props);
const keep = props.saved || {}, lib = [...LIB, ...(keep.own || [])];
this.state = {
scr: 'today', tab: 'today', back: 'today', week: weekNow(), sessions: [], curId: 0, ex: '', w: '20', r: '10', si: null, restEnd: 0, q: '', clocks: {}, drafts: {},
water: {}, weights: [], showBw: true, backed: 0, cal: { ...NOCAL }, showKcal: true, kcalGoal: 2400, proteinGoal: 130, eaten: [], foods: {}, foodDay: TODAY, meal: mealNow(), ptab: 'Training', allB: false, bkey: '', f: this.blank('run', TODAY), order: lib.map((e) => e.n), d: {},
...keep, own: keep.own || [], lib, now: Date.now(), toast: '', trash: null, won: null, ask: false, setsT: null, bwText: null, restoring: null,
calLink: '', calMsg: '', calBusy: false, scanning: false, scanMsg: '', code: '', quickOpen: false, qa: {}, amt: null, openFood: '', macros: false, fq: '', pw: weekNow()
};
}
componentDidMount() {
let day = dayNow();
const turn = () => { const n = dayNow(); if (n !== day) { const old = day; day = n; this.setState((s) => ({ foodDay: s.foodDay === old && s.scr !== 'addfood' ? n : s.foodDay })); } };
this.wake = () => { if (document.visibilityState === 'visible') this.syncSoon(300); turn(); this.setState({ now: Date.now() }); };
this.tick = setInterval(() => { turn(); const s = this.state; if (s.restEnd || Object.values(s.clocks).some((c) => c.on) || dayNow() !== TODAY) this.setState({ now: Date.now() }); }, 500);
document.addEventListener('visibilitychange', this.wake);
this.after();
}
componentDidUpdate() { this.after(); }
connect() {
const url = this.state.calLink.trim();
if (!goodLink(url)) return this.setState({ calMsg: 'This is not the right link. It starts with https://script.google.com/macros/s/ and ends with /exec.' });
this.setState({ calMsg: '', calBusy: true });
this.sync(url);
}
// Sends the planned trainings and gets the appointments back. Runs by itself after a change and when the app opens.
async sync(fresh) {
const url = fresh || this.state.cal.url; if (!url) return;
if (this.syncing) { this.again = true; return; }
this.syncing = true; this.setState({ calBusy: true });
const body = request(this, this.state.sessions, TODAY, at), sent = JSON.stringify(body.trainings), x = await this.props.onCalendar(url, body);
this.syncing = false;
this.setState((s) => {
if (!fresh && s.cal.url !== url) return { calBusy: false };
if (x.ok) return { calBusy: false, calLink: '', calMsg: '', cal: { url, events: toRows(x.events, dayOf), at: Date.now(), sent, err: '' } };
return fresh ? { calBusy: false, calMsg: x.error } : { calBusy: false, cal: { ...s.cal, err: 'Not synced. ' + x.error } };
});
if (this.again) { this.again = false; this.sync(); }
}
syncSoon(wait) { clearTimeout(this.soon); this.soon = setTimeout(() => { const s = this.state; if (s.cal.url && (Date.now() - s.cal.at > 6e5 || JSON.stringify(request(this, s.sessions, TODAY, at).trainings) !== s.cal.sent)) this.sync(); }, wait); }
after() {
if (this.seen !== this.state.sessions) { this.syncSoon(this.seen ? 3000 : 300); this.seen = this.state.sessions; }
 this.props.onChange(this.state); this.props.onTimers(this.timers()); const on = this.state.scr === 'addfood' && this.state.scanning; if (on !== this.camera) { this.camera = on; if (on) this.props.scanStart((c) => this.onCode(c), (m) => this.setState({ scanMsg: m })); else this.props.scanStop(); } }
// What the phone should do right now: keep the screen on, and beep when a timer ends.
timers() {
const s = this.state, now = Date.now(), out = [];
if (s.restEnd && s.restEnd > now) out.push(s.restEnd);
Object.entries(s.clocks).forEach(([id, c]) => { if (!c.on) return; const x = s.sessions.find((y) => y.id === +id), cap = x && this.wodOf(x).cap; out.push(cap ? c.on + (cap * 60 - c.base) * 1000 : Infinity); });
return out.filter((t) => t > now);
}
componentWillUnmount() { clearTimeout(this.soon); clearInterval(this.tick); document.removeEventListener('visibilitychange', this.wake); }
blank(sport, day) { return { id: 0, sport, day, time: day === TODAY ? clockNow() : '18:00', title: '', items: [], kind: 'Easy', km: '5', reps: 6, dist: 400, pool: 25, lengths: 40, wod: 'Fran', ownName: '', desc: '', type: 'For time', cap: '12' }; }
wodOf(s) { return WODS[s.wod] || { type: s.type || 'For time', text: s.desc || 'Your own workout', cap: s.type === 'AMRAP' ? num(s.cap) || 12 : 0 }; }
title(s) { return s.sport === 'run' ? (s.kind === 'Intervals' ? 'Interval run' : s.kind === 'Race' ? 'Race' : s.kind + ' run') : s.sport === 'swim' ? 'Swim' : s.sport === 'crossfit' ? (s.wod === 'own' ? s.ownName || 'Own workout' : s.wod) : s.title || 'Strength'; }
plan(s) { return s.sport === 'run' ? (s.kind === 'Intervals' ? s.reps + ' × ' + s.dist + ' m' : num(s.km) + ' km') : s.sport === 'swim' ? s.lengths * s.pool + ' m' : s.sport === 'crossfit' ? (this.wodOf(s).type === 'AMRAP' ? 'AMRAP, ' + this.wodOf(s).cap + ' min' : 'For time') : s.items.length + (s.items.length === 1 ? ' exercise' : ' exercises'); }
wkey(s) { return this.title(s) + (s.wod === 'own' && s.type === 'AMRAP' ? ', rounds' : ''); }
perExercise(s) { return (s.items || []).filter((i) => ((s.log || {})[i.n] || []).length).map((i) => i.n + ' ' + setsText(s.log[i.n])); }
setsOf(s) { return (s.items || []).flatMap((i) => (s.log || {})[i.n] || []); }
score(s) { const r = s.res; return this.wodOf(s).type === 'AMRAP' ? r.rounds + (r.rounds === 1 ? ' round' : ' rounds') + (r.extra ? ' + ' + r.extra : '') : mmss(r.t); }
result(s) {
const r = s.res;
if (s.sport === 'run') return r.avg ? this.plan(s) + ', average ' + mmss(r.avg) : r.km + ' km in ' + mmss(r.t);
if (s.sport === 'swim') return r.m + ' m in ' + mmss(r.t);
if (s.sport === 'crossfit') return this.score(s) + ', ' + r.rx;
const l = this.perExercise(s); return l.length > 3 ? many(l.length, 'exercise') + ', ' + many(this.setsOf(s).length, 'set') : l.join(', ');
}
seconds(s) { const r = s.res || {}; return s.sport === 'strength' ? r.dur || 0 : s.sport === 'crossfit' && this.wodOf(s).type === 'AMRAP' ? this.wodOf(s).cap * 60 : r.t || 0; }
groups(list) {
const g = {}, add = (key, up, day, v, txt) => { (g[key] = g[key] || { key, up, list: [] }).list.push({ day, v, txt }); };
list.filter((s) => s.done).sort((a, b) => a.day - b.day).forEach((s) => {
const r = s.res;
if (s.sport === 'strength') s.items.forEach((i) => { const l = (s.log || {})[i.n]; if (l && l.length) { const b = l.reduce((a, x) => x.w > a.w || (x.w === a.w && x.r > a.r) ? x : a); add(i.n, true, s.day, b.w + b.r / 1000, setText(b.w, b.r)); } });
if (s.sport === 'run' && r.t && r.km && !r.avg) add(runName(r.km) + ' run', false, s.day, r.t, mmss(r.t));
if (s.sport === 'run' && r.avg) add(s.dist + ' m repeats', false, s.day, r.avg, mmss(r.avg) + ' average');
if (s.sport === 'swim' && r.t) add(r.m + ' m swim', false, s.day, r.t, mmss(r.t));
if (s.sport === 'crossfit' && !(s.wod === 'own' && !s.ownName)) { const am = this.wodOf(s).type === 'AMRAP'; add(this.wkey(s) + (r.rx === 'Rx' ? '' : ' (scaled)'), am, s.day, am ? r.rounds + r.extra / 1000 : r.t, this.score(s)); }
});
Object.values(g).forEach((x) => { x.best = x.list.reduce((a, p) => (x.up ? p.v > a.v : p.v < a.v) ? p : a); x.last = x.list[x.list.length - 1]; });
return g;
}
lastSets(n, skip) { const c = this.state.sessions.filter((s) => s.done && s.sport === 'strength' && s.id !== skip && s.log && (s.log[n] || []).length && s.items.some((i) => i.n === n)).sort((a, b) => b.day - a.day)[0]; return c ? { day: c.day, sets: c.log[n] } : null; }
openSession(s, plan) {
const r = s.res, o = { curId: s.id, trash: null, toast: '', won: null, ask: false, si: null };
const tm = r && r.t ? { min: String(Math.floor(r.t / 60)), sec: String(Math.round(r.t) % 60).padStart(2, '0') } : { min: '', sec: '' }, note = r && r.note || '';
if (plan) { this.editPlan(s, this.state.scr); return; }
if (s.sport === 'strength') o.scr = 'strength';
if (s.sport === 'run') Object.assign(o, { scr: 'runlog', d: { ...tm, note, km: String(r ? r.km : num(s.km)), effort: r ? r.effort : '', reps: r && r.reps ? r.reps : Array(s.reps || 0).fill('') } });
if (s.sport === 'swim') Object.assign(o, { scr: 'swimlog', d: { ...tm, note, lengths: String(r ? r.m / s.pool : s.lengths), stroke: r ? r.stroke : 'Freestyle' } });
if (s.sport === 'crossfit') Object.assign(o, { scr: 'wod', d: { ...tm, note, entry: !!r || s.day < TODAY, rx: r ? r.rx : 'Rx', rounds: r && r.rounds ? String(r.rounds) : '', extra: r && r.extra ? String(r.extra) : '' } });
if (o.d) { const dr = this.state.drafts[s.id], sig = this.plan(s); if (dr) { const y = { ...dr }; if (y.sig !== sig) ['km', 'lengths', 'reps', 'rounds', 'extra'].forEach((k) => delete y[k]); o.d = { ...o.d, ...y }; } o.d.sig = sig; }
this.setState(o);
}
editPlan(s, back) { const items = s.items || []; this.setState({ wodTop: s.wod, scr: 'setup', back, trash: null, toast: '', won: null, f: { ...this.blank(s.sport, s.day), ...s }, q: '', order: [...items.map((i) => i.n), ...this.state.lib.map((x) => x.n).filter((n) => !items.some((i) => i.n === n))] }); }
async onCode(code) {
if (this.props.scanStop) this.props.scanStop();
const key = 'b' + code, add = (food) => this.setState((s) => { const f = { ...(s.foods[key] || food) }, has = s.eaten.some((x) => x.d === s.foodDay && x.m === s.meal && x.f === key); return { foods: { ...s.foods, [key]: f }, eaten: has ? s.eaten : [...s.eaten, { d: s.foodDay, m: s.meal, f: key, g: f.g }], scanning: false, code: '', fq: '', scanMsg: has ? f.n + ' is already in this meal.' : f.n + ' added. Check the amount.' }; });
if (this.state.foods[key]) return add();
this.setState({ scanning: false, scanMsg: 'Looking up ' + code + '…' });
const got = await this.props.onLookup(code), food = got.product ? fromOff(got.product, code) : null;
if (food) return add(food);
this.setState((s) => ({ code: '', scanMsg: got.offline ? 'No connection, so ' + code + ' could not be looked up. Try again later, or fill it in here.' : 'This product is not known yet. Fill it in from the label and the app will remember it.', quickOpen: true, qa: { code, per: '100', n: (got.product && (got.product.product_name_nl || got.product.product_name)) || '' } }));
}
renderVals() {
TODAY = dayNow();
const s = this.state, set = (o) => this.setState(o), CW = weekNow();
const on = (b) => b ? { on: true, bg: '#12161C', fg: '#FFFFFF' } : { on: false, bg: '#FFFFFF', fg: '#12161C' };
const chips = (list, cur, fn) => list.map((n) => ({ name: n, ...on(n === cur), pick: () => fn(n) }));
const events = s.cal.url ? s.cal.events : [];
const prog = (x) => (x.items || []).filter((i) => ((x.log || {})[i.n] || []).length >= i.sets).length;
const begun = (x) => x.sport === 'strength' ? this.setsOf(x).length > 0 : !!s.clocks[x.id];
const view = (x) => ({ isS: true, isE: false, title: this.title(x), detail: x.done ? this.result(x) : this.plan(x), time: x.time, line: x.done ? 'Done: ' + this.result(x) : x.time + ', ' + this.plan(x), action: x.sport === 'run' ? 'Log run' : x.sport === 'swim' ? 'Log swim' : !begun(x) ? 'Start' : x.sport === 'strength' ? 'Continue, ' + prog(x) + ' of ' + x.items.length + ' done' : 'Continue', color: SPORT[x.sport].color, dark: x.sport === 'strength' ? '#4A5562' : SPORT[x.sport].color, icon: SPORT[x.sport].icon, open: () => this.openSession(x, x.day > TODAY && !x.done) });
const byDay = (d) => s.sessions.filter((x) => x.day === d && !x.temp).sort((a, b) => a.time < b.time ? -1 : 1);
const td = byDay(TODAY), evDay = (d) => events.filter((e) => e.day === d);
const go = {};
['today', 'week', 'food', 'progress'].forEach((k) => { go[k] = () => set({ scr: k, tab: k, week: CW, amt: null, scanMsg: '', toast: '', won: null, trash: null, openFood: '', ...(k === 'food' ? { foodDay: TODAY } : {}) }); });
go.settings = () => set({ scr: 'settings' }); go.strength = () => set({ scr: 'strength', si: null });
go.sport = () => set({ scr: 'sport', back: s.tab, addFood: s.tab !== 'week' || s.week === CW, trash: null, toast: '', won: null, f: { ...s.f, day: s.tab === 'week' && s.week !== CW ? s.week * 7 : TODAY } });
const is = {}, tc = {};
['today', 'week', 'sport', 'setup', 'strength', 'log', 'runlog', 'swimlog', 'wod', 'food', 'addfood', 'progress', 'best', 'settings'].forEach((k) => { is[k] = s.scr === k; tc[k] = s.scr === k ? '#12161C' : '#5A6672'; });
const start = s.week * 7;
const weekName = (w) => w === CW ? 'This week' : w === CW + 1 ? 'Next week' : w === CW - 1 ? 'Last week' : short(w * 7) + ' – ' + short(w * 7 + 6);
const weekDays = DAYS.map((day, i) => { const d = start + i, rows = [...byDay(d).map(view), ...evDay(d).map((e) => ({ ...e, isS: false, isE: true }))].sort((a, b) => a.time < b.time ? -1 : 1); return { day, date: at(d).getDate(), border: d === TODAY ? '#12161C' : '#FFFFFF', rows, empty: !rows.length, addLabel: 'Add training on ' + LONG[i], add: () => set({ scr: 'sport', back: 'week', addFood: false, f: { ...s.f, day: d }, toast: '', won: null }) }; });
const wk = s.sessions.filter((x) => x.day >= start && x.day < start + 7 && !x.temp), wkDone = wk.filter((x) => x.done);
const f = s.f, setF = (o) => set({ f: { ...f, ...o } });
const cur = s.sessions.find((x) => x.id === s.curId) || { ...this.blank('strength', TODAY), id: -1 };
const curItems = cur.items || [], curLog = cur.log || {};
const upd = (id, o) => s.sessions.map((x) => x.id === id ? { ...x, ...o } : x);
const main = s.tab === 'week' ? 'week' : 'today';
const finish = (res, big, sub) => {
const n = { ...cur, done: true, temp: false, res }, before = this.groups(s.sessions.filter((x) => x.id !== cur.id)), mine = this.groups([n]);
let best = '';
Object.values(mine).forEach((g) => { const b = before[g.key]; if (b && !best && (g.up ? g.best.v > b.best.v : g.best.v < b.best.v)) best = 'Your best ' + g.key + (g.up ? '' : ', ' + (() => { const df = Math.max(1, Math.round(b.best.v - g.best.v)); return df > 59 ? mmss(df) : df + (df === 1 ? ' second' : ' seconds'); })() + ' faster'); });
const clocks = { ...s.clocks }; delete clocks[cur.id]; const drafts = { ...s.drafts }; delete drafts[cur.id];
set({ sessions: upd(cur.id, { done: true, temp: false, res }), scr: main, clocks, drafts, restEnd: 0, ask: false, trash: null, toast: '', won: { title: this.title(n), big, sub, best } });
};
const saveForm = (temp) => { const id = f.id || Math.max(Date.now(), ...s.sessions.map((x) => x.id + 1)), n = { ...f, id, log: f.log || {}, temp: f.id ? f.temp : temp }; return { n, sessions: f.id ? upd(f.id, n) : [...s.sessions, n] }; };
const savePlan = () => { const { n, sessions } = saveForm(false); n.temp = false; set({ sessions, trash: null, scr: 'week', tab: 'week', week: Math.floor(n.day / 7), toast: this.title(n) + ' saved for ' + LONG[wd(n.day)] }); };
const startNow = () => { const { n, sessions } = saveForm(true); this.setState({ sessions }); this.openSession(n); };
const leave = () => { const drop = cur.temp && !cur.done && !this.setsOf(cur).length && !s.clocks[cur.id] && !s.drafts[cur.id]; const drafts = { ...s.drafts }; if (cur.done) delete drafts[cur.id]; set({ scr: main, drafts, sessions: drop ? s.sessions.filter((x) => x.id !== cur.id) : cur.temp ? upd(cur.id, { temp: false }) : s.sessions, ask: false }); };
const kindOf = (n) => (s.lib.find((x) => x.n === n) || { kind: 'machine' }).kind;
const q = s.q.trim(), setItems = (items) => setF({ items });
const library = s.order.filter((n) => n.toLowerCase().includes(q.toLowerCase())).map((n) => { const it = f.items.find((i) => i.n === n); const got = ((f.log || {})[n] || []).length, chg = (d) => { if (it.sets + d >= got) setItems(it.sets + d < 1 ? f.items.filter((i) => i.n !== n) : f.items.map((i) => i.n === n ? { ...i, sets: Math.min(MAX_SETS, i.sets + d) } : i)); }; return { n, label: n + (it && got ? ', ' + got + ' logged' : ''), ...on(!!it), off: !it, sets: !it ? '' : s.setsT && s.setsT.n === n ? s.setsT.t : String(it.sets), setsWord: it && it.sets === 1 ? 'set' : 'sets', setsName: 'Sets of ' + n, typeSets: (ev) => { const t = ev.target.value.replace(/\D/g, '').slice(0, 2), v = Math.min(MAX_SETS, Math.max(1, got, +t)); set({ setsT: { n, t: +t > MAX_SETS ? String(MAX_SETS) : t }, ...(+t ? { f: { ...f, items: f.items.map((i) => i.n === n ? { ...i, sets: v } : i) } } : {}) }); }, endSets: () => set({ setsT: null }), less: () => chg(-1), more: () => chg(1), toggle: () => { if (!it) setItems([...f.items, { n, sets: 3 }]); } }; });
const logOf = (n) => curLog[n] || [];
const items = curItems.map((i) => { const l = logOf(i.n), p = this.lastSets(i.n, cur.id), full = l.length >= i.sets, part = l.length > 0 && !full; return { n: i.n, target: l.length ? setsText(l) : i.sets + (i.sets === 1 ? ' set' : ' sets') + (p ? ', last time ' + setText(p.sets[0].w, p.sets[0].r) : ', first time'), status: full ? 'Done' : part ? l.length + ' of ' + i.sets : 'Start', bg: full ? 'transparent' : '#FFFFFF', fg: full ? '#4A5562' : '#12161C', border: full ? '#B9C2CB' : part ? '#12161C' : '#FFFFFF', open: () => { const y = l[l.length - 1] || (p && p.sets[0]) || { w: { dumbbell: 5, body: 0 }[kindOf(i.n)] === undefined ? 20 : { dumbbell: 5, body: 0 }[kindOf(i.n)], r: 10 }; set({ scr: 'log', ex: i.n, w: String(y.w), r: String(y.r), si: null, ask: false }); } }; });
const dn = prog(cur), nSets = this.setsOf(cur).length, allDone = curItems.length > 0 && dn === curItems.length;
const kind = kindOf(s.ex), item = curItems.find((i) => i.n === s.ex) || { sets: 3 }, l = logOf(s.ex), fullEx = l.length >= item.sets, ed = s.si !== null && s.si < l.length;
const step = kind === 'dumbbell' ? 1 : 2.5, minW = kind === 'bar' ? 20 : 0, w = num(s.w), reps = Math.round(num(s.r));
const prev = this.lastSets(s.ex, cur.id), setBad = (!reps || !/^\s*\d/.test(s.w)) && (ed || !fullEx);
const plates = [], per = []; let left = (w - 20) / 2;
[[25, '#C8322B', 86, 18], [20, '#1D4FB8', 86, 16], [15, '#E5AE00', 76, 14], [10, '#23804A', 64, 13], [5, '#FFFFFF', 50, 12], [2.5, '#12161C', 40, 9], [1.25, '#6B7682', 32, 7]].forEach(([kg, c, h, pw]) => { while (left >= kg && plates.length < 9) { plates.push({ c, h: h + 'px', w: pw + 'px', b: c === '#FFFFFF' ? '2px solid #6B7682' : '0' }); per.push(kg); left -= kg; } });
const putLog = (v, more) => set({ sessions: upd(cur.id, { log: { ...curLog, [s.ex]: v }, began: cur.began || Date.now(), ended: Date.now() }), ...more });
const rest = s.restEnd ? Math.max(0, Math.ceil((s.restEnd - s.now) / 1000)) : 0;
const d = s.d, setD = (o, more) => { const y = { ...d, sig: this.plan(cur), ...o }; set({ d: y, drafts: { ...s.drafts, [cur.id]: y }, ...more }); }, typeD = (k) => (ev) => setD({ [k]: ev.target.value });
const t = num(d.min) * 60 + num(d.sec), km = num(d.km), metres = Math.round(num(d.lengths)) * (cur.pool || 25);
const isInt = cur.sport === 'run' && cur.kind === 'Intervals', repT = (d.reps || []).map(typed).filter(Boolean), avg = repT.length ? repT.reduce((a, x) => a + x, 0) / repT.length : 0;
const runBad = isInt ? !avg : !t || !km, swimBad = !t || !metres;
const wod = this.wodOf(cur), amrap = wod.type === 'AMRAP', ck = s.clocks[cur.id], capS = (wod.cap || 0) * 60;
let el = ck ? ck.base + (ck.on ? Math.max(0, (s.now - ck.on) / 1000) : 0) : 0; if (capS) el = Math.min(el, capS);
const running = !!(ck && ck.on) && !(capS && el >= capS), entry = !running && (!!d.entry || el > 0);
const setClock = (c, more) => setD(more, { now: Date.now(), clocks: { ...s.clocks, [cur.id]: c } });
const startClock = () => setClock({ base: el, on: Date.now() }, { entry: false });
const stopClock = () => { const e2 = Math.floor(el); setClock({ base: e2, on: 0 }, { entry: true, ...(amrap ? {} : { min: String(Math.floor(e2 / 60)), sec: String(e2 % 60).padStart(2, '0') }) }); };
const rounds = Math.round(num(d.rounds)), extra = Math.round(num(d.extra)), wodBad = entry && (amrap ? !rounds && !extra : !t);
const saveWod = () => { const res = amrap ? { rounds, extra, rx: d.rx, note: d.note } : { t, rx: d.rx, note: d.note }; finish(res, this.score({ ...cur, res }), d.rx + (d.note ? ', ' + d.note : '')); };
const grp = this.groups(s.sessions), wg = cur.wod === 'own' && !cur.ownName ? null : grp[this.wkey(cur)];
const tw = s.sessions.filter((x) => x.day >= CW * 7 && x.day < CW * 7 + 7 && x.done), dc = (k) => tw.filter((x) => x.sport === k), r1 = (v) => Math.round(v * 10) / 10;
const tot = { strength: many(dc('strength').length, 'training') + ', ' + many(dc('strength').flatMap((x) => this.setsOf(x)).length, 'set'), run: r1(dc('run').reduce((a, x) => a + x.res.km, 0)) + ' km', swim: dc('swim').reduce((a, x) => a + x.res.m, 0) + ' m', crossfit: dc('crossfit').length + (dc('crossfit').length === 1 ? ' workout' : ' workouts') };
const hrs = [-5, -4, -3, -2, -1, 0].map((k) => r1(s.sessions.filter((x) => x.done && Math.floor(x.day / 7) === CW + k).reduce((a, x) => a + this.seconds(x), 0) / 3600)), top = Math.max(1, ...hrs);
const gl = Object.values(grp).sort((a, b) => b.last.day - a.last.day), g = grp[s.bkey] || gl[0];
let bd = { list: [] };
if (g) { const vs = g.list.map((p) => Math.floor(g.up ? p.v : p.v)), lo = Math.min(...vs), hi = Math.max(...vs), pt = g.list.map((p, i) => [Math.round(12 + i * 294 / Math.max(1, vs.length - 1)), Math.round(hi === lo ? 75 : 132 - ((g.up ? p.v : p.v) - lo) / (hi - lo) * 114)]).map(([a, b]) => [a, Math.max(12, Math.min(138, b))]); bd = { name: g.key, best: g.best.txt.replace(' average', ''), sub: 'Your best, ' + short(g.best.day), chart: g.list.length > 1, points: pt.map((p) => p.join(',')).join(' '), cx: pt[pt.length - 1][0], cy: pt[pt.length - 1][1], hint: g.up ? 'Higher is better' : 'Lower is faster', alt: g.key + ' from ' + g.list[0].txt + ' to ' + g.last.txt, list: [...g.list].reverse().map((p) => ({ date: short(p.day), v: p.txt })) }; }
const inside = ['strength', 'runlog', 'swimlog', 'wod'].includes(s.back) && (f.day <= TODAY || f.done), saveBack = () => { const { n, sessions } = saveForm(f.temp); this.setState({ sessions }); this.openSession(n); };
const wtr = s.water[TODAY] || 0, lastW = [...s.weights].sort((a, b) => a.d - b.d).pop();
const fv = foodVals(this, s, set, { TODAY, CW, DAYS, at, short, longDate, weekName, on, GO });
const pullBars = [-5, -4, -3, -2, -1, 0].map((k) => pullWeek(s.sessions, CW + k, TODAY)), pullTop = Math.max(1, ...pullBars.map((x) => x.total));
const setupBad = f.sport === 'strength' ? !f.items.length : f.sport === 'run' && f.kind !== 'Intervals' ? !num(f.km) : false, fw = Math.floor(f.day / 7);
const busyEv = evDay(f.day).filter((e) => !e.all), clash = busyEv.find((e) => mins(f.time) < mins(e.end) && mins(f.time) + 60 > mins(e.time));
const timeNow = () => { const x = new Date(); return x.getHours() + ':' + String(x.getMinutes()).padStart(2, '0'); };
return {
...fv, is, tc, go, tabs: is.today || is.week || is.food || is.progress, toast: s.toast, canUndo: !!s.trash, undoDelete: () => set({ sessions: [...s.sessions.filter((x) => x.id !== s.trash.id), s.trash], trash: null, toast: 'Training restored' }), hasWon: !!s.won, won: s.won || {}, closeWon: () => set({ won: null }),
goBack: () => set({ scr: s.scr === 'sport' ? s.tab : s.back }), goHome: leave,
todayNext: [...byDay(TODAY - 1).filter((x) => !x.done && begun(x)), ...td.filter((x) => !x.done)].map(view), todayDone: td.filter((x) => x.done).map(view), hasDone: td.some((x) => x.done), noneToday: !td.length, noneBg: s.sessions.length ? 'transparent' : GO, noneLabel: s.sessions.length ? 'Add a training' : 'Add your first training',
todayEvents: evDay(TODAY).map((e) => ({ ...e, time: e.time || 'All day' })).sort((a, b) => (a.all ? '' : a.time) < (b.all ? '' : b.time) ? -1 : 1), hasEvents: evDay(TODAY).length > 0,
waterText: wtr < 4 ? wtr * 250 + ' ml' : wtr / 4 + (wtr === 4 ? ' litre' : ' litres'), waterUp: () => set({ water: { ...s.water, [TODAY]: wtr + 1 } }), waterDown: () => set({ water: { ...s.water, [TODAY]: Math.max(0, wtr - 1) } }),
pw1: { ...pullWeek(s.sessions, s.week, TODAY), show: s.week <= CW }, pw2: pullWeek(s.sessions, CW, TODAY), pullBars: pullBars.map((x, i) => ({ v: x.total, d: x.days + ' d', l: i === 5 ? 'Now' : short((CW + i - 5) * 7), h: Math.max(3, Math.round(x.total / pullTop * 80)) + 'px', c: i === 5 ? GO : '#12161C' })), hasPulls: pullBars.some((x) => x.total),
weekTitle: weekName(s.week), weekInfo: wk.length ? wkDone.length + ' of ' + wk.length + ' trainings done' : 'Nothing planned', weekPrev: () => set({ week: s.week - 1, toast: '', won: null }), weekNext: () => set({ week: s.week + 1, toast: '', won: null }), weekDays,
addDay: longDate(f.day), sports: [...Object.keys(SPORT).map((k) => ({ ...SPORT[k], pick: () => set({ scr: 'setup', back: 'sport', f: this.blank(k, f.day), q: '', order: s.lib.map((x) => x.n) }) })), ...(s.addFood === true ? [{ name: 'Food', color: '#5A6672', icon: FOODICON, pick: () => fv.openAdd('food') }] : [])],
f: { ...f, isRun: f.sport === 'run' && !f.done, isSwim: f.sport === 'swim' && !f.done, isCf: f.sport === 'crossfit' && !f.done, isStr: f.sport === 'strength', isInt: f.kind === 'Intervals', notInt: f.kind !== 'Intervals', own: f.wod === 'own', isAmrap: f.type === 'AMRAP' },
setupTitle: SPORT[f.sport].name, fWeek: weekName(fw), fPrev: () => setF({ day: f.day - 7 }), fNext: () => setF({ day: f.day + 7 }),
dayChips: DAYS.map((day, i) => { const dd = fw * 7 + i, o = on(dd === f.day); return { day, date: at(dd).getDate(), label: longDate(dd), ...o, dot: byDay(dd).length ? o.fg : 'transparent', pick: () => setF({ day: dd }) }; }),
busy: clash ? 'Overlaps with ' + clash.name : busyEv.length ? 'Busy at ' + busyEv.map((x) => x.time).join(', ') : s.cal.url && f.day >= CW * 7 - 7 && f.day < TODAY + 35 ? 'Agenda is free' : '', setTime: (ev) => setF({ time: ev.target.value }),
runKinds: chips(['Easy', 'Long', 'Intervals', 'Race'], f.kind, (k) => setF({ kind: k })), setKm: (ev) => setF({ km: ev.target.value }), kmUp: () => setF({ km: String(num(f.km) + 1) }), kmDown: () => setF({ km: String(Math.max(1, num(f.km) - 1)) }), repUp: () => setF({ reps: Math.min(20, f.reps + 1) }), repDown: () => setF({ reps: Math.max(1, f.reps - 1) }),
intDists: [200, 400, 800, 1000].map((n) => ({ name: n + ' m', ...on(n === f.dist), pick: () => setF({ dist: n }) })),
pools: [25, 50].map((n) => ({ name: n + ' m pool', ...on(n === f.pool), pick: () => setF({ pool: n, lengths: Math.max(1, Math.round(f.lengths * f.pool / n)) }) })), fMetres: f.lengths * f.pool, lenUp: () => setF({ lengths: f.lengths + 100 / f.pool }), lenDown: () => setF({ lengths: Math.max(100 / f.pool, f.lengths - 100 / f.pool) }),
wods: Object.keys(WODS).filter((k) => findWod(k, q)).sort((a, b) => (b === s.wodTop) - (a === s.wodTop)).map((k) => ({ name: k, short: WODS[k].short, moves: WODS[k].text.split('\n').filter((x) => !x.endsWith(':')).join(', '), ...on(f.wod === k), pick: () => setF({ wod: k }) })), ownWod: { ...on(f.wod === 'own'), pick: () => setF({ wod: f.wod === 'own' ? 'Fran' : 'own' }) }, noWods: !Object.keys(WODS).some((k) => findWod(k, q)),
scoreTypes: ['For time', 'AMRAP'].map((n) => ({ name: n === 'AMRAP' ? 'Max rounds (AMRAP)' : n, ...on(n === f.type), pick: () => setF({ type: n }) })), setCap: (ev) => setF({ cap: ev.target.value }), setOwnName: (ev) => setF({ ownName: ev.target.value }), setDesc: (ev) => setF({ desc: ev.target.value }), setTitle: (ev) => setF({ title: ev.target.value }),
q: s.q, setQ: (ev) => set({ q: ev.target.value }), library, canAdd: q.length > 1 && !s.lib.some((x) => x.n.toLowerCase() === q.toLowerCase()), addOwn: () => set({ own: [...s.own, { n: q, kind: guessKind(q) }], lib: [...s.lib, { n: q, kind: guessKind(q) }], order: [q, ...s.order], f: { ...f, items: [...f.items, { n: q, sets: 3 }] }, q: '' }),
setupBoth: f.day === TODAY && !setupBad && !f.done && !inside, savePlan, setupBad, setupBg: setupBad ? OFF : GO, setupMain: () => { if (!setupBad) (inside ? saveBack : f.day > TODAY || f.done ? savePlan : startNow)(); }, setupMainLabel: setupBad ? (f.sport === 'run' ? 'Enter a distance' : 'Pick an exercise') : inside ? 'Save changes' : f.day > TODAY || f.done ? 'Save plan' : f.day < TODAY ? 'Log result' : f.sport === 'run' || f.sport === 'swim' ? 'Log it now' : 'Start now',
remove: () => set({ trash: s.sessions.find((x) => x.id === f.id), clocks: Object.fromEntries(Object.entries(s.clocks).filter(([k]) => +k !== f.id)), drafts: Object.fromEntries(Object.entries(s.drafts).filter(([k]) => +k !== f.id)), restEnd: s.curId === f.id ? 0 : s.restEnd, sessions: s.sessions.filter((x) => x.id !== f.id), scr: main, toast: this.title(f) + ' deleted' }),
editSession: () => this.editPlan(cur, s.scr),
cur: { title: this.title(cur) }, curPlan: this.plan(cur), strInfo: nSets ? dn + ' of ' + curItems.length + ' done' : 'Start with any exercise', items,
asking: s.ask, notAsking: !s.ask, askText: 'Finish with ' + dn + ' of ' + curItems.length + ' done?', keepGoing: () => set({ ask: false }), noSets: !nSets, finishBg: allDone ? GO : 'transparent', finishFg: nSets ? '#12161C' : '#5A6672', finishLabel: nSets ? 'Finish training' : 'No sets logged yet',
askFinish: () => { if (nSets) allDone ? this.fin(finish, cur) : set({ ask: true }); }, finishStr: () => this.fin(finish, cur), doneCount: dn + ' of ' + curItems.length,
ex: s.ex, last: prev ? 'Last time, ' + short(prev.day) + ': ' + setsText(prev.sets) : 'First time', isBar: kind === 'bar', plates, perSide: per.length ? per.join(' + ') + ' kg' : 'Empty bar', w: s.w, r: s.r, setW: (ev) => set({ w: ev.target.value }), setR: (ev) => set({ r: ev.target.value }),
wUp: () => set({ w: String(w + step) }), wDown: () => set({ w: String(Math.max(minW, w - step)) }), rUp: () => set({ r: String(reps + 1) }), rDown: () => set({ r: String(Math.max(1, reps - 1)) }),
setOrder: Math.max(item.sets, l.length) > 6 ? '1' : '0', setCols: (() => { const n = Math.max(item.sets, l.length) + (fullEx && !ed && l.length < MAX_SETS ? 1 : 0); return n === 4 ? 2 : Math.min(3, n); })(), sets: Array.from({ length: Math.max(item.sets, l.length) }, (_, k) => { const y = l[k], now = !ed && k === l.length, sel = ed && s.si === k; return { label: 'Set ' + (k + 1), sel, text: y ? setMini(y) : now ? 'Now' : '–', bg: sel ? GO : y ? '#12161C' : now ? '#FFFFFF' : 'transparent', fg: sel ? '#12161C' : y ? '#FFFFFF' : now ? '#12161C' : '#4A5562', border: y || now ? '#12161C' : '#B9C2CB', tap: () => { if (y) set(sel ? { si: null } : { si: k, w: String(y.w), r: String(y.r) }); else set({ si: null }); } }; }).concat(fullEx && !ed && l.length < MAX_SETS ? [{ label: '+', text: 'Set', sel: false, bg: 'transparent', fg: '#12161C', border: '#12161C', tap: () => set({ sessions: upd(cur.id, { items: curItems.map((i) => i.n === s.ex ? { ...i, sets: l.length + 1 } : i) }), si: null }) }] : []),
editing: ed, editNo: ed ? s.si + 1 : 0, delSet: () => putLog(l.filter((_, k) => k !== s.si), { si: null }), resting: rest > 0 && !ed, restText: mmss(rest), restMore: () => set({ restEnd: s.restEnd + 30000 }), restSkip: () => set({ restEnd: 0 }),
doneLabel: setBad ? 'Enter weight and reps' : ed ? 'Save set ' + (s.si + 1) : fullEx ? 'Choose next exercise' : item.sets > 6 ? 'Set ' + (l.length + 1) + ' of ' + item.sets + ' done' : 'Set done', setBad, setBg: setBad ? OFF : GO, setDone: () => { if (setBad) return; const y = { w, r: Math.max(1, reps) }; if (ed) putLog(l.map((x, k) => k === s.si ? y : x), { si: null }); else if (fullEx) set({ scr: 'strength' }); else putLog([...l, y], { restEnd: Date.now() + 90000, now: Date.now() }); },
d, dKm: typeD('km'), dMin: typeD('min'), dSec: typeD('sec'), dNote: typeD('note'), dLen: typeD('lengths'), dRounds: typeD('rounds'), dExtra: typeD('extra'), dUp: () => setD({ km: String(r1(km + 0.5)) }), dDown: () => setD({ km: String(Math.max(0.5, r1(km - 0.5))) }),
runNormal: !isInt, runInt: isInt, reps: (d.reps || []).map((v, i) => ({ n: i + 1, v, set: (ev) => setD({ reps: d.reps.map((x, k) => k === i ? ev.target.value : x) }) })), intAvg: avg ? 'Average ' + mmss(avg) : '',
pace: t && km ? mmss(t / km) + ' per km' : '–', efforts: chips(['Easy', 'Steady', 'Hard', 'All out'], d.effort, (x) => setD({ effort: x })), runBad, runBg: runBad ? OFF : GO, runLabel: runBad ? (isInt ? 'Enter a repeat time' : !km ? 'Enter a distance' : 'Enter your time') : 'Save run',
saveRun: () => { if (runBad) return; const ds = r1(cur.reps * cur.dist / 100) / 10; isInt ? finish({ km: ds, t: num(d.min) * 60, avg, reps: d.reps, effort: d.effort, note: d.note }, mmss(avg), 'Average over ' + this.plan(cur)) : finish({ km, t, effort: d.effort, note: d.note }, mmss(t), km + ' km, ' + mmss(t / km) + ' per km'); },
poolText: 'Planned: ' + this.plan(cur) + ', ' + (cur.pool || 25) + ' m pool', dMetres: metres, lUp: () => setD({ lengths: String(num(d.lengths) + 2) }), lDown: () => setD({ lengths: String(Math.max(1, num(d.lengths) - 2)) }), swimPace: t && metres ? mmss(t / metres * 100) + ' per 100 m' : '–', strokes: chips(['Freestyle', 'Breast', 'Back', 'Mixed'], d.stroke, (x) => setD({ stroke: x })), swimBad, swimBg: swimBad ? OFF : GO, swimLabel: swimBad ? (metres ? 'Enter your time' : 'Enter your lengths') : 'Save swim',
saveSwim: () => { if (!swimBad) finish({ m: metres, t, stroke: d.stroke, note: d.note }, mmss(t), metres + ' m, ' + mmss(t / metres * 100) + ' per 100 m'); },
wodType: (amrap ? 'As many rounds as you can in ' + wod.cap + ' min' : 'For time') + (wg ? '. Best: ' + wg.best.txt : ''), wodText: wod.text, isAmrap: amrap && (running || entry), clock: mmss(capS ? Math.ceil(capS - el) : Math.floor(el)), showClock: running || !entry || (amrap && el > 0), showTime: entry && !amrap, showEntry: entry, canReset: entry && el > 0,
clockReset: () => { const c = { ...s.clocks }; delete c[cur.id]; setD({ entry: false, min: '', sec: '', rounds: '', extra: '' }, { clocks: c }); }, rxs: chips(['Rx', 'Scaled'], d.rx, (x) => setD({ rx: x })),
wL: running ? (amrap ? 'Stop' : '') : entry ? (el > 0 && !(capS && el >= capS) ? 'Continue' : '') : 'Enter result', wLdo: running ? stopClock : entry ? startClock : () => setD({ entry: true }),
wR: running ? (amrap ? 'Round done' : 'Stop') : !entry ? 'Start timer' : wodBad ? (amrap ? 'Enter your rounds' : 'Enter your time') : 'Save ' + (amrap ? rounds + (extra ? ' + ' + extra : rounds === 1 ? ' round' : ' rounds') : mmss(t)), wRdo: running ? (amrap ? () => setD({ rounds: String(rounds + 1) }) : stopClock) : !entry ? startClock : () => { if (!wodBad) saveWod(); }, wBad: wodBad, wBg: wodBad ? OFF : GO,
noBests: !gl.length, hasBests: gl.length > 0, bests: (s.allB ? gl : gl.slice(0, 5)).map((x) => ({ n: x.key, v: x.best.txt, date: short(x.best.day), open: () => set({ scr: 'best', bkey: x.key }) })), moreBests: gl.length > 5 && !s.allB, allBests: () => set({ allB: true }), bd,
hasTotals: tw.length > 0, totals: Object.keys(SPORT).filter((k) => dc(k).length).map((k) => ({ name: SPORT[k].name, color: SPORT[k].color, icon: SPORT[k].icon, value: tot[k] })),
bars: hrs.map((v, i) => ({ l: i === 5 ? 'Now' : short((CW + i - 5) * 7), v, h: Math.max(3, Math.round(v / top * 80)) + 'px', c: i === 5 ? GO : '#12161C' })),
showBw: s.showBw, bw: s.bwText !== null ? s.bwText : lastW ? String(lastW.v) : '', setBw: (ev) => { const x = ev.target.value, v = num(x), rest = s.weights.filter((y) => y.d !== TODAY); set({ bwText: x, weights: v >= 20 && v <= 400 ? [...rest, { d: TODAY, v }] : rest }); }, bwDate: !lastW ? 'Not filled in yet' : lastW.d === TODAY ? 'Today' : 'Last filled in ' + short(lastW.d), bwToggle: () => set({ showBw: !s.showBw }), bwLabel: s.showBw ? 'Hide body weight' : 'Show body weight',
agenda: !!s.cal.url, noAgenda: !s.cal.url, agendaText: s.calBusy ? 'Syncing…' : s.cal.err ? s.cal.err : s.cal.at ? 'Last synced ' + (dayOf(s.cal.at) === TODAY ? 'at ' : short(dayOf(s.cal.at)) + ', ') + new Date(s.cal.at).toTimeString().slice(0, 5) + '.' : '', calLink: s.calLink, setCalLink: (ev) => set({ calLink: ev.target.value }), calBad: !s.calLink.trim() || s.calBusy, calLabel: s.calBusy ? 'Connecting…' : 'Connect', connect: () => this.connect(), syncNow: () => this.sync(), calMsg: s.calMsg, agendaOff: () => set({ cal: { ...NOCAL }, calMsg: 'Disconnected. Trainings already in your calendar stay there.' }),
backupText: s.backed ? 'Last backup: ' + (Math.floor((Date.now() - s.backed) / 864e5) < 1 ? 'today' : new Date(s.backed).getDate() + ' ' + MON[new Date(s.backed).getMonth()]) + '.' : 'No backup yet.', backup: () => this.props.onBackup().then((ok) => { if (ok) set({ backed: Date.now() }); }), restore: (ev) => { const file = ev.target.files[0]; ev.target.value = ''; if (file) this.props.onRead(file).then((x) => set({ restoring: x })); },
askRestore: !!s.restoring, noAsk: !s.restoring, restoreBad: !!s.restoring && !s.restoring.data, restoreOk: !!(s.restoring && s.restoring.data), restoreText: s.restoring && s.restoring.data ? 'This backup has ' + s.restoring.data.sessions.length + ' trainings. It replaces everything in the app now.' : 'This is not a backup from this app.', restoreNo: () => set({ restoring: null }), restoreYes: () => this.props.onRestore(s.restoring.data),
todayDate: longDate(TODAY)
};
}
fin(finish, cur) { const n = this.setsOf(cur); finish({ dur: cur.res ? cur.res.dur : cur.began && dayOf(cur.began) === cur.day ? Math.min(14400, Math.max(60, Math.round(((cur.ended || cur.began) - cur.began) / 1000))) : 0 }, n.length + (n.length === 1 ? ' set' : ' sets'), this.perExercise(cur).join('\n')); }
render() { return view(this.renderVals()); }
}
