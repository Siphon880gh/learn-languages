// Run: TZ=America/Los_Angeles node --test tests/retention-core.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const C = require(path.join(__dirname, '..', 'assets', 'retention-core.js'));

function at(day, hh) { return new Date(day + 'T' + (hh || '10') + ':00:00'); }
function fresh(p) { return C.normalize(null, { pace: p || { lessonsPerDay: 1, quizzesPerDay: 0 } }); }
const U = (id, path, kind) => ({ id, title: id.toUpperCase(), path: path || ['Cat', 'Sub'], kind: kind || 'lesson' });

test('normalize: defaults, unknown keys kept, junk dropped, never throws', () => {
  const r = C.normalize({ extra: 1, pace: { lessonsPerDay: 'x' }, completions: { a: 5 }, history: [1, { unitId: 'a', at: '2026-01-01T00:00:00Z' }] }, { pace: { lessonsPerDay: 3 } });
  assert.strictEqual(r.extra, 1);
  assert.strictEqual(r.pace.lessonsPerDay, 3);
  assert.deepStrictEqual(r.completions, {});
  assert.strictEqual(r.history.length, 1);
  assert.strictEqual(r.reminder.time, '09:00');
  assert.doesNotThrow(() => C.normalize('garbage'));
});

test('complete writes completedAt, log fields; re-complete updates date not unique total', () => {
  const r = fresh();
  const a = C.complete(r, U('a'), { now: at('2026-11-01'), source: 'button' });
  assert.ok(a.first);
  assert.ok(r.completions.a.completedAt.startsWith('2026-11-01T10:00:00'));
  assert.deepStrictEqual(r.history[0].path, ['Cat', 'Sub']);
  const b = C.complete(r, U('a'), { now: at('2026-11-05') });
  assert.ok(!b.first);
  assert.strictEqual(Object.keys(r.completions).length, 1);
  assert.ok(r.completions.a.completedAt.startsWith('2026-11-05'));
  assert.strictEqual(r.completions.a.count, 2);
  assert.strictEqual(C.todayCounts(r, at('2026-11-05')).lessons, 0.5); // a re-complete is a review: half credit
  assert.strictEqual(r.lastUnitId, 'a');
});

test('goalMet uses lessons and quizzes goals', () => {
  const r = fresh({ lessonsPerDay: 2, quizzesPerDay: 1 });
  C.complete(r, U('a'), { now: at('2026-11-01') });
  C.complete(r, U('b'), { now: at('2026-11-01') });
  assert.ok(!C.goalMet(r, at('2026-11-01', '20')));
  C.complete(r, U('q', null, 'quiz'), { now: at('2026-11-01') });
  assert.ok(C.goalMet(r, at('2026-11-01', '20')));
});

test('streak: freeze earned after 7 active days covers one missed day; second miss resets; best kept', () => {
  const r = fresh();
  for (let d = 1; d <= 7; d++) C.complete(r, U('u' + d), { now: at('2026-11-0' + d) });
  let s = C.streak(r, at('2026-11-07', '20'));
  assert.strictEqual(s.current, 7);
  assert.strictEqual(s.freezes, 1);
  // miss Nov 8, active Nov 9 -> freeze covers
  C.complete(r, U('u9'), { now: at('2026-11-09') });
  s = C.streak(r, at('2026-11-09', '20'));
  assert.deepStrictEqual(s.frozenDays, ['2026-11-08']);
  assert.strictEqual(s.current, 9);
  assert.strictEqual(s.freezes, 0);
  // miss Nov 10 with no freeze -> reset; today (Nov 11) no activity yet
  s = C.streak(r, at('2026-11-11', '08'));
  assert.strictEqual(s.current, 0);
  assert.strictEqual(s.best, 9);
});

test('streak: today without activity does not break it', () => {
  const r = fresh();
  C.complete(r, U('a'), { now: at('2026-11-01') });
  C.complete(r, U('b'), { now: at('2026-11-02') });
  assert.strictEqual(C.streak(r, at('2026-11-03', '08')).current, 2);
});

