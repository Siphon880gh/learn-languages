// Headless browser smoke test. Starts `php -S` (PHP_BIN or `php`), walks the main views, checks for console errors,
// opens the character sheet, saves a ChatGPT thread, and with --shots writes screenshots to docs/screenshots/.
// Usage: node scripts/smoke.mjs [--shots]     PHP_BIN=/Applications/MAMP/bin/php/php7.4.33/bin/php node scripts/smoke.mjs
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PHRASE_TOTAL = JSON.parse(readFileSync(path.join(root, 'data', 'phrases.json'), 'utf8')).scenarios
  .reduce((n, sc) => n + sc.topics.reduce((m, t) => m + t.phrases.length, 0), 0);
const PHP = process.env.PHP_BIN || 'php';
const shots = process.argv.includes('--shots');
const port = 18500 + Math.floor(Math.random() * 400);
const base = `http://127.0.0.1:${port}/`;
const version = execFileSync(PHP, ['-r', 'echo PHP_VERSION;'], { encoding: 'utf8' }).trim();
const shotDir = path.join(root, 'docs', 'screenshots');
if (shots) mkdirSync(shotDir, { recursive: true });

const server = spawn(PHP, ['-S', `127.0.0.1:${port}`, '-t', root], { cwd: root, stdio: ['ignore', 'ignore', 'pipe'] });
let serverLog = '';
server.stderr.on('data', (d) => { serverLog += d; });

const failures = [];
function check(cond, msg) { if (!cond) failures.push(msg); else console.log('  ok  ' + msg); }

async function waitServer() {
  const t0 = Date.now();
  for (;;) {
    try {
      await new Promise((res, rej) => http.get(base, (r) => { r.resume(); res(); }).on('error', rej));
      return;
    } catch (e) {
      if (Date.now() - t0 > 8000) throw new Error('php -S did not start');
      await new Promise((r) => setTimeout(r, 120));
    }
  }
}

