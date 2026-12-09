/* System guides: a window-style modal per romanization system, plus the taskbar that holds minimized guides.
 * Any element with data-system="cmn:pinyin" opens its guide. Close removes it; Minimize turns it into a tile in a
 * fixed bottom taskbar; the tiles are remembered in localStorage so they are still there next visit. ES5, no framework. */
(function () {
  'use strict';
  var SG = window.SystemGuides, R = window.Romanize, G = window.ChatGPT;
  if (!SG || !R || !G) return;

  var STORE_KEY = 'learn-languages-windows-v1';
  var TABS = [['overview', 'Overview'], ['symbols', 'Symbols'], ['tones', 'Tones'], ['tips', 'Tips'], ['compare', 'Compare'], ['practice', 'Practice']];
  var LANG = { cmn: { short: '\u666e', name: 'Mandarin', html: 'zh-CN' }, yue: { short: '\u7ca4', name: 'Cantonese', html: 'zh-HK' } };
  var ICON = {
    min: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17h12"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/></svg>'
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function LC() { return window.LearnChinese || {}; }

  /* ---------- remembered windows ---------- */
  var items = []; // [{key, tab, ui}] in the order first opened; ui (quiz progress) is not remembered
  function load() {
    var out = [];
    try {
      var raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (raw && raw.version === 1 && Array.isArray(raw.items)) {
        raw.items.forEach(function (it) {
          if (it && SG.parseKey(it.key) && !out.some(function (o) { return o.key === it.key; })) {
            out.push({ key: it.key, tab: TABS.some(function (t) { return t[0] === it.tab; }) ? it.tab : 'overview', ui: {} });
          }
        });
      }
    } catch (e) { out = []; }
    items = out;
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ version: 1, items: items.map(function (i) { return { key: i.key, tab: i.tab }; }) })); } catch (e) { /* private mode */ }
  }
  function find(key) { for (var i = 0; i < items.length; i++) if (items[i].key === key) return items[i]; return null; }

  /* ---------- taskbar ---------- */
  var bar = null;
  function ensureBar() {
    if (bar) return bar;
    bar = document.createElement('nav');
    bar.id = 'sg-taskbar';
    bar.className = 'sg-taskbar';
    bar.setAttribute('aria-label', 'Minimized system guides');
    bar.setAttribute('data-rt-ignore', '1'); // the retention corner reserves room with --rt-dock instead of dodging
    bar.hidden = true;
    bar.innerHTML = '<span class="sg-tb-label" aria-hidden="true">' + ICON.book + '<span>Guides</span></span><ul class="sg-tiles"></ul>';
    document.body.appendChild(bar);
    bar.addEventListener('click', function (e) {
      var x = e.target.closest ? e.target.closest('[data-sg-tile-close]') : null;
      if (x) { closeWindow(x.getAttribute('data-sg-tile-close')); return; }
      var t = e.target.closest ? e.target.closest('[data-sg-tile]') : null;
      if (t) open(t.getAttribute('data-sg-tile'), t);
    });
    return bar;
  }
  function renderBar() {
    ensureBar();
    var list = q('.sg-tiles', bar);
    // Only minimized guides get a tile; the one on screen is in front of you.
    var tiles = items.filter(function (it) { return !(current && current.key === it.key); });
    list.innerHTML = tiles.map(function (it) {
      var g = SG.guide(it.key), L = LANG[g.lang];
      return '<li class="sg-tile lang-' + g.lang + '" data-state="min">' +
        '<button type="button" class="sg-tile-open" data-sg-tile="' + esc(it.key) + '" aria-label="' + 'Reopen ' + esc(g.name) + ' guide (' + L.name + ')">' +
        '<span class="lang-badge mini" aria-hidden="true">' + L.short + '</span><span class="sg-tile-name">' + esc(g.short) + '</span></button>' +
        '<button type="button" class="sg-tile-x" data-sg-tile-close="' + esc(it.key) + '" aria-label="Close ' + esc(g.name) + ' guide">' + ICON.close + '</button></li>';
    }).join('');
    bar.hidden = tiles.length === 0;
    document.documentElement.classList.toggle('sg-has-taskbar', tiles.length > 0);
    syncDock();
  }
  var lastDock = -1;
  /* Tell the retention corner how much bottom space the taskbar uses, so the two never overlap. */
  function syncDock() {
    var h = bar && !bar.hidden ? Math.ceil(bar.getBoundingClientRect().height) : 0;
    if (h === lastDock) return;
    lastDock = h;
    document.documentElement.style.setProperty('--rt-dock', h + 'px');
    document.documentElement.style.setProperty('--sg-taskbar-h', h + 'px');
    try { window.dispatchEvent(new Event('resize')); } catch (e) { /* very old browser */ }
  }
  window.addEventListener('resize', function () { setTimeout(syncDock, 60); });

  /* ---------- content ---------- */
  function play(lang, text, label) {
    return '<button type="button" class="sg-play" data-say="' + lang + '" data-text="' + esc(text) + '" aria-label="' + esc(label || 'Hear ' + text) + '">' + ICON.play + '</button>';
  }
  function example(lang, char, spelling) {
    return '<span class="sg-ex">' + play(lang, char) + '<span class="sg-char" lang="' + LANG[lang].html + '">' + esc(char) + '</span> <b class="sg-spell">' + esc(spelling) + '</b></span>';
  }
  function list(arr, cls) { return '<ul class="' + (cls || 'sg-list') + '">' + arr.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'; }
  function paras(arr) { return arr.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join(''); }

  function panelOverview(g) {
    var rows = SG.samples(g.key, 5);
    return '<p class="sg-lede">' + esc(g.tagline) + '</p>' +
      '<dl class="sg-facts">' + g.facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>' +
      paras(g.about) +
      '<h3>Reading it, step by step</h3><ol class="sg-walk">' + SG.walkthrough(g.key).map(function (w) {
        return '<li>' + play(g.lang, w.char) + '<span class="sg-char" lang="' + LANG[g.lang].html + '">' + esc(w.char) + '</span> <span class="muted">' + esc(w.gloss) + '</span><br>' +
          esc(g.base) + ' <b>' + esc(w.key) + '</b> = ' + esc(w.parts) + ', written <b class="sg-spell">' + esc(w.spelling) + '</b> in ' + esc(g.short) + '.</li>';
      }).join('') + '</ol>' +
      '<h3>The same words in ' + esc(g.short) + '</h3><ul class="sg-samples">' + rows.map(function (r) {
        return '<li>' + play(g.lang, r.char) + '<span class="sg-char" lang="' + LANG[g.lang].html + '">' + esc(r.char) + '</span><b class="sg-spell">' + esc(r.spelling) + '</b></li>';
      }).join('') + '</ul>' +
      '<h3>Watch out</h3>' + list(g.watch);
  }

  function chartTable(g, rows, withSym, title) {
    var head = '<tr><th scope="col">' + esc(g.base) + '</th>' + (withSym ? '<th scope="col">In ' + esc(g.short) + '</th>' : '') + '<th scope="col">Sounds like</th><th scope="col">Example</th></tr>';
    var body = rows.map(function (r) {
      var symCell = '';
      if (withSym) symCell = '<td class="sg-sym">' + (r.sym === '' ? '<span class="muted">implied</span>' : esc(r.sym === null ? r.unit : r.sym)) + '</td>';
      return '<tr><th scope="row" class="sg-unit">' + esc(r.unit) + '</th>' + symCell + '<td class="sg-hint">' + esc(r.hint) + '</td><td>' + example(g.lang, r.char, r.spelling) + '</td></tr>';
    }).join('');
    return '<h3>' + title + '</h3><div class="table-wrap" tabindex="0" role="region" aria-label="' + esc(title + ' in ' + g.short) + '"><table class="sg-table"><caption class="sr">' + esc(title + ' in ' + g.name) + '</caption><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
  }
  function panelSymbols(g) {
    var c = SG.chart(g.key);
    return '<p>' + esc(g.symbolsIntro) + '</p>' +
      chartTable(g, c.initials, c.symbols, 'Initials') + chartTable(g, c.finals, c.symbols, 'Finals');
  }

  function panelTones(g) {
    var rows = SG.toneRows(g.key), tsvg = LC().toneSvg || function () { return ''; };
    return '<p>' + esc(g.tonesIntro) + '</p><ul class="sg-tones">' + rows.map(function (r) {
      return '<li class="sg-tone"><span class="sg-tone-spell tone-' + g.lang + '-' + r.tone + '">' + esc(r.spelling) + '</span>' + tsvg(g.lang, r.tone).replace('class="tone-svg', 'class="tone-svg tone-' + g.lang + '-' + r.tone) +
        '<span class="sg-tone-text"><strong>' + esc(r.name) + (r.checked ? ' (checked)' : '') + '</strong><br>' + esc(r.hint) + (r.chao && r.chao !== '\u2013' ? ' <span class="chao">(' + esc(r.chao) + ')</span>' : '') + '</span>' +
        '<span class="sg-tone-ex">' + play(g.lang, r.char) + '<span class="sg-char" lang="' + LANG[g.lang].html + '">' + esc(r.char) + '</span></span></li>';
    }).join('') + '</ul><h3>How ' + esc(g.short) + ' writes tones</h3>' + list(g.tonesNotes) +
      '<p><a href="index.php?view=tones#tn-' + g.lang + '">Practice tones with minimal pairs</a></p>';
  }

  function panelTips(g) {
    return '<h3>Pronunciation tips</h3><ol class="sg-list">' + g.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>';
  }

  function panelCompare(g) {
    var cmp = SG.compare(g.lang);
    var head = '<tr><th scope="col">Word</th>' + cmp.systems.map(function (s) {
      var k = SG.keyFor(g.lang, s.id);
      return '<th scope="col"' + (s.id === g.id ? ' class="sg-me" aria-current="true"' : '') + '><button type="button" class="sys-link" data-system="' + k + '">' + esc(s.short) + '</button></th>';
    }).join('') + '</tr>';
    var body = cmp.rows.map(function (r) {
      return '<tr><th scope="row"><span lang="' + LANG[g.lang].html + '">' + esc(r.char) + '</span></th>' + cmp.systems.map(function (s) {
        return '<td' + (s.id === g.id ? ' class="sg-me"' : '') + '>' + esc(r.cells[s.id]) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return paras(g.compare) + '<h3>The same words in every ' + esc(LANG[g.lang].name) + ' system</h3><p class="muted">Tap a system name to open its guide; this one goes to the taskbar.</p>' +
      '<div class="table-wrap" tabindex="0" role="region" aria-label="' + esc(LANG[g.lang].name) + ' systems compared"><table class="sg-table compare"><caption class="sr">The same words in each ' + esc(LANG[g.lang].name) + ' system</caption><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
  }

  function quizHtml(it, g) {
    var ui = it.ui, qz = ui.quiz;
    if (!qz) {
      return '<div class="sg-quiz"><h3 id="sg-quiz-h">Mini quiz</h3><p>Five quick questions on reading ' + esc(g.short) + ': spelling and tones, with audio.</p>' +
        '<button type="button" class="btn primary" data-sg-quiz="start">Start the quiz</button>' + (ui.last ? '<p class="muted">Last score: ' + ui.last.score + ' of ' + ui.last.total + '.</p>' : '') + '</div>';
    }
    if (ui.i >= qz.questions.length) {
      var res = SG.gradeQuiz(qz, ui.picks);
      return '<div class="sg-quiz"><h3 id="sg-quiz-h">Your score</h3><p class="sg-score" role="status"><strong>' + res.score + ' of ' + res.total + '</strong> ' + (res.passed ? 'Nice. You can read ' + esc(g.short) + '.' : 'Keep going. Re-read the Symbols and Tones tabs, then try again.') + '</p>' +
        '<ol class="sg-recap">' + qz.questions.map(function (qq, i) { return '<li data-state="' + (res.per[i] ? 'right' : 'wrong') + '">' + esc(qq.explain) + '</li>'; }).join('') + '</ol>' +
        '<div class="sg-actions"><button type="button" class="btn primary" data-sg-quiz="start">Try new questions</button></div></div>';
    }
    var qq = qz.questions[ui.i], picked = ui.picks[ui.i], answered = picked !== null && picked !== undefined;
    return '<div class="sg-quiz"><h3 id="sg-quiz-h">Question ' + (ui.i + 1) + ' of ' + qz.questions.length + '</h3>' +
      '<p class="sg-ask">' + play(qq.audio.lang, qq.audio.text, 'Hear ' + qq.char) + esc(qq.ask) + '</p>' +
      '<div class="sg-opts" role="group" aria-labelledby="sg-quiz-h">' + qq.options.map(function (o, i) {
        var st = answered ? (i === qq.answer ? 'right' : (i === picked ? 'wrong' : '')) : '';
        return '<button type="button" class="sg-opt" data-sg-pick="' + i + '"' + (st ? ' data-state="' + st + '"' : '') + (answered ? ' disabled' : '') + '>' + esc(o) + '</button>';
      }).join('') + '</div>' +
      '<div class="sg-feedback" role="status" aria-live="polite">' + (answered ? '<strong>' + (picked === qq.answer ? 'Correct.' : 'Not quite.') + '</strong> ' + esc(qq.explain) : '') + '</div>' +
      (answered ? '<div class="sg-actions"><button type="button" class="btn primary" data-sg-quiz="next">' + (ui.i + 1 >= qz.questions.length ? 'See my score' : 'Next question') + '</button></div>' : '') + '</div>';
  }
  function panelPractice(g, it) {
    var chat = LC().chatButton ? LC().chatButton(G.threadKey('system', g.key), SG.prompt(g.key), 'Practice ' + g.short + ' with ChatGPT') : '';
    return '<section class="sg-chat"><h3>Say it out loud</h3><p>ChatGPT can listen to you, score each sound and fix your tones. The button opens a chat with a ready-made lesson on ' + esc(g.name) + '. Paste the chat link back when it asks and this button will reopen the same lesson.</p>' + chat + '</section>' +
      '<div id="sg-quiz-slot">' + quizHtml(it, g) + '</div>';
  }

  var PANELS = { overview: panelOverview, symbols: panelSymbols, tones: panelTones, tips: panelTips, compare: panelCompare, practice: panelPractice };

  /* ---------- modal ---------- */
  var current = null; // {key, item, root, opener, inerted}
  function setInert(on, except) {
    if (on) {
      var saved = [];
      qa('body > *').forEach(function (n) {
        if (n === except || n.tagName === 'SCRIPT') return;
        saved.push({ n: n, inert: !!n.inert, hidden: n.getAttribute('aria-hidden') });
        n.inert = true; n.setAttribute('aria-hidden', 'true');
      });
      return saved;
    }
    (except || []).forEach(function (s) {
      s.n.inert = s.inert;
      if (s.hidden === null) s.n.removeAttribute('aria-hidden'); else s.n.setAttribute('aria-hidden', s.hidden);
    });
    return null;
  }

  function buildModal(it) {
    var g = SG.guide(it.key), L = LANG[g.lang];
    var root = document.createElement('div');
    root.className = 'sg-root';
    root.innerHTML =
      '<div class="sg-backdrop" data-sg-backdrop></div>' +
      '<section class="sg-modal lang-' + g.lang + '" role="dialog" aria-modal="true" aria-labelledby="sg-title" tabindex="-1" data-sg-key="' + esc(it.key) + '">' +
      '<header class="sg-head"><span class="lang-badge" aria-hidden="true">' + L.short + '</span>' +
      '<div class="sg-titles"><h2 id="sg-title">' + esc(g.name) + '</h2><p class="sg-sub">' + esc(L.name) + ' \u00b7 ' + esc(g.tagline) + '</p></div>' +
      '<div class="sg-win"><button type="button" class="icon-btn sg-min" data-sg-min aria-label="Minimize to the taskbar" title="Minimize">' + ICON.min + '</button>' +
      '<button type="button" class="icon-btn sg-close" data-sg-close aria-label="Close" title="Close (Esc)">' + ICON.close + '</button></div></header>' +
      '<div class="sg-tabs" role="tablist" aria-label="' + esc(g.short) + ' guide sections">' + TABS.map(function (t) {
        return '<button type="button" role="tab" class="sg-tab" id="sg-tab-' + t[0] + '" data-sg-tab="' + t[0] + '" aria-controls="sg-panel" aria-selected="false" tabindex="-1">' + t[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="sg-body"><div class="sg-panel" id="sg-panel" role="tabpanel" tabindex="0"></div></div></section>';
    return root;
  }
  function showTab(tab, focusTab) {
    if (!current) return;
    var it = current.item, g = SG.guide(it.key);
    if (!PANELS[tab]) tab = 'overview';
    it.tab = tab; save();
    qa('.sg-tab', current.root).forEach(function (b) {
      var on = b.getAttribute('data-sg-tab') === tab;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      if (on && focusTab) b.focus();
    });
    var panel = q('#sg-panel', current.root);
    panel.setAttribute('aria-labelledby', 'sg-tab-' + tab);
    panel.setAttribute('data-tab', tab);
    panel.innerHTML = PANELS[tab](g, it);
    panel.parentNode.scrollTop = 0;
    if (tab === 'practice' && LC().hydrateChat) LC().hydrateChat(panel);
  }

  function open(key, opener, tab) {
    if (!SG.parseKey(key)) return;
    if (current && current.key === key) { current.root.querySelector('.sg-modal').focus(); return; }
    if (current) hide(true); // the guide on screen goes to the taskbar
    var it = find(key);
    if (!it) { it = { key: key, tab: 'overview', ui: {} }; items.push(it); }
    if (tab) it.tab = tab;
    var root = buildModal(it);
    document.body.appendChild(root);
    current = { key: key, item: it, root: root, opener: opener || document.activeElement, saved: null };
    current.saved = setInert(true, root);
    document.documentElement.classList.add('sg-open');
    save();
    renderBar();
    showTab(it.tab);
    var modal = q('.sg-modal', root);
    var activeTab = q('.sg-tab[aria-selected="true"]', root);
    (activeTab || modal).focus();
  }

  /* Remove the dialog from the screen. The window itself stays in items (minimize) unless removeItem is set. */
  function hide(silent, removeItem) {
    if (!current) return;
    var c = current;
    current = null;
    setInert(false, c.saved);
    if (c.root.parentNode) c.root.parentNode.removeChild(c.root);
    document.documentElement.classList.remove('sg-open');
    if (removeItem) items = items.filter(function (i) { return i.key !== c.key; });
    save();
    renderBar();
    if (!silent) {
      var back = c.opener && document.contains(c.opener) && !c.opener.closest('.sg-taskbar') ? c.opener : null;
      if (!back && !removeItem) back = q('.sg-tile-open[data-sg-tile="' + c.key + '"]');
      if (!back) back = q('.sg-tile-open') || q('#app');
      if (back && back.focus) back.focus();
    }
  }
  function minimize() { hide(false, false); }
  function closeWindow(key) {
    if (current && current.key === key) { hide(false, true); return; }
    items = items.filter(function (i) { return i.key !== key; });
    save(); renderBar();
    var next = q('.sg-tile-open'); if (next) next.focus(); else { var m = q('#app'); if (m) m.focus(); }
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var sys = t.closest('[data-system]');
    if (sys) { e.preventDefault(); open(sys.getAttribute('data-system'), current ? current.opener : sys); return; }
    if (!current || !current.root.contains(t)) return;
    if (t.closest('[data-sg-min]') || t.closest('[data-sg-backdrop]')) { minimize(); return; }
    if (t.closest('[data-sg-close]')) { closeWindow(current.key); return; }
    var tab = t.closest('[data-sg-tab]');
    if (tab) { showTab(tab.getAttribute('data-sg-tab')); return; }
    var qz = t.closest('[data-sg-quiz]');
    if (qz) {
      var ui = current.item.ui, act = qz.getAttribute('data-sg-quiz');
      if (act === 'start') { ui.quiz = SG.buildQuiz(current.key, 5); ui.i = 0; ui.picks = []; }
      else if (act === 'next') { ui.i++; if (ui.i >= ui.quiz.questions.length) ui.last = SG.gradeQuiz(ui.quiz, ui.picks); }
      redrawQuiz(act === 'start' ? '.sg-opt' : (ui.i >= ui.quiz.questions.length ? '.sg-score' : '.sg-opt'));
      return;
    }
    var pick = t.closest('[data-sg-pick]');
    if (pick) {
      var u2 = current.item.ui, idx = +pick.getAttribute('data-sg-pick');
      if (u2.picks[u2.i] === undefined || u2.picks[u2.i] === null) { u2.picks[u2.i] = idx; redrawQuiz('[data-sg-quiz="next"]'); }
    }
  });
  function redrawQuiz(focusSel) {
    var slot = q('#sg-quiz-slot', current.root);
    if (!slot) return;
    slot.innerHTML = quizHtml(current.item, SG.guide(current.key));
    var f = q(focusSel, slot) || q('button', slot);
    if (f) { if (!f.hasAttribute('tabindex') && f.tagName !== 'BUTTON') f.setAttribute('tabindex', '-1'); f.focus(); }
  }

  // Capture phase, so Esc and Tab belong to the guide while it is open (the character sheet underneath stays put).
  document.addEventListener('keydown', function (e) {
    if (!current) return;
    var inSave = e.target && e.target.closest && e.target.closest('#save-panel');
    if (e.key === 'Escape') {
      if (inSave) return; // the ChatGPT save prompt handles its own Esc first
      var menu = q('.split .menu:not([hidden])', current.root);
      e.stopPropagation(); e.preventDefault();
      if (menu) { menu.hidden = true; var mb = q('.chat-more', menu.parentNode); if (mb) { mb.setAttribute('aria-expanded', 'false'); mb.focus(); } return; }
      closeWindow(current.key);
      return;
    }
    if (e.key === 'Tab' && !inSave) {
      var modal = q('.sg-modal', current.root);
      var f = qa('a[href], button:not([disabled]):not([hidden]), input, [tabindex="0"]', modal).filter(function (x) { return x.offsetParent !== null && x.tabIndex >= 0; });
      if (!f.length) { e.preventDefault(); return; }
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (!modal.contains(a)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && (a === first || a === modal)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
      return;
    }
    // Tabs: arrow keys move between them (roving tabindex).
    var tab = e.target && e.target.closest ? e.target.closest('[data-sg-tab]') : null;
    if (tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End')) {
      var ids = TABS.map(function (t) { return t[0]; }), at = ids.indexOf(tab.getAttribute('data-sg-tab'));
      var to = e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : (at + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length;
      e.preventDefault(); e.stopPropagation();
      showTab(ids[to], true);
    }
  }, true);

  window.addEventListener('storage', function (e) {
    if (e.key !== STORE_KEY || current) return;
    load(); renderBar();
  });

  load();
  renderBar();
  window.SystemGuidesUI = {
    open: function (key, opener, tab) { open(key, opener, tab); },
    minimize: minimize,
    close: function (key) { closeWindow(key || (current && current.key)); },
    isOpen: function () { return current ? current.key : null; },
    windows: function () { return items.map(function (i) { return { key: i.key, tab: i.tab, open: !!(current && current.key === i.key) }; }); },
    STORE_KEY: STORE_KEY
  };
})();