test('bank at most one freeze', () => {
  const r = fresh();
  for (let d = 1; d <= 14; d++) C.complete(r, U('u' + d), { now: at('2026-11-' + String(d).padStart(2, '0')) });
  assert.strictEqual(C.streak(r, at('2026-11-14', '20')).freezes, 1);
});

test('missed week is a quiet fresh start', () => {
  const r = fresh();
  C.complete(r, U('a'), { now: at('2026-11-01') });
  const b = C.behind(r, at('2026-11-09'));
  assert.ok(b.freshStart);
  assert.strictEqual(b.lessons, 0);
});

test('behind pace counts finished days since pace began', () => {
  const r = fresh({ lessonsPerDay: 3 });
  C.complete(r, U('a'), { now: at('2026-11-01') });
  C.complete(r, U('b'), { now: at('2026-11-02') });
  // days Nov 1..2 finished: expected 6, done 2 -> 4 behind
  assert.strictEqual(C.behind(r, at('2026-11-03')).lessons, 4);
});

test('forecast: set pace with little data, actual pace with 3+ active days, done at 0', () => {
  const r = fresh({ lessonsPerDay: 2 });
  let f = C.forecast(r, 10, at('2026-11-01'));
  assert.strictEqual(f.basis, 'set');
  assert.strictEqual(f.days, 5);
  assert.strictEqual(f.date, '2026-11-06');
  C.complete(r, U('a'), { now: at('2026-11-01') });
  C.complete(r, U('b'), { now: at('2026-11-02') });
  C.complete(r, U('c'), { now: at('2026-11-03') });
  // 3 new units over Nov 1..3 (3 finished days when asked on Nov 4) -> 1/day, slower than set pace 2
  f = C.forecast(r, 10, at('2026-11-04'));
  assert.strictEqual(f.basis, 'actual');
  assert.strictEqual(f.days, 10);
  assert.strictEqual(f.date, '2026-11-14');
  assert.ok(C.forecast(r, 0, at('2026-11-04')).done);
});

test('spaced review: wrong -> due in 1, correct -> 3, correct -> 7, correct -> graduated; miss resets', () => {
  const r = fresh();
  C.recordAnswer(r, { id: 'q1', unitId: 'a', correct: false }, at('2026-11-01'));
  assert.strictEqual(r.review.q1.dueOn, '2026-11-02');
  assert.strictEqual(C.dueReviews(r, at('2026-11-01')).length, 0);
  assert.strictEqual(C.dueReviews(r, at('2026-11-02')).length, 1);
  C.recordAnswer(r, { id: 'q1', correct: true }, at('2026-11-02'));
  assert.strictEqual(r.review.q1.dueOn, '2026-11-05');
  C.recordAnswer(r, { id: 'q1', correct: true }, at('2026-11-05'));
  assert.strictEqual(r.review.q1.dueOn, '2026-11-12');
  C.recordAnswer(r, { id: 'q1', correct: false }, at('2026-11-12'));
  assert.strictEqual(r.review.q1.dueOn, '2026-11-13');
  C.recordAnswer(r, { id: 'q1', correct: true }, at('2026-11-13'));
  C.recordAnswer(r, { id: 'q1', correct: true }, at('2026-11-16'));
  C.recordAnswer(r, { id: 'q1', correct: true }, at('2026-11-23'));
  assert.strictEqual(r.review.q1, undefined);
});

test('badges and xp; never revoked', () => {
  const r = fresh();
  C.complete(r, U('a'), { now: at('2026-11-01') });
  C.complete(r, U('q', null, 'quiz'), { now: at('2026-11-01'), perfect: true, score: 1 });
  const got = C.updateBadges(r, { modulesFinished: 1 }, at('2026-11-01')).map((b) => b.id);
  assert.deepStrictEqual(got.sort(), ['first-lesson', 'first-module', 'first-perfect']);
  assert.strictEqual(r.badges.xp, 10 + 25 + 40);
  assert.strictEqual(r.badges.level, 1);
  C.updateBadges(r, { modulesFinished: 0 }, at('2026-11-02'));
  assert.ok(r.badges.earned['first-module']);
});