async function run() {
  await waitServer();
  console.log(`smoke on PHP ${version} at ${base}`);
  const browser = await chromium.launch();
  const errors = [];

  async function newPage(opts, keepPopover) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 860 } }, opts || {}));
    // The welcome popover shows once a day; most checks turn it off so it cannot block clicks.
    if (!keepPopover) await ctx.addInitScript(() => {
      if (!localStorage.getItem('learn-languages-retention-v1')) localStorage.setItem('learn-languages-retention-v1', JSON.stringify({ version: 1, retention: { popover: { onLoad: false, lastShownOn: null } } }));
    });
    ctx.on('page', async (p) => { if (await p.opener()) { await p.waitForLoadState().catch(() => {}); p.close().catch(() => {}); } });
    await ctx.route('https://chatgpt.com/**', (r) => r.fulfill({ status: 200, body: 'stub' }));
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    return { ctx, page };
  }
  async function ready(page) { await page.waitForSelector('#app[data-ready="1"]', { timeout: 10000 }); }

  const { ctx, page } = await newPage();

  // Rebrand: a learner from the Learn Chinese days keeps settings, progress and saved chats.
  {
    const mctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    await mctx.route('https://chatgpt.com/**', (r) => r.fulfill({ status: 200, body: 'stub' }));
    const mp = await mctx.newPage();
    mp.on('pageerror', (e) => errors.push(String(e)));
    await mp.goto(base + 'lib/guard.php').catch(() => {});
    await mp.evaluate(() => new Promise((res) => {
      localStorage.clear();
      localStorage.setItem('learn-chinese-prefs-v1', JSON.stringify({ script: { yue: 'trad', cmn: 'trad' } }));
      localStorage.setItem('learn-chinese-retention-v1', JSON.stringify({ version: 1, retention: { popover: { onLoad: false, lastShownOn: null } } }));
      const req = indexedDB.open('learn-chinese', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('threads', { keyPath: 'key' });
      req.onsuccess = () => { const t = req.result.transaction('threads', 'readwrite'); t.objectStore('threads').put({ key: 'phrase:family.speak-slowly:yue', url: 'https://chatgpt.com/c/old-thread', label: '', updatedAt: 1 }); t.oncomplete = () => { req.result.close(); res(); }; };
    }));
    await mp.goto(base + 'index.php?view=phrase&id=family.speak-slowly'); await mp.waitForSelector('#app[data-ready="1"]');
    check(await mp.evaluate(() => !!localStorage.getItem('learn-languages-prefs-v1') && !!localStorage.getItem('learn-languages-retention-v1')), 'rebrand: old learn-chinese settings and progress are copied to learn-languages keys');
    check(await mp.locator('[data-script="cmn:trad"]').getAttribute('aria-pressed') === 'true', 'rebrand: the migrated script choice is applied');
    await mp.waitForFunction(() => { const a = document.querySelector('.lang-yue .chat-main'); return a && a.getAttribute('href') === 'https://chatgpt.com/c/old-thread'; }, null, { timeout: 5000 }).catch(() => {});
    check(await mp.locator('.lang-yue .chat-main').getAttribute('href') === 'https://chatgpt.com/c/old-thread', 'rebrand: a ChatGPT chat saved under the old name still reopens');
    check(/Learn Languages/.test(await mp.title()) && (await mp.locator('.brand-text').textContent()).indexOf('Learn Languages') === 0, 'rebrand: title and header say Learn Languages');
    await mctx.close();
  }

  // Home
  await page.goto(base); await ready(page);
  check(await page.locator('button.pick-card').count() === 4 && await page.locator('.pick-card.is-current').count() === 0, 'home: a first visit offers 4 languages and picks none');
  check(await page.locator('.tile').count() === 0 && await page.locator('#rt-home').count() === 0 && await page.locator('.how-list li').count() === 4, 'home: a first visit shows only the choice and how it works, no scenarios and no today panel');
  if (shots) await page.screenshot({ path: path.join(shotDir, 'home-first-visit.png'), fullPage: true });
  await page.goto(base + 'index.php?study=yue,cmn'); await ready(page);
  check(await page.locator('.tile').count() === 4, 'home shows 4 scenario tiles once a language is chosen');
  check(await page.locator('.pick-card.is-current .pick-line').count() === 2 && await page.locator('button.pick-card').count() === 3, 'home: the chosen pair is highlighted with both lines, and the other 3 are offered as switches');
  if (shots) await page.screenshot({ path: path.join(shotDir, 'home-desktop.png'), fullPage: true });

  // Scenario
  await page.goto(base + 'index.php?view=scenario&id=hospital'); await ready(page);
  check(await page.locator('.notice').count() === 1, 'hospital shows the basic-care notice');
  const firstRow = await page.locator('.row .row-en').first().textContent();
  check(/interpreter/i.test(firstRow), 'hospital teaches the interpreter phrase first');
  check(await page.locator('.row').count() >= 40, 'hospital lists 40+ phrases');
  check(await page.locator('.toc .is-collection').count() >= 4, 'scenario toc lists phrase collections');
  check(await page.locator('.toc .is-conversation').count() >= 4, 'scenario toc lists conversations');
  check(await page.locator('.toc .is-collection .toc-ico').count() >= 4 && await page.locator('.toc .is-conversation .toc-ico').count() >= 4, 'toc icons differ for collections and conversations');
  const ellipsis = await page.locator('.toc-label').first().evaluate((el) => getComputedStyle(el).textOverflow);
  check(ellipsis === 'ellipsis', 'toc titles truncate with an ellipsis');
  const longTitle = await page.locator('.toc .is-collection').first().locator('a').getAttribute('title');
  check(longTitle && longTitle.length > 12, 'toc keeps the full title for the hover tip');
  await page.locator('[id="dl-hospital.pain-check"]').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(80);
  check(await page.locator('.toc a[aria-current="location"]').getAttribute('href') === '#dl-hospital.pain-check', 'toc follows the conversation in view');
  await page.locator('#t-pain').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(80);
  check(await page.locator('.toc a[aria-current="location"]').getAttribute('href') === '#t-pain', 'toc follows the phrase collection in view');
  await page.click('.toc-toggle');
  check(await page.locator('.toc.is-collapsed').count() === 1, 'toc collapses');
  await page.click('.toc-toggle');
  check(await page.locator('.toc.is-collapsed').count() === 0, 'toc expands');
  if (shots) await page.screenshot({ path: path.join(shotDir, 'scenario-hospital.png') });

  // Phrase page
  await page.goto(base + 'index.php?view=phrase&id=family.speak-slowly'); await ready(page);
  check(await page.locator('.lang-card').count() === 2, 'phrase page has a Cantonese and a Mandarin card');
  check(await page.locator('.lang-yue .legend .lgd').count() === 3 && await page.locator('.lang-cmn .legend .lgd').count() === 3, 'top 3 romanizations per language');
  const yueLegend = (await page.locator('.lang-yue .legend').textContent()) || '';
  const cmnLegend = (await page.locator('.lang-cmn .legend').textContent()) || '';
  check(/Jyutping/.test(yueLegend) && /Yale/.test(yueLegend) && /Canto Pinyin/.test(yueLegend), 'Cantonese rows: Jyutping, Yale, Cantonese Pinyin');
  check(/Pinyin/.test(cmnLegend) && /Zhuyin/.test(cmnLegend) && /Wade/.test(cmnLegend), 'Mandarin rows: Pinyin, Zhuyin, Wade–Giles');
  const yueChars = await page.locator('.lang-yue .ruby').textContent();
  check(yueChars.indexOf('講') >= 0, 'Cantonese defaults to Traditional (講)');
  const cmnChars = await page.locator('.lang-cmn .ruby').textContent();
  check(cmnChars.indexOf('说') >= 0, 'Mandarin defaults to Simplified (说)');
  await page.click('.lang-yue [data-script="yue:simp"]');
  check((await page.locator('.lang-yue .ruby').textContent()).indexOf('讲') >= 0, 'Cantonese switches to Simplified');
  await page.click('.lang-yue [data-script="yue:trad"]');
  check(await page.locator('.lang-yue .chat-main').getAttribute('href').then((h) => h.startsWith('https://chatgpt.com/?m=')), 'phrase ChatGPT link uses ?m=');
  {
    const gHref = await page.locator('.lang-yue [data-grammar]').getAttribute('href');
    const gm = new URL(gHref).searchParams.get('m') || '';
    check(gHref.startsWith('https://chatgpt.com/?m=') && /Sentence level/.test(gm) && /Phrase level/.test(gm) && gm.indexOf('可唔可以講慢少少呀') >= 0, 'phrase grammar link opens ChatGPT with the analysis prompt in ?m=');
    const cmnM = new URL(await page.locator('.lang-cmn [data-grammar]').getAttribute('href')).searchParams.get('m') || '';
    check(/Mandarin sentence/.test(cmnM) && cmnM.indexOf('说慢一点') >= 0, 'Mandarin grammar link carries the Mandarin phrase');
  }
  if (shots) await page.screenshot({ path: path.join(shotDir, 'phrase-desktop.png'), fullPage: true });
  const pagerKids = await page.locator('.pager').evaluate((nav) => Array.from(nav.children).map((el) => el.hasAttribute('data-prev') ? 'prev' : el.hasAttribute('data-next') ? 'next' : el.hasAttribute('data-phrase-list') ? 'list' : 'pad'));
  check(pagerKids[1] === 'list', 'phrase list button sits between previous and next');
  check(/1 of \d+/.test(((await page.locator('[data-phrase-list]').innerText()) || '').replace(/\s+/g, ' ')), 'phrase list button shows the position in this topic');
  await page.click('[data-phrase-list]');
  await page.waitForSelector('.phrase-sheet');
  const listed = await page.locator('.phrase-list a').count();
  const counted = Number((((await page.locator('.phrase-sheet .muted').innerText()) || '').match(/of (\d+)/) || [])[1]);
  check(listed === counted && listed > 1, 'phrase list shows every phrase in the topic');
  check(/slowly/i.test(await page.locator('.phrase-list a[aria-current="page"]').innerText()), 'phrase list marks the open phrase');
  await page.keyboard.press('Escape');
  check(await page.locator('.sheet').count() === 0, 'Escape closes the phrase list');

  // Character sheet
  await page.locator('.lang-yue .glyph').first().click();
  await page.waitForSelector('.sheet');
  await page.waitForTimeout(400);
  check(await page.locator('.sheet .sheet-lang').count() === 2, 'character sheet shows both languages');
  check(await page.locator('.sheet .tone-svg').count() === 2, 'character sheet draws tone contours');
  check(await page.locator('.sheet .sheet-lang.primary .sys-table tr').count() === 6, 'character sheet lists every Cantonese system');
  check(await page.locator('.sheet [data-say]').count() >= 4, 'character sheet has Listen and Slow for both languages');
  if (shots) await page.screenshot({ path: path.join(shotDir, 'character-sheet.png') });

  // Save a ChatGPT thread from the sheet
  await page.locator('.sheet .sheet-lang.primary .chat-main').click();
  await page.waitForSelector('#save-panel.show');
  await page.fill('#save-url', 'https://evil.example/c/1');
  await page.click('#save-panel button[type=submit]');
  check(((await page.locator('.save-error').textContent()) || '').length > 0, 'save panel rejects non-ChatGPT links');
  await page.fill('#save-url', 'https://chatgpt.com/c/test-thread-123');
  await page.click('#save-panel button[type=submit]');
  await page.waitForFunction(() => { const a = document.querySelector('.sheet .sheet-lang.primary .chat-main'); return a && a.getAttribute('href') === 'https://chatgpt.com/c/test-thread-123'; });
  check(true, 'saved thread reopens from the character sheet');
  await page.keyboard.press('Escape');
  check(await page.locator('.sheet').count() === 0, 'Escape closes the sheet');
  await page.reload(); await ready(page);
  await page.locator('.lang-yue .glyph').first().click();
  await page.waitForFunction(() => { const a = document.querySelector('.sheet .sheet-lang.primary .chat-main'); return a && a.getAttribute('href') === 'https://chatgpt.com/c/test-thread-123'; });
  check(true, 'saved thread survives a reload (IndexedDB)');
  await page.locator('.sheet .sheet-lang.primary .chat-more').click();
  await page.locator('.sheet .sheet-lang.primary .chat-forget').click();
  await page.waitForFunction(() => { const a = document.querySelector('.sheet .sheet-lang.primary .chat-main'); return a && a.getAttribute('href').indexOf('?m=') > 0; });
  check(true, 'forgetting the thread restores the fresh-chat link');
  await page.keyboard.press('Escape');

  // Settings + credits + every phrase page renders
  await page.goto(base + 'index.php?view=settings'); await ready(page);
  check(await page.locator('.sys-opt').count() === 13, 'settings lists all 13 romanization systems');
  await page.locator('[data-sys="cmn:pinyinNum"]').check();
  await page.goto(base + 'index.php?view=phrase&id=family.speak-slowly'); await ready(page);
  check(await page.locator('.lang-cmn .legend .lgd').count() === 4, 'a 4th Mandarin system appears after choosing it');
  await page.goto(base + 'index.php?view=settings'); await ready(page);
  check(await page.locator('.compare').count() === 2, 'Romanization page compares every system for both languages');
  await page.goto(base + 'index.php?view=tones'); await ready(page);
  check(await page.locator('.lang-cmn .tone-card').count() === 5 && await page.locator('.lang-yue .tone-card').count() === 6, 'tone guide shows 5 Mandarin and 6 Cantonese tones');
  check(await page.locator('.tone-card .tone-svg').count() === 11, 'every tone card draws its contour');
  if (shots) await page.screenshot({ path: path.join(shotDir, 'tones.png'), fullPage: true });
  await page.goto(base + 'index.php?view=credits'); await ready(page);
  check(/CC-CEDICT/.test(await page.locator('#app').textContent()), 'credits name CC-CEDICT');
  await page.goto(base + 'index.php?view=phrase&id=nope'); await ready(page);
  check(/Not found/.test(await page.locator('h1').textContent()), 'unknown phrase shows Not found');

  const ids = await page.evaluate(async () => {
    const d = await (await fetch(document.getElementById('app').getAttribute('data-phrases'))).json();
    const out = [];
    d.scenarios.forEach((s) => s.topics.forEach((t) => t.phrases.forEach((p) => out.push(p.id))));
    return out;
  });
  let rendered = 0;
  for (const id of ids) {
    await page.goto(base + 'index.php?view=phrase&id=' + encodeURIComponent(id)); await ready(page);
    if (await page.locator('.lang-card .glyph').count() > 0) rendered++;
  }
  check(rendered === ids.length, `all ${ids.length} phrase pages render`);
  await ctx.close();


  // ---- Dialogues, quick check, review (M4)
  {
    const m4 = await newPage();
    const pg = m4.page;
    await pg.goto(base + 'index.php?view=scenario&id=family'); await ready(pg);
    check(await pg.locator('.dialogue').count() === 6, 'family shows a conversation for each of its 6 topics');
    check(await pg.locator('.dialogue').first().locator('.dl-line a').count() >= 3, 'conversation lines link to their phrases');
    {
      const dm = new URL(await pg.locator('.dialogue').first().locator('[data-grammar="yue"]').getAttribute('href')).searchParams.get('m') || '';
      check(/Cantonese conversation/.test(dm) && /1\. (Me|Them): /.test(dm) && /Phrase level/.test(dm), 'conversation grammar link lists each line in ?m=');
    }
    if (shots) { await pg.locator('.dialogue').first().scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(shotDir, 'dialogue.png') }); }
    await pg.goto(base + 'index.php?view=quiz&id=travel'); await ready(pg);
    let answered = 0;
    for (let k = 0; k < 8; k++) {
      await pg.waitForSelector('.q-opt');
      if (k === 0 && shots) await pg.screenshot({ path: path.join(shotDir, 'quick-check.png') });
      await pg.locator('.q-opt').first().click();
      await pg.waitForSelector('.q-next');
      if (k === 1 && shots) await pg.screenshot({ path: path.join(shotDir, 'quick-check-feedback.png') });
      answered++;
      await pg.click('.q-next');
    }
    await pg.waitForSelector('[data-quiz-result]');
    check(answered === 8, 'quick check runs 8 questions to a result');
    check(await pg.locator('#rt-quiz-complete [data-rt-mark-complete], #rt-quiz-complete[data-rt-state]').count() >= 1, 'quick check page shows its Complete card');
    const rv = await pg.evaluate(() => { const d = JSON.parse(localStorage.getItem('learn-languages-retention-v1')); return Object.keys(d.retention.review || {}).length; });
    const res = await pg.locator('[data-quiz-result]').getAttribute('data-quiz-result');
    check(rv > 0 || res === 'pass', 'missed questions are scheduled for review');
    // make one question due today and review it
    await pg.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('learn-languages-retention-v1'));
      const now = new Date(); const day = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
      d.retention.review = { 'tone:family.speak-slowly:yue:4': { unitId: 'phrase:family.speak-slowly', title: 'x', href: null, dueOn: day, step: 0, wrongAt: now.toISOString() } };
      localStorage.setItem('learn-languages-retention-v1', JSON.stringify(d));
    });
    await pg.goto(base + 'index.php?view=review'); await ready(pg);
    await pg.waitForSelector('.q-opt');
    check((await pg.locator('.q-glyph').textContent()).trim() === '講', 'review asks the due tone question');
    await pg.locator('.q-opt[data-answer="2"]').click();
    await pg.click('.q-next');
    await pg.waitForSelector('.q-result');
    const step = await pg.evaluate(() => JSON.parse(localStorage.getItem('learn-languages-retention-v1')).retention.review['tone:family.speak-slowly:yue:4']);
    check(step && step.step === 1, 'a right answer moves the review to the next gap (3 days)');
    await m4.ctx.close();
  }

  // ---- Retention (M2)
  {
    const fresh = await newPage(null, true);
    const pg = fresh.page;
    // A learner who has already chosen what to study (a first visit asks that first; see the L1 checks).
    await pg.goto(base + 'index.php?study=yue,cmn'); await ready(pg);
    await pg.waitForTimeout(1200);
    check(await pg.locator('.rt-pop').count() === 0 && await pg.locator('#rt-home').count() === 0, 'nothing done yet: no welcome popover and no today panel');
    check(await pg.locator('[data-rt-progress-btn]').count() === 1 && await pg.locator('[data-rt-diary-btn]').count() === 1 && await pg.locator('[data-rt-badges-btn]').count() === 1, 'corner buttons: streak, diary, badges');

    await pg.goto(base + 'index.php?view=phrase&id=family.speak-slowly'); await ready(pg);
    await pg.waitForSelector('#rt-complete [data-rt-mark-complete]');
    check(await pg.locator('#rt-complete [data-rt-mark-complete]').textContent().then((t) => /Mark practiced/.test(t)), 'phrase page has Mark practiced');
    await pg.mouse.wheel(0, 3000); await pg.waitForTimeout(300);
    check(await pg.locator('#rt-complete[data-rt-state="open"]').count() === 1, 'scrolling does not mark the phrase practiced');
    await pg.click('#rt-complete [data-rt-mark-complete]');
    await pg.waitForSelector('#rt-complete[data-rt-state="done"]');
    check(true, 'Mark practiced completes the phrase');
    await pg.waitForFunction(() => { try { return JSON.parse(localStorage.getItem('weng-learning-hub-v1:learn-languages')).units.done >= 1; } catch (e) { return false; } }, null, { timeout: 5000 }).catch(() => {});
    const hub = await pg.evaluate(() => JSON.parse(localStorage.getItem('weng-learning-hub-v1:learn-languages') || 'null'));
    check(hub && hub.units && hub.units.total === PHRASE_TOTAL && hub.units.done >= 1, 'dashboard snapshot counts every phrase (' + (hub && hub.units ? hub.units.done + '/' + hub.units.total : 'none') + ')');
    await pg.reload(); await ready(pg);
    await pg.waitForSelector('.rt-pop[role=dialog]', { timeout: 5000 });
    check(true, 'welcome popover shows on the first load of the day once something is done');
    if (shots) { await pg.waitForTimeout(350); await pg.screenshot({ path: path.join(shotDir, 'welcome-popover.png') }); }
    await pg.keyboard.press('Escape');
    check(await pg.locator('.rt-pop').count() === 0, 'Esc closes the welcome popover');
    await pg.waitForSelector('#rt-complete[data-rt-state="done"]');
    check(await pg.locator('#rt-complete .rt-ago').count() === 1, 'completion survives reload with a days-ago badge');
    if (shots) { await pg.locator('#rt-complete').scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(shotDir, 'mark-practiced.png') }); }

    await pg.goto(base + 'index.php?view=scenario&id=family'); await ready(pg);
    check(await pg.locator('.row[data-unit="phrase:family.speak-slowly"] .rt-ago').count() === 1, 'scenario row shows the days-ago badge');
    check(await pg.locator('h2[data-rt-cat] .rt-cat').first().textContent().then((t) => /1\/\d+ done/.test(t)), 'topic heading shows done/total');
    check(await pg.locator('.rt-hl-btn').count() >= 1, 'highlight button on the scenario list');

    await pg.goto(base + 'index.php?view=diary'); await ready(pg);
    await pg.waitForSelector('#rt-diary');
    check(/Could you say that a little more slowly/.test(await pg.locator('#rt-diary').textContent()), 'diary lists the practiced phrase');
    check(await pg.locator('#rt-diary-badges').count() === 1, 'diary shows the badge gallery');
    if (shots) await pg.screenshot({ path: path.join(shotDir, 'diary.png'), fullPage: true });

    await pg.goto(base); await ready(pg); await pg.waitForTimeout(800);
    check(await pg.locator('.rt-pop').count() === 0, 'popover does not show again the same day');
    check(await pg.locator('#rt-home').count() === 1 && (await pg.locator('#rt-home').textContent()).length > 20, 'home shows the retention panel once something is done');
    check(/phrase/.test((await pg.locator('#rt-home').textContent()) || ''), 'pace is counted in phrases');
    check(/Welcome back/.test(await pg.locator('.pick h1').textContent()) && /You were studying/.test(await pg.locator('.pick-card.is-current').textContent()), 'home welcomes back and marks the language being studied');
    const cta = await pg.locator('.pick-card.is-current .btn.primary').getAttribute('href');
    check(/family\.say-again|id=family\./.test(cta) && !/speak-slowly/.test(cta), 'Continue moves on to the next unpracticed phrase');
    await pg.click('[data-rt-progress-btn]');
    await pg.waitForSelector('#rt-sheet', { timeout: 3000 }).catch(() => {});
    await pg.waitForTimeout(400);
    check(await pg.locator('#rt-sheet').count() === 1, 'streak button opens the progress panel');
    if (shots) await pg.screenshot({ path: path.join(shotDir, 'progress-panel.png') });
    await fresh.ctx.close();
  }

  // M6: system guides (modal), minimize to a taskbar, phone corner bar
  {
    const SG = await newPage();
    const g = SG.page;
    const rect = (sel) => g.evaluate((x) => { const e = document.querySelector(x); if (!e) return null; const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height }; }, sel);
    const keyFocusIn = () => g.evaluate(() => !!document.activeElement && !!document.activeElement.closest('.sg-modal'));
    await g.goto(base + 'index.php?view=phrase&id=family.speak-slowly'); await ready(g);
    check(await g.locator('.sys-link').count() >= 12, 'system names are clickable on a phrase page (' + await g.locator('.sys-link').count() + ' links)');
    check(await g.locator('.legend .sys-link').count() === 6 && await g.locator('dl.lines .sys-link').count() === 6, 'legend and reading lines link every shown system');
    check(await g.locator('#sg-taskbar').evaluate((e) => e.hidden), 'taskbar is hidden until something is minimized');

    const opener = g.locator('.lang-cmn .legend .sys-link[data-system="cmn:pinyin"]').first();
    await opener.click(); await g.waitForSelector('.sg-modal');
    check(await g.locator('.sg-modal').getAttribute('role') === 'dialog' && await g.locator('.sg-modal').getAttribute('aria-modal') === 'true', 'guide is a modal dialog');
    check(/Hanyu Pinyin/.test(await g.locator('#sg-title').textContent()), 'dialog is labelled by the system name');
    check(await keyFocusIn(), 'focus moves into the guide');
    check(await g.evaluate(() => document.getElementById('app').inert === true), 'the page behind the guide is inert');
    check(await g.locator('.sg-tab').count() === 6, 'guide has 6 sections');
    await g.keyboard.press('ArrowRight');
    check(await g.locator('.sg-tab[aria-selected="true"]').textContent() === 'Symbols', 'arrow keys move between sections');
    check(await g.locator('.sg-table tbody tr').count() >= 50, 'symbols tab charts initials and finals (' + await g.locator('.sg-table tbody tr').count() + ' rows)');
    await g.click('[data-sg-tab="tones"]');
    check(await g.locator('.sg-tone').count() === 5, 'Pinyin tones tab lists 5 tones');
    await g.click('[data-sg-tab="practice"]');
    const chatHref = await g.locator('.sg-chat .chat-main').getAttribute('href');
    check(/^https:\/\/chatgpt\.com\/\?m=/.test(chatHref) && decodeURIComponent(chatHref).indexOf('Teach me Hanyu Pinyin') > 0, 'practice tab has a ChatGPT button with the lesson prompt');
    await g.click('[data-sg-quiz="start"]');
    for (let i = 0; i < 5; i++) {
      check(await g.locator('.sg-opt').count() >= 3, 'quiz question ' + (i + 1) + ' has options');
      await g.locator('.sg-opt').first().click();
      await g.waitForSelector('.sg-feedback strong');
      await g.click('[data-sg-quiz="next"]');
    }
    check(/of 5/.test(await g.locator('.sg-score').textContent()), 'quiz ends with a score');
    if (shots) { await g.click('[data-sg-tab="symbols"]'); await g.waitForTimeout(250); await g.screenshot({ path: path.join(shotDir, 'system-modal.png') }); await g.click('[data-sg-tab="practice"]'); }

    let trapped = true;
    for (let i = 0; i < 45 && trapped; i++) { await g.keyboard.press('Tab'); trapped = await keyFocusIn(); }
    for (let i = 0; i < 20 && trapped; i++) { await g.keyboard.press('Shift+Tab'); trapped = await keyFocusIn(); }
    check(trapped, 'Tab and Shift+Tab keep focus inside the guide');

    await g.click('[data-sg-min]');
    await g.waitForSelector('.sg-modal', { state: 'detached' });
    check(await g.locator('.sg-tile').count() === 1 && await g.locator('#sg-taskbar').isVisible(), 'minimize puts the guide in the taskbar');
    check(await g.evaluate(() => document.getElementById('app').inert !== true), 'the page is usable again after minimizing');
    check(await g.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-system') === 'cmn:pinyin'), 'focus returns to the link that opened the guide');
    check(await g.evaluate(() => JSON.parse(localStorage.getItem('learn-languages-windows-v1')).items.length === 1), 'minimized guide is remembered in localStorage');

    // taskbar and corner buttons do not overlap (desktop)
    await g.waitForTimeout(700);
    let tb = await rect('#sg-taskbar'), cr = await rect('[data-rt-corner]');
    check(cr.bottom <= tb.top + 1, 'desktop: corner buttons sit above the taskbar (' + Math.round(cr.bottom) + ' <= ' + Math.round(tb.top) + ')');
    check(await g.evaluate(() => parseFloat(document.documentElement.style.getPropertyValue('--rt-dock')) > 20), 'taskbar publishes its height as --rt-dock');

    // second guide, then both persist across reload
    await g.locator('.lang-yue .legend .sys-link[data-system="yue:jyutping"]').first().click(); await g.waitForSelector('.sg-modal');
    await g.press('.sg-tab[aria-selected="true"]', 'Escape').catch(() => {});
    check(await g.locator('.sg-modal').count() === 0 && await g.locator('.sg-tile').count() === 1, 'Esc closes the guide and does not add a tile');
    await g.locator('.lang-yue .legend .sys-link[data-system="yue:jyutping"]').first().click(); await g.waitForSelector('.sg-modal');
    await g.click('[data-sg-min]');
    check(await g.locator('.sg-tile').count() === 2, 'several guides can be minimized at once');
    await g.reload(); await ready(g);
    check(await g.locator('.sg-tile').count() === 2 && await g.locator('#sg-taskbar').isVisible(), 'the taskbar tiles survive a reload');
    await g.locator('.sg-tile-open[data-sg-tile="cmn:pinyin"]').click(); await g.waitForSelector('.sg-modal');
    check(/Hanyu Pinyin/.test(await g.locator('#sg-title').textContent()) && await g.locator('.sg-tile').count() === 1, 'clicking a tile reopens that guide');
    // opening another guide from the Compare table sends this one to the taskbar
    await g.click('[data-sg-tab="compare"]');
    await g.locator('.sg-table.compare th .sys-link[data-system="cmn:zhuyin"]').click();
    await g.waitForFunction(() => /Zhuyin/.test(document.getElementById('sg-title').textContent));
    check(await g.locator('.sg-tile').count() === 2, 'opening another guide minimizes the first');
    await g.keyboard.press('Escape');
    check(await g.locator('.sg-modal').count() === 0 && await g.locator('.sg-tile').count() === 2, 'Esc closes the guide on screen; the others stay in the taskbar');
    await g.locator('[data-sg-tile-close="cmn:pinyin"]').click();
    check(await g.locator('.sg-tile').count() === 1, 'a tile can be closed from the taskbar');
    await g.locator('[data-sg-tile-close="yue:jyutping"]').click();
    check(await g.locator('#sg-taskbar').evaluate((e) => e.hidden) && await g.evaluate(() => parseFloat(document.documentElement.style.getPropertyValue('--rt-dock')) === 0), 'an empty taskbar disappears and gives its space back');

    // character sheet integration
    await g.locator('.lang-cmn .glyph').first().click(); await g.waitForSelector('.sheet');
    await g.locator('.sheet .sys-table .sys-link').first().click(); await g.waitForSelector('.sg-modal');
    await g.keyboard.press('Escape');
    check(await g.locator('.sg-modal').count() === 0 && await g.locator('.sheet').count() === 1, 'Esc closes only the guide when the character sheet is under it');
    await g.keyboard.press('Escape');

    // settings: a Learn button for each of the 13 systems
    await g.goto(base + 'index.php?view=settings'); await ready(g);
    check(await g.locator('.sys-learn').count() === 13, 'settings has a Learn button for each of the 13 systems');
    check(await g.locator('.compare th .sys-link').count() === 13, 'the comparison tables link every system');
    await g.locator('.sys-learn[data-system="yue:ipa"]').click(); await g.waitForSelector('.sg-modal');
    await g.click('[data-sg-tab="symbols"]');
    check(await g.locator('.sg-sym', { hasText: '\u014b' }).count() >= 1, 'Cantonese IPA guide charts the IPA symbols');
    await g.keyboard.press('Escape');

    // every guide opens and every section renders
    const keys = await g.evaluate(() => window.SystemGuides.keys());
    check(keys.length === 13, 'there are 13 guides');
    for (const k of keys) {
      await g.evaluate((x) => window.SystemGuidesUI.open(x), k);
      await g.waitForSelector('.sg-modal[data-sg-key="' + k + '"]');
      for (const t of ['overview', 'symbols', 'tones', 'tips', 'compare', 'practice']) {
        await g.click('[data-sg-tab="' + t + '"]');
        const len = (await g.locator('#sg-panel').innerText()).length;
        if (len < 200) failures.push('guide ' + k + ' tab ' + t + ' is thin (' + len + ' characters)');
      }
      await g.keyboard.press('Escape');
    }
    check(true, 'all 13 guides render all 6 sections');
    check(await g.evaluate(() => JSON.parse(localStorage.getItem('learn-languages-windows-v1')).items.length === 0), 'closing leaves nothing in the taskbar state');

    if (shots) {
      await g.goto(base + 'index.php?view=phrase&id=family.speak-slowly'); await ready(g);
      for (const k of ['cmn:pinyin', 'yue:jyutping', 'cmn:zhuyin']) {
        await g.evaluate((x) => window.SystemGuidesUI.open(x), k); await g.waitForSelector('.sg-modal[data-sg-key="' + k + '"]');
        await g.click('[data-sg-min]'); await g.waitForSelector('.sg-modal', { state: 'detached' });
      }
      await g.waitForTimeout(700);
      await g.screenshot({ path: path.join(shotDir, 'system-taskbar.png') });
    }
    await SG.ctx.close();

    // phone: the retention corner is a bottom bar, the taskbar docks under it, nothing overlaps
    const ph = await newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
    const pg = ph.page;
    const prect = (sel) => pg.evaluate((x) => { const e = document.querySelector(x); if (!e) return null; const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width }; }, sel);
    await pg.goto(base + 'index.php?view=phrase&id=hospital.get-interpreter'); await ready(pg);
    await pg.waitForTimeout(700);
    let c1 = await prect('[data-rt-corner]');
    check(c1.left === 0 && Math.round(c1.width) === 375 && Math.round(c1.bottom) === 812, 'phone: the corner buttons are a bar along the bottom edge');
    await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await pg.waitForTimeout(500);
    const foot = await prect('.foot p'), c2 = await prect('[data-rt-corner]');
    check(foot.bottom <= c2.top + 1, 'phone: the footer scrolls clear of the bar (' + Math.round(foot.bottom) + ' <= ' + Math.round(c2.top) + ')');
    await pg.evaluate(() => window.scrollTo(0, 0));
    const link = await prect('.lang-yue .legend .sys-link');
    await pg.locator('.lang-yue .legend .sys-link').first().click(); await pg.waitForSelector('.sg-modal');
    await pg.waitForTimeout(350);
    const m = await prect('.sg-modal');
    check(m.left >= 0 && m.right <= 375 && m.bottom <= 812, 'phone: the guide fits the screen');
    check(await pg.evaluate(() => document.documentElement.scrollWidth <= 376), 'phone: no sideways scroll with the guide open');
    if (shots) { await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(shotDir, 'system-modal-phone.png') }); }
    await pg.click('[data-sg-min]'); await pg.waitForTimeout(700);
    const t3 = await prect('#sg-taskbar'), c3 = await prect('[data-rt-corner]');
    check(Math.round(t3.bottom) === 812 && Math.round(t3.width) === 375, 'phone: the taskbar docks at the bottom edge');
    check(c3.bottom <= t3.top + 1, 'phone: the corner bar sits above the taskbar (' + Math.round(c3.bottom) + ' <= ' + Math.round(t3.top) + ')');
    await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await pg.waitForTimeout(500);
    const foot2 = await prect('.foot p'), c4 = await prect('[data-rt-corner]');
    check(foot2.bottom <= c4.top + 1, 'phone: the footer still scrolls clear with both bars up');
    if (shots) { await pg.evaluate(() => window.scrollTo(0, 260)); await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(shotDir, 'phone-bottom-bars.png') }); }
    await ph.ctx.close();
  }

  // ---- L1: choose what to study (Given / When / Then)
  {
    const { ctx: sc, page: sp } = await newPage();
    // Given a first visit, When the home page opens, Then it asks what to study and picks nothing for the learner.
    await sp.goto(base); await ready(sp);
    check(await sp.locator('.pick button.pick-card').count() === 4, 'study: first visit shows the language panel with 4 options');
    check(await sp.locator('.study-btn .lang-badge').count() === 0 && /Language/.test(await sp.locator('.study-btn').textContent()), 'study: header asks for a language instead of showing a default');
    // When they pick Cantonese from the header menu, Then only Cantonese shows everywhere, and the choice is remembered.
    await sp.click('.study-btn');
    check(await sp.locator('#study-menu').isVisible(), 'study: header button opens the menu');
    await sp.click('#study-menu [data-study="yue"]'); await ready(sp);
    check(await sp.locator('#study-menu').isHidden(), 'study: picking a preset closes the menu');
    check(/Cantonese/.test(await sp.locator('.pick-card.is-current .pick-name').textContent()) && await sp.locator('.pick-card.is-current .pick-line').count() === 1, 'study: home highlights Cantonese with its one sample line');
    await sp.goto(base + 'index.php?view=phrase&id=family.say-again'); await ready(sp);
    check(await sp.locator('.lang-card').count() === 1 && await sp.locator('.lang-yue').count() >= 1 && await sp.locator('.lang-cmn').count() === 0, 'study: Cantonese only shows just the Cantonese card after reload');
    check(await sp.locator('.lang-yue [data-grammar]').count() === 1 && await sp.locator('.lang-yue .chat-main').count() === 1, 'study: the Cantonese card keeps Practice and Explain the grammar');
    await sp.locator('.lang-yue .glyph').first().click(); await sp.waitForSelector('.sheet');
    check(await sp.locator('.sheet .sheet-lang').count() === 1, 'study: character sheet shows only Cantonese');
    const cp = decodeURIComponent(await sp.locator('.sheet .chat-main').getAttribute('href'));
    check(cp.indexOf('Mandarin reading') < 0, 'study: Cantonese-only practice prompt does not bring in Mandarin');
    await sp.keyboard.press('Escape');
    // Mandarin only via the link parameter
    await sp.goto(base + 'index.php?view=scenario&id=family&study=cmn'); await ready(sp);
    check(await sp.locator('.row').first().locator('.row-zh').count() === 1 && await sp.locator('.row .lang-yue').count() === 0, 'study: ?study=cmn shows Mandarin-only rows');
    check(await sp.locator('.dialogue').first().locator('.dl-zh').count() === await sp.locator('.dialogue').first().locator('.dl-line').count() && await sp.locator('.dialogue [data-grammar="yue"], .dialogue [data-say="yue"]').count() === 0, 'study: conversations show only Mandarin lines, Play and Grammar');
    check((await sp.locator('.dl-en').allTextContents()).some((t) => t === 'Your Mandarin is really good!'), 'study: English that names the language says Mandarin only');
    await sp.goto(base + 'index.php?view=tones'); await ready(sp);
    check(await sp.locator('.tone-sec').count() === 1 && await sp.locator('#tn-cmn').count() === 1, 'study: tone guide shows only Mandarin');
    await sp.goto(base + 'index.php?view=quiz&id=travel'); await ready(sp);
    check(await sp.locator('.q-lang').first().textContent().then((t) => /Mandarin/.test(t)), 'study: quick check asks in Mandarin');
    check(await sp.evaluate(() => JSON.parse(localStorage.getItem('learn-languages-prefs-v1')).study.join(',')) === 'cmn', 'study: ?study= is remembered');
    // Custom mix: the last language cannot be unticked
    await sp.click('.study-btn');
    await sp.locator('[data-study-lang="cmn"]').uncheck({ force: true }).catch(() => {});
    check(await sp.locator('[data-study-lang="cmn"]').isChecked() && /at least one/.test(await sp.locator('.study-err').textContent()), 'study: the last language cannot be unticked');
    await sp.locator('[data-study-lang="yue"]').check(); await ready(sp);
    check((await sp.locator('.study-btn .lang-badge').allTextContents()).join('') === '粵普', 'study: ticking Cantonese brings back both');
    await sp.goto(base + 'index.php?view=phrase&id=family.say-again'); await ready(sp);
    check(await sp.locator('.lang-card').count() === 2, 'study: both languages show side by side again');
    if (shots) {
      await sp.goto(base + 'index.php?view=phrase&id=family.say-again&study=yue'); await ready(sp);
      await sp.screenshot({ path: path.join(shotDir, 'study-cantonese-only.png') });
      await sp.click('.study-btn'); await sp.waitForTimeout(150);
      await sp.screenshot({ path: path.join(shotDir, 'study-menu.png') });
    }
    await sc.close();
    const ph = await newPage({ viewport: { width: 375, height: 812 } });
    await ph.page.goto(base + 'index.php?view=phrase&id=family.say-again&study=yue,cmn'); await ready(ph.page);
    const over = await ph.page.evaluate(() => { const t = document.querySelector('.top-in'); return t.scrollWidth - t.clientWidth; });
    check(over <= 1, 'study: phone header fits without overflow (' + over + 'px)');
    // Given Cantonese only on a phone, Then a scenario row's line uses the row's full width.
    await ph.page.goto(base + 'index.php?view=scenario&id=hospital&study=yue'); await ready(ph.page);
    const rw = await ph.page.evaluate(() => { const r = document.querySelector('.row'), z = r.querySelector('.row-zh'); return z.getBoundingClientRect().width / r.clientWidth; });
    check(rw > 0.8, 'study: one-language phone rows use the full width (' + Math.round(rw * 100) + '%)');
    await ph.ctx.close();
    // Given Mandarin only, Then notes, scenario and topic blurbs never talk about Cantonese (and the reverse).
    const nt = await newPage();
    for (const [study, other] of [['cmn', /Cantonese|粵|廣東話/], ['yue', /Mandarin|普通话/]]) {
      let leaks = [];
      for (const id of ['family.say-again', 'family.still-learning', 'family.eat-more', 'travel.lost', 'service.have-nice-day']) {
        await nt.page.goto(base + 'index.php?view=phrase&id=' + id + '&study=' + study); await ready(nt.page);
        const t = await nt.page.locator('.note-card').innerText();
        if (other.test(t)) leaks.push(id);
      }
      for (const sid of ['travel', 'hospital', 'service']) {
        await nt.page.goto(base + 'index.php?view=scenario&id=' + sid + '&study=' + study); await ready(nt.page);
        const t = (await nt.page.locator('.lede').innerText()) + ' ' + (await nt.page.locator('.topic .muted').allInnerTexts()).join(' ');
        if (/Cantonese|Mandarin/.test(t.replace(study === 'cmn' ? /Mandarin/g : /Cantonese/g, ''))) leaks.push(sid);
      }
      check(!leaks.length, 'study: ' + study + ' only, notes and blurbs stay on that language (' + (leaks.join(', ') || 'none leak') + ')');
    }
    await nt.page.goto(base + 'index.php?view=phrase&id=family.eat-more&study=yue,cmn'); await ready(nt.page);
    check(await nt.page.locator('.note-card .note-tag').count() === 1 && await nt.page.locator('.note-card .lang-badge').count() === 2, 'study: both, the note card labels each language and the comparison');
    await nt.ctx.close();
    // Given a first visit with the welcome popover on, Then it waits for the study choice, and shows after it.
    const fv = await newPage(null, true);
    await fv.page.goto(base); await ready(fv.page); await fv.page.waitForTimeout(1200);
    const before = await fv.page.locator('.rt-backdrop').count();
    await fv.page.click('button.pick-card >> nth=1'); await fv.page.waitForTimeout(1200);
    const after = await fv.page.locator('.rt-backdrop').count();
    check(before === 0 && after === 0, 'study: no welcome popover on a first visit or right after the choice, since nothing is done (' + before + ' then ' + after + ')');
    check(/Mandarin/.test(await fv.page.locator('.pick-card.is-current .pick-name').textContent()) && await fv.page.locator('.tile').count() === 4, 'study: picking Mandarin on the panel highlights it and shows the scenarios');
    await fv.ctx.close();
    // Header on one line at tablet widths; home has no sideways scroll at 1024.
    const st = await newPage();
    await st.page.goto(base + 'index.php?view=settings&study=cmn'); await ready(st.page);
    check(await st.page.locator('.set-card.lang-yue').count() === 0 && await st.page.locator('.set-card.lang-cmn').count() === 1 && !/Cantonese/.test(await st.page.locator('#voice-status').innerText()), 'study: settings show only the studied language');
    await st.page.goto(base + 'index.php?view=quiz&study=cmn'); await ready(st.page);
    check(!/both languages/.test(await st.page.locator('.lede').innerText()), 'study: the quick check intro names only the studied language');
    await st.ctx.close();
    for (const w of [320, 600, 820, 1024]) {
      const tb = await newPage({ viewport: { width: w, height: 900 } });
      await tb.page.goto(base + 'index.php?study=yue,cmn'); await ready(tb.page);
      const [hh, sw] = await tb.page.evaluate(() => [document.querySelector('.top-in').getBoundingClientRect().height, document.documentElement.scrollWidth]);
      check(hh <= 70 && sw <= w, 'study: header on one line and no sideways scroll at ' + w + 'px (' + hh + 'px, ' + sw + 'px)');
      await tb.ctx.close();
    }
  }

  // ---- L1 round 3 and L4: titles, chips at 320, Mr Chen, Spanish in the UI (Given / When / Then)
  {
    const t1 = await newPage();
    await t1.page.goto(base + 'index.php?view=settings&study=yue'); await ready(t1.page);
    check(!/Mandarin|Spanish/.test(await t1.page.title()) && !/Zhuyin|Wade/.test(await t1.page.locator('.compare-card').innerText()), 'study: one language, the tab title and the systems intro name only it');
    await t1.page.goto(base + 'index.php?view=phrase&id=service.mr-chan&study=cmn'); await ready(t1.page);
    check(/Mr Chen/.test(await t1.page.locator('h1').innerText()), 'study: Mandarin only meets Mr Chen (陈 in pinyin)');
    await t1.ctx.close();
    const t2 = await newPage({ viewport: { width: 320, height: 700 } });
    for (const sid of ['family', 'travel', 'hospital', 'service']) {
      await t2.page.goto(base + 'index.php?view=scenario&id=' + sid + '&study=yue,cmn,es'); await ready(t2.page);
      const sw = await t2.page.evaluate(() => document.documentElement.scrollWidth);
      check(sw <= 320, 'layout: ' + sid + ' at 320px with three languages has no sideways scroll (' + sw + 'px)');
    }
    await t2.ctx.close();

    // Given Spanish only, When a phrase opens, Then the Spanish card has words with a stress mark, IPA and the four buttons.
    const es = await newPage();
    await es.page.goto(base + 'index.php?view=phrase&id=family.speak-slowly&study=es'); await ready(es.page);
    const card = es.page.locator('.lang-card.lang-es');
    check(await es.page.locator('.lang-card').count() === 1 && await card.count() === 1, 'spanish: Spanish only shows one Spanish card');
    check(await card.locator('.es-word').count() === 6 && await card.locator('.es-word b.stress').count() === 4, 'spanish: six words, each multi-syllable word marks its stressed syllable');
    check(/Po·DRÍ·a/.test(await card.locator('.lines').innerText()) && /poˈðɾi\.a/.test(await card.locator('.lines').innerText()), 'spanish: stress respelling and IPA rows');
    const btns = (await card.locator('.actions').innerText()).replace(/\s+/g, ' ');
    check(/Listen/.test(btns) && /Slow/.test(btns) && /Practice with ChatGPT/.test(btns) && /Explain the grammar/.test(btns), 'spanish: Listen, Slow, Practice and Explain the grammar');
    const gh = await card.locator('a.grammar-link').getAttribute('href');
    check(/chatgpt\.com\/\?m=/.test(gh) && /Spanish%20sentence/.test(gh) && !/Mandarin|Cantonese/.test(decodeURIComponent(gh)), 'spanish: the grammar link opens ChatGPT with a Spanish prompt that names no other language');
    await card.locator('.es-word').nth(5).click(); await es.page.waitForSelector('.word-sheet');
    check(/desˈpa\.sjo/.test(await es.page.locator('.word-sheet').innerText()) && /despaθjo|desˈpa\.θjo/.test(await es.page.locator('.word-sheet').innerText()), 'spanish: tapping a word opens its sheet with Latin American and Spain IPA');
    await es.page.keyboard.press('Escape');
    await es.page.click('[data-es-variety="spain"]'); await es.page.waitForTimeout(150);
    check(/ˈɣɾa\.θjas/.test(await (async () => { await es.page.goto(base + 'index.php?view=phrase&id=travel.thank-you-service'); await ready(es.page); return es.page.locator('.lang-card.lang-es .lines').innerText(); })()), 'spanish: choosing Spain switches the IPA to θ, and it is remembered');
    await es.page.goto(base + 'index.php?view=phrase&id=hospital.cantonese-or-mandarin'); await ready(es.page);
    check(/Do you speak Spanish or English\?/.test(await es.page.locator('h1').innerText()), 'spanish: Spanish alone gets the Spanish-or-English question in the hospital');
    check(await es.page.locator('.lang-card.lang-es .es-line > .es-p').count() === 0, 'spanish: punctuation sticks to its word (no floating ¿ or ?)');
    await es.page.goto(base + 'index.php?view=scenario&id=family'); await ready(es.page);
    const famText = await es.page.locator('main').innerText();
    check(!/Chinese|four-character/.test(famText), 'spanish: Spanish only, the family page does not talk about Chinese');
    check(!/Mid-Autumn|Medio Otoño|Lunar/.test(famText), 'spanish: Spanish only, family holidays are Spanish-speaking ones');
    await es.page.goto(base + 'index.php?view=scenario&id=travel'); await ready(es.page);
    const trText = await es.page.locator('main').innerText(), navText = await es.page.locator('.nav').innerText();
    check(!/MTR|Hong Kong/.test(trText), 'spanish: Spanish only, travel says metro, not MTR');
    check(!/dim sum|pu-erh|pu'er|dumpling/i.test(trText) && !/Dim sum/.test(navText) && /Lunch at a restaurant/.test(trText), 'spanish: Spanish only, travel has a restaurant lunch, not dim sum');
    await es.page.goto(base + 'index.php?view=quiz'); await ready(es.page);
    check(/stress and written accents/.test(await es.page.locator('.lede').innerText()) && /Pronunciation settings/.test(await (async () => { await es.page.goto(base + 'index.php?view=settings'); await ready(es.page); return es.page.title(); })()), 'spanish: quiz intro and settings title fit Spanish');
    await es.page.goto(base + 'index.php?view=phrase&id=travel.one-ticket'); await ready(es.page);
    check(/ʃenˈdʒen/.test(await es.page.locator('.lang-card.lang-es .lines').innerText()), 'spanish: Shenzhen keeps its own pronunciation');
    await es.page.goto(base + 'index.php?view=sounds&lang=es'); await ready(es.page);
    check(await es.page.locator('.sound-sec').count() === 8 && /Sounds/.test(await es.page.locator('.nav a[data-nav-sounds]').innerText()), 'spanish: the sounds guide has seven topics and a quick check, linked from the nav');
    await es.page.locator('#sound-quiz [data-sq-pick]').first().click();
    check((await es.page.locator('#sound-quiz .sq-fb').first().innerText()).length > 10, 'spanish: the sounds quick check answers with the rule');
    await es.page.goto(base + 'index.php?view=quiz&id=family'); await ready(es.page);
    const asks = [];
    for (let i = 0; i < 8; i++) { await es.page.waitForSelector('.q-opt'); asks.push(await es.page.locator('.q-ask').innerText()); await es.page.locator('.q-opt').first().click(); await es.page.click('.q-next'); }
    check(asks.every((a) => /mean|stressed|spelling/.test(a)) && new Set(asks).size >= 2, 'spanish: the quick check asks meaning, stress and accent questions');
    if (shots) {
      await es.page.goto(base + 'index.php?view=phrase&id=family.speak-slowly'); await ready(es.page);
      await es.page.screenshot({ path: path.join(shotDir, 'spanish-phrase.png') });
      await es.page.goto(base + 'index.php?view=sounds&lang=es'); await ready(es.page);
      await es.page.screenshot({ path: path.join(shotDir, 'spanish-sounds.png') });
    }
    await es.ctx.close();
    // Given all three languages, Then the phrase page shows three cards and the scenario rows three lines.
    const all3 = await newPage();
    await all3.page.goto(base + 'index.php?view=phrase&id=family.speak-slowly&study=yue,cmn,es'); await ready(all3.page);
    check(await all3.page.locator('.pair .lang-card').count() === 3, 'spanish: three languages, three cards');
    if (shots) await all3.page.screenshot({ path: path.join(shotDir, 'three-languages.png') });
    await all3.page.goto(base + 'index.php?view=scenario&id=travel'); await ready(all3.page);
    check(await all3.page.locator('.row').first().locator('.row-zh').count() === 3, 'spanish: three languages, three lines per row');
    await all3.page.goto(base + 'index.php?view=scenario&id=hospital'); await ready(all3.page);
    check(/In Spanish: Do you speak Spanish or English\?/.test(await all3.page.locator('main').innerText()), 'spanish: with Chinese too, a Spanish line that asks something else says so');
    const dg = decodeURIComponent(await all3.page.locator('[data-grammar="es"]').first().getAttribute('href'));
    check(!/Cantonese or Mandarin|I speak Cantonese/.test(dg), 'spanish: the Spanish conversation prompt uses the Spanish lines\' own English');
    await all3.ctx.close();
  }

  // ---- L6: progress per language family. Chinese keeps phrase:<id>; Spanish is phrase-es:<id>.
  {
    const g = await newPage();
    const comps = () => g.page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('learn-languages-retention-v1')).retention.completions));
    // Given Spanish only, When I mark a phrase practiced, Then only the Spanish unit is done.
    await g.page.goto(base + 'index.php?view=phrase&id=family.speak-slowly&study=es'); await ready(g.page);
    await g.page.waitForSelector('#rt-complete [data-rt-mark-complete]'); await g.page.click('#rt-complete [data-rt-mark-complete]'); await g.page.waitForTimeout(200);
    let c = await comps();
    check(c.includes('phrase-es:family.speak-slowly') && !c.includes('phrase:family.speak-slowly'), 'progress: Spanish only practices the Spanish unit');
    // Given Cantonese only, Then that phrase is still new for Chinese and the button says Mark practiced.
    await g.page.goto(base + 'index.php?view=phrase&id=family.speak-slowly&study=yue'); await ready(g.page);
    await g.page.waitForSelector('#rt-complete [data-rt-mark-complete]');
    check(/Mark practiced/.test(await g.page.locator('#rt-complete [data-rt-mark-complete]').textContent()), 'progress: Chinese progress is separate from Spanish');
    // Given Cantonese and Spanish, When I mark a new phrase, Then both units are done with one press.
    await g.page.goto(base + 'index.php?view=phrase&id=family.how-been&study=yue,es'); await ready(g.page);
    await g.page.waitForSelector('#rt-complete [data-rt-mark-complete]'); await g.page.click('#rt-complete [data-rt-mark-complete]'); await g.page.waitForTimeout(200);
    c = await comps();
    check(c.includes('phrase:family.how-been') && c.includes('phrase-es:family.how-been'), 'progress: studying both families, one press practices both');
    await g.page.goto(base + 'index.php?view=diary'); await ready(g.page); await g.page.waitForTimeout(200);
    const diaryHrefs = await g.page.locator('#rt-diary a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    check(diaryHrefs.some((h) => /family\.speak-slowly/.test(h || '')), 'progress: the diary links Spanish entries to their phrase');
    if (shots) await g.page.screenshot({ path: path.join(shotDir, 'diary-spanish.png') });
    await g.ctx.close();
  }

  // Other sizes and dark mode
  if (shots) {
    const ipad = await newPage({ viewport: { width: 820, height: 1180 } });
    await ipad.page.goto(base + 'index.php?view=phrase&id=travel.where-toilet'); await ready(ipad.page);
    await ipad.page.screenshot({ path: path.join(shotDir, 'phrase-ipad.png') });
    await ipad.ctx.close();
    const phone = await newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
    await phone.page.goto(base + 'index.php?view=phrase&id=hospital.get-interpreter'); await ready(phone.page);
    await phone.page.screenshot({ path: path.join(shotDir, 'phrase-phone.png') });
    await phone.page.locator('.lang-cmn .glyph').first().click();
    await phone.page.waitForSelector('.sheet');
    await phone.page.waitForTimeout(300);
    await phone.page.screenshot({ path: path.join(shotDir, 'character-sheet-phone.png') });
    await phone.ctx.close();
    const dark = await newPage({ colorScheme: 'dark' });
    await dark.page.goto(base); await ready(dark.page);
    await dark.page.screenshot({ path: path.join(shotDir, 'home-dark.png') });
    await dark.page.goto(base + 'index.php?view=phrase&id=service.how-can-help'); await ready(dark.page);
    await dark.page.screenshot({ path: path.join(shotDir, 'phrase-dark.png') });
    await dark.ctx.close();
  }

  check(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
}

run().then(() => {
  server.kill();
  if (/Fatal|Warning|Notice|Deprecated/.test(serverLog)) failures.push('PHP server log has warnings: ' + serverLog.split('\n').filter((l) => /Fatal|Warning|Notice|Deprecated/.test(l)).slice(0, 3).join(' | '));
  if (failures.length) { console.error(`\nFAIL on PHP ${version}:\n - ` + failures.join('\n - ')); process.exit(1); }
  console.log(`\nPASS smoke on PHP ${version}`);
}).catch((e) => { server.kill(); console.error(e); process.exit(1); });
