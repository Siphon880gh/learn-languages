/* Learn Languages — draws every view from data/phrases.json. ES5, no build, no framework. */
(function () {
  'use strict';
  var R = window.Romanize;
  var G = window.ChatGPT;
  var Lg = window.Languages;
  var main = document.getElementById('app');
  if (!main || !R || !G || !Lg) return;

  var VIEW = main.getAttribute('data-view') || 'home';
  var ID = main.getAttribute('data-id') || '';
  var PREFS_KEY = 'learn-languages-prefs-v1';
  var MAX_SYSTEMS = 4;

  /* Every language the app knows (assets/languages.js); views draw STUDY, the ones the learner chose. */
  var LANGS = Lg.LANGS;
  var LANG = {};
  LANGS.forEach(function (l) { LANG[l.id] = l; });

  /* ---------- preferences (this browser only) ---------- */
  function defaultPrefs() {
    return { systems: { yue: R.defaults('yue'), cmn: R.defaults('cmn') }, script: { yue: 'trad', cmn: 'simp' }, toneColors: true, param: G.DEFAULT_PARAM, last: '', study: Lg.DEFAULT_STUDY.slice(), studyChosen: false };
  }
  function loadPrefs() {
    var d = defaultPrefs();
    try {
      var raw = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        ['yue', 'cmn'].forEach(function (l) {
          if (raw.systems && raw.systems[l] && raw.systems[l].length) {
            var ok = raw.systems[l].filter(function (id) { return systemById(l, id); }).slice(0, MAX_SYSTEMS);
            if (ok.length) d.systems[l] = ok;
          }
          if (raw.script && (raw.script[l] === 'trad' || raw.script[l] === 'simp')) d.script[l] = raw.script[l];
        });
        if (typeof raw.toneColors === 'boolean') d.toneColors = raw.toneColors;
        if (G.PARAMS.indexOf(raw.param) >= 0) d.param = raw.param;
        if (typeof raw.last === 'string') d.last = raw.last;
        if (Lg.normalize(raw.study)) d.study = Lg.normalize(raw.study);
        if (typeof raw.studyChosen === 'boolean') d.studyChosen = raw.studyChosen;
      }
    } catch (e) { /* private mode or bad JSON: use defaults */ }
    return d;
  }
  function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {} }
  function systemById(lang, id) {
    var list = R.SYSTEMS[lang];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  var prefs = loadPrefs();
  /* ?study=yue,cmn (or any mix) sets what the learner studies and is remembered, so a shared link opens the same mix. */
  var urlStudy = (function () {
    var m = /[?&]study=([^&#]*)/.exec(location.search);
    try { return m ? Lg.fromParam(decodeURIComponent(m[1])) : null; } catch (e) { return null; }
  })();
  if (urlStudy) { prefs.study = urlStudy; prefs.studyChosen = true; savePrefs(); }
  var STUDY = [];
  function applyStudy() {
    STUDY = prefs.study.map(function (id) { return LANG[id]; });
    document.documentElement.setAttribute('data-study-n', String(STUDY.length));
    document.documentElement.setAttribute('data-study-langs', prefs.study.join(' '));
  }
  applyStudy();
  function studies(id) { return prefs.study.indexOf(id) >= 0; }
  /* The studied languages written in characters (they have romanization systems and Traditional / Simplified). */
  function hanStudy() { return STUDY.filter(function (L) { return L.script === 'han'; }); }
  document.documentElement.classList.toggle('no-tone-colors', !prefs.toneColors);

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function href(view, id) { return 'index.php' + (view && view !== 'home' ? '?view=' + view + (id ? '&id=' + encodeURIComponent(id) : '') : ''); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  /* A romanization system's name that opens its guide (assets/systems-ui.js): learn the whole system in a window. */
  function sysLink(lang, id, label) {
    var s = systemById(lang, id);
    return '<button type="button" class="sys-link" data-system="' + lang + ':' + id + '" aria-haspopup="dialog" title="Learn ' + esc(s ? s.name : label) + '">' + esc(label) + '</button>';
  }
  function conv(lang, syl, sys) { return R.convert(lang, syl, sys) || syl; }
  function toneOf(lang, syl) { return R.toneOf(lang, syl) || 0; }
  function scriptText(side, lang) { return prefs.script[lang] === 'simp' ? side.simp : side.trad; }
  function otherScriptText(side, lang) { return prefs.script[lang] === 'simp' ? side.trad : side.simp; }
  function htmlLang(lang) { return LANG[lang].htmlLang[prefs.script[lang]]; }
  function romLine(lang, side, sys) { return side.rom.map(function (s) { return conv(lang, s, sys); }).join(' '); }

  var ICONS = {
    family: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/></svg>',
    travel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 13.5 21 6.5c.9-.3 1.4.9.6 1.4L11 15l-1.5 4.5-2-1 .5-3.6-5.3-1.4z"/></svg>',
    hospital: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
    service: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13.5" width="4" height="6" rx="1.5"/><rect x="17" y="13.5" width="4" height="6" rx="1.5"/><path d="M19 19.5c0 1.2-1.6 2-4 2h-2"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
    slow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16c0-4 3.5-7 7.5-7s7 2.6 7 6.5c0 .8-.7 1.5-1.5 1.5H5"/><path d="M18.5 15.5c1 0 2.5-.5 2.5-2.5"/><path d="M7 17v2M15 17v2"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18.5 3.5 21l3.5-1.2A9 9 0 1 0 5 18.5z"/><path d="M8.5 11h7M8.5 14h4.5"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    arrowR: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.5"/></svg>',
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7h11M9 12h11M9 17h8"/><path d="M4.5 7h.01M4.5 12h.01M4.5 17h.01"/></svg>',
    talk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16.2 4 19.5l3.1-1.2A8 8 0 1 0 5 16.2z"/></svg>',
    grammar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="7" height="5" rx="1.5"/><rect x="14" y="5" width="7" height="5" rx="1.5"/><rect x="8.5" y="15" width="7" height="5" rx="1.5"/><path d="M6.5 10v2.5h11V10M12 12.5V15"/></svg>'
  };

  /* ---------- data ---------- */
  var DATA = null, CHARS = {}, PH = {}, ORDER = [], REPLIED_BY = {};

  function indexData() {
    DATA.scenarios.forEach(function (sc) {
      sc.count = 0;
      sc.topics.forEach(function (t) {
        t.phrases.forEach(function (p, i) {
          PH[p.id] = { p: p, sc: sc, topic: t, i: i };
          ORDER.push(p.id);
          sc.count++;
        });
      });
    });
    ORDER.forEach(function (id) {
      PH[id].p.replies.forEach(function (r) { (REPLIED_BY[r] = REPLIED_BY[r] || []).push(id); });
    });
    localizeData();
  }
  /* English that names "Cantonese / Mandarin" shows only the studied languages; the authored text is kept in en0. */
  function localizeData() {
    if (!DATA) return;
    function fix(o) { if (o.en0 === undefined) o.en0 = o.en; o.en = Lg.localizeEn(o.en0, prefs.study); }
    DATA.scenarios.forEach(function (sc) {
      sc.topics.forEach(function (t) {
        t.phrases.forEach(fix);
        (t.dialogues || []).forEach(function (d) { d.lines.forEach(fix); });
      });
    });
  }

  function getJson(url) {
    return fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.json();
    });
  }

  /* ---------- speech ---------- */
  var voices = [];
  function loadVoices() { try { voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : []; } catch (e) { voices = []; } }
  if (window.speechSynthesis) {
    loadVoices();
    if (typeof window.speechSynthesis.addEventListener === 'function') window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    else window.speechSynthesis.onvoiceschanged = loadVoices;
  }
  function pickVoice(lang) {
    var wants = LANG[lang].voices;
    for (var w = 0; w < wants.length; w++) {
      for (var i = 0; i < voices.length; i++) {
        var vl = String(voices[i].lang || '').toLowerCase().replace('_', '-');
        if (vl.indexOf(wants[w]) === 0) return voices[i];
      }
    }
    return null;
  }
  function speak(lang, text, slow) {
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      toast('This browser cannot speak. Try Safari or Chrome.');
      return;
    }
    var v = pickVoice(lang);
    if (!v && voices.length) {
      toast(lang === 'yue'
        ? 'No Cantonese voice found. On a Mac: System Settings › Accessibility › Spoken Content › System voice › Manage Voices › Chinese (Hong Kong).'
        : 'No Mandarin voice found. Add a Chinese (China mainland) voice in your system speech settings.');
    }
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = v ? v.lang : LANG[lang].ttsLang;
    if (v) u.voice = v;
    u.rate = slow ? 0.55 : 0.9;
    window.speechSynthesis.speak(u);
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var t = q('#toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.className = 'toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 6000);
  }

  /* ---------- shared pieces ---------- */
  function crumbs(items) {
    return '<nav class="crumbs" aria-label="Breadcrumb"><ol>' + items.map(function (it, i) {
      var last = i === items.length - 1;
      return '<li>' + (last ? '<span aria-current="page">' + esc(it[0]) + '</span>' : '<a href="' + esc(it[1]) + '">' + esc(it[0]) + '</a>') + '</li>';
    }).join('') + '</ol></nav>';
  }

  function noticeBox(sc, compact) {
    if (!sc.notice) return '';
    return '<aside class="notice' + (compact ? ' compact' : '') + '" role="note"><span class="notice-icon">' + ICONS.info + '</span><div><strong>Basic care only.</strong> ' + esc(sc.notice.replace(/^For low-risk, basic care only\.\s*/, '')) + '</div></aside>';
  }

  function whoTag(p) {
    return p.who === 'them' ? '<span class="who them" title="Something you are likely to hear">You’ll hear</span>' : '';
  }

  /* Tone contour drawn on a 5-level Chao scale. */
  function toneSvg(lang, tone) {
    var info = R.TONES[lang][tone];
    if (!info) return '';
    var c = info.contour, w = 64, h = 44, pad = 6;
    var pts = c.map(function (lvl, i) {
      var x = c.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (c.length - 1);
      var y = pad + ((5 - lvl) * (h - 2 * pad)) / 4;
      return x.toFixed(1) + ',' + y.toFixed(1);
    });
    var line = c.length === 1
      ? '<circle cx="' + pts[0].split(',')[0] + '" cy="' + pts[0].split(',')[1] + '" r="4"/>'
      : '<polyline points="' + pts.join(' ') + '"/>';
    var grid = '';
    for (var g = 0; g < 5; g++) grid += '<line x1="2" x2="' + (w - 2) + '" y1="' + (pad + g * (h - 2 * pad) / 4) + '" y2="' + (pad + g * (h - 2 * pad) / 4) + '"/>';
    return '<svg class="tone-svg tone-' + lang + '-' + tone + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(info.name + ', ' + info.hint) + '"><g class="grid">' + grid + '</g><g class="contour">' + line + '</g></svg>';
  }

  /* ---------- ChatGPT split button + save panel ---------- */
  var CHAT = {}; // key -> {prompt, label}
  function chatButton(key, prompt, label, small) {
    CHAT[key] = { prompt: prompt, label: label };
    var fresh = G.chatgptUrl(prompt, prefs.param);
    return '<div class="split' + (small ? ' small' : '') + '" data-chat="' + esc(key) + '">' +
      '<a class="btn chat-main" href="' + esc(fresh) + '" target="_blank" rel="noopener">' + ICONS.chat + '<span class="chat-label">' + esc(label) + '</span></a>' +
      '<button type="button" class="btn chat-more" aria-haspopup="true" aria-expanded="false" aria-label="More ChatGPT options" hidden>' + ICONS.chevron + '</button>' +
      '<div class="menu" role="menu" hidden>' +
      '<a role="menuitem" class="menu-item chat-new" href="' + esc(fresh) + '" target="_blank" rel="noopener">Start a new chat</a>' +
      '<button role="menuitem" type="button" class="menu-item chat-forget">Forget the saved chat</button>' +
      '</div></div>';
  }

  /* Grammar analysis: a plain link that opens ChatGPT with the prompt in ?m= (no saved thread, it is a one-off read). */
  function grammarLink(prompt, label) {
    return '<a class="btn grammar-link" data-grammar href="' + esc(G.grammarUrl(prompt)) + '" target="_blank" rel="noopener">' + ICONS.grammar + '<span>' + esc(label) + '</span></a>';
  }

  function hydrateChat(root) {
    qa('[data-chat]', root).forEach(function (box) {
      var key = box.getAttribute('data-chat');
      G.getThread(key).then(function (rec) { paintChat(box, key, rec); });
    });
  }
  function paintChat(box, key, rec) {
    var mainA = q('.chat-main', box), more = q('.chat-more', box), label = q('.chat-label', box);
    var info = CHAT[key];
    if (rec && rec.url) {
      mainA.href = rec.url;
      mainA.setAttribute('data-saved', '1');
      label.textContent = 'Continue in ChatGPT';
      more.hidden = false;
      box.classList.add('saved');
    } else {
      mainA.href = G.chatgptUrl(info.prompt, prefs.param);
      mainA.removeAttribute('data-saved');
      label.textContent = info.label;
      more.hidden = true;
      box.classList.remove('saved');
    }
  }
  function refreshChatKey(key) {
    G.getThread(key).then(function (rec) {
      qa('[data-chat]').forEach(function (box) { if (box.getAttribute('data-chat') === key) paintChat(box, key, rec); });
    });
  }
  function closeMenus(except) {
    qa('.split .menu').forEach(function (m) {
      if (m !== except) { m.hidden = true; var b = q('.chat-more', m.parentNode); if (b) b.setAttribute('aria-expanded', 'false'); }
    });
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    var mainA = t.closest ? t.closest('.chat-main') : null;
    var more = t.closest ? t.closest('.chat-more') : null;
    var nw = t.closest ? t.closest('.chat-new') : null;
    var forget = t.closest ? t.closest('.chat-forget') : null;
    if (mainA) {
      var key = mainA.parentNode.getAttribute('data-chat');
      if (!mainA.getAttribute('data-saved')) setTimeout(function () { openSavePanel(key); }, 300);
      return;
    }
    if (more) {
      var menu = q('.menu', more.parentNode);
      closeMenus(menu);
      menu.hidden = !menu.hidden;
      more.setAttribute('aria-expanded', menu.hidden ? 'false' : 'true');
      if (!menu.hidden) { var first = q('.menu-item', menu); if (first) first.focus(); }
      return;
    }
    if (nw) {
      var k2 = nw.closest('[data-chat]').getAttribute('data-chat');
      nw.href = G.chatgptUrl(CHAT[k2].prompt, prefs.param);
      closeMenus();
      setTimeout(function () { openSavePanel(k2, true); }, 300);
      return;
    }
    if (forget) {
      var k3 = forget.closest('[data-chat]').getAttribute('data-chat');
      closeMenus();
      G.deleteThread(k3).then(function () { refreshChatKey(k3); toast('Saved chat forgotten. The button starts a fresh chat again.'); });
      return;
    }
    if (!(t.closest && t.closest('.menu'))) closeMenus();
  });

  function openSavePanel(key, replacing) {
    var old = q('#save-panel');
    if (old) old.parentNode.removeChild(old);
    var panel = document.createElement('section');
    panel.id = 'save-panel';
    panel.className = 'save-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'save-title');
    panel.innerHTML =
      '<div class="save-in"><div class="save-text"><h2 id="save-title">' + (replacing ? 'Save the new ChatGPT chat?' : 'Save this ChatGPT chat?') + '</h2>' +
      '<p>When ChatGPT opens, copy the link from its address bar (it looks like <code>chatgpt.com/c/…</code>) and paste it here. Next time this button reopens the same chat, so your practice history stays together.</p></div>' +
      '<form class="save-form" novalidate><label class="sr" for="save-url">ChatGPT chat link</label>' +
      '<input id="save-url" type="url" inputmode="url" autocomplete="off" placeholder="https://chatgpt.com/c/…" required>' +
      '<button class="btn primary" type="submit">Save chat</button><button class="btn ghost" type="button" data-dismiss>Not now</button>' +
      '<p class="save-error" role="alert"></p></form></div>';
    document.body.appendChild(panel);
    var input = q('#save-url', panel);
    var err = q('.save-error', panel);
    q('form', panel).addEventListener('submit', function (e) {
      e.preventDefault();
      var clean = G.parseThreadUrl(input.value);
      if (!clean) { err.textContent = 'That is not a ChatGPT chat link. It should start with chatgpt.com/c/ or chatgpt.com/share/.'; input.focus(); return; }
      G.saveThread(key, clean, CHAT[key] ? CHAT[key].label : '').then(function () {
        refreshChatKey(key);
        close();
        toast('Chat saved. “Continue in ChatGPT” now reopens it.');
      });
    });
    q('[data-dismiss]', panel).addEventListener('click', close);
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    function close() { if (panel.parentNode) panel.parentNode.removeChild(panel); }
    setTimeout(function () { panel.classList.add('show'); }, 10);
  }

  /* ---------- character sheet ---------- */
  var lastFocus = null;
  function readingFor(lang, ch, phrase) {
    if (phrase && phrase[lang]) {
      var toks = phrase[lang].tokens;
      for (var i = 0; i < toks.length; i++) if (toks[i].t === ch || toks[i].s === ch) return { syl: toks[i].r, inPhrase: true };
    }
    var c = CHARS[ch];
    return c && c[lang] && c[lang].length ? { syl: c[lang][0], inPhrase: false } : null;
  }

  function sheetLang(lang, ch, phrase, primary) {
    var L = LANG[lang], c = CHARS[ch] || { t: ch, s: ch, yue: [], cmn: [] };
    var rd = readingFor(lang, ch, phrase);
    if (!rd) return '<section class="sheet-lang lang-' + lang + '"><h3><span class="lang-badge">' + L.short + '</span>' + L.name + '</h3><p class="muted">No reading on file for this character.</p></section>';
    var tone = toneOf(lang, rd.syl), info = R.TONES[lang][tone] || { name: '', hint: '', chao: '' };
    var glyph = prefs.script[lang] === 'simp' ? c.s : c.t;
    var chosen = prefs.systems[lang];
    var rows = chosen.concat(R.SYSTEMS[lang].map(function (s) { return s.id; }).filter(function (id) { return chosen.indexOf(id) < 0; }));
    var table = '<table class="sys-table"><caption class="sr">' + L.name + ' readings of ' + esc(glyph) + ' in every system</caption><tbody>' + rows.map(function (id) {
      var s = systemById(lang, id);
      return '<tr' + (chosen.indexOf(id) >= 0 ? ' class="chosen"' : '') + '><th scope="row">' + sysLink(lang, id, s.short) + '</th><td>' + esc(conv(lang, rd.syl, id)) + '</td></tr>';
    }).join('') + '</tbody></table>';
    var others = (c[lang] || []).filter(function (s) { return s !== rd.syl; });
    var prompt = G.charPrompt({
      lang: lang, char: glyph, other: (c.t !== c.s ? (glyph === c.t ? c.s : c.t) : ''),
      readings: chosen.map(function (id) { return { name: systemById(lang, id).short, value: conv(lang, rd.syl, id) }; }),
      gloss: c.gloss ? c.gloss.split(';').slice(0, 2).join(';') : '',
      phrase: phrase ? { text: scriptText(phrase[lang], lang), en: phrase.en } : null,
      otherLang: (function () {
        var ol = lang === 'yue' ? 'cmn' : 'yue', ord = studies(ol) ? readingFor(ol, ch, phrase) : null;
        return ord ? { name: LANG[ol].name, reading: conv(ol, ord.syl, prefs.systems[ol][0]) } : null;
      })()
    });
    return '<section class="sheet-lang lang-' + lang + (primary ? ' primary' : '') + '">' +
      '<h3><span class="lang-badge">' + L.short + '</span>' + L.name + (rd.inPhrase ? '' : ' <small>dictionary reading</small>') + '</h3>' +
      '<div class="sheet-reading"><span class="big-rom tone-' + lang + '-' + tone + '">' + esc(conv(lang, rd.syl, chosen[0])) + '</span>' + toneSvg(lang, tone) +
      '<span class="tone-text"><a href="' + href('tones') + '#tn-' + lang + '"><strong>Tone ' + tone + '</strong></a> · ' + esc(info.hint) + (info.chao && info.chao !== '–' ? ' <span class="chao">(' + esc(info.chao) + ')</span>' : '') + '</span></div>' +
      '<div class="actions"><button type="button" class="btn" data-say="' + lang + '" data-text="' + esc(glyph) + '">' + ICONS.play + 'Listen</button>' +
      '<button type="button" class="btn" data-say="' + lang + '" data-slow="1" data-text="' + esc(glyph) + '">' + ICONS.slow + 'Slow</button>' +
      chatButton(G.threadKey('char', lang, c.t), prompt, 'Practice ' + glyph + ' with ChatGPT', true) + '</div>' +
      table +
      (others.length ? '<p class="other-readings"><span class="muted">Other ' + L.name + ' readings:</span> ' + others.map(function (s) { return '<span class="chip">' + esc(conv(lang, s, chosen[0])) + '</span>'; }).join(' ') + '</p>' : '') +
      '</section>';
  }

  function openSheet(ch, lang, phraseId) {
    var phrase = phraseId && PH[phraseId] ? PH[phraseId].p : null;
    var c = CHARS[ch] || { t: ch, s: ch, gloss: '' };
    lastFocus = document.activeElement;
    var root = q('#sheet-root');
    var ol = lang === 'yue' ? 'cmn' : 'yue';
    root.innerHTML =
      '<div class="sheet-backdrop" data-close></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">' +
      '<div class="sheet-head"><div class="sheet-glyphs" id="sheet-title"><span class="sheet-glyph" lang="zh-HK">' + esc(c.t) + '</span>' +
      (c.s !== c.t ? '<span class="sheet-glyph alt" lang="zh-CN">' + esc(c.s) + '</span>' : '') + '</div>' +
      '<div class="sheet-meta"><p class="sheet-forms">' + (c.s !== c.t ? 'Traditional ' + esc(c.t) + ' · Simplified ' + esc(c.s) : 'Same in Traditional and Simplified') + '</p>' +
      (c.gloss ? '<p class="gloss">' + esc(c.gloss.split(';').slice(0, 4).join(';')) + '</p>' : '') + '</div>' +
      '<button type="button" class="icon-btn" data-close aria-label="Close">' + ICONS.close + '</button></div>' +
      '<div class="sheet-body' + (studies(ol) ? '' : ' single') + '">' + sheetLang(lang, ch, phrase, true) + (studies(ol) ? sheetLang(ol, ch, phrase, false) : '') + '</div></div>';
    document.body.classList.add('sheet-open');
    hydrateChat(root);
    var closeBtn = q('.icon-btn', root);
    if (closeBtn) closeBtn.focus();
  }
  function closeSheet() {
    var root = q('#sheet-root');
    if (!root.innerHTML) return;
    root.innerHTML = '';
    document.body.classList.remove('sheet-open');
    var jump = q('[data-phrase-list]');
    if (jump) jump.setAttribute('aria-expanded', 'false');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function openPhraseList(id) {
    var e = PH[id];
    if (!e) return;
    var t = e.topic, n = t.phrases.length;
    lastFocus = document.activeElement;
    var root = q('#sheet-root');
    var items = t.phrases.map(function (p, i) {
      var current = p.id === id;
      return '<li><a href="' + href('phrase', p.id) + '"' + (current ? ' aria-current="page"' : '') + '><span class="phrase-n">' + (i + 1) + '</span><span class="phrase-en">' + esc(p.en) + whoTag(p) + '</span></a></li>';
    }).join('');
    root.innerHTML =
      '<div class="sheet-backdrop" data-close></div>' +
      '<div class="sheet phrase-sheet" role="dialog" aria-modal="true" aria-labelledby="phrase-list-title">' +
      '<div class="sheet-head"><div class="sheet-meta"><p class="eyebrow">Phrases</p><h2 id="phrase-list-title">' + esc(t.title) + '</h2>' +
      '<p class="muted">' + (e.i + 1) + ' of ' + n + '</p></div>' +
      '<button type="button" class="icon-btn" data-close aria-label="Close">' + ICONS.close + '</button></div>' +
      '<div class="sheet-body"><ol class="phrase-list">' + items + '</ol></div></div>';
    document.body.classList.add('sheet-open');
    var jump = q('[data-phrase-list]');
    if (jump) jump.setAttribute('aria-expanded', 'true');
    var cur = q('.phrase-list [aria-current="page"]', root);
    var sheet = q('.phrase-sheet', root);
    if (cur && sheet && cur.getBoundingClientRect) {
      var c = cur.getBoundingClientRect(), s = sheet.getBoundingClientRect();
      var topLimit = s.top + 96;
      if (c.top < topLimit || c.bottom > s.bottom - 24) sheet.scrollTop += c.top - topLimit;
      cur.focus();
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest) return;
    var g = t.closest('[data-char]');
    if (g) { openSheet(g.getAttribute('data-char'), g.getAttribute('data-lang'), g.getAttribute('data-phrase')); return; }
    var listBtn = t.closest('[data-phrase-list]');
    if (listBtn) { openPhraseList(listBtn.getAttribute('data-phrase-list')); return; }
    if (t.closest('[data-close]')) { closeSheet(); return; }
    var say = t.closest('[data-say]');
    if (say) { speak(say.getAttribute('data-say'), say.getAttribute('data-text'), !!say.getAttribute('data-slow')); return; }
  });
  document.addEventListener('keydown', function (e) {
    var root = q('#sheet-root');
    if (root && root.innerHTML) {
      if (e.key === 'Escape') { closeSheet(); return; }
      if (e.key === 'Tab') { // keep focus inside the sheet
        var f = qa('a[href], button:not([hidden]), input', q('.sheet', root)).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
      return;
    }
    if (e.key === 'Escape') closeMenus();
    if (VIEW === 'phrase' && !e.metaKey && !e.ctrlKey && !e.altKey && !(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) {
      var link = e.key === 'ArrowLeft' ? q('[data-prev]') : e.key === 'ArrowRight' ? q('[data-next]') : null;
      if (link) location.href = link.getAttribute('href');
    }
  });

  /* ---------- phrase rendering ---------- */
  function rubyBlock(lang, side, phraseId) {
    var systems = prefs.systems[lang];
    var simp = prefs.script[lang] === 'simp';
    // Group each character with the punctuation around it so a lone "？" never wraps onto its own line.
    var groups = [], lead = '';
    side.tokens.forEach(function (tk) {
      if (tk.p) {
        if (groups.length && !lead) groups[groups.length - 1].after += tk.p;
        else lead += tk.p;
        return;
      }
      groups.push({ tk: tk, before: lead, after: '' });
      lead = '';
    });
    function punct(text) { return text ? '<span class="cell punct" aria-hidden="true"><span class="glyph-p">' + esc(text) + '</span></span>' : ''; }
    return '<div class="ruby" lang="' + htmlLang(lang) + '">' + groups.map(function (g) {
      var tk = g.tk, ch = simp ? tk.s : tk.t, tone = toneOf(lang, tk.r);
      return '<span class="grp">' + punct(g.before) + '<span class="cell"><button type="button" class="glyph tone-' + lang + '-' + tone + '" data-char="' + esc(tk.t) + '" data-lang="' + lang + '" data-phrase="' + esc(phraseId) + '" aria-label="' + esc(ch + ', ' + conv(lang, tk.r, systems[0]) + '. Open character details') + '">' + esc(ch) + '</button>' +
        systems.map(function (s, i) { return '<span class="rd rd' + i + '" lang="en">' + esc(conv(lang, tk.r, s)) + '</span>'; }).join('') + '</span>' + punct(g.after) + '</span>';
    }).join('') + punct(lead) + '</div>';
  }

  /* The note for one language: the shared note plus that language's own note. */
  function noteFor(p, lang) { return Lg.notesFor(p, [lang]).map(function (n) { return n.text; }).join(' '); }
  /* "How to use it": the shared note, then each studied language's note (labelled when more than one is studied). */
  function noteCard(p) {
    var notes = Lg.notesFor(p, prefs.study), many = STUDY.length > 1;
    if (!notes.length) return '';
    return '<section class="note-card" aria-labelledby="h-note"><h2 id="h-note">How to use it</h2>' + notes.map(function (n) {
      var tag = '';
      if (many && n.lang === 'both') tag = '<span class="note-tag">Compared</span> ';
      else if (many && n.lang) tag = '<span class="lang-badge lang-' + n.lang + '-bg" title="' + esc(LANG[n.lang].name) + '">' + LANG[n.lang].short + '</span> ';
      return '<p' + (n.lang && n.lang !== 'both' ? ' class="note-' + n.lang + '"' : '') + '>' + tag + esc(n.text) + '</p>';
    }).join('') + '</section>';
  }

  function langCard(p, lang, sc) {
    var L = LANG[lang], side = p[lang], text = scriptText(side, lang), other = otherScriptText(side, lang);
    var systems = prefs.systems[lang];
    var prompt = G.phrasePrompt({
      lang: lang, text: text, other: other, en: p.en, note: noteFor(p, lang), scenario: sc.title,
      readings: systems.map(function (s) { return { name: systemById(lang, s).short, value: romLine(lang, side, s) }; })
    });
    return '<section class="lang-card lang-' + lang + '" aria-labelledby="h-' + lang + '">' +
      '<header class="lang-head"><h2 id="h-' + lang + '"><span class="lang-badge">' + L.short + '</span>' + L.name + '</h2>' +
      '<div class="seg" role="group" aria-label="' + L.name + ' script">' +
      '<button type="button" data-script="' + lang + ':trad" aria-pressed="' + (prefs.script[lang] === 'trad') + '" title="Traditional characters">繁</button>' +
      '<button type="button" data-script="' + lang + ':simp" aria-pressed="' + (prefs.script[lang] === 'simp') + '" title="Simplified characters">简</button></div></header>' +
      '<p class="legend" aria-label="Rows under each character">' + systems.map(function (s, i) { return '<span class="lgd lgd' + i + '">' + sysLink(lang, s, systemById(lang, s).short) + '</span>'; }).join('') +
      '<a class="lgd-edit" href="' + href('settings') + '">Change</a></p>' +
      rubyBlock(lang, side, p.id) +
      (other !== text ? '<p class="alt-script" lang="' + LANG[lang].htmlLang[prefs.script[lang] === 'simp' ? 'trad' : 'simp'] + '"><span class="muted" lang="en">' + (prefs.script[lang] === 'simp' ? 'Traditional' : 'Simplified') + ':</span> ' + esc(other) + '</p>' : '') +
      '<div class="actions"><button type="button" class="btn primary" data-say="' + lang + '" data-text="' + esc(text) + '">' + ICONS.play + 'Listen</button>' +
      '<button type="button" class="btn" data-say="' + lang + '" data-slow="1" data-text="' + esc(text) + '">' + ICONS.slow + 'Slow</button>' +
      chatButton(G.threadKey('phrase', p.id, lang), prompt, 'Practice with ChatGPT') +
      grammarLink(G.grammarPrompt({
        lang: lang, text: text, other: other, en: p.en, note: noteFor(p, lang), scenario: sc.title,
        readings: [{ name: systemById(lang, systems[0]).short, value: romLine(lang, side, systems[0]) }]
      }), 'Explain the grammar') + '</div>' +
      '<dl class="lines">' + systems.map(function (s) { return '<div><dt>' + sysLink(lang, s, systemById(lang, s).short) + '</dt><dd>' + esc(romLine(lang, side, s)) + '</dd></div>'; }).join('') + '</dl>' +
      '</section>';
  }

  function miniRow(id) {
    var e = PH[id];
    if (!e) return '';
    var p = e.p;
    return '<a class="row" data-unit="phrase:' + esc(id) + '" href="' + href('phrase', id) + '"><span class="row-en" data-rt-unit="phrase:' + esc(id) + '">' + esc(p.en) + whoTag(p) + '</span>' +
      STUDY.map(function (L) {
        var side = p[L.id];
        return '<span class="row-zh lang-' + L.id + '"><span class="row-chars" lang="' + htmlLang(L.id) + '">' + esc(scriptText(side, L.id)) + '</span><span class="row-rom">' + esc(romLine(L.id, side, prefs.systems[L.id][0])) + '</span></span>';
      }).join('') + '</a>';
  }

  /* A topic's conversation: each line in every studied language, linked to its phrase page. */
  function dialogueCard(d, scTitle) {
    var grammar = STUDY.map(function (L) {
      var prompt = G.dialogueGrammarPrompt({ lang: L.id, title: d.title, scenario: scTitle, lines: d.lines.map(function (l) { return { who: l.who, text: scriptText(l[L.id], L.id), en: l.en }; }) });
      return '<a class="btn small grammar-link" data-grammar="' + L.id + '" href="' + esc(G.grammarUrl(prompt)) + '" target="_blank" rel="noopener" aria-label="Explain the ' + L.name + ' grammar of this conversation in ChatGPT">' + ICONS.grammar + '<span class="lang-badge mini">' + L.short + '</span>Grammar</a>';
    }).join('');
    var plays = STUDY.map(function (L) {
      var text = d.lines.map(function (l) { return scriptText(l[L.id], L.id); }).join(' ');
      return '<button type="button" class="btn small" data-say="' + L.id + '" data-text="' + esc(text) + '">' + ICONS.play + '<span class="lang-badge mini">' + L.short + '</span>Play</button>';
    }).join('');
    return '<section class="dialogue" aria-labelledby="dl-' + esc(d.id) + '"><header class="dl-head"><div><p class="eyebrow">Conversation</p><h3 id="dl-' + esc(d.id) + '">' + esc(d.title) + '</h3>' + (d.blurb ? '<p class="muted">' + esc(d.blurb) + '</p>' : '') + '</div><div class="dl-play">' + plays + grammar + '</div></header>' +
      '<ol class="dl-lines">' + d.lines.map(function (l) {
        var inner = '<span class="dl-who ' + l.who + '">' + (l.who === 'you' ? 'You' : 'Them') + '</span><span class="dl-en">' + esc(l.en) + '</span>' +
          STUDY.map(function (L) { return '<span class="dl-zh lang-' + L.id + '"><span lang="' + htmlLang(L.id) + '" class="dl-chars">' + esc(scriptText(l[L.id], L.id)) + '</span><span class="dl-rom">' + esc(romLine(L.id, l[L.id], prefs.systems[L.id][0])) + '</span></span>'; }).join('');
        return '<li class="dl-line ' + l.who + '">' + (l.ref ? '<a href="' + href('phrase', l.ref) + '">' + inner + '</a>' : '<div>' + inner + '</div>') + '</li>';
      }).join('') + '</ol></section>';
  }

  /* ---------- quick checks and review ---------- */
  function quizEnv(pool) {
    return { phrase: function (id) { return PH[id] ? PH[id].p : null; }, pool: pool, R: R, system: function (l) { return prefs.systems[l][0]; }, rnd: Math.random, langs: prefs.study.slice() };
  }
  function scenarioPool(sc) {
    var out = [];
    sc.topics.forEach(function (t) { t.phrases.forEach(function (p) { out.push(p); }); });
    return out;
  }
  function questionHtml(q) {
    var p = q.phrase, L = LANG[q.lang], side = p[q.lang];
    var head = '<p class="q-lang"><span class="lang-badge">' + L.short + '</span>' + L.name + '</p><h2 class="q-ask">' + esc(q.ask) + '</h2>';
    var body = '';
    if (q.type === 'meaning') {
      body = '<p class="q-zh" lang="' + htmlLang(q.lang) + '">' + esc(scriptText(side, q.lang)) + '</p><p class="q-rom">' + esc(romLine(q.lang, side, prefs.systems[q.lang][0])) + '</p>' +
        '<button type="button" class="btn small" data-say="' + q.lang + '" data-text="' + esc(scriptText(side, q.lang)) + '">' + ICONS.play + 'Listen</button>';
    } else if (q.type === 'rom') {
      body = '<p class="q-en">' + esc(p.en) + '</p><p class="q-zh" lang="' + htmlLang(q.lang) + '">' + esc(scriptText(side, q.lang)) + '</p>';
    } else {
      var ch = prefs.script[q.lang] === 'simp' ? q.token.s : q.token.t;
      body = '<p class="q-glyph" lang="' + htmlLang(q.lang) + '">' + esc(ch) + '</p><p class="q-rom">' + esc(q.bare) + ' <span class="muted">· tone?</span></p><p class="muted q-ctx">In: <span lang="' + htmlLang(q.lang) + '">' + esc(scriptText(side, q.lang)) + '</span> · ' + esc(p.en) + '</p>' +
        '<button type="button" class="btn small" data-say="' + q.lang + '" data-text="' + esc(scriptText(side, q.lang)) + '">' + ICONS.play + 'Hear the phrase</button>';
    }
    var opts = '<div class="q-opts' + (q.type === 'tone' ? ' tones' : '') + '" role="group" aria-label="Answers">' + q.options.map(function (o) {
      var label = q.type === 'tone' ? '<span class="tone-' + q.lang + '-' + o + ' q-tn">' + esc(o) + '</span>' + toneSvg(q.lang, Number(o)) + '<span class="q-tname">' + esc(R.TONES[q.lang][o].hint) + '</span>' : esc(o);
      return '<button type="button" class="q-opt" data-answer="' + esc(o) + '">' + label + '</button>';
    }).join('') + '</div>';
    return head + '<div class="q-body">' + body + '</div>' + opts + '<div class="q-feedback" aria-live="polite"></div>';
  }

  function runQuiz(box, questions, opts) {
    var i = 0, correct = 0, missed = [];
    function draw() {
      if (i >= questions.length) return opts.onFinish(correct, questions.length, missed);
      var q = questions[i];
      box.innerHTML = '<div class="q-progress" aria-label="Question ' + (i + 1) + ' of ' + questions.length + '"><span style="width:' + Math.round(100 * i / questions.length) + '%"></span></div>' +
        '<p class="q-count">Question ' + (i + 1) + ' of ' + questions.length + '</p><div class="q-card">' + questionHtml(q) + '</div>';
      var first = q && box.querySelector('.q-opt');
      if (first && i > 0) first.focus();
      qa('.q-opt', box).forEach(function (b) {
        b.addEventListener('click', function () {
          if (box.getAttribute('data-answered')) return;
          box.setAttribute('data-answered', '1');
          var ok = window.Quiz.grade(q, b.getAttribute('data-answer'));
          if (ok) correct++; else missed.push(q);
          qa('.q-opt', box).forEach(function (x) {
            x.disabled = true;
            var isAns = window.Quiz.grade(q, x.getAttribute('data-answer'));
            if (isAns) x.classList.add('is-right');
            if (x === b && !ok) x.classList.add('is-wrong');
            x.setAttribute('aria-label', x.textContent + (isAns ? ' (correct answer)' : x === b ? ' (your answer, wrong)' : ''));
          });
          if (window.LCRetention) window.LCRetention.recordAnswer({ id: q.id, correct: ok, unitId: 'phrase:' + q.phraseId, title: q.phrase.en, href: href('phrase', q.phraseId) });
          var fb = q.type === 'tone' ? (ok ? 'Right: tone ' + q.answer + '.' : 'Not quite. It is tone ' + q.answer + ', ' + R.TONES[q.lang][q.answer].hint + '.') + ' ' + esc(conv(q.lang, q.token.r, prefs.systems[q.lang][0])) :
            ok ? 'Right.' : 'Not quite. The answer is: ' + esc(q.answer);
          q.ok = ok;
          q.fbHtml = fb;
          q_feedback(box, q, ok, fb);
        });
      });
    }
    function q_feedback(box, q, ok, fb) {
      var el = q && box.querySelector('.q-feedback');
      el.className = 'q-feedback ' + (ok ? 'ok' : 'no');
      el.innerHTML = '<p>' + fb + (ok ? '' : ' <span class="muted">It will come back for review tomorrow.</span>') + '</p><p class="q-links"><a href="' + href('phrase', q.phraseId) + '" target="_blank" rel="noopener">Open the phrase</a></p>' +
        '<button type="button" class="btn primary q-next">' + (i + 1 < questions.length ? 'Next question' : 'See results') + ICONS.arrowR + '</button>';
      var nx = box.querySelector('.q-next');
      nx.focus();
      nx.addEventListener('click', function () { box.removeAttribute('data-answered'); i++; draw(); });
    }
    draw();
  }

  function renderQuiz(id) {
    var sc = null;
    DATA.scenarios.forEach(function (s) { if (s.id === id) sc = s; });
    if (!sc) {
      main.innerHTML = crumbs([['Scenarios', href('home')], ['Quick check', '']]) +
        '<header class="page-head plain"><div><h1>Quick check</h1><p class="lede">Eight questions on meanings, romanization and tones' + (STUDY.length > 1 ? ', mixing ' + esc(Lg.label(prefs.study).replace(/ \+ /g, ' and ')) : ', in ' + esc(STUDY[0].name)) + '. Missed questions come back for review after 1, 3 and 7 days.</p></div></header>' +
        '<div class="tiles">' + DATA.scenarios.map(function (s) { return '<a class="tile tile-' + esc(s.id) + '" href="' + href('quiz', s.id) + '"><span class="tile-icon">' + (ICONS[s.id] || '') + '</span><span class="tile-title">' + esc(s.title) + '</span><span class="tile-foot">8 questions</span></a>'; }).join('') + '</div>';
      return;
    }
    document.title = 'Quick check: ' + sc.title + ' · Learn Languages';
    var practiced = {};
    if (window.LCRetention) Object.keys(window.LCRetention.get().completions).forEach(function (k) { if (k.indexOf('phrase:') === 0) practiced[k.slice(7)] = true; });
    var pool = scenarioPool(sc);
    var qs = window.Quiz.build(pool, practiced, 8, quizEnv(pool));
    main.innerHTML = crumbs([['Scenarios', href('home')], [sc.title, href('scenario', sc.id)], ['Quick check', '']]) +
      '<header class="page-head plain"><div><p class="eyebrow">Quick check</p><h1>' + esc(sc.title) + '</h1><p class="lede">' + (Object.keys(practiced).length ? 'Mostly phrases you have practiced. ' : 'Practice a few phrases first for an easier check. ') + 'Pass with 6 of 8. Missed questions come back for review.</p></div></header>' +
      '<div id="quiz" class="quiz"></div><section id="rt-quiz-complete" class="rt-slot quiz-complete" aria-label="Mark this quick check complete"></section>';
    var box = q('#quiz');
    runQuiz(box, qs, { onFinish: function (correct, total, missed) {
      var pass = window.Quiz.passed(correct, total), perfect = correct === total;
      if (pass && window.LCRetention) window.LCRetention.completeQuiz(sc.id, Math.round(100 * correct / total), perfect);
      box.innerHTML = '<div class="q-card q-result" data-quiz-result="' + (pass ? 'pass' : 'retry') + '"><h2>' + correct + ' of ' + total + (perfect ? ', perfect!' : pass ? ', passed.' : '.') + '</h2>' +
        '<p class="lede">' + (pass ? 'Nice work. This quick check counts toward your progress.' : 'Close. The ones you missed come back for review tomorrow; try again any time.') + '</p>' +
        (missed.length ? '<h3>To review</h3><div class="rows">' + missed.map(function (m) { return miniRow(m.phraseId); }).join('') + '</div>' : '') +
        '<div class="actions"><a class="btn primary" href="' + href('quiz', sc.id) + '">Another quick check</a><a class="btn" href="' + href('scenario', sc.id) + '">Back to ' + esc(sc.title) + '</a></div></div>';
      if (window.LCRetention) window.LCRetention.renderQuizComplete(q('#rt-quiz-complete'), sc.id);
      if (window.LCRetention) window.LCRetention.afterRender('quiz-done', sc.id);
    } });
    if (window.LCRetention) window.LCRetention.renderQuizComplete(q('#rt-quiz-complete'), sc.id);
  }

  function renderReview() {
    document.title = 'Review · Learn Languages';
    var due = window.LCRetention ? window.LCRetention.dueList() : [];
    var all = [];
    DATA.scenarios.forEach(function (s) { all = all.concat(scenarioPool(s)); });
    var qs = [];
    due.forEach(function (d) {
      var parts = String(d.id).split(':'), pid = parts[1];
      var e = PH[pid];
      if (!e || !studies(parts[2])) return;
      var qq = window.Quiz.fromId(d.id, quizEnv(scenarioPool(e.sc)));
      if (qq) qs.push(qq);
    });
    main.innerHTML = crumbs([['Scenarios', href('home')], ['Review', '']]) +
      '<header class="page-head plain"><div><h1>Review</h1><p class="lede">Questions you missed come back after 1 day, then 3, then 7. Get one right when it is due and it moves to the next step.</p></div></header><div id="quiz" class="quiz"></div>';
    var box = q('#quiz');
    if (!qs.length) {
      box.innerHTML = '<div class="q-card q-result" data-review-empty="1"><h2>Nothing to review right now.</h2><p class="lede">Missed quick-check questions show up here when they are due.</p><div class="actions"><a class="btn primary" href="' + href('quiz') + '">Take a quick check</a></div></div>';
      return;
    }
    runQuiz(box, qs, { onFinish: function (correct, total) {
      box.innerHTML = '<div class="q-card q-result"><h2>' + correct + ' of ' + total + ' reviewed correctly.</h2><p class="lede">Right answers move to a longer gap; missed ones start again tomorrow.</p><div class="actions"><a class="btn primary" href="' + href('home') + '">Back to scenarios</a></div></div>';
    } });
  }

  /* ---------- views ---------- */
  function renderHome() {
    var last = prefs.last && PH[prefs.last] ? PH[prefs.last] : null;
    var startId = last ? last.p.id : ORDER[0];
    var cont = window.LCRetention ? window.LCRetention.continueHref() : null;
    var started = window.LCRetention && Object.keys(window.LCRetention.get().completions).length > 0;
    var contId = cont ? decodeURIComponent((/[?&]id=([^&]+)/.exec(cont) || [])[1] || '') : '';
    if (started && contId && PH[contId]) { last = PH[contId]; startId = contId; }
    var sample = PH['family.long-time'] ? PH['family.long-time'].p : PH[ORDER[0]].p;
    var total = ORDER.length;
    document.title = 'Learn Languages: Cantonese and Mandarin, alone or side by side';
    main.innerHTML =
      (prefs.studyChosen ? '' : studyChooser()) +
      '<section class="hero"><div class="hero-copy"><p class="eyebrow">' + STUDY.map(function (L) { return esc(L.name + ' ' + L.short); }).join(' · ') + (STUDY.length > 1 ? ' · side by side' : '') + '</p>' +
      '<h1>' + (STUDY.length > 1 ? 'Say it ' + (STUDY.length === 2 ? 'both' : 'every') + ' way' + (STUDY.length === 2 ? 's' : '') + '.' : 'Say it in ' + esc(STUDY[0].name) + '.') + '</h1>' +
      '<p class="lede">Everyday phrases for family gatherings, travel, the hospital ward and the service desk. ' +
      (STUDY.length > 1 ? 'Every phrase shows ' + esc(Lg.label(prefs.study).replace(' + ', ' and ')) + ' together' : 'Every phrase is shown in ' + esc(STUDY[0].name)) +
      ', with characters, the three most useful romanizations, audio, and a ChatGPT coach that listens and scores you, or explains the grammar.</p>' +
      '<div class="hero-actions"><a class="btn primary lg" href="' + href('phrase', startId) + '">' + (last ? 'Continue: ' + esc(last.p.en) : 'Start with family') + ICONS.arrowR + '</a>' +
      '<a class="btn lg" href="' + href('settings') + '">Romanization systems</a></div>' +
      '<p class="stats">' + total + ' phrases · 4 scenarios · ' + Object.keys(CHARS).length + ' characters with readings · one new phrase a day</p></div>' +
      '<a class="hero-card" href="' + href('phrase', sample.id) + '" aria-label="Example phrase: ' + esc(sample.en) + '"><p class="hc-en">' + esc(sample.en) + '</p>' +
      STUDY.map(function (L) {
        var side = sample[L.id];
        return '<div class="hc-lang lang-' + L.id + '"><span class="lang-badge">' + L.short + '</span><div class="hc-ruby" lang="' + htmlLang(L.id) + '">' + side.tokens.map(function (tk) {
          if (tk.p) return '';
          var tone = toneOf(L.id, tk.r);
          return '<span class="hc-cell"><span class="hc-ch tone-' + L.id + '-' + tone + '">' + esc(prefs.script[L.id] === 'simp' ? tk.s : tk.t) + '</span><span class="hc-rd" lang="en">' + esc(conv(L.id, tk.r, prefs.systems[L.id][0])) + '</span></span>';
        }).join('') + '</div></div>';
      }).join('') + '<span class="hc-hint">Tap any character for tones, readings and practice</span></a></section>' +
      '<section id="rt-home" class="rt-slot home-panel"></section>' +
      '<section class="tiles-wrap" aria-labelledby="pick"><h2 id="pick" class="section-title">Pick a scenario</h2><div class="tiles">' +
      DATA.scenarios.map(function (sc) {
        return '<a class="tile tile-' + esc(sc.id) + '" href="' + href('scenario', sc.id) + '"><span class="tile-icon">' + (ICONS[sc.id] || '') + '</span>' +
          '<span class="tile-zh" lang="zh-HK">' + esc(sc.zh) + '</span><span class="tile-title">' + esc(sc.title) + '</span>' +
          '<span class="tile-blurb">' + esc(Lg.blurbFor(sc, prefs.study)) + '</span>' +
          '<span class="tile-topics">' + sc.topics.map(function (t) { return '<span class="chip">' + esc(t.title) + '</span>'; }).join('') + '</span>' +
          '<span class="tile-foot" data-rt-cat="' + esc(sc.title) + '">' + plural(sc.count, 'phrase', 'phrases') + ' · ' + plural(sc.topics.length, 'topic', 'topics') + (sc.notice ? ' · basic care only' : '') + '</span></a>';
      }).join('') + '</div></section>' +
      '<section class="how" aria-labelledby="how"><h2 id="how" class="section-title">How it works</h2><ol class="how-list">' +
      (STUDY.length > 1 ? '<li><strong>Read ' + (STUDY.length === 2 ? 'both languages' : 'every language') + ' at once.</strong> Cantonese is written in Traditional characters and Mandarin in Simplified by default; switch either with 繁 / 简. Change what you study any time from <em>Studying</em> at the top.</li>'
        : '<li><strong>Focus on ' + esc(STUDY[0].name) + '.</strong> Switch between Traditional 繁 and Simplified 简 on the card, or add another language from <em>Studying</em> at the top.</li>') +
      '<li><strong>Tap a character.</strong> Hear it, see its tone shape, and read it in every romanization system' + (STUDY.length > 1 ? ' for each language' : '') + '.</li>' +
      '<li><strong>Practice out loud with ChatGPT.</strong> The button opens ChatGPT with the phrase ready; it says it, listens to you, and scores you. Paste the chat link back once and the button reopens that chat next time.</li>' +
      '</ol></section>';
  }

  /* Right-hand contents: phrase collections and the conversation under each one.
     Collapsed state stays in this browser. Unset means open on a wide window. */
  var TOC_KEY = 'learn-languages-toc-v1';
  function tocCollapsed() {
    try {
      var v = localStorage.getItem(TOC_KEY);
      if (v === 'open') return false;
      if (v === 'shut') return true;
    } catch (e) {}
    return window.innerWidth < 1100;
  }
  function setTocCollapsed(nav, collapsed, save) {
    nav.classList.toggle('is-collapsed', collapsed);
    var btn = q('.toc-toggle', nav);
    if (btn) {
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      btn.setAttribute('title', collapsed ? 'Expand contents' : 'Collapse contents');
      var lab = q('.toc-toggle-label', btn);
      if (lab) lab.textContent = collapsed ? 'Expand contents' : 'Collapse contents';
    }
    if (save) { try { localStorage.setItem(TOC_KEY, collapsed ? 'shut' : 'open'); } catch (e2) {} }
  }
  function tocLink(kind, id, title) {
    var conversation = kind === 'conversation';
    var label = (conversation ? 'Conversation: ' : 'Phrase collection: ') + title;
    return '<li class="toc-item ' + (conversation ? 'is-conversation' : 'is-collection') + '">' +
      '<a href="#' + esc(id) + '" data-toc-link="' + esc(id) + '" aria-label="' + esc(label) + '" title="' + esc(title) + '">' +
      '<span class="toc-mark" aria-hidden="true"></span>' +
      '<span class="toc-ico" aria-hidden="true">' + (conversation ? ICONS.talk : ICONS.list) + '</span>' +
      '<span class="toc-label">' + esc(title) + '</span></a></li>';
  }
  function tocHtml(sc) {
    var collapsed = tocCollapsed();
    var items = [];
    sc.topics.forEach(function (t) {
      items.push(tocLink('collection', 't-' + t.id, t.title));
      (t.dialogues || []).forEach(function (d) {
        items.push(tocLink('conversation', 'dl-' + d.id, d.title));
      });
    });
    return '<nav class="toc' + (collapsed ? ' is-collapsed' : '') + '" aria-label="On this page">' +
      '<div class="toc-head"><p class="toc-kicker">On this page</p>' +
      '<button type="button" class="toc-toggle" aria-expanded="' + (collapsed ? 'false' : 'true') + '" aria-controls="toc-list" title="' + (collapsed ? 'Expand contents' : 'Collapse contents') + '">' +
      '<span class="toc-ico-open" aria-hidden="true">' + ICONS.chevron + '</span>' +
      '<span class="toc-ico-shut" aria-hidden="true">' + ICONS.list + '</span>' +
      '<span class="sr toc-toggle-label">' + (collapsed ? 'Expand contents' : 'Collapse contents') + '</span></button></div>' +
      '<ol class="toc-list" id="toc-list">' + items.join('') + '</ol></nav>';
  }
  function focusHash() {
    var id = (location.hash || '').slice(1);
    if (!id) return;
    try { id = decodeURIComponent(id); } catch (e) {}
    var el = document.getElementById(id);
    if (el && el.scrollIntoView) el.scrollIntoView();
  }
  /* The section whose heading has passed the top band is the current one. */
  function updateToc() {
    var nav = q('.toc');
    if (!nav) return;
    var links = qa('[data-toc-link]', nav);
    if (!links.length) return;
    var line = 132;
    var current = links[0].getAttribute('data-toc-link');
    var i, id, el, top;
    for (i = 0; i < links.length; i++) {
      id = links[i].getAttribute('data-toc-link');
      el = document.getElementById(id);
      if (!el) continue;
      top = el.getBoundingClientRect().top;
      if (top <= line) current = id;
    }
    var doc = document.documentElement;
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 8) {
      current = links[links.length - 1].getAttribute('data-toc-link');
    }
    var currentLink = null;
    for (i = 0; i < links.length; i++) {
      var on = links[i].getAttribute('data-toc-link') === current;
      links[i].parentNode.classList.toggle('is-current', on);
      if (on) {
        links[i].setAttribute('aria-current', 'location');
        currentLink = links[i];
      } else links[i].removeAttribute('aria-current');
    }
    if (!currentLink) return;
    var nb = nav.getBoundingClientRect();
    var lb = currentLink.getBoundingClientRect();
    if (lb.top < nb.top) nav.scrollTop -= (nb.top - lb.top);
    else if (lb.bottom > nb.bottom) nav.scrollTop += (lb.bottom - nb.bottom);
  }
  var tocTick = 0;
  function onTocScroll() {
    if (tocTick) return;
    var schedule = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
    tocTick = schedule(function () { tocTick = 0; updateToc(); });
  }

  function renderScenario(id) {
    var sc = null;
    DATA.scenarios.forEach(function (s) { if (s.id === id) sc = s; });
    if (!sc) return renderMissing();
    document.title = sc.title + ' · Learn Languages';
    main.innerHTML = crumbs([['Scenarios', href('home')], [sc.title, '']]) +
      '<header class="page-head"><span class="tile-icon">' + (ICONS[sc.id] || '') + '</span><div><p class="eyebrow" lang="zh-HK">' + esc(sc.zh) + '</p><h1>' + esc(sc.title) + '</h1><p class="lede">' + esc(Lg.blurbFor(sc, prefs.study)) + '</p></div></header>' +
      noticeBox(sc) +
      '<div class="sc-actions"><a class="btn primary" href="' + href('quiz', sc.id) + '">Quick check: 8 questions</a>' +
      (window.LCRetention && window.LCRetention.dueCount() ? '<a class="btn" href="' + href('review') + '">Review missed questions (' + window.LCRetention.dueCount() + ')</a>' : '') + '</div>' +
      '<div class="sc-body">' + tocHtml(sc) +
      '<div class="sc-main">' +
      '<nav class="topic-nav" aria-label="Topics">' + sc.topics.map(function (t) { return '<a class="chip" href="#t-' + esc(t.id) + '">' + esc(t.title) + ' <span class="n">' + t.phrases.length + '</span></a>'; }).join('') + '</nav>' +
      '<div class="row-head" aria-hidden="true"><span>English</span>' + STUDY.map(function (L) { return '<span class="lang-' + L.id + '"><span class="lang-badge">' + L.short + '</span>' + L.name + '</span>'; }).join('') + '</div>' +
      sc.topics.map(function (t) {
        return '<section class="topic" id="t-' + esc(t.id) + '"><h2 data-rt-cat="' + esc(sc.title + ' > ' + t.title) + '">' + esc(t.title) + '</h2>' + (Lg.blurbFor(t, prefs.study) ? '<p class="muted">' + esc(Lg.blurbFor(t, prefs.study)) + '</p>' : '') +
          '<div class="rows">' + t.phrases.map(function (p) { return miniRow(p.id); }).join('') + '</div>' +
          (t.dialogues || []).map(function (d) { return dialogueCard(d, sc.title); }).join('') + '</section>';
      }).join('') +
      '</div></div>';
    focusHash();
    updateToc();
  }

  function renderPhrase(id) {
    var e = PH[id];
    if (!e) return renderMissing();
    var p = e.p, sc = e.sc, t = e.topic, n = t.phrases.length;
    prefs.last = id;
    savePrefs();
    document.title = p.en + ' · ' + sc.title + ' · Learn Languages';
    var pos = ORDER.indexOf(id);
    var prev = pos > 0 ? ORDER[pos - 1] : null, next = pos < ORDER.length - 1 ? ORDER[pos + 1] : null;
    var answers = REPLIED_BY[id] || [];
    main.innerHTML = crumbs([['Scenarios', href('home')], [sc.title, href('scenario', sc.id)], [t.title, href('scenario', sc.id) + '#t-' + t.id]]) +
      noticeBox(sc, true) +
      '<header class="ph-head"><p class="eyebrow">' + esc(t.title) + ' · ' + (e.i + 1) + ' of ' + n + '</p><h1>' + esc(p.en) + '</h1>' +
      '<p class="ph-who">' + (p.who === 'them' ? '<span class="who them">You’ll hear this</span>' : '<span class="who you">You say this</span>') + '</p></header>' +
      '<div class="pair n' + STUDY.length + '">' + STUDY.map(function (L) { return langCard(p, L.id, sc); }).join('') + '</div>' +
      noteCard(p) +
      '<section id="rt-complete" class="rt-slot" aria-label="Mark this phrase practiced"></section>' +
      (p.replies.length ? '<section class="replies" aria-labelledby="h-rep"><h2 id="h-rep">Replies you might hear</h2><div class="rows">' + p.replies.map(miniRow).join('') + '</div></section>' : '') +
      (answers.length ? '<section class="replies" aria-labelledby="h-ans"><h2 id="h-ans">This answers</h2><div class="rows">' + answers.map(miniRow).join('') + '</div></section>' : '') +
      '<nav class="pager" aria-label="Phrase navigation">' +
      (prev ? '<a class="btn" data-prev href="' + href('phrase', prev) + '">' + ICONS.arrowL + '<span><small>Previous</small>' + esc(PH[prev].p.en) + '</span></a>' : '<span></span>') +
      '<button type="button" class="btn pager-jump" data-phrase-list="' + esc(id) + '" aria-haspopup="dialog" aria-expanded="false" aria-label="Phrases in this topic, ' + (e.i + 1) + ' of ' + n + '">' + (e.i + 1) + ' of ' + n + '</button>' +
      (next ? '<a class="btn" data-next href="' + href('phrase', next) + '"><span><small>Next</small>' + esc(PH[next].p.en) + '</span>' + ICONS.arrowR + '</a>' : '<span></span>') +
      '</nav>';
    hydrateChat(main);
  }

  function renderSettings() {
    var sampleSyl = { yue: ['nei5', 'hou2'], cmn: ['ni3', 'hao3'] };
    main.innerHTML = crumbs([['Scenarios', href('home')], ['Romanization', '']]) +
      '<header class="page-head plain"><div><h1>Romanization and script</h1><p class="lede">Choose which spelling systems appear under each character (up to ' + MAX_SYSTEMS + ' per language) and which characters each language uses. Saved in this browser. Tap Learn beside any system, or tap any system name in the app, to study that whole system in a window you can minimize.</p></div></header>' +
      '<div class="settings-grid">' + hanStudy().map(function (L) {
        var chosen = prefs.systems[L.id];
        return '<section class="set-card lang-' + L.id + '" aria-labelledby="s-' + L.id + '"><h2 id="s-' + L.id + '"><span class="lang-badge">' + L.short + '</span>' + L.name + '</h2>' +
          '<fieldset class="script-set"><legend>Characters</legend>' +
          '<label class="radio"><input type="radio" name="script-' + L.id + '" value="trad"' + (prefs.script[L.id] === 'trad' ? ' checked' : '') + '> Traditional 繁體' + (L.id === 'yue' ? ' <small>(usual for Cantonese)</small>' : '') + '</label>' +
          '<label class="radio"><input type="radio" name="script-' + L.id + '" value="simp"' + (prefs.script[L.id] === 'simp' ? ' checked' : '') + '> Simplified 简体' + (L.id === 'cmn' ? ' <small>(usual for Mandarin)</small>' : '') + '</label></fieldset>' +
          '<fieldset class="sys-set"><legend>Systems <span class="muted">· shown in this order</span></legend>' +
          R.SYSTEMS[L.id].map(function (s) {
            var on = chosen.indexOf(s.id) >= 0;
            return '<div class="sys-row"><label class="sys-opt"><input type="checkbox" data-sys="' + L.id + ':' + s.id + '"' + (on ? ' checked' : '') + '>' +
              '<span class="sys-main"><span class="sys-name">' + esc(s.name) + (s.top ? ' <span class="tag">Top 3</span>' : '') + '</span>' +
              '<span class="sys-ex" lang="en">' + (L.id === 'yue' ? '你好 ' : '你好 ') + esc(sampleSyl[L.id].map(function (x) { return conv(L.id, x, s.id); }).join(' ')) + '</span>' +
              '<span class="sys-note">' + esc(s.note) + '</span></span></label>' +
              '<button type="button" class="btn small sys-learn" data-system="' + L.id + ':' + s.id + '" aria-haspopup="dialog" aria-label="Learn ' + esc(s.name) + '">' + ICONS.book + 'Learn</button></div>';
          }).join('') + '</fieldset>' +
          '<button type="button" class="btn ghost" data-reset-sys="' + L.id + '">Back to the top 3</button></section>';
      }).join('') + '</div>' +
      '<section class="set-card wide compare-card" aria-labelledby="s-cmp"><h2 id="s-cmp">Compare every system</h2><p class="muted">The same syllables in each system, so you can read whichever one your textbook, keyboard or family uses. Pinyin and Jyutping are the modern standards; Zhuyin is what Taiwan schools teach; Yale, Wade–Giles and Sidney Lau fill older textbooks and place names.</p>' +
      hanStudy().map(function (L) { return '<h3 class="cmp-h"><span class="lang-badge">' + L.short + '</span>' + L.name + '</h3>' + compareTable(L.id); }).join('') + '</section>' +
      '<section class="set-card wide" aria-labelledby="s-more"><h2 id="s-more">Display and ChatGPT</h2>' +
      '<label class="switch"><input type="checkbox" id="tone-colors"' + (prefs.toneColors ? ' checked' : '') + '> Color characters by tone <small class="muted">(tone numbers and marks always show too)</small></label>' +
      '<fieldset class="param-set"><legend>ChatGPT link format</legend><p class="muted">If ChatGPT opens without your practice prompt filled in, try another format.</p>' +
      G.PARAMS.map(function (pm) {
        return '<label class="radio"><input type="radio" name="param" value="' + pm + '"' + (prefs.param === pm ? ' checked' : '') + '> <code>chatgpt.com/?' + pm + '=…</code>' + (pm === 'prompt' ? ' <small>(default)</small>' : pm === 'm' ? ' <small>(used by the Accent app; unverified)</small>' : '') + '</label>';
      }).join('') + '</fieldset>' +
      '<div class="saved-chats"><h3>Saved ChatGPT chats</h3><div id="chat-list" class="muted">Loading…</div></div>' +
      '<div class="voices"><h3>Voices on this device</h3><p id="voice-status" class="muted"></p></div></section>';
    paintVoices();
    paintChatList();
    main.addEventListener('change', onSettingsChange);
    main.addEventListener('click', onSettingsClick);
  }
  function paintVoices() {
    var el = q('#voice-status');
    if (!el) return;
    el.innerHTML = STUDY.map(function (L) {
      var v = pickVoice(L.id);
      return esc(L.name) + ': ' + (v ? esc(v.name) : '<strong>none found</strong>' + (L.id === 'yue' ? ' (add a Chinese, Hong Kong voice in system speech settings)' : ''));
    }).join('<br>');
  }
  if (window.speechSynthesis && window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', paintVoices);
  function paintChatList() {
    var el = q('#chat-list');
    if (!el) return;
    G.listThreads().then(function (list) {
      if (!list.length) { el.textContent = 'None yet. Use “Practice with ChatGPT”, then paste the chat link back to save it.'; return; }
      list.sort(function (a, b) { return b.updatedAt - a.updatedAt; });
      el.className = '';
      el.innerHTML = '<ul class="chat-list">' + list.map(function (r) {
        return '<li><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.label || r.key) + '</a> <span class="muted">' + esc(r.key) + '</span> <button type="button" class="btn ghost small" data-forget="' + esc(r.key) + '">Forget</button></li>';
      }).join('') + '</ul><button type="button" class="btn ghost" data-forget-all>Forget all saved chats</button>';
    });
  }
  function onSettingsChange(e) {
    var t = e.target;
    if (t.name && t.name.indexOf('script-') === 0) { prefs.script[t.name.slice(7)] = t.value; savePrefs(); toast('Saved.'); }
    else if (t.name === 'param') { prefs.param = t.value; savePrefs(); toast('ChatGPT links now use ?' + t.value + '='); }
    else if (t.id === 'tone-colors') { prefs.toneColors = t.checked; savePrefs(); document.documentElement.classList.toggle('no-tone-colors', !t.checked); }
    else if (t.getAttribute('data-sys')) {
      var parts = t.getAttribute('data-sys').split(':'), lang = parts[0], sys = parts[1];
      var list = prefs.systems[lang].slice();
      if (t.checked) {
        if (list.length >= MAX_SYSTEMS) { t.checked = false; toast('Up to ' + MAX_SYSTEMS + ' systems per language. Untick one first.'); return; }
        list.push(sys);
      } else {
        if (list.length <= 1) { t.checked = true; toast('Keep at least one system.'); return; }
        list = list.filter(function (x) { return x !== sys; });
      }
      prefs.systems[lang] = list;
      savePrefs();
      toast('Saved.');
    }
  }
  function onSettingsClick(e) {
    var t = e.target;
    if (!t.closest) return;
    var rs = t.closest('[data-reset-sys]');
    if (rs) {
      var lang = rs.getAttribute('data-reset-sys');
      prefs.systems[lang] = R.defaults(lang);
      savePrefs();
      qa('[data-sys^="' + lang + ':"]').forEach(function (cb) { cb.checked = prefs.systems[lang].indexOf(cb.getAttribute('data-sys').split(':')[1]) >= 0; });
      toast('Back to the top 3.');
      return;
    }
    var f = t.closest('[data-forget]');
    if (f) { G.deleteThread(f.getAttribute('data-forget')).then(paintChatList); return; }
    if (t.closest('[data-forget-all]')) {
      if (window.confirm('Forget every saved ChatGPT chat link? The chats stay in ChatGPT.')) G.clearThreads().then(paintChatList);
    }
  }

  function renderCredits() {
    main.innerHTML = crumbs([['Scenarios', href('home')], ['Credits', '']]) +
      '<header class="page-head plain"><div><h1>Credits and licenses</h1><p class="lede">The phrases, notes and dialogues were written for this app. Readings and glosses come from open data, checked at build time.</p></div></header>' +
      '<div class="prose">' +
      '<h2>Data</h2><ul>' +
      '<li><strong>CC-CEDICT</strong>: English glosses in the character sheet. © MDBG, licensed <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener" target="_blank">CC BY-SA 4.0</a>. The derived file <code>data/chars.json</code> is shared under the same license.</li>' +
      '<li><strong>to-jyutping</strong> (BSD-2-Clause) and <strong>pinyin-pro</strong> (MIT): used only at build time to cross-check every authored reading and to list other readings of a character.</li>' +
      '<li><strong>OpenCC</strong> via <strong>opencc-js</strong> (Apache-2.0 / MIT): Traditional ↔ Simplified conversion at build time.</li>' +
      '<li>Romanization conversion (Pinyin, Zhuyin, Wade–Giles, Yale, Tongyong, Jyutping, Cantonese Yale, Cantonese Pinyin, Sidney Lau, IPA) is this app’s own code, tested against published tables.</li>' +
      '<li>Further reading: Unicode Unihan database, words.hk (Cantonese dictionary), Tatoeba and Mozilla Common Voice.</li></ul>' +
      '<h2>Audio</h2><p>Audio uses your device’s built-in speech voices (for example Sin-Ji for Cantonese and Ting-Ting or Mei-Jia for Mandarin on Apple devices). Quality varies by device.</p>' +
      '<h2>Hospital phrases</h2><p>The nursing pack is for rapport and low-risk, basic care. Use a qualified medical interpreter for consent, diagnosis, medication changes, discharge teaching and anything where a misunderstanding could cause harm.</p>' +
      '<h2>Privacy</h2><p>Settings, progress and saved ChatGPT chat links stay in this browser (localStorage and IndexedDB). The server stores nothing and accepts no uploads.</p>' +
      '<p class="muted">Made by Weng (Weng Fei Fung) · <a href="https://github.com/Siphon880gh/learn-languages" target="_blank" rel="noopener">Source on GitHub</a></p></div>';
  }

  function renderDiary() {
    document.title = 'Diary · Learn Languages';
    main.innerHTML = crumbs([['Scenarios', href('home')], ['Diary', '']]) +
      '<header class="page-head plain"><div><h1>Practice diary</h1><p class="lede">Every phrase you marked practiced, newest first, with your badges. Kept in this browser.</p></div></header>' +
      '<ul id="rt-diary-topics" class="rt-topics" aria-label="Topics you have practiced" hidden></ul>' +
      '<div id="rt-diary"></div>';
  }

  /* Tone guide: contours, minimal pairs and the common tone changes. */
  var TONE_SETS = {
    cmn: { pairs: [['妈', 'ma1', 'mother'], ['麻', 'ma2', 'hemp; numb'], ['马', 'ma3', 'horse'], ['骂', 'ma4', 'to scold'], ['吗', 'ma5', 'question particle']],
      notes: [
        ['Two third tones in a row', 'The first becomes a rising second tone: 你好 nǐ hǎo is said ní hǎo. Pages here show the written tone.'],
        ['一 yī changes', 'Before a fourth tone it is yí (一定 yídìng); before tones 1–3 it is yì (一点 yìdiǎn). Counting, it stays yī.'],
        ['不 bù changes', 'Before another fourth tone it becomes bú: 不是 búshì, 不要 búyào.'],
        ['The neutral tone', 'Short and light, its pitch set by the syllable before: 吗 ma, 的 de, the second 谢 in 谢谢.']
      ] },
    yue: { pairs: [['詩', 'si1', 'poem'], ['史', 'si2', 'history'], ['試', 'si3', 'to try'], ['時', 'si4', 'time'], ['市', 'si5', 'market; city'], ['事', 'si6', 'matter; thing']],
      checked: [['色', 'sik1', 'colour'], ['錫', 'sek3', 'tin; to kiss (slang)'], ['食', 'sik6', 'to eat']],
      notes: [
        ['Six tones, plus short ones', 'Syllables ending in -p, -t or -k are short ("checked") and only use tones 1, 3 and 6. Some older systems number them 7, 8 and 9 (Cantonese Pinyin does).'],
        ['High level vs high falling', 'Tone 1 is said high and level by most Hong Kong speakers today. Older speakers and Yale also mark a high falling tone (à vs ā).'],
        ['Changed tones', 'Some words shift to a rising tone in speech: 位 wai6 becomes wai2 in 幾多位, 錢 cin4 becomes cin2 in 幾多錢. Pages here show the spoken tone.'],
        ['Tone 4 vs tone 6', 'Both are low. Tone 4 falls a little at the end; tone 6 stays level. Listen to 時 si4 and 事 si6 back to back.']
      ] }
  };
  function toneCard(lang, tone, sample) {
    var info = R.TONES[lang][tone];
    var sys = prefs.systems[lang];
    return '<li class="tone-card tone-c-' + lang + '-' + tone + '"><div class="tc-top"><span class="tc-num tone-' + lang + '-' + tone + '">' + tone + '</span>' + toneSvg(lang, tone) + '</div>' +
      '<p class="tc-name">' + esc(info.name.charAt(0).toUpperCase() + info.name.slice(1)) + (info.chao && info.chao !== '–' ? ' <span class="chao">' + esc(info.chao) + '</span>' : '') + '</p>' +
      '<p class="tc-hint">' + esc(info.hint) + '</p>' +
      (sample ? '<p class="tc-ex"><span class="tc-ch tone-' + lang + '-' + tone + '" lang="' + LANG[lang].htmlLang[lang === 'yue' ? 'trad' : 'simp'] + '">' + esc(sample[0]) + '</span><span class="tc-rd">' + sys.map(function (x) { return esc(conv(lang, sample[1], x)); }).join(' · ') + '</span><span class="tc-gl">' + esc(sample[2]) + '</span></p>' +
        '<button type="button" class="btn small" data-say="' + lang + '" data-text="' + esc(sample[0]) + '">' + ICONS.play + 'Listen</button>' : '') + '</li>';
  }
  function toneLangs() { return STUDY.filter(function (L) { return L.tones; }); }
  function renderTones() {
    document.title = 'Tones · Learn Languages';
    main.innerHTML = crumbs([['Scenarios', href('home')], ['Tones', '']]) +
      '<header class="page-head plain"><div><h1>' + (toneLangs().length > 1 ? 'Tones, side by side' : 'Tones') + '</h1><p class="lede">' +
      (toneLangs().length > 1 ? 'Mandarin has four tones and a light neutral tone; Cantonese has six, plus short checked syllables.' : studies('cmn') ? 'Mandarin has four tones and a light neutral tone.' : 'Cantonese has six tones, plus short checked syllables.') +
      ' The lines show pitch on a five-level scale (5 is highest). Colors match the characters on every phrase page, and the tone number or mark is always written too.</p></div></header>' +
      toneLangs().map(function (L) {
        var set = TONE_SETS[L.id];
        var tones = Object.keys(R.TONES[L.id]).map(Number).sort();
        return '<section class="tone-sec lang-' + L.id + '" aria-labelledby="tn-' + L.id + '"><h2 id="tn-' + L.id + '"><span class="lang-badge">' + L.short + '</span>' + L.name + ' tones</h2>' +
          '<ol class="tone-grid">' + tones.map(function (t, i) { return toneCard(L.id, t, set.pairs[i]); }).join('') + '</ol>' +
          '<div class="pair-drill"><p><strong>Minimal set:</strong> <span lang="' + LANG[L.id].htmlLang[L.id === 'yue' ? 'trad' : 'simp'] + '">' + set.pairs.map(function (x) { return esc(x[0]); }).join(' ') + '</span></p>' +
          '<button type="button" class="btn primary" data-say="' + L.id + '" data-text="' + esc(set.pairs.map(function (x) { return x[0]; }).join('，')) + '">' + ICONS.play + 'Hear all ' + set.pairs.length + '</button>' +
          '<button type="button" class="btn" data-say="' + L.id + '" data-slow="1" data-text="' + esc(set.pairs.map(function (x) { return x[0]; }).join('，')) + '">' + ICONS.slow + 'Slow</button></div>' +
          (set.checked ? '<p class="checked-row"><strong>Short (checked) syllables:</strong> ' + set.checked.map(function (x) { return '<span class="chip"><span lang="zh-HK" class="tone-yue-' + toneOf('yue', x[1]) + '">' + esc(x[0]) + '</span> ' + esc(conv('yue', x[1], prefs.systems.yue[0])) + ' · ' + esc(x[2]) + '</span>'; }).join(' ') + '</p>' : '') +
          '<dl class="tone-notes">' + set.notes.map(function (n) { return '<div><dt>' + esc(n[0]) + '</dt><dd>' + esc(n[1]) + '</dd></div>'; }).join('') + '</dl></section>';
      }).join('');
  }

  /* Every system for a handful of tricky syllables, on the Romanization page. */
  var COMPARE = { cmn: ['zhong1', 'xue2', 'qu4', 'ri4', 'nv3', 'si4', 'er2', 'jiong3'], yue: ['zoeng1', 'ceot1', 'joeng4', 'nei5', 'sik6', 'gwong2', 'jyut6', 'm4'] };
  function compareTable(lang) {
    var sys = R.SYSTEMS[lang];
    return '<div class="table-wrap" tabindex="0" role="region" aria-label="' + LANG[lang].name + ' systems compared"><table class="compare"><thead><tr>' + sys.map(function (x) { return '<th scope="col">' + sysLink(lang, x.id, x.short) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      COMPARE[lang].map(function (syl) { return '<tr>' + sys.map(function (x) { return '<td>' + esc(conv(lang, syl, x.id)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }

  function renderSoon() {
    main.innerHTML = crumbs([['Scenarios', href('home')], ['Coming soon', '']]) +
      '<header class="page-head plain"><div><h1>Coming soon</h1><p class="lede">Reviews, quick checks, tone drills and the practice diary arrive in the next update. For now, pick a scenario and practice phrases.</p><p><a class="btn primary" href="' + href('home') + '">Back to scenarios</a></p></div></header>';
  }

  function renderMissing() {
    main.innerHTML = '<header class="page-head plain"><div><h1>Not found</h1><p class="lede">That phrase or scenario does not exist (it may have been renamed).</p><p><a class="btn primary" href="' + href('home') + '">Back to scenarios</a></p></div></header>';
  }

  function setScenarioMenu(open) {
    var btn = q('.nav-caret');
    var menu = document.getElementById('scenario-menu');
    var drop = q('.nav-drop');
    if (!btn || !menu) return;
    if (drop) drop.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Hide conversations' : 'Conversations');
    if (open) menu.removeAttribute('hidden');
    else menu.setAttribute('hidden', '');
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (e.target.closest('.nav-caret')) {
      var btn = q('.nav-caret');
      setScenarioMenu(!btn || btn.getAttribute('aria-expanded') !== 'true');
      return;
    }
    if (e.target.closest('#scenario-menu a')) {
      setScenarioMenu(false);
      return;
    }
    if (!e.target.closest('.nav-drop')) setScenarioMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var menu = document.getElementById('scenario-menu');
    if (!menu || menu.hasAttribute('hidden')) return;
    var inside = menu.contains(document.activeElement);
    setScenarioMenu(false);
    if (inside) {
      var btn = q('.nav-caret');
      if (btn) btn.focus();
    }
  });

  window.addEventListener('scroll', onTocScroll, false);
  window.addEventListener('resize', onTocScroll, false);
  window.addEventListener('hashchange', updateToc, false);
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var nav = q('.toc');
    if (!nav) return;
    if (e.target.closest('.toc-toggle')) {
      setTocCollapsed(nav, !nav.classList.contains('is-collapsed'), true);
      return;
    }
    if (window.innerWidth >= 1100) return;
    if (e.target.closest('.toc a') || !e.target.closest('.toc')) {
      if (!nav.classList.contains('is-collapsed')) setTocCollapsed(nav, true, true);
    }
  });

  /* Script toggles on the phrase page re-render in place. */
  main.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-script]') : null;
    if (!b) return;
    var parts = b.getAttribute('data-script').split(':');
    prefs.script[parts[0]] = parts[1];
    savePrefs();
    var y = window.scrollY;
    render();
    window.scrollTo(0, y);
    var again = q('[data-script="' + parts[0] + ':' + parts[1] + '"]');
    if (again) again.focus();
  });

  /* ---------- what to study: header switcher and first-visit chooser ---------- */
  function studyOptions(cls) {
    return Lg.presets().map(function (pr) {
      var on = pr.langs.join(',') === prefs.study.join(',');
      return '<button type="button" class="' + cls + '" data-study="' + esc(pr.langs.join(',')) + '" aria-pressed="' + on + '">' +
        '<span class="study-badges">' + pr.langs.map(function (id) { return '<span class="lang-badge lang-' + id + '-bg">' + LANG[id].short + '</span>'; }).join('') + '</span>' +
        '<span class="study-name">' + esc(pr.label) + '</span></button>';
    }).join('');
  }
  function studyChooser() {
    return '<section class="study-choose" aria-labelledby="study-choose-h"><div><h2 id="study-choose-h">What do you want to study?</h2>' +
      '<p class="muted">Pick one language or study them side by side. You can change this any time from <strong>Studying</strong> at the top of every page.</p></div>' +
      '<div class="study-choices">' + studyOptions('study-card') + '</div></section>';
  }
  function paintStudySwitch() {
    var root = q('[data-study-switch]');
    var brand = q('[data-brand-langs]');
    if (brand) brand.textContent = Lg.shortLabel(prefs.study);
    if (!root) return;
    root.innerHTML = '<button type="button" class="study-btn" aria-haspopup="true" aria-expanded="false" aria-controls="study-menu" aria-label="Studying ' + esc(Lg.label(prefs.study)) + '. Change">' +
      '<span class="study-k">Studying</span><span class="study-badges">' + STUDY.map(function (L) { return '<span class="lang-badge lang-' + L.id + '-bg" title="' + esc(L.name) + '">' + L.short + '</span>'; }).join('') + '</span>' + ICONS.chevron + '</button>' +
      '<div id="study-menu" class="study-menu" hidden><p class="study-h" id="study-menu-h">What are you studying?</p>' +
      '<div class="study-list" role="group" aria-labelledby="study-menu-h">' + studyOptions('study-opt') + '</div>' +
      '<fieldset class="study-mix"><legend>Or pick your own mix</legend>' + LANGS.map(function (L) {
        return '<label class="check"><input type="checkbox" data-study-lang="' + L.id + '"' + (studies(L.id) ? ' checked' : '') + '> <span class="lang-badge lang-' + L.id + '-bg">' + L.short + '</span> ' + esc(L.name) + '</label>';
      }).join('') + '<p class="study-err muted" aria-live="polite"></p></fieldset></div>';
  }
  function setStudyMenu(open) {
    var btn = q('.study-btn'), menu = q('#study-menu');
    if (!btn || !menu) return;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { menu.removeAttribute('hidden'); var f = q('[aria-pressed="true"], .study-opt', menu); if (f) f.focus(); }
    else menu.setAttribute('hidden', '');
  }
  function setStudy(list, fromMenu) {
    var ok = Lg.normalize(list);
    if (!ok) return false;
    prefs.study = ok;
    prefs.studyChosen = true;
    savePrefs();
    if (window.LCRetention && window.LCRetention.releaseWelcome) setTimeout(window.LCRetention.releaseWelcome, 400);
    applyStudy();
    localizeData();
    paintStudySwitch();
    var y = window.scrollY;
    closeSheet();
    render();
    window.scrollTo(0, VIEW === 'home' ? 0 : y);
    if (fromMenu) { setStudyMenu(true); }
    toast('Studying ' + Lg.label(ok) + '.');
    return true;
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var b = e.target.closest('[data-study]');
    if (b) {
      var inMenu = !!b.closest('#study-menu');
      setStudy(b.getAttribute('data-study').split(','), false);
      if (inMenu) { var sb = q('.study-btn'); if (sb) sb.focus(); }
      return;
    }
    if (e.target.closest('.study-btn')) { var btn = q('.study-btn'); setStudyMenu(btn.getAttribute('aria-expanded') !== 'true'); return; }
    if (!e.target.closest('[data-study-switch]')) setStudyMenu(false);
  });
  document.addEventListener('change', function (e) {
    var cb = e.target;
    if (!cb || !cb.getAttribute || !cb.getAttribute('data-study-lang')) return;
    var picked = qa('[data-study-lang]').filter(function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-study-lang'); });
    if (!picked.length) {
      cb.checked = true;
      var err = q('.study-err');
      if (err) err.textContent = 'Keep at least one language.';
      return;
    }
    setStudy(picked, true);
    var again = q('[data-study-lang="' + cb.getAttribute('data-study-lang') + '"]');
    if (again) again.focus();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var menu = q('#study-menu');
    if (!menu || menu.hasAttribute('hidden')) return;
    setStudyMenu(false);
    var btn = q('.study-btn');
    if (btn) btn.focus();
  });
  paintStudySwitch();

  function render() {
    if (VIEW === 'scenario') renderScenario(ID);
    else if (VIEW === 'phrase') renderPhrase(ID);
    else if (VIEW === 'settings') renderSettings();
    else if (VIEW === 'credits') renderCredits();
    else if (VIEW === 'home') renderHome();
    else if (VIEW === 'diary') renderDiary();
    else if (VIEW === 'tones') renderTones();
    else if (VIEW === 'quiz') renderQuiz(ID);
    else if (VIEW === 'review') renderReview();
    else renderSoon();
    if (window.LCRetention && DATA) window.LCRetention.afterRender(VIEW, ID);
  }

  Promise.all([getJson(main.getAttribute('data-phrases')), getJson(main.getAttribute('data-chars'))]).then(function (res) {
    DATA = res[0];
    CHARS = res[1].chars || {};
    indexData();
    if (window.LCRetention) {
      if (!prefs.studyChosen && window.LCRetention.holdWelcome) window.LCRetention.holdWelcome(true);
      window.LCRetention.setData(DATA);
    }
    render();
    main.setAttribute('data-ready', '1');
  })['catch'](function (err) {
    main.innerHTML = '<div class="page-head plain"><div><h1>Could not load the phrases</h1><p class="lede">' + esc(err && err.message) + '. Run <code>npm run build:data</code> and reload.</p></div></div>';
    main.setAttribute('data-ready', 'error');
  });

  window.LearnChinese = { speak: speak, openSheet: openSheet, prefs: function () { return prefs; }, toast: toast, toneSvg: toneSvg, chatButton: chatButton, hydrateChat: hydrateChat };
})();