test('daysAgo uses local calendar days', () => {
  assert.strictEqual(C.daysAgo('2026-11-26T23:30:00-08:00', at('2026-11-26', '23')).short, 'today');
  assert.strictEqual(C.daysAgo('2026-11-25T23:59:00-08:00', at('2026-11-26', '00')).short, '1d');
  const a = C.daysAgo('2026-06-02T10:00:00-07:00', at('2026-11-26'));
  assert.strictEqual(a.short, '177d');
  assert.strictEqual(a.long, 'completed 177 days ago');
});

test('category recency: unique done/total per prefix; no ago when nothing done', () => {
  const r = fresh();
  const units = [U('a', ['Practice', 'Arrays']), U('b', ['Practice', 'Arrays']), U('c', ['Practice', 'Graphs']), U('a', ['Lists', 'Top'])];
  C.complete(r, units[0], { now: at('2026-06-02') });
  const rec = C.categoryRecency(r, units, at('2026-11-26'));
  assert.strictEqual(rec['Practice > Arrays'].done, 1);
  assert.strictEqual(rec['Practice > Arrays'].total, 2);
  assert.strictEqual(rec['Practice > Arrays'].ago.short, '177d');
  assert.strictEqual(rec['Practice'].total, 3);
  assert.strictEqual(rec['Practice > Graphs'].ago, null);
  assert.strictEqual(rec['Lists > Top'].done, 1);
  assert.deepStrictEqual(C.staleCategories(rec, 14).slice(0, 1), ['Practice']);
});

test('diary newest first, grouped by day, filterable', () => {
  const r = fresh();
  C.complete(r, U('a', ['Practice', 'Arrays']), { now: at('2026-11-01') });
  C.complete(r, U('b', ['Practice', 'Graphs']), { now: at('2026-11-02') });
  C.complete(r, U('c', ['Practice', 'Graphs']), { now: at('2026-11-02', '11') });
  const g = C.diary(r);
  assert.strictEqual(g[0].day, '2026-11-02');
  assert.strictEqual(g[0].rows[0].unitId, 'c');
  assert.strictEqual(g[1].day, '2026-11-01');
  assert.strictEqual(C.diary(r, 'Practice > Arrays').length, 1);
  assert.strictEqual(C.diary(r, 'Practice').length, 2);
  assert.ok(C.diaryCategories(r).includes('Practice > Graphs'));
});

test('weekly recap counts this Monday-based week', () => {
  const r = fresh();
  C.complete(r, U('a'), { now: at('2026-11-22') }); // Sunday, previous week
  C.complete(r, U('b'), { now: at('2026-11-23') }); // Monday
  C.complete(r, U('q', null, 'quiz'), { now: at('2026-11-24') });
  const w = C.weekly(r, at('2026-11-26'));
  assert.strictEqual(w.weekStart, '2026-11-23');
  assert.strictEqual(w.lessons, 1);
  assert.strictEqual(w.quizzes, 1);
});

test('nextUnit continues after lastUnitId', () => {
  const r = fresh();
  assert.strictEqual(C.nextUnit(r, ['a', 'b', 'c']), 'a');
  C.complete(r, U('b'), { now: at('2026-11-01') });
  assert.strictEqual(C.nextUnit(r, ['a', 'b', 'c']), 'c');
});

