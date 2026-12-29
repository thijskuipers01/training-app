// Food: what was eaten, the search list (NEVO), and the food side of Progress.
export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const num = (v) => Math.max(0, parseFloat(String(v === undefined || v === null ? '' : v).replace(',', '.')) || 0);
const r1 = (v) => Math.round(v * 10) / 10;
const big = (v) => Math.round(v).toLocaleString('en');
const unitOf = (f, g) => f.u === 'portion' ? (g === 1 ? 'portion' : 'portions') : f.u;
const amount = (f, g) => r1(g) + ' ' + unitOf(f, g);
const step = (f) => f.u === 'portion' ? 0.5 : f.g <= 30 ? 5 : f.u === 'ml' ? 25 : 10;

// rows: [code, English, Dutch, kcal, protein, carbs, fat, is it in ml, first guess of a portion]
export const makeIndex = (rows) => rows.map((x) => { const en = plain(x[1]), nl = plain(x[2]); return { x, en, nl, old: plain(x[9] || ''), all: ' ' + en + ' ' + nl + ' ' + plain(x[9] || '') }; });
// Words people use, and what the list calls them.
const ALSO = { breast: 'fillet', borst: 'filet', kipfilet: 'kip filet', eggs: 'egg', eieren: 'ei', oatmeal: 'oat', oats: 'oat', bananas: 'banana', apples: 'apple', fries: 'chips', beef: 'beef', skimmed: 'low fat', semiskimmed: 'semi-skimmed', cola: 'cola', muesli: 'muesli' };
export function search(index, text, limit = 30) {
  const typed = plain(text).split(/\s+/).filter(Boolean); if (!typed.length) return [];
  const first = find(index, typed, limit), other = typed.flatMap((w) => (ALSO[w] || w).split(' '));
  return other.join(' ') === typed.join(' ') ? first : [...first, ...find(index, other, limit).filter((r) => !first.some((y) => y.key === r.key))].slice(0, limit);
}
// Special versions come after the ordinary food.
const SPECIAL = /bakmix|baking mix|tosti|toasted|broodje gezond|glutenvrij|gluten|koolhydraatverl|natriumarm|low sodium|onbereid|unprepared/;
function find(index, words, limit) {
  const out = [];
  for (const it of index) {
    if (!words.every((w) => it.all.includes(w))) continue;
    const has = (t) => t && words.every((w) => t.includes(w)), inEn = has(it.en);
    const rate = (name) => {
      let n = name.length / 40 + (SPECIAL.test(name) && !SPECIAL.test(words.join(' ')) ? 4 : 0) + (name.startsWith(words[0]) ? 0 : 3);
      words.forEach((w) => { if (!new RegExp('(^|[^a-z])' + w.replace(/[^a-z0-9]/g, '.') + '($|[^a-z])').test(name)) n += (' ' + name).includes(' ' + w) ? 1 : 4; });
      return n;
    };
    const score = Math.min(...[it.en, it.nl, it.old].filter(has).map(rate), 20);
    out.push([score, it, inEn]);
  }
  return out.sort((a, b) => a[0] - b[0]).slice(0, limit).map(([, it, inEn]) => ({ key: 'n' + it.x[0], n: inEn ? it.x[1] : it.x[2], k: it.x[3], p: it.x[4], c: it.x[5], f: it.x[6], u: it.x[7] ? 'ml' : 'g', b: 100, g: it.x[8] }));
}

// Turns an Open Food Facts answer into a food, or null when it has no calories.
export function fromOff(p, code) {
  const n = (p && p.nutriments) || {}, k = n['energy-kcal_100g'] !== undefined ? +n['energy-kcal_100g'] : n['energy_100g'] !== undefined ? +n['energy_100g'] / 4.184 : NaN;
  if (!Number.isFinite(k)) return null;
  const name = (p.product_name_nl || p.product_name || '').trim(), brand = String(p.brands || '').split(',')[0].trim(), ml = /ml|cl|l$/i.test(p.product_quantity_unit || '');
  const g = num(p.serving_quantity);
  return { n: (brand && !plain(name).includes(plain(brand)) ? brand + ' ' : '') + (name || 'Product ' + code), k: r1(k), p: r1(num(n.proteins_100g)), c: r1(num(n.carbohydrates_100g)), f: r1(num(n.fat_100g)), u: ml ? 'ml' : 'g', b: 100, g: g > 0 && g <= 1000 ? g : 100 };
}

