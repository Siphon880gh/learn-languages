// Compiles content/*.txt into data/phrases.json and data/chars.json.
// Cross-checks every reading against to-jyutping (Cantonese) and pinyin-pro (Mandarin) and prints the differences
// so a human-authored reading that disagrees with both dictionaries gets a second look.
// Usage: node scripts/build-data.mjs [--check]   (--check exits 1 on structural errors without writing)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import ToJyutping from 'to-jyutping';
import { pinyin } from 'pinyin-pro';
import * as OpenCC from 'opencc-js';

const require = createRequire(import.meta.url);
const C = require('./content.js');
const R = require('../assets/romanize.js');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const checkOnly = process.argv.includes('--check');

const toSimp = OpenCC.Converter({ from: 'hk', to: 'cn' });
const toTrad = OpenCC.Converter({ from: 'cn', to: 'tw' });

const files = fs.readdirSync(path.join(root, 'content')).filter((f) => f.endsWith('.txt')).sort();
let scenarios = [];
let errors = [];
for (const f of files) {
  const r = C.parse(fs.readFileSync(path.join(root, 'content', f), 'utf8'), f);
  scenarios = scenarios.concat(r.scenarios);
  errors = errors.concat(r.errors);
}
errors = errors.concat(C.validate(scenarios, R));

// ---- Both scripts for every line. yue is authored Traditional; cmn is authored Simplified.
function scripts(lang, L, where) {
  let trad, simp;
  if (lang === 'yue') { trad = L.text; simp = L.alt || toSimp(L.text); }
  else { simp = L.text; trad = L.alt || toTrad(L.text); }
  const a = Array.from(trad), b = Array.from(simp);
  if (a.length !== b.length) errors.push(where + ': Traditional and Simplified differ in length (' + trad + ' / ' + simp + ')');
  const tokens = [];
  let i = 0;
  a.forEach((ch, k) => {
    if (C.isHan(ch)) { tokens.push({ t: ch, s: b[k] || ch, r: L.rom[i] }); i++; }
    else tokens.push({ p: ch });
  });
  return { trad, simp, rom: L.rom, tokens };
}

// ---- Cross-check readings (warnings only: sandhi, changed tones and colloquial readings are expected).
const warnings = [];
const SANDHI = { '一': ['yi1', 'yi2', 'yi4'], '不': ['bu4', 'bu2'] };
function cmnOk(ch, syl) {
  if (SANDHI[ch] && SANDHI[ch].includes(syl)) return true;
  const c = pinyin(ch, { multiple: true, toneType: 'num', type: 'array' }).map((x) => x.replace(/0$/, '5'));
  const base = syl.replace(/\d$/, '');
  return c.includes(syl) || (syl.endsWith('5') && c.some((x) => x.replace(/\d$/, '') === base));
}
function yueOk(ch, syl) {
  const cands = (ToJyutping.getJyutpingCandidates(ch)[0] || [])[1] || [];
  const base = syl.replace(/\d$/, '');
  if (cands.includes(syl)) return true;
  // changed tone (變音): a word-final high rise or high level is fine if the base syllable matches
  return /[12]$/.test(syl) && cands.some((x) => x.replace(/\d$/, '') === base);
}
function crossCheck(where, lang, line) {
  line.tokens.forEach((t) => {
    if (!t.t) return;
    const ok = lang === 'yue' ? yueOk(t.t, t.r) : cmnOk(t.s, t.r);
    if (!ok) warnings.push(where + ' ' + lang + ' ' + t.t + ' ' + t.r);
  });
}

// Language-split notes and blurbs: copy only the keys that are present.
const SPLIT = ['yue', 'cmn', 'es', 'both'];
function withSplit(o, src, key) {
  for (const l of SPLIT) if (src[key + '_' + l]) o[key + '_' + l] = src[key + '_' + l];
  return o;
}

