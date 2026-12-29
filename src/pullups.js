// Counts the pull-ups and chin-ups logged as strength sets, per week. The goal is a number of days, not reps.
export const GOAL = 4;
const kindOf = (n) => /chin[\s-]?up/i.test(n) ? 'chin' : /pull[\s-]?up/i.test(n) ? 'pull' : '';
const word = (n, one) => n + ' ' + one + (n === 1 ? '' : 's');
export function pullWeek(sessions, week, today) {
  const cells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => ({ l, day: week * 7 + i, n: 0 })), sum = { pull: 0, chin: 0 };
  sessions.forEach((s) => {
    const c = cells[s.day - week * 7]; if (!c || s.sport !== 'strength') return;
    (s.items || []).forEach((i) => { const k = kindOf(i.n); if (k) ((s.log || {})[i.n] || []).forEach((x) => { c.n += x.r; sum[k] += x.r; }); });
  });
  const days = cells.filter((c) => c.n).length, total = sum.pull + sum.chin;
  return {
    days, total, tag: days >= GOAL ? word(days, 'day') : days + ' of ' + GOAL + ' days', tagBg: days >= GOAL ? '#FFC61A' : '#E9EDF1',
    text: total ? [sum.pull && word(sum.pull, 'pull-up'), sum.chin && word(sum.chin, 'chin-up')].filter(Boolean).join(', ') : 'None logged ' + (days || week !== Math.floor(today / 7) ? 'this week' : 'yet'),
    cells: cells.map((c) => ({ l: c.l, n: c.n || '', bg: c.n ? '#12161C' : '#E9EDF1', edge: c.day === today ? '#12161C' : 'transparent' }))
  };
}
