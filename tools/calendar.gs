/**
 * Connects the training app to your own Google Calendar.
 * Put this in a new project on script.google.com and deploy it as a web app:
 * "Execute as: Me", "Who has access: Anyone". The link you get is a secret key: do not share it.
 *
 * It reads titles and times from your main calendar, and only changes events it made itself.
 */
var TAG = 'training-app';

function doGet() { return ContentService.createTextOutput('The calendar link works. Paste it into the app, under Settings.'); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    return answer(sync(JSON.parse(e.postData.contents)));
  } catch (err) {
    return answer({ ok: false, error: String(err && err.message || err) });
  } finally { lock.releaseLock(); }
}

function answer(x) { return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON); }

/** ask: { read: first day, from: today, to: day after the last, trainings: [{ key, title, start, minutes, text }] } */
function sync(ask) {
  var cal = CalendarApp.getDefaultCalendar(), zone = cal.getTimeZone();
  var at = function (text) { return Utilities.parseDate(text, zone, "yyyy-MM-dd'T'HH:mm"); };
  var show = function (d, f) { return Utilities.formatDate(d, zone, f); };
  if (!Array.isArray(ask.trainings) || ask.trainings.length > 200) throw new Error('Unexpected request');

  var wanted = {}, made = 0, changed = 0, removed = 0;
  ask.trainings.forEach(function (t) { wanted[t.key] = t; });
  cal.getEvents(at(ask.from + 'T00:00'), at(ask.to + 'T00:00')).forEach(function (ev) {
    var key = ev.getTag(TAG);
    if (!key) return;
    var t = wanted[key];
    if (!t) { if (show(ev.getStartTime(), 'yyyy-MM-dd') >= ask.from) { ev.deleteEvent(); removed++; } return; }
    delete wanted[key];
    var start = at(t.start), end = new Date(start.getTime() + t.minutes * 60000), touched = false;
    if (ev.getStartTime().getTime() !== start.getTime() || ev.getEndTime().getTime() !== end.getTime()) { ev.setTime(start, end); touched = true; }
    if (ev.getTitle() !== t.title) { ev.setTitle(t.title); touched = true; }
    if (ev.getDescription() !== t.text) { ev.setDescription(t.text); touched = true; }
    if (touched) changed++;
  });
  Object.keys(wanted).forEach(function (key) {
    var t = wanted[key], start = at(t.start);
    cal.createEvent(t.title, start, new Date(start.getTime() + t.minutes * 60000), { description: t.text }).setTag(TAG, key);
    made++;
  });

  var events = [];
  cal.getEvents(at(ask.read + 'T00:00'), at(ask.to + 'T00:00')).forEach(function (ev) {
    if (ev.getTag(TAG) || ev.getMyStatus() === CalendarApp.GuestStatus.NO || events.length >= 500) return;
    if (ev.isAllDayEvent()) {
      // The end day of an all-day event is the day after; one minute earlier is its last day.
      events.push({ n: ev.getTitle(), a: 1, d: show(ev.getStartTime(), 'yyyy-MM-dd'), z: show(new Date(ev.getEndTime().getTime() - 60000), 'yyyy-MM-dd') });
    } else {
      events.push({ n: ev.getTitle(), d: show(ev.getStartTime(), 'yyyy-MM-dd'), t: show(ev.getStartTime(), 'HH:mm'), z: show(ev.getEndTime(), 'yyyy-MM-dd'), e: show(ev.getEndTime(), 'HH:mm') });
    }
  });
  return { ok: true, events: events, made: made, changed: changed, removed: removed };
}