const out = { version: 1, built: new Date().toISOString().slice(0, 10), scenarios: [] };
const charSet = new Set();
let phraseCount = 0, dialogueCount = 0;
for (const sc of scenarios.sort((x, y) => x.order - y.order)) {
  const so = withSplit({ id: sc.id, title: sc.title, zh: sc.zh, blurb: sc.blurb, notice: sc.notice || '', topics: [] }, sc, 'blurb');
  for (const t of sc.topics) {
    const to = withSplit({ id: t.id, title: t.title, blurb: t.blurb || '', phrases: [], dialogues: [] }, t, 'blurb');
    for (const p of t.phrases) {
      const where = sc.id + '/' + p.id;
      if (!p.yue || !p.cmn) continue;
      const po = { id: sc.id + '.' + p.id, en: p.en, who: p.who || 'you', note: p.note || '', replies: p.replies.map((r) => sc.id + '.' + r),
        yue: scripts('yue', p.yue, where), cmn: scripts('cmn', p.cmn, where) };
      withSplit(po, p, 'note');
      if (p.es) po.es = { text: p.es.text };
      if (p.en_es) po.en_es = p.en_es;
      crossCheck(where, 'yue', po.yue); crossCheck(where, 'cmn', po.cmn);
      for (const L of [po.yue, po.cmn]) L.tokens.forEach((k) => { if (k.t) { charSet.add(k.t); charSet.add(k.s); } });
      to.phrases.push(po); phraseCount++;
    }
    for (const d of t.dialogues) {
      const dd = { id: sc.id + '.' + d.id, title: d.title || d.id, blurb: d.blurb || '', lines: [] };
      if (d.title_es) dd.title_es = d.title_es;
      d.lines.forEach((l, k) => {
        let src = l;
        if (l.ref) {
          for (const tt of sc.topics) for (const pp of tt.phrases) if (pp.id === l.ref) src = pp;
          if (src === l) return;
        }
        if (!src.yue || !src.cmn) return;
        const where = sc.id + '/' + d.id + '#' + (k + 1);
        const lo = { who: l.who, en: src.en, yue: scripts('yue', src.yue, where), cmn: scripts('cmn', src.cmn, where) };
        if (l.ref) lo.ref = sc.id + '.' + l.ref;
        if (src.es) lo.es = { text: src.es.text };
        if (src.en_es) lo.en_es = src.en_es;
        crossCheck(where, 'yue', lo.yue); crossCheck(where, 'cmn', lo.cmn);
        for (const L of [lo.yue, lo.cmn]) L.tokens.forEach((x) => { if (x.t) { charSet.add(x.t); charSet.add(x.s); } });
        dd.lines.push(lo);
      });
      to.dialogues.push(dd); dialogueCount++;
    }
    so.topics.push(to);
  }
  out.scenarios.push(so);
}

// ---- Character sheet data: readings in both languages + a short CC-CEDICT gloss.
function loadCedict() {
  const p = path.join(root, '.tmp', 'cedict_1_0_ts_utf-8_mdbg.txt.gz');
  if (!fs.existsSync(p)) return null;
  const text = zlib.gunzipSync(fs.readFileSync(p)).toString('utf8');
  const map = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^(\S+) (\S+) \[([^\]]+)\] \/(.+)\/$/.exec(line);
    if (!m) continue;
    const [, trad, simp, py, defs] = m;
    if (Array.from(trad).length !== 1) continue;
    const senses = defs.split('/').filter((d) => d && !/^(variant of|old variant|surname |CL:|see )/i.test(d));
    if (!senses.length) continue;
    for (const k of [trad, simp]) {
      if (!map[k]) map[k] = [];
      map[k].push({ py: py.toLowerCase().replace(/u:/g, 'ü'), senses });
    }
  }
  return map;
}
const cedict = loadCedict();
if (!cedict) warnings.push('CC-CEDICT not found in .tmp/ (run scripts/fetch-cedict.sh); glosses left empty');
const chars = {};
for (const ch of [...charSet].sort()) {
  const yueC = ((ToJyutping.getJyutpingCandidates(ch)[0] || [])[1] || []).slice(0, 4);
  const cmnC = pinyin(ch, { multiple: true, toneType: 'num', type: 'array' }).map((x) => x.replace(/0$/, '5')).filter((x) => R.parse('cmn', x)).slice(0, 4);
  let gloss = '';
  if (cedict && cedict[ch]) {
    const seen = new Set();
    const g = [];
    for (const e of cedict[ch]) for (const s of e.senses) { if (!seen.has(s) && g.length < 4) { seen.add(s); g.push(s); } }
    gloss = g.join('; ');
  }
  chars[ch] = { t: toTrad(ch), s: toSimp(ch), yue: yueC, cmn: cmnC, gloss };
}

console.log(`phrases: ${phraseCount}, dialogues: ${dialogueCount}, characters: ${Object.keys(chars).length}`);
for (const sc of out.scenarios) console.log(`  ${sc.id}: ${sc.topics.map((t) => t.id + ' ' + t.phrases.length).join(', ')}`);
if (warnings.length) { console.log(`reading warnings (${warnings.length}):`); warnings.forEach((w) => console.log('  ' + w)); }
if (errors.length) { console.error(`ERRORS (${errors.length}):`); errors.forEach((e) => console.error('  ' + e)); process.exit(1); }
if (checkOnly) process.exit(0);
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data', 'phrases.json'), JSON.stringify(out));
fs.writeFileSync(path.join(root, 'data', 'chars.json'), JSON.stringify({ version: 1, chars }));
fs.writeFileSync(path.join(root, 'data', 'warnings.txt'), warnings.join('\n') + '\n');
console.log('wrote data/phrases.json, data/chars.json, data/warnings.txt');