test('reminders: unsupported -> banner path, no throw; delay is 0 when due and unsent', () => {
  const r = fresh();
  let called = false;
  C.enableReminders(r, '09:00', () => { called = true; });
  assert.ok(called);
  assert.strictEqual(r.reminder.permission, 'unsupported');
  assert.strictEqual(r.reminder.enabled, true);
  assert.strictEqual(C.reminderDelay(r, at('2026-11-26', '10')), 0);
  r.reminder.lastNotifiedOn = '2026-11-26';
  assert.ok(C.reminderDelay(r, at('2026-11-26', '10')) > 0);
  assert.strictEqual(C.reminderDelay(r, new Date('2026-11-26T08:00:00')), 3600000);
});

test('reminders: requestPermission result is stored', async () => {
  const r = fresh();
  globalThis.Notification = function () {};
  globalThis.Notification.permission = 'default';
  globalThis.Notification.requestPermission = () => Promise.resolve('denied');
  await new Promise((res) => C.enableReminders(r, '07:30', res));
  delete globalThis.Notification;
  assert.strictEqual(r.reminder.permission, 'denied');
  assert.strictEqual(r.reminder.time, '07:30');
});

// ---- v2: welcome popover once per local day, activity strip, next milestone, corner choice
test('welcome popover: due once per local day; marked shown hides it until tomorrow; off stays off', () => {
  const r = fresh();
  assert.deepStrictEqual(r.popover, { onLoad: true, lastShownOn: null });
  assert.strictEqual(C.popoverDue(r, at('2026-11-26', '08')), true);
  C.markPopoverShown(r, at('2026-11-26', '08'));
  assert.strictEqual(r.popover.lastShownOn, '2026-11-26');
  assert.strictEqual(C.popoverDue(r, at('2026-11-26', '23')), false);
  assert.strictEqual(C.popoverDue(r, at('2026-11-27', '00')), true);
  C.setPopoverOnLoad(r, false);
  assert.strictEqual(C.popoverDue(r, at('2026-11-28')), false);
  const back = C.normalize(JSON.parse(JSON.stringify(r)));
  assert.strictEqual(back.popover.onLoad, false);
  C.setPopoverOnLoad(back, true);
  assert.strictEqual(C.popoverDue(back, at('2026-11-28')), true);
  assert.strictEqual(C.normalize({ popover: 'junk' }).popover.onLoad, true);
});

test('activity: 30 local days, active / frozen / missed / today', () => {
  const r = fresh();
  for (let d = 1; d <= 7; d++) C.complete(r, U('u' + d), { now: at('2026-11-' + String(d).padStart(2, '0')) });
  C.complete(r, U('u9'), { now: at('2026-11-09') });
  const a = C.activity(r, at('2026-11-12'), 30);
  assert.strictEqual(a.length, 30);
  assert.strictEqual(a[29].day, '2026-11-12');
  assert.strictEqual(a[29].state, 'today');
  const by = Object.fromEntries(a.map(x => [x.day, x]));
  assert.strictEqual(by['2026-11-07'].state, 'active');
  assert.strictEqual(by['2026-11-08'].state, 'frozen');
  assert.strictEqual(by['2026-11-10'].state, 'missed');
  assert.strictEqual(by['2026-11-09'].count, 1);
});

test('nextMilestone: unearned badge first, else next streak step', () => {
  const r = fresh();
  assert.strictEqual(C.nextMilestone(r, at('2026-11-01')), 'First lesson completed');
  C.complete(r, U('a'), { now: at('2026-11-01') });
  assert.match(C.nextMilestone(r, at('2026-11-01'), { badges: false }), /^3-day streak \(2 to go\)$/);
});

