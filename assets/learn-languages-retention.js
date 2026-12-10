/**
 * Learn Languages — learning retention (weng/.agents/skills/learning-retention), adapter for retention-core.js.
 * Units: one per phrase and language family. Chinese (Cantonese and/or Mandarin, shown together) keeps the original
 * id phrase:<scenario>.<phrase>, so earlier progress carries over; Spanish is phrase-es:<scenario>.<phrase>.
 * Only the families being studied are in the catalog.
 * Category path: [Scenario title, Topic title].
 * Only "Mark practiced" counts. Opening a phrase, playing audio or opening ChatGPT never counts. Phrases can be
 * practiced again, so a phrase finished on an earlier day shows "Mark reviewed" (half credit, once a day).
 * Pace defaults to 1 new phrase a day. State: localStorage learn-languages-retention-v1 = { version: 1, retention }.
 * app.js calls LCRetention.setData(data) once the phrases load, and LCRetention.afterRender(view, id) after each view.
 */
(function (global) {
  'use strict';
  var C = global.RetentionCore;
  var doc = global.document;
  if (!C || !doc) return;
  var KEY = 'learn-languages-retention-v1';
  var VERSION = 1;
  var OPTS = { pace: { lessonsPerDay: 1, quizzesPerDay: 0 }, reminderTime: '19:00' };
  var LABELS = { lesson: 'phrase', lessons: 'phrases', quiz: 'quick check', quizzes: 'quick checks' };
  var MARK = 'Mark practiced';
  var TODAY = 'Practiced today';

  function readDoc() {
    try {
      var raw = global.localStorage.getItem(KEY);
      var d = raw ? JSON.parse(raw) : null;
      if (!d || typeof d !== 'object' || d.version !== VERSION) return { version: VERSION, retention: null };
      return d;
    } catch (e) { return { version: VERSION, retention: null }; }
  }
  function get() { return C.normalize(readDoc().retention, OPTS); }
  function save(r) {
    var d = readDoc(); d.retention = r;
    try { global.localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* private mode */ }
  }

  var cat = { units: [], byId: {}, order: [], scenarios: [] };
  function href(view, id) { return 'index.php' + (view && view !== 'home' ? '?view=' + view + (id ? '&id=' + encodeURIComponent(id) : '') : ''); }

  /** Build the unit catalog from data/phrases.json. */
  var DATA_SRC = null;
  var families = ['zh'];
  function familiesOf(study) {
    var f = [];
    if (study.indexOf('yue') >= 0 || study.indexOf('cmn') >= 0) f.push('zh');
    if (study.indexOf('es') >= 0) f.push('es');
    return f.length ? f : ['zh'];
  }
  function idOf(fam, phraseId) { return (fam === 'es' ? 'phrase-es:' : 'phrase:') + phraseId; }
  function phraseOf(unitId) { var i = unitId.indexOf(':'); return unitId.slice(i + 1); }
  function isPhraseUnit(id) { return id.indexOf('phrase:') === 0 || id.indexOf('phrase-es:') === 0; }
  /** app.js passes the study set (e.g. ['yue','es']) before setData and whenever it changes. */
  function setStudy(study) {
    families = familiesOf(study || []);
    if (DATA_SRC) setData(DATA_SRC);
  }
  function setData(data) {
    DATA_SRC = data;
    var units = [], byId = {}, order = [], scenarios = [];
    (data.scenarios || []).forEach(function (sc) {
      var ids = [];
      sc.topics.forEach(function (t) {
        t.phrases.forEach(function (p) {
          families.forEach(function (fam) {
            var u = { id: idOf(fam, p.id), phraseId: p.id, lang: fam, title: (families.length > 1 ? (fam === 'es' ? 'Spanish: ' : 'Chinese: ') : '') + p.en, path: [sc.title, t.title], kind: 'lesson' };
            units.push(u); byId[u.id] = u; order.push(u.id); ids.push(u.id);
          });
        });
      });
      scenarios.push({ id: sc.id, title: sc.title, ids: ids });
    });
    cat = { units: units, byId: byId, order: order, scenarios: scenarios };
    schedule();
    if (C.ui.mountChrome) C.ui.mountChrome(homeCfg);
  }
  function unitFor(phraseId, fam) {
    var id = idOf(fam || families[0], phraseId);
    return cat.byId[id] || { id: id, phraseId: phraseId, lang: fam || families[0], title: phraseId, path: ['Phrases'], kind: 'lesson' };
  }
  /** Every studied family's unit for a phrase, the first one not yet practiced first. */
  function unitsFor(phraseId) {
    var r = get();
    var us = families.map(function (f) { return unitFor(phraseId, f); });
    return us.filter(function (u) { return !r.completions[u.id]; }).concat(us.filter(function (u) { return r.completions[u.id]; }));
  }
  function unitId(phraseId, fam) { return idOf(fam || families[0], phraseId); }
  function refresh() { if (C.ui.refreshChrome) C.ui.refreshChrome(); }
  function finishedScenarios(r) {
    return cat.scenarios.filter(function (s) { return s.ids.length && s.ids.every(function (id) { return r.completions[id]; }); }).length;
  }
  function earn(r) {
    var fresh = C.updateBadges(r, { modulesFinished: finishedScenarios(r) });
    if (fresh.length) C.ui.banner('Badge earned: ' + fresh.map(function (b) { return b.name; }).join(', ') + '.');
  }

  function theme() {
    return { surface: 'var(--surface)', ink: 'var(--ink)', heading: 'var(--ink)', muted: 'var(--muted)', line: 'var(--line)', accent: 'var(--accent)', accentInk: 'var(--accent-ink)', accentSoft: 'var(--accent-soft)', radius: '16px', font: 'var(--font)' };
  }

  function nextId(r) { return C.nextUnit(r, cat.order); }
  function continueHref() {
    var id = nextId(get());
    return id && cat.byId[id] ? href('phrase', cat.byId[id].phraseId) : null;
  }

  /** Topics untouched for 14+ days that still have phrases left. */
  function staleFrom(r) {
    var rec = C.categoryRecency(r, cat.units);
    return Object.keys(rec).filter(function (k) { return k.indexOf(' > ') > 0; }).map(function (k) { return { key: k, x: rec[k] }; })
      .filter(function (o) { return o.x.done && o.x.done < o.x.total && o.x.ago && o.x.ago.days >= 14; })
      .map(function (o) { return { key: o.key.replace(' > ', ': '), days: o.x.ago.days }; })
      .sort(function (a, b) { return b.days - a.days; });
  }

  function dueCount(r) { return C.dueReviews(r).length; }

  /** One cfg for the welcome popover, the corner progress sheet and the home panel. */
  function homeCfg() {
    var r = get();
    var id = nextId(r);
    var next = id ? cat.byId[id] : null;
    return {
      get: get, save: save, labels: LABELS, quizGoal: false, title: 'Learn Languages',
      // The first-visit "What do you want to study?" choice comes first: no welcome popover over it.
      popover: !welcomeHeld,
      // Learning dashboard feed (weng/app/learning-dashboard): this app's id and name there.
      hub: { id: 'learn-languages', name: 'Learn Languages', home: href('home') },
      theme: theme(),
      highlight: { cards: '.row[data-unit]', idOf: function (row) { return row.getAttribute('data-unit'); } },
      continueHref: next ? href('phrase', next.phraseId) : null, continueTitle: next ? '\u201c' + next.title + '\u201d' : '',
      // The first module is the whole course (the dashboard card reads it); then one per scenario.
      modules: [{ title: 'every phrase', total: cat.order.length, remaining: cat.order.filter(function (x) { return !r.completions[x]; }).length, href: href('home') }].concat(cat.scenarios.map(function (s) {
        return { title: s.title, total: s.ids.length, remaining: s.ids.filter(function (x) { return !r.completions[x]; }).length, href: href('scenario', s.id) };
      })),
      dueReviews: dueCount(r), reviewHref: dueCount(r) ? href('review') : null,
      diaryHref: href('diary'), stale: staleFrom(r), badges: true,
      onReminder: schedule
    };
  }

  /** Opt-in reminder while a tab is open; permission is asked only from Enable reminders. */
  function schedule() {
    C.ui.scheduleReminder({ get: get, save: save, title: 'Learn Languages', body: 'Time for today\u2019s phrase.', href: continueHref() || href('home') });
  }

  /** Days-ago badges on phrase rows ([data-rt-unit]) and recency on topics and scenarios ([data-rt-cat]). */
  function decorate(root) {
    var r = get();
    C.ui.injectStyles();
    C.ui.decorate(root || doc, r, C.categoryRecency(r, cat.units));
  }

  function initPhrase(phraseId) {
    var box = doc.getElementById('rt-complete');
    if (!box) return;
    var us = unitsFor(phraseId);
    C.ui.renderMarkComplete(box, {
      get: get, save: save, unit: us[0], label: MARK, noun: 'phrase', theme: theme(),
      top: '.ph-head',
      // One press practices the phrase in every studied family (Chinese and Spanish both sit on the page).
      onComplete: function () {
        var r = get();
        us.slice(1).forEach(function (u) { if (!r.completions[u.id]) C.complete(r, u, { source: 'lesson' }); });
        earn(r); save(r); refresh(); decorate();
      }
    });
  }

  function initDiary() {
    var el = doc.getElementById('rt-diary');
    if (!el) return;
    C.ui.renderDiary(el, {
      get: get, labels: LABELS, badges: true, theme: theme(),
      hrefFor: function (id) { return isPhraseUnit(id) ? href('phrase', phraseOf(id)) : null; },
      emptyText: 'Nothing practiced yet. Open a phrase, say it out loud (ChatGPT can score you), then press Mark practiced.'
    });
    var sum = doc.getElementById('rt-diary-topics');
    if (!sum) return;
    var rec = C.categoryRecency(get(), cat.units);
    sum.innerHTML = '';
    Object.keys(rec).filter(function (k) { return k.indexOf(' > ') > 0 && rec[k].done; }).sort().forEach(function (k) {
      var x = rec[k];
      var li = doc.createElement('li');
      li.setAttribute('data-rt-topic-row', k);
      li.appendChild(doc.createTextNode(k.replace(' > ', ': ') + ', ' + x.done + ' of ' + x.total + ' practiced, last '));
      li.appendChild(C.ui.agoBadge(x.lastAt));
      sum.appendChild(li);
    });
    sum.hidden = !sum.children.length;
  }

  function initHome() {
    var el = doc.getElementById('rt-home');
    if (el && C.ui.renderHome) C.ui.renderHome(el, homeCfg());
  }

  function afterRender(view, id) {
    if (!cat.units.length) return;
    if (view === 'phrase') initPhrase(id);
    if (view === 'diary') initDiary();
    if (view === 'home') initHome();
    decorate();
    refresh();
  }

  /** Quick-check answers feed spaced review (1, 3, 7 days). */
  function recordAnswer(q) {
    var r = get();
    C.recordAnswer(r, q);
    save(r);
    refresh();
  }
  /** A passed quick check on a phrase counts as practicing it (source: quiz). */
  function completeFromQuiz(phraseId, score) {
    var r = get();
    var res = C.complete(r, unitFor(phraseId), { source: 'quiz', score: score });
    earn(r); save(r); refresh();
    return res;
  }

  /** Finish a scenario's quick check: a quiz unit, completed on a pass (75%+), perfect when every answer is right. */
  function quizUnit(scenarioId) {
    var sc = null;
    cat.scenarios.forEach(function (x) { if (x.id === scenarioId) sc = x; });
    var title = sc ? sc.title : scenarioId;
    return { id: 'quiz:' + scenarioId, title: 'Quick check: ' + title, path: [title, 'Quick check'], kind: 'quiz' };
  }
  function completeQuiz(scenarioId, score, perfect) {
    var r = get();
    var res = C.complete(r, quizUnit(scenarioId), { source: 'quiz', score: score, perfect: !!perfect });
    earn(r); save(r); refresh();
    return res;
  }
  function renderQuizComplete(el, scenarioId) {
    if (!el) return;
    C.ui.renderMarkComplete(el, { get: get, save: save, unit: quizUnit(scenarioId), label: 'Mark quick check complete', noun: 'quick check', theme: theme(), top: false,
      onComplete: function () { var r = get(); earn(r); save(r); refresh(); } });
  }
  function dueList() { return C.dueReviews(get()); }

  /* app.js holds the welcome popover (today's progress) on a first visit and until something has been done:
     an empty "0 of 1 done" summary tells a new learner nothing. */
  function hasProgress() { return Object.keys(get().completions).length > 0; }
  var welcomeHeld = false;
  function holdWelcome(on) { welcomeHeld = !!on; }
  function releaseWelcome() {
    if (!welcomeHeld) return;
    welcomeHeld = false;
    if (C.ui.welcome) C.ui.welcome(homeCfg);
  }

  global.LCRetention = {
    quizUnit: quizUnit, completeQuiz: completeQuiz, renderQuizComplete: renderQuizComplete, dueList: dueList,
    KEY: KEY, get: get, save: save, setData: setData, setStudy: setStudy, unitsFor: unitsFor, isPhraseUnit: isPhraseUnit, phraseOf: phraseOf, afterRender: afterRender, homeCfg: homeCfg, unitFor: unitFor, unitId: unitId,
    continueHref: continueHref, recordAnswer: recordAnswer, completeFromQuiz: completeFromQuiz, dueCount: function () { return dueCount(get()); },
    refresh: refresh, holdWelcome: holdWelcome, releaseWelcome: releaseWelcome, hasProgress: hasProgress
  };
})(typeof window !== 'undefined' ? window : globalThis);