export const mealNow = () => { const h = new Date().getHours(); return h < 11 ? 0 : h < 15 ? 1 : h >= 17 && h < 22 ? 2 : 3; };

export function foodVals(app, s, set, c) {
  const { TODAY, CW, DAYS, at, short, longDate, weekName, on, GO } = c;
  const F = s.foods, day = s.foodDay;
  const of = (x, k) => { const f = F[x.f]; return f ? f[k] * x.g / f.b : 0; };
  const sum = (k, l) => l.reduce((a, x) => a + of(x, k), 0);
  const eat = s.eaten.filter((x) => x.d === TODAY), fe = s.eaten.filter((x) => x.d === day);
  const same = (d, m, key) => (x) => x.d === d && x.m === m && x.f === key;
  // Puts a food in a meal; g = null takes it out.
  const put = (m, key, food, g, more) => {
    const hit = same(day, m, key);
    if (g === null) return set({ eaten: s.eaten.filter((x) => !hit(x)), ...more });
    const f = { ...(F[key] || food) }; if (g > 0) f.g = g;
    set({ foods: { ...F, [key]: f }, eaten: s.eaten.some(hit) ? s.eaten.map((x) => hit(x) ? { ...x, g } : x) : [...s.eaten, { d: day, m, f: key, g }], ...more });
  };
  const editor = (m, key, x) => { const f = F[key], id = m + key, st = step(f); return {
    text: s.amt && s.amt.id === id ? s.amt.t : String(r1(x.g)), unit: f.u === 'portion' ? '×' : f.u, kcal: big(of(x, 'k')) + ' kcal',
    type: (ev) => put(m, key, f, num(ev.target.value), { amt: { id, t: ev.target.value } }),
    less: () => put(m, key, f, x.g - st > 0 ? r1(x.g - st) : null, { amt: null }), more: () => put(m, key, f, r1(x.g + st), { amt: null }), remove: () => put(m, key, f, null, { amt: null, openFood: '' }) }; };
  // Add food
  const q = s.fq.trim(), here = s.eaten.filter((x) => x.d === day && x.m === s.meal);
  const mine = {}; s.eaten.forEach((x) => { if (x.m === s.meal && x.d > TODAY - 60 && F[x.f]) mine[x.f] = (mine[x.f] || 0) + 1 + (x.d - TODAY + 60) / 1000; });
  let rows;
  if (q.length > 1) {
    const w = plain(q).split(/\s+/), own = Object.keys(F).filter((k) => w.every((y) => plain(F[k].n).includes(y))).slice(0, 8);
    rows = [...own.map((k) => ({ key: k, ...F[k] })), ...(app.props.index ? search(app.props.index, q).filter((r) => !own.includes(r.key)) : [])];
  } else {
    const keys = [...here.map((x) => x.f).reverse(), ...Object.keys(mine).sort((a, b) => mine[b] - mine[a])];
    rows = [...new Set(keys)].filter((k) => F[k]).slice(0, Math.max(15, here.length)).map((k) => ({ key: k, ...F[k] }));
  }
  const prevDay = Math.max(-1e9, ...s.eaten.filter((x) => x.m === s.meal && x.d < day && x.d > day - 8).map((x) => x.d)), before = s.eaten.filter((x) => x.d === prevDay && x.m === s.meal && F[x.f]);
  const qa = s.qa, setQ = (o) => set({ qa: { ...qa, ...o } }), qk = num(qa.k);
  // Progress
  const mk = s.showKcal ? 'k' : 'p', goal = s.showKcal ? s.kcalGoal : s.proteinGoal, H = 130;
  const week = (w) => DAYS.map((_, i) => { const dd = w * 7 + i, l = s.eaten.filter((x) => x.d === dd); return { dd, has: l.length > 0, v: sum(mk, l), p: sum('p', l) }; });
  const avg = (l, k) => l.length ? l.reduce((a, x) => a + x[k], 0) / l.length : 0, full = (l) => l.filter((x) => x.has && x.dd < TODAY);
  const w0 = week(s.pw), f0 = full(w0), top = Math.max(goal * 1.1, ...w0.map((x) => x.v)), wk = [-5, -4, -3, -2, -1, 0].map((k) => avg(full(week(CW + k)), 'v')), wTop = Math.max(1, ...wk);
  const back = () => ({ scr: s.back === 'today' ? 'today' : 'food', tab: s.back === 'today' ? 'today' : 'food', scanning: false, quickOpen: false, scanMsg: '', amt: null, fq: '', eaten: s.eaten.filter((x) => x.g > 0) });
  const open = (m, from, d) => set({ scr: 'addfood', back: from, foodDay: d, meal: m, fq: '', toast: '', won: null, amt: null, scanMsg: '', scanning: false, quickOpen: false });
  return {
    kcal: big(sum('k', eat)), kcalGoal: big(s.kcalGoal), kcalPct: Math.min(100, sum('k', eat) / s.kcalGoal * 100) + '%', showKcal: s.showKcal, protein: big(sum('p', eat)), proteinGoal: s.proteinGoal, addFoodNow: () => open(mealNow(), 'today', TODAY),
    foodDate: day === TODAY ? 'Today' : day === TODAY - 1 ? 'Yesterday' : longDate(day), fdPrev: () => set({ foodDay: day - 1, openFood: '', amt: null }), fdNext: () => set({ foodDay: Math.min(TODAY, day + 1), openFood: '', amt: null }), fdLast: day >= TODAY, fdOp: day >= TODAY ? '0.3' : '1',
    fKcal: big(sum('k', fe)), fPct: Math.min(100, sum('k', fe) / s.kcalGoal * 100) + '%', fMacro: s.macros ? 'P ' + big(sum('p', fe)) + ' g, C ' + big(sum('c', fe)) + ' g, F ' + big(sum('f', fe)) + ' g' : 'Protein ' + big(sum('p', fe)) + ' of ' + s.proteinGoal + ' g', moreLabel: s.macros ? 'Less' : 'More', moreToggle: () => set({ macros: !s.macros }),
    meals: MEALS.map((name, m) => { const l = fe.filter((x) => x.m === m && F[x.f]); return { name, sum: l.length && s.showKcal ? big(sum('k', l)) + ' kcal' : '', addLabel: 'Add to ' + name, add: () => open(m, 'food', day), items: l.map((x) => { const id = m + x.f, op = s.openFood === id; return { name: F[x.f].n, amount: amount(F[x.f], x.g), open: op, tap: () => set({ openFood: op ? '' : id, amt: null }), e: editor(m, x.f, x) }; }) }; }),
    mealChips: MEALS.map((name, m) => ({ name, ...on(m === s.meal), pick: () => set({ meal: m, amt: null }) })), fq: s.fq, setFq: (ev) => set({ fq: ev.target.value, amt: null }), clearFq: () => set({ fq: '' }), hasFq: !!s.fq,
    foodListTitle: q.length > 1 ? (rows.length ? 'Results' : app.props.index ? 'Nothing found. Try another word, or Quick add.' : 'The food list is still loading') : rows.length ? 'Your usual ' + MEALS[s.meal].toLowerCase() : 'Search for what you ate. It will be here next time.',
    foodList: rows.map((r) => { const x = here.find((y) => y.f === r.key), g = x ? x.g : r.g; return { name: r.n, info: (x ? '' : amount(r, g) + ', ') + (s.showKcal ? big(r.k * g / r.b) + ' kcal' : r1(r.p * g / r.b) + ' g protein'), ...on(!!x), off: !x, tap: () => { if (!x) { const { key, ...f } = r; put(s.meal, key, f, g, { amt: null }); } }, e: x ? editor(s.meal, r.key, x) : {} }; }),
    canCopy: before.length > 0 && !here.length && q.length < 2, copyLabel: prevDay === day - 1 ? 'Same as the day before' : 'Same as ' + longDate(prevDay), copyText: before.map((x) => F[x.f].n).join(', '), copyDay: () => set({ eaten: [...s.eaten, ...before.map((x) => ({ ...x, d: day }))] }),
    foodDone: () => set(back()),
    scanning: s.scanning, scanLabel: s.scanning ? 'Stop scanning' : 'Scan barcode', scan: () => set({ scanning: !s.scanning, quickOpen: false, scanMsg: '', code: '' }), scanMsg: s.scanMsg, code: s.code, setCode: (ev) => set({ code: ev.target.value.replace(/\D/g, '') }), codeBad: s.code.length < 8, lookUp: () => app.onCode(s.code),
    quickOpen: s.quickOpen, quick: () => set({ quickOpen: !s.quickOpen, scanning: false, scanMsg: '', qa: { ...qa, code: '', per: 'portion' } }), qa: { n: qa.n || '', k: qa.k || '', p: qa.p || '', c: qa.c || '', f: qa.f || '' }, qaPer: [['portion', 'Per portion'], ['100', 'Per 100 g']].map(([k, name]) => ({ name, ...on((qa.per || 'portion') === k), pick: () => setQ({ per: k }) })),
    qaName: (ev) => setQ({ n: ev.target.value }), qaK: (ev) => setQ({ k: ev.target.value }), qaP: (ev) => setQ({ p: ev.target.value }), qaC: (ev) => setQ({ c: ev.target.value }), qaF: (ev) => setQ({ f: ev.target.value }), qaBad: !qk, qaLabel: qk ? 'Add' : 'Enter calories',
    qaSave: () => { if (!qk) return; const per100 = qa.per === '100', key = qa.code ? 'b' + qa.code : 'o' + Date.now(); put(s.meal, key, { n: (qa.n || '').trim() || 'Quick add', k: qk, p: num(qa.p), c: num(qa.c), f: num(qa.f), u: per100 ? 'g' : 'portion', b: per100 ? 100 : 1, g: per100 ? 100 : 1 }, per100 ? 100 : 1, { qa: {}, quickOpen: false, scanMsg: '', fq: '' }); },
    ptabs: ['Training', 'Food'].map((n) => ({ name: n, ...on(n === s.ptab), pick: () => set({ ptab: n, pw: CW }) })), pTrain: s.ptab === 'Training', pFood: s.ptab === 'Food',
    pwTitle: weekName(s.pw), pwPrev: () => set({ pw: s.pw - 1 }), pwNext: () => set({ pw: Math.min(CW, s.pw + 1) }), pwLast: s.pw >= CW, pwOp: s.pw >= CW ? '0.3' : '1',
    fAvg: f0.length ? big(avg(f0, 'v')) : '–', fAvgUnit: (s.showKcal ? 'kcal' : 'g protein') + ' a day', fAvgInfo: f0.length ? 'Average over ' + f0.length + (f0.length === 1 ? ' day' : ' days') + (s.pw === CW ? ', without today' : ' with food logged') : 'No full days logged yet', fProt: big(avg(f0, 'p')) + ' g a day, target ' + s.proteinGoal + ' g', showProt: s.showKcal && f0.length > 0,
    fLine: Math.round(goal / top * H) + 'px', fGoalText: 'Dashed line: your target of ' + big(goal) + (s.showKcal ? ' kcal' : ' g'),
    fBars: w0.map((x, i) => ({ day: DAYS[i], label: longDate(x.dd) + (x.has ? ', ' + big(x.v) : ', nothing logged'), v: x.has ? big(x.v) : '', h: (x.has ? Math.max(4, Math.round(x.v / top * H)) : 4) + 'px', c: !x.has ? '#D5DBE1' : x.dd === TODAY ? GO : '#12161C', open: () => { if (x.dd <= TODAY) set({ scr: 'food', tab: 'food', foodDay: x.dd, openFood: '' }); } })),
    fWeeks: wk.map((v, i) => ({ l: i === 5 ? 'Now' : short((CW + i - 5) * 7), v: v ? big(v) : '–', h: Math.max(3, Math.round(v / wTop * 80)) + 'px', c: i === 5 ? GO : '#12161C' })), hasWeeks: wk.some(Boolean),
    kgUp: () => set({ kcalGoal: s.kcalGoal + 50 }), kgDown: () => set({ kcalGoal: Math.max(1500, s.kcalGoal - 50) }), pgUp: () => set({ proteinGoal: s.proteinGoal + 5 }), pgDown: () => set({ proteinGoal: Math.max(40, s.proteinGoal - 5) }), kcalLabel: s.showKcal ? 'Hide calories' : 'Show calories', kcalToggle: () => set({ showKcal: !s.showKcal }),
    openAdd: (from) => open(mealNow(), from, TODAY)
  };
}