test('pickCorner: bottom-right when free; bottom-left when an AI panel or chat sits bottom-right; lift above a full-width bar', () => {
  const vw = 1024, vh = 768, size = { w: 90, h: 96 };
  assert.strictEqual(C.pickCorner([], size, { vw, vh }).corner, 'bottom-right');
  const aiPanel = { left: 900, top: 690, right: 1008, bottom: 752 };
  const r1 = C.pickCorner([aiPanel], size, { vw, vh });
  assert.strictEqual(r1.corner, 'bottom-left');
  assert.strictEqual(r1.lift, 0);
  const topBar = { left: 0, top: 0, right: 1024, bottom: 60 };
  assert.strictEqual(C.pickCorner([topBar], size, { vw, vh }).corner, 'bottom-right');
  const bar = { left: 0, top: 708, right: 1024, bottom: 768 };
  const r2 = C.pickCorner([bar], size, { vw, vh });
  assert.strictEqual(r2.corner, 'bottom-right');
  assert.strictEqual(r2.lift, 768 - 16 - 708 + 8);
  const both = C.pickCorner([bar, { left: 0, top: 600, right: 200, bottom: 708 }], size, { vw, vh });
  assert.strictEqual(both.corner, 'bottom-right');
  assert.strictEqual(C.pickCorner([aiPanel], size, { vw, vh, order: ['bottom-left', 'bottom-right'] }).corner, 'bottom-left');
});

test('milestoneProgress: badge progress, module progress, streak steps', () => {
  const r = fresh();
  assert.deepStrictEqual(C.milestoneProgress(r, at('2026-11-01'), { badges: true }), { id: 'first-lesson', name: 'First lesson completed', have: 0, need: 1, unit: 'lesson' });
  C.complete(r, U('a'), { now: at('2026-11-01') });
  C.updateBadges(r, {}, at('2026-11-01'));
  const m = C.milestoneProgress(r, at('2026-11-01'), { badges: true, modules: [{ title: 'Arrays', done: 1, total: 4 }, { title: 'Graphs', done: 0, total: 3 }] });
  assert.strictEqual(m.id, 'first-module');
  assert.strictEqual(m.name, 'First module finished: Arrays');
  assert.deepStrictEqual([m.have, m.need], [1, 4]);
  const s = C.milestoneProgress(r, at('2026-11-01'), { badges: false });
  assert.deepStrictEqual([s.name, s.have, s.need], ['3-day streak', 1, 3]);
});

test('isLongPage: a second Complete control at the top only past about 1.5 viewports', () => {
  assert.strictEqual(C.isLongPage(1000, 860), false);
  assert.strictEqual(C.isLongPage(1290, 860), false);
  assert.strictEqual(C.isLongPage(1300, 860), true);
  assert.strictEqual(C.isLongPage(4000, 1180), true);
});

test('nextHighlight: learned, then not yet learned, then off; junk starts the cycle', () => {
  assert.strictEqual(C.nextHighlight('none'), 'learned');
  assert.strictEqual(C.nextHighlight('learned'), 'unlearned');
  assert.strictEqual(C.nextHighlight('unlearned'), 'none');
  assert.strictEqual(C.nextHighlight('bogus'), 'learned');
  assert.strictEqual(C.nextHighlight(null), 'learned');
});

// ---- v16: collapsed streak count colour bands
test('streak tone: 0-2 days red (low), 3-4 orange (mid), 5+ green (high)', () => {
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 6, 30].map(C.streakTone), ['low', 'low', 'low', 'mid', 'mid', 'high', 'high', 'high']);
  assert.strictEqual(C.streakTone(undefined), 'low');
});

// ---- v17: re-complete is a review, half credit, once per item per day
test('review: re-complete on a later day counts 0.5, logs a Reviewed entry, keeps unique totals and streak', () => {
  const r = fresh();
  C.complete(r, U('a'), { now: at('2026-11-01') });
  C.complete(r, U('b'), { now: at('2026-11-02') });
  assert.strictEqual(C.reviewState(r, 'a', at('2026-11-02')), 'reviewable');
  assert.strictEqual(C.reviewState(r, 'b', at('2026-11-02')), 'done-today');
  assert.strictEqual(C.reviewState(r, 'c', at('2026-11-02')), 'open');
  const res = C.complete(r, U('a'), { now: at('2026-11-02') });
  assert.ok(res.review && res.counted && !res.first);
  assert.strictEqual(C.reviewState(r, 'a', at('2026-11-02')), 'reviewed-today');
  assert.strictEqual(C.todayCounts(r, at('2026-11-02')).lessons, 1.5);
  assert.strictEqual(Object.keys(r.completions).length, 2);
  const last = r.history[r.history.length - 1];
  assert.ok(last.review && last.credit === 0.5 && last.first === false);
  assert.strictEqual(C.streak(r, at('2026-11-02')).current, 2);
});

