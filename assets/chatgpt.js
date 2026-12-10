/* ChatGPT practice links, prompts and saved chat threads. ES5, no build. Works in the browser (window.ChatGPT)
 * and in Node tests (module.exports). Mirrors the Accent app: a prompt goes in the URL, and once you paste the
 * chat link back here it is saved in IndexedDB so the same button reopens that conversation. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ChatGPT = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* The one place the prefill parameter is chosen. ?m= opens ChatGPT and sends the prompt, even logged out (checked live
   * December 2026; ?prompt= then opened an empty chat). Settings can switch it if ChatGPT changes its links. */
  var PARAMS = ['prompt', 'q', 'm'];
  var DEFAULT_PARAM = 'm';
  var BASE = 'https://chatgpt.com/';

  function chatgptUrl(prompt, param) {
    var p = PARAMS.indexOf(param) >= 0 ? param : DEFAULT_PARAM;
    return BASE + '?' + p + '=' + encodeURIComponent(String(prompt || ''));
  }

  var LANG_NAME = { yue: 'Cantonese', cmn: 'Mandarin', es: 'Spanish' };

  /* ---------- Spanish ---------- */
  function esVariety(v) {
    return v === 'spain'
      ? 'Spanish from Spain (distinción: z and c before e/i are θ, as in "think")'
      : 'Latin American Spanish (seseo: z and c before e/i sound like s)';
  }
  var ES_SOUNDS = 'stress on the right syllable, pure vowels (a e i o u never glide like English vowels), a tapped r and a trilled rr, b and v as the same sound (soft between vowels), the soft d between vowels (like "th" in "this"), and linking words together';
  function esScript() {
    return 'Write in Spanish with all accents and ¿ ¡ marks. When you show pronunciation, write syllables with the stressed one in capitals (po·DRÍ·a) and add IPA in slashes.';
  }
  function esPhrasePrompt(opts) {
    var lines = [];
    lines.push('Help me practice saying this Spanish phrase' + (opts.scenario ? ' (' + opts.scenario + ')' : '') + ':');
    lines.push(opts.text);
    if (opts.readings && opts.readings.length) lines.push(readingLine(opts.readings));
    if (opts.en) lines.push('Meaning: "' + opts.en + '"');
    if (opts.note) lines.push('Usage note: ' + opts.note);
    lines.push('I want ' + esVariety(opts.variety) + '.');
    lines.push('');
    lines.push('Run a pronunciation practice with me:');
    lines.push('1. Say the phrase for me at normal speed, then slowly, word by word, with the stressed syllable of each word in capitals.');
    lines.push('2. Point out what English speakers get wrong here: ' + ES_SOUNDS + '.');
    lines.push('3. Have me say it out loud. Score me from 1 to 10 overall and per word, and tell me exactly which sounds to fix and how.');
    lines.push('4. Then role-play a short, realistic exchange where I use this phrase, and give me the two most common replies I might hear, with English.');
    lines.push('Keep each turn short and wait for me to answer before moving on. ' + esScript());
    return lines.join('\n');
  }
  function esWordPrompt(opts) {
    var lines = [];
    lines.push('Help me practice the Spanish pronunciation of one word: ' + opts.char + '.');
    if (opts.readings && opts.readings.length) lines.push(readingLine(opts.readings));
    if (opts.phrase && opts.phrase.text) lines.push('I met it in the phrase ' + opts.phrase.text + (opts.phrase.en ? ' ("' + opts.phrase.en + '")' : '') + '.');
    lines.push('I want ' + esVariety(opts.variety) + '.');
    lines.push('');
    lines.push('Run a pronunciation practice with me:');
    lines.push('1. Say the word normally, then slowly, syllable by syllable, and tell me which is the stressed syllable and the rule that puts the stress there (written accent, ends in a vowel / n / s, or another consonant).');
    lines.push('2. Have me say it out loud. Score me from 1 to 10 on the stressed syllable, the vowels and the consonants, and tell me exactly what to fix.');
    lines.push('3. Give me two common words that follow the same stress rule, and have me say those too, scoring me again.');
    lines.push('Keep each turn short. ' + esScript());
    return lines.join('\n');
  }
  function esGrammarPrompt(opts) {
    var lines = [];
    lines.push('Analyze and explain the grammar of this Spanish sentence' + (opts.scenario ? ' (' + opts.scenario + ')' : '') + '. I am an English speaker learning Spanish; explain like a patient tutor, in plain English, without jargon you do not define.');
    lines.push(opts.text);
    if (opts.en) lines.push('Meaning: "' + opts.en + '"');
    if (opts.note) lines.push('Usage note: ' + opts.note);
    lines.push('');
    lines.push('1. Sentence level: say what kind of sentence it is (statement, yes/no question, question-word question, request, exclamation, wish) and give its overall structure as a formula, for example (Subject) + Verb + Object. Point out a dropped subject if there is one. If it has more than one clause, show how the clauses connect.');
    lines.push('2. Phrase level: break it into its phrases (noun phrases, verb phrases, prepositional phrases, pronouns). Show them as a table with the Spanish, a literal word-by-word gloss and the grammatical role of each.');
    lines.push('3. Explain each grammar point it uses: gender and agreement of nouns and adjectives, how each verb is conjugated (tense, mood, person, and the infinitive), ser vs estar if either appears, object pronouns (me, te, lo, la, le, se) and where they go, the subjunctive if it appears and why, and anything else that matters.');
    lines.push('4. Compare the word order with the English meaning, and point out anything that does not translate word for word.');
    lines.push('5. Say how politeness or register shows in the grammar: usted vs tú, and the softer forms (podría, quisiera)' + (opts.compare && opts.compare.length ? ', and briefly how ' + opts.compare.join(' and ') + ' would phrase the same idea differently' : '') + '.');
    lines.push('6. Turn it into a reusable pattern with slots, and give three new sentences built on that pattern (Spanish and English).');
    lines.push('7. End with one short question that checks I understood the main grammar point, and wait for my answer.');
    lines.push(esScript());
    return lines.join('\n');
  }

  function readingLine(readings) {
    var out = [];
    for (var i = 0; i < (readings || []).length; i++) {
      if (readings[i] && readings[i].value) out.push(readings[i].name + ': ' + readings[i].value);
    }
    return out.join(' | ');
  }

  /* opts: {lang, char, other (the other script form or ''), readings:[{name,value}], phrase:{text,en}, gloss, otherLang:{name,char,reading}} */
  function charPrompt(opts) {
    if (opts.lang === 'es') return esWordPrompt(opts);
    var lang = LANG_NAME[opts.lang] || 'Chinese';
    var lines = [];
    lines.push('Help me practice the ' + lang + ' pronunciation of one character: ' + opts.char + (opts.other ? ' (' + opts.other + ')' : '') + '.');
    if (opts.readings && opts.readings.length) lines.push('Reading: ' + readingLine(opts.readings) + '.');
    if (opts.gloss) lines.push('Meaning: ' + opts.gloss + '.');
    if (opts.phrase && opts.phrase.text) lines.push('I met it in the phrase ' + opts.phrase.text + (opts.phrase.en ? ' ("' + opts.phrase.en + '")' : '') + '.');
    lines.push('');
    lines.push('Run a pronunciation practice with me:');
    lines.push('1. Say the character for me, first normally, then slowly, and describe the tone shape in plain words.');
    lines.push('2. Have me say it out loud. Then score me from 1 to 10 on the initial, the final and the tone, and tell me exactly what to fix.');
    lines.push('3. Give me two common words with this character (characters, romanization, English), and have me say those too, scoring me again.');
    lines.push('4. Give me one other ' + lang + ' character with a similar sound but a different tone, so I can hear the difference.');
    if (opts.otherLang && opts.otherLang.reading) {
      lines.push('Also briefly contrast it with the ' + opts.otherLang.name + ' reading (' + opts.otherLang.reading + ') so I do not mix them up.');
    }
    lines.push('Keep each turn short. Write ' + (opts.lang === 'yue' ? 'Traditional characters and Jyutping' : 'Simplified characters and Pinyin with tone marks') + ' unless I ask otherwise.');
    return lines.join('\n');
  }

  /* opts: {lang, text, other, readings:[{name,value}], en, note, scenario} */
  function phrasePrompt(opts) {
    if (opts.lang === 'es') return esPhrasePrompt(opts);
    var lang = LANG_NAME[opts.lang] || 'Chinese';
    var lines = [];
    lines.push('Help me practice saying this ' + lang + ' phrase' + (opts.scenario ? ' (' + opts.scenario + ')' : '') + ':');
    lines.push(opts.text + (opts.other && opts.other !== opts.text ? '  (' + opts.other + ')' : ''));
    if (opts.readings && opts.readings.length) lines.push(readingLine(opts.readings));
    if (opts.en) lines.push('Meaning: "' + opts.en + '"');
    if (opts.note) lines.push('Usage note: ' + opts.note);
    lines.push('');
    lines.push('Run a pronunciation practice with me:');
    lines.push('1. Say the phrase for me at normal speed, then slowly, syllable by syllable.');
    lines.push('2. Have me say it out loud. Score me from 1 to 10 overall and per syllable on tones, and tell me which syllables to fix and how.');
    lines.push('3. Then role-play a short, realistic exchange where I use this phrase, and give me the two most common replies I might hear, with romanization and English.');
    lines.push('Keep each turn short and wait for me to answer before moving on.');
    return lines.join('\n');
  }

  /* Grammar links always use ?m= (the prefill technique Weng asked for), whatever the practice-link setting says. */
  var GRAMMAR_PARAM = 'm';

  function grammarUrl(prompt) { return chatgptUrl(prompt, GRAMMAR_PARAM); }

  function scriptNote(lang) {
    if (lang === 'es') return esScript();
    return 'Write ' + (lang === 'yue' ? 'Traditional characters and Jyutping' : 'Simplified characters and Pinyin with tone marks') + ' unless I ask otherwise.';
  }

  /* Analyze one phrase at the phrase level and the sentence level.
   * opts: {lang, text, other, readings:[{name,value}], en, note, scenario} */
  function grammarPrompt(opts) {
    if (opts.lang === 'es') return esGrammarPrompt(opts);
    var lang = LANG_NAME[opts.lang] || 'Chinese';
    // Compare only with the other languages the learner studies (opts.compare: names); none: no comparison.
    var compare = opts.compare && opts.compare.length ? opts.compare.join(' and ') : '';
    var lines = [];
    lines.push('Analyze and explain the grammar of this ' + lang + ' sentence' + (opts.scenario ? ' (' + opts.scenario + ')' : '') + '. I am an English speaker learning ' + lang + '; explain like a patient tutor, in plain English, without jargon you do not define.');
    lines.push(opts.text + (opts.other && opts.other !== opts.text ? '  (' + opts.other + ')' : ''));
    if (opts.readings && opts.readings.length) lines.push(readingLine(opts.readings));
    if (opts.en) lines.push('Meaning: "' + opts.en + '"');
    if (opts.note) lines.push('Usage note: ' + opts.note);
    lines.push('');
    lines.push('1. Sentence level: say what kind of sentence it is (statement, yes/no question, question-word question, request, exclamation) and give its overall structure as a formula, for example Subject + Time + Verb + Object + Particle. If it has more than one clause, show how the clauses connect.');
    lines.push('2. Phrase level: break it into its phrases (noun phrases, verb phrases, adverbials, complements, particles). Show them as a table with the characters, romanization, a literal word-by-word gloss and the grammatical role of each.');
    lines.push('3. Explain each grammar point it uses (for example A-not-A questions, aspect markers, measure words, resultative or degree complements, sentence-final particles), and what changes in meaning or tone if I drop or swap it.');
    lines.push('4. Compare the word order with the English meaning, and point out anything that does not translate word for word.');
    lines.push('5. Say how politeness or register shows in the grammar' + (compare ? ', and briefly how ' + compare + ' would phrase the same idea differently' : '') + '.');
    lines.push('6. Turn it into a reusable pattern with slots, and give three new sentences built on that pattern (characters, romanization, English).');
    lines.push('7. End with one short question that checks I understood the main grammar point, and wait for my answer.');
    lines.push(scriptNote(opts.lang));
    return lines.join('\n');
  }

  /* Analyze a whole conversation line by line, then the patterns across it.
   * opts: {lang, title, scenario, lines:[{who, text, en}]} */
  function dialogueGrammarPrompt(opts) {
    var lang = LANG_NAME[opts.lang] || 'Chinese';
    var lines = [];
    lines.push('Analyze and explain the grammar of this short ' + lang + ' conversation' + (opts.title ? ', "' + opts.title + '"' : '') + (opts.scenario ? ' (' + opts.scenario + ')' : '') + '. I am an English speaker learning ' + lang + '; explain like a patient tutor, in plain English.');
    (opts.lines || []).forEach(function (l, i) {
      lines.push((i + 1) + '. ' + (l.who === 'you' ? 'Me' : 'Them') + ': ' + l.text + (l.en ? '  ("' + l.en + '")' : ''));
    });
    lines.push('');
    var es = opts.lang === 'es';
    lines.push('For each line:');
    lines.push('- Sentence level: the sentence type and its structure as a formula (for example Subject + Verb + Object' + (es ? '' : ' + Particle') + ').');
    lines.push(es
      ? '- Phrase level: split it into its phrases with a literal gloss and the role of each, and name the grammar points it uses (agreement, conjugation, ser/estar, object pronouns, subjunctive, usted or tú).'
      : '- Phrase level: split it into its phrases with romanization, a literal gloss and the role of each, and name the grammar points it uses.');
    lines.push(es
      ? 'Then, across the whole conversation: how the replies connect to the questions (dropped subjects, short answers, usted vs tú), the two or three most useful patterns with one new example each, and anything whose word order differs from English.'
      : 'Then, across the whole conversation: how the replies connect to the questions (ellipsis, dropped subjects, particles that soften or ask), the two or three most useful patterns with one new example each, and anything whose word order differs from English.');
    lines.push('End with one short question that checks I understood, and wait for my answer.');
    lines.push(scriptNote(opts.lang));
    return lines.join('\n');
  }

  /* Accept only real ChatGPT conversation links: chatgpt.com or chat.openai.com, path /c/<id> or /share/<id>
   * (also /g/<gpt>/c/<id>). Returns the clean URL or null. */
  function parseThreadUrl(input) {
    var s = String(input || '').trim();
    if (!s) return null;
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    var m = /^https?:\/\/([^\/?#]+)(\/[^?#]*)?/i.exec(s);
    if (!m) return null;
    var host = m[1].toLowerCase().replace(/^www\./, '');
    if (host !== 'chatgpt.com' && host !== 'chat.openai.com') return null;
    var path = m[2] || '/';
    var pm = /^((?:\/g\/[A-Za-z0-9\-_]+)?\/(?:c|share)\/[A-Za-z0-9\-_]+)\/?$/.exec(path);
    if (!pm) return null;
    return 'https://' + host + pm[1];
  }

  function threadKey(kind, a, b) {
    if (kind === 'system') return 'system:' + a;
    return kind === 'char' ? 'char:' + a + ':' + b : 'phrase:' + a + ':' + b;
  }

  /* opts: {lang, name, short, base (the system the examples are listed in), samples:[{char, spelling}]} */
  function systemPrompt(opts) {
    var lang = LANG_NAME[opts.lang] || 'Chinese';
    var nm = opts.short || opts.name;
    var lines = [];
    lines.push('Teach me ' + opts.name + ', a romanization system for ' + lang + ', as a patient tutor.');
    if (opts.samples && opts.samples.length) {
      lines.push('Examples in ' + nm + ': ' + opts.samples.map(function (x) { return x.char + ' = ' + x.spelling; }).join(', ') + '.');
    }
    lines.push('');
    lines.push('1. In five short points, explain how ' + nm + ' writes the initials, the finals and the tones, and where it differs from ' + (opts.base || 'the other systems') + '.');
    lines.push('2. Quiz me one item at a time: show a syllable in ' + nm + ' and have me say it out loud, then say it for me and score me from 1 to 10 on the initial, the final and the tone.');
    lines.push('3. If I miss a tone, replay it slowly and give me a minimal pair so I can hear the difference.');
    lines.push('4. After five items, tell me which sounds or symbols to review.');
    lines.push('Keep each turn short and wait for my answer before moving on.');
    return lines.join('\n');
  }

  /* ---- IndexedDB thread store {key, url, label, updatedAt}; falls back to memory if IndexedDB is blocked ---- */
  var DB_NAME = 'learn-languages';
  var OLD_DB_NAME = 'learn-chinese';
  var STORE = 'threads';
  var memory = {};
  var dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      try {
        if (typeof indexedDB === 'undefined') return resolve(null);
        var req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'key' });
        };
        req.onsuccess = function () { copyOldThreads(req.result, function () { resolve(req.result); }); };
        req.onerror = function () { resolve(null); };
        req.onblocked = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
    return dbPromise;
  }

  /* Saved chats from the app's old name (Learn Chinese) are copied once into this database. The old database is opened
   * only if it exists (an upgrade from version 0 means it does not, so that open is aborted and nothing is created). */
  var THREADS_DONE = 'learn-languages-threads-migrated-v1';
  function copyOldThreads(db, done) {
    var ls = null;
    try { ls = typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { ls = null; }
    try { if (!ls || ls.getItem(THREADS_DONE)) return done(); } catch (e) { return done(); }
    function finish() { try { ls.setItem(THREADS_DONE, '1'); } catch (e) { /* private mode */ } done(); }
    try {
      var req = indexedDB.open(OLD_DB_NAME);
      req.onupgradeneeded = function (ev) { if (!ev.oldVersion) req.transaction.abort(); };
      req.onerror = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); finish(); };
      req.onsuccess = function () {
        var old = req.result;
        if (!old.objectStoreNames.contains(STORE)) { old.close(); return finish(); }
        var all = old.transaction(STORE, 'readonly').objectStore(STORE).getAll();
        all.onerror = function () { old.close(); finish(); };
        all.onsuccess = function () {
          old.close();
          var recs = all.result || [];
          if (!recs.length) return finish();
          var t = db.transaction(STORE, 'readwrite'), st = t.objectStore(STORE);
          recs.forEach(function (r) { st.put(r); });
          t.oncomplete = finish; t.onerror = finish;
        };
      };
    } catch (e) { finish(); }
  }

  function tx(mode, fn) {
    return openDb().then(function (db) {
      if (!db) return fn(null);
      return new Promise(function (resolve) {
        try {
          var t = db.transaction(STORE, mode);
          var store = t.objectStore(STORE);
          var result = fn(store);
          t.oncomplete = function () { resolve(result && result.__value !== undefined ? result.__value : result); };
          t.onerror = function () { resolve(null); };
        } catch (e) { resolve(fn(null)); }
      });
    });
  }

  function getThread(key) {
    return openDb().then(function (db) {
      if (!db) return memory[key] || null;
      return new Promise(function (resolve) {
        try {
          var r = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
          r.onsuccess = function () { resolve(r.result || null); };
          r.onerror = function () { resolve(null); };
        } catch (e) { resolve(memory[key] || null); }
      });
    });
  }

  function saveThread(key, url, label) {
    var clean = parseThreadUrl(url);
    if (!clean) return Promise.resolve(null);
    var rec = { key: key, url: clean, label: label || '', updatedAt: Date.now() };
    return tx('readwrite', function (store) {
      if (store) store.put(rec); else memory[key] = rec;
      return rec;
    }).then(function () { return rec; });
  }

  function deleteThread(key) {
    return tx('readwrite', function (store) {
      if (store) store['delete'](key); else delete memory[key];
      return true;
    });
  }

  function listThreads() {
    return openDb().then(function (db) {
      if (!db) return Object.keys(memory).map(function (k) { return memory[k]; });
      return new Promise(function (resolve) {
        try {
          var r = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
          r.onsuccess = function () { resolve(r.result || []); };
          r.onerror = function () { resolve([]); };
        } catch (e) { resolve([]); }
      });
    });
  }

  function clearThreads() {
    return tx('readwrite', function (store) {
      if (store) store.clear(); else memory = {};
      return true;
    });
  }

  return {
    PARAMS: PARAMS,
    DEFAULT_PARAM: DEFAULT_PARAM,
    chatgptUrl: chatgptUrl,
    charPrompt: charPrompt,
    phrasePrompt: phrasePrompt,
    systemPrompt: systemPrompt,
    GRAMMAR_PARAM: GRAMMAR_PARAM,
    grammarUrl: grammarUrl,
    grammarPrompt: grammarPrompt,
    dialogueGrammarPrompt: dialogueGrammarPrompt,
    parseThreadUrl: parseThreadUrl,
    threadKey: threadKey,
    getThread: getThread,
    saveThread: saveThread,
    deleteThread: deleteThread,
    listThreads: listThreads,
    clearThreads: clearThreads
  };
});
