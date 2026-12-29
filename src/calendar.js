// Google Calendar, through a small script in your own Google account (tools/calendar.gs).
const p2 = (n) => String(n).padStart(2, '0');
export const iso = (date) => date.getFullYear() + '-' + p2(date.getMonth() + 1) + '-' + p2(date.getDate());
export const goodLink = (t) => /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]{20,}\/exec$/.test(t);
const minutes = (s) => s.sport === 'run' && s.kind !== 'Intervals' ? Math.max(20, Math.ceil(parseFloat(String(s.km).replace(',', '.')) * 6 / 5) * 5) : s.sport === 'swim' ? 45 : 60;

// What the script gets: every training from today up to five weeks ahead.
export function request(app, sessions, today, at) {
  const list = sessions.filter((s) => !s.temp && s.day >= today && s.day < today + 35);
  return { read: iso(at(Math.floor(today / 7) * 7 - 7)), from: iso(at(today)), to: iso(at(today + 35)), trainings: list.map((s) => ({ key: String(s.id), title: 'Training: ' + app.title(s), start: iso(at(s.day)) + 'T' + (/^\d\d:\d\d$/.test(s.time) ? s.time : '12:00'), minutes: minutes(s) || 60, text: s.sport === 'strength' ? s.items.map((i) => i.n + ', ' + i.sets + (i.sets === 1 ? ' set' : ' sets')).join('\n') : app.plan(s) })).sort((a, b) => a.key < b.key ? -1 : 1) };
}

// Turns the answer into one row per day.
export function toRows(events, dayOf) {
  const out = [], num = (t) => { const [y, m, d] = String(t).split('-').map(Number); return dayOf(new Date(y, m - 1, d, 12).getTime()); };
  (Array.isArray(events) ? events : []).forEach((e) => {
    const a = num(e.d), z = Math.min(num(e.z || e.d), a + 60); if (!Number.isFinite(a) || !Number.isFinite(z)) return;
    const name = String(e.n || 'Busy');
    for (let d = a; d <= Math.max(a, z); d++) {
      if (e.a) out.push({ day: d, time: '', end: '', name, all: true });
      else if (d > a && d === z && e.e === '00:00') continue;
      else out.push({ day: d, time: d === a ? e.t : '00:00', end: d === z && d !== a || a === z ? e.e : '23:59', name });
    }
  });
  return out;
}

export async function ask(url, body) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 40000);
  try {
    // Plain text keeps this a simple request, which is the only kind a Google script accepts from a web page.
    const r = await fetch(url, { method: 'POST', body: JSON.stringify(body), redirect: 'follow', signal: stop.signal });
    const x = await r.json(); return x && x.ok ? x : { ok: false, error: x && x.error ? 'Google said: ' + x.error : 'The answer from Google was not understood.' };
  } catch (e) { return { ok: false, error: navigator.onLine === false ? 'No internet connection.' : 'Google did not answer. Check that "Who has access" is set to Anyone.' }; } finally { clearTimeout(t); }
}