test('review: at most one credit per item per day; first completion today blocks a same-day review', () => {
  const r = fresh();
  C.complete(r, U('a'), { now: at('2026-11-01') });
  C.complete(r, U('a'), { now: at('2026-11-03', '09') });
  const again = C.complete(r, U('a'), { now: at('2026-11-03', '15') });
  assert.ok(again.review && !again.counted);
  assert.strictEqual(C.todayCounts(r, at('2026-11-03')).lessons, 0.5);
  C.complete(r, U('b'), { now: at('2026-11-03') });
  const same = C.complete(r, U('b'), { now: at('2026-11-03', '16') });
  assert.ok(!same.counted);
  assert.strictEqual(C.todayCounts(r, at('2026-11-03')).lessons, 1.5);
  C.complete(r, U('a'), { now: at('2026-11-04') });
  assert.strictEqual(C.todayCounts(r, at('2026-11-04')).lessons, 0.5);
});

test('review: counts and messages show halves without float noise', () => {
  assert.strictEqual(C.plural(1.5, 'lesson', 'lessons'), '1.5 lessons');
  assert.strictEqual(C.plural(1, 'lesson', 'lessons'), '1 lesson');
  assert.strictEqual(C.plural(0.5, 'lesson', 'lessons'), '0.5 lessons');
  assert.strictEqual(C.plural(0.1 + 0.2 + 1.2, 'lesson', 'lessons'), '1.5 lessons');
  assert.strictEqual(C.fmtNum(2.0000001), '2');
  assert.strictEqual(C.half(1.26), 1.5);
});

test('review: weekly recap and milestones — reviews add halves, first-completion milestones count unique items', () => {
  const r = fresh();
  C.complete(r, U('a'), { now: at('2026-11-02') });
  C.complete(r, U('a'), { now: at('2026-11-03') });
  C.complete(r, U('a'), { now: at('2026-11-04') });
  assert.strictEqual(C.weekly(r, at('2026-11-04')).lessons, 2);
  const ms = C.milestoneProgress(r, at('2026-11-04'), { badges: true, modules: [{ title: 'm', done: 1, total: 3 }] });
  assert.ok(ms);
  assert.strictEqual(Object.keys(r.completions).length, 1);
});

test('review: reviewLabel wording per state', () => {
  assert.deepStrictEqual(C.reviewLabel('open', 'Mark done'), { text: 'Mark done', disabled: false });
  assert.deepStrictEqual(C.reviewLabel('reviewable'), { text: 'Mark reviewed', disabled: false });
  assert.deepStrictEqual(C.reviewLabel('reviewed-today'), { text: 'Reviewed', disabled: true });
  assert.strictEqual(C.reviewLabel('done-today', 'x', 'Practiced today').text, 'Practiced today');
});

test('review: a first completion today wins over a zero-credit same-day repeat logged by a bridge', () => {
  const r = fresh();
  C.complete(r, U('a'), { now: at('2026-11-03', '09') });
  r.history.push({ unitId: 'a', at: at('2026-11-03', '12').toISOString(), kind: 'lesson', review: true, credit: 0, first: false });
  assert.strictEqual(C.reviewState(r, 'a', at('2026-11-03', '13')), 'done-today');
  assert.strictEqual(C.todayCounts(r, at('2026-11-03')).lessons, 1);
});

