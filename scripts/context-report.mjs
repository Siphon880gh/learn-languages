// What the context holds, and what each language still lacks. Read-only; run before and after adding content.
// Usage: npm run context:report [-- --json]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('./content.js');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { scenarios, errors } = C.load(root, fs, path);
const LANGS = ['yue', 'cmn', 'es'];

const report = scenarios.map((sc) => {
  const topics = sc.topics.map((t) => {
    const missing = {};
    for (const l of LANGS) {
      const m = t.phrases.filter((p) => !p[l]).map((p) => p.id);
      t.dialogues.forEach((d) => d.lines.forEach((ln, i) => { if (!ln.ref && !ln[l]) m.push(d.id + ' line ' + (i + 1)); }));
      if (m.length) missing[l] = m;
    }
    return { id: t.id, title: t.title, phrases: t.phrases.length, conversations: t.dialogues.map((d) => d.title), missing };
  });
  return { id: sc.id, title: sc.title, topics };
});

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ errors, scenarios: report }, null, 2));
} else {
  for (const sc of report) {
    const n = sc.topics.reduce((a, t) => a + t.phrases, 0), d = sc.topics.reduce((a, t) => a + t.conversations.length, 0);
    console.log(`\n${sc.title} (${sc.id}): ${sc.topics.length} topics, ${n} phrases, ${d} conversations`);
    for (const t of sc.topics) {
      const gaps = Object.entries(t.missing).map(([l, m]) => `${l} missing ${m.length}`).join(', ');
      console.log(`  ${t.id.padEnd(16)} ${String(t.phrases).padStart(2)} phrases  ${t.conversations.join('; ') || '(no conversation)'}${gaps ? '  [' + gaps + ']' : ''}`);
    }
  }
  console.log(errors.length ? `\n${errors.length} build errors:\n` + errors.join('\n') : '\nNo build errors.');
}