// ---- v18: earned badges stay reviewable
test('badges: every badge has a description; badgeList puts earned first (newest first) with dates, locked after', () => {
  C.BADGES.forEach((b) => assert.ok(b.desc && b.desc.length > 5, b.id));
  const r = fresh();
  assert.deepStrictEqual(C.badgeList(r).map((b) => b.earned), [false, false, false, false]);
  C.complete(r, U('a'), { now: at('2026-11-01') });
  C.updateBadges(r, {}, at('2026-11-01'));
  C.complete(r, U('q', null, 'quiz'), { now: at('2026-11-03'), score: 1, perfect: true });
  C.updateBadges(r, {}, at('2026-11-03'));
  const list = C.badgeList(r);
  assert.deepStrictEqual(list.slice(0, 2).map((b) => b.id), ['first-perfect', 'first-lesson']);
  assert.ok(list[0].earned && list[0].earnedAt.startsWith('2026-11-03'));
  assert.ok(list[1].earnedAt.startsWith('2026-11-01'));
  assert.ok(list.slice(2).every((b) => !b.earned && b.earnedAt === null && b.desc));
  assert.strictEqual(list.length, C.BADGES.length);
});

test('badges: badgeList never throws on missing or junk badge state', () => {
  assert.strictEqual(C.badgeList({}).length, C.BADGES.length);
  assert.strictEqual(C.badgeList(null).filter((b) => b.earned).length, 0);
  assert.strictEqual(C.badgeList({ badges: { earned: 'x' } }).filter((b) => b.earned).length, 0);
  assert.strictEqual(typeof C.ui.renderBadges, 'function');
  assert.strictEqual(typeof C.ui.openBadges, 'function');
});

// ---- v21: Learning dashboard feed
test('hub: paceBalance says behind, ahead or on pace in halves; extra today pays off what is behind', () => {
  const r = fresh({ lessonsPerDay: 2, quizzesPerDay: 0 });
  C.complete(r, U('a'), { now: at('2026-11-20') });
  assert.strictEqual(C.paceBalance(r, at('2026-11-20')).status, 'on-pace');
  r.pace.since = '2026-11-20';
  // Nov 20: 1 of 2, Nov 21: 0 of 2 -> 3 behind on Nov 22.
  let b = C.paceBalance(r, at('2026-11-22'));
  assert.strictEqual(b.status, 'behind');
  assert.strictEqual(b.behind, 3);
  C.complete(r, U('a'), { now: at('2026-11-22') }); // review: half credit
  for (const id of ['b', 'c', 'd']) C.complete(r, U(id), { now: at('2026-11-22', '11') });
  b = C.paceBalance(r, at('2026-11-22'));
  assert.strictEqual(b.status, 'behind');
  assert.strictEqual(b.behind, 1.5); // 3.5 today, 2 is today's pace, 1.5 extra pays 1.5 of 3
  assert.strictEqual(C.behind(r, at('2026-11-22')).lessons, 3);
  const q = fresh({ lessonsPerDay: 1, quizzesPerDay: 0 });
  q.pace.since = '2026-11-20';
  ['a', 'b', 'c', 'd'].forEach((id) => C.complete(q, U(id), { now: at('2026-11-20') }));
  b = C.paceBalance(q, at('2026-11-21'));
  assert.strictEqual(b.status, 'ahead');
  assert.strictEqual(b.ahead, 3);
  assert.strictEqual(C.paceBalance(q, at('2026-12-01')).status, 'stalled');
  assert.strictEqual(C.paceBalance(fresh(), at('2026-12-01')).status, 'not-started');
});

test('hub: snapshot carries pace, today, streak, badges with dates, forecast and a compact history; fromSnapshot rebuilds it', () => {
  const r = fresh({ lessonsPerDay: 1, quizzesPerDay: 1 });
  for (let d = 20; d <= 26; d++) C.complete(r, U('u' + d), { now: at('2026-11-' + d) });
  C.updateBadges(r, {}, at('2026-11-26'));
  const cfg = { get: () => r, title: 'Demo', hub: { id: 'demo', name: 'Demo app', home: 'http://x.test/demo/' }, quizGoal: false, badges: true, modules: [{ title: 'all', total: 20, remaining: 13 }] };
  const s = C.hub.snapshot(cfg, at('2026-11-26', '18'));
  assert.strictEqual(s.id, 'demo');
  assert.strictEqual(s.name, 'Demo app');
  assert.strictEqual(s.pace.quizzesPerDay, 0); // quizGoal false
  assert.strictEqual(s.today.goal, 1);
  assert.ok(s.today.met);
  assert.strictEqual(s.streak.current, 7);
  assert.strictEqual(s.streak.tone, 'high');
  assert.strictEqual(s.units.done, 7);
  assert.strictEqual(s.units.total, 20);
  assert.ok(s.forecast && s.forecast.date);
  assert.strictEqual(s.badges.kind, 'badges');
  assert.deepStrictEqual(s.badges.items.filter((b) => b.earnedAt).map((b) => b.id).sort(), ['first-lesson', 'streak-7']);
  assert.strictEqual(s.history.length, 7);
  assert.doesNotThrow(() => JSON.stringify(s));
  const back = C.hub.fromSnapshot(s);
  assert.strictEqual(C.streak(back, at('2026-11-26', '18')).current, 7);
  assert.strictEqual(C.paceBalance(back, at('2026-11-28')).status, 'behind');
  assert.strictEqual(C.paceBalance(back, at('2026-11-28')).behind, 1);
  const ms = C.hub.snapshot({ get: () => r, hub: { id: 'm' }, milestoneList: ['10 lessons', { name: '25 lessons', locked: true, desc: 'Finish 15 more.' }] }, at('2026-11-26'));
  assert.strictEqual(ms.badges.kind, 'milestones');
  assert.deepStrictEqual(ms.badges.items.map((x) => x.reached), [true, false]);
  const own = C.hub.snapshot({ get: () => r, hub: { id: 'o' }, hubBadges: () => [{ id: 'x', name: 'X', desc: 'd', earnedAt: '2026-11-01T10:00:00Z' }] }, at('2026-11-26'));
  assert.strictEqual(own.badges.items[0].id, 'x');
});

test('hub: publish respects cfg.hub false and the dashboard tracking switch', () => {
  const store = {};
  global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  try {
    const r = fresh();
    C.complete(r, U('a'), { now: at('2026-11-20') });
    assert.strictEqual(C.hub.publish({ get: () => r, hub: false }), null);
    const snap = C.hub.publish({ get: () => r, hub: { id: 'p', name: 'P' } });
    assert.ok(snap && store[C.hub.PREFIX + 'p']);
    store[C.hub.SETTINGS] = JSON.stringify({ disabled: { p: true } });
    delete store[C.hub.PREFIX + 'p'];
    assert.strictEqual(C.hub.publish({ get: () => r, hub: { id: 'p' } }), null);
    assert.ok(!store[C.hub.PREFIX + 'p']);
    assert.strictEqual(C.hub.enabled('q'), true);
  } finally { delete global.localStorage; }
});

test('phone layout: the corner docks as a bottom bar and honors --rt-dock', () => {
  const src = require('fs').readFileSync(require.resolve(path.join(__dirname, "..", "assets", "retention-core.js")), 'utf8');
  assert.ok(/@media \(max-width:560px\)/.test(src), 'has a phone breakpoint');
  assert.ok(/flex-direction:row;align-items:center;justify-content:flex-end/.test(src), 'phone corner is a row');
  assert.ok(/left:0;right:0;padding:6px/.test(src), 'phone corner spans the bottom edge');
  assert.ok(/bottom:calc\(var\(--rt-base-bottom\) \+ var\(--rt-dock,0px\)\)/.test(src), 'sits above an app dock');
  assert.ok(/data-rt-ignore/.test(src), 'a dock can opt out of corner dodging');
  assert.ok(/innerWidth <= 560\) \{ dodge = 0/.test(src), 'no completion-button dodge on phones');
});
