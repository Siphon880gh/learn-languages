// Headless browser smoke test. Starts `php -S` (PHP_BIN or `php`), walks the main views, checks for console errors,
// opens the character sheet, saves a ChatGPT thread, and with --shots writes screenshots to docs/screenshots/.
// Usage: node scripts/smoke.mjs [--shots]     PHP_BIN=/Applications/MAMP/bin/php/php7.4.33/bin/php node scripts/smoke.mjs
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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
      if (!localStorage.getItem('learn-chinese-retention-v1')) localStorage.setItem('learn-chinese-retention-v1', JSON.stringify({ version: 1, retention: { popover: { onLoad: false, lastShownOn: null } } }));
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

  // Home
  await page.goto(base); await ready(page);
  check(await page.locator('.tile').count() === 4, 'home shows 4 scenario tiles');
  check(await page.locator('.hero-card .hc-lang').count() === 2, 'home sample shows Cantonese and Mandarin side by side');
  if (shots) await page.screenshot({ path: path.join(shotDir, 'home-desktop.png'), fullPage: true });

  // Scenario
  await page.goto(base + 'index.php?view=scenario&id=hospital'); await ready(page);
  check(await page.locator('.notice').count() === 1, 'hospital shows the basic-care notice');
  const firstRow = await page.locator('.row .row-en').first().textContent();
  check(/interpreter/i.test(firstRow), 'hospital teaches the interpreter phrase first');
  check(await page.locator('.row').count() >= 40, 'hospital lists 40+ phrases');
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
  check(await page.locator('.lang-yue .chat-main').getAttribute('href').then((h) => h.startsWith('https://chatgpt.com/?prompt=')), 'phrase ChatGPT link uses ?prompt=');
  if (shots) await page.screenshot({ path: path.join(shotDir, 'phrase-desktop.png'), fullPage: true });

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
  await page.waitForFunction(() => { const a = document.querySelector('.sheet .sheet-lang.primary .chat-main'); return a && a.getAttribute('href').indexOf('?prompt=') > 0; });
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
    const rv = await pg.evaluate(() => { const d = JSON.parse(localStorage.getItem('learn-chinese-retention-v1')); return Object.keys(d.retention.review || {}).length; });
    const res = await pg.locator('[data-quiz-result]').getAttribute('data-quiz-result');
    check(rv > 0 || res === 'pass', 'missed questions are scheduled for review');
    // make one question due today and review it
    await pg.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('learn-chinese-retention-v1'));
      const now = new Date(); const day = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
      d.retention.review = { 'tone:family.speak-slowly:yue:4': { unitId: 'phrase:family.speak-slowly', title: 'x', href: null, dueOn: day, step: 0, wrongAt: now.toISOString() } };
      localStorage.setItem('learn-chinese-retention-v1', JSON.stringify(d));
    });
    await pg.goto(base + 'index.php?view=review'); await ready(pg);
    await pg.waitForSelector('.q-opt');
    check((await pg.locator('.q-glyph').textContent()).trim() === '講', 'review asks the due tone question');
    await pg.locator('.q-opt[data-answer="2"]').click();
    await pg.click('.q-next');
    await pg.waitForSelector('.q-result');
    const step = await pg.evaluate(() => JSON.parse(localStorage.getItem('learn-chinese-retention-v1')).retention.review['tone:family.speak-slowly:yue:4']);
    check(step && step.step === 1, 'a right answer moves the review to the next gap (3 days)');
    await m4.ctx.close();
  }

  // ---- Retention (M2)
  {
    const fresh = await newPage(null, true);
    const pg = fresh.page;
    await pg.goto(base); await ready(pg);
    await pg.waitForSelector('.rt-pop[role=dialog]', { timeout: 5000 });
    check(true, 'welcome popover shows on the first load of the day');
    if (shots) { await pg.waitForTimeout(350); await pg.screenshot({ path: path.join(shotDir, 'welcome-popover.png') }); }
    await pg.keyboard.press('Escape');
    check(await pg.locator('.rt-pop').count() === 0, 'Esc closes the welcome popover');
    await pg.reload(); await ready(pg); await pg.waitForTimeout(800);
    check(await pg.locator('.rt-pop').count() === 0, 'popover does not show again the same day');
    check(await pg.locator('[data-rt-progress-btn]').count() === 1 && await pg.locator('[data-rt-diary-btn]').count() === 1 && await pg.locator('[data-rt-badges-btn]').count() === 1, 'corner buttons: streak, diary, badges');
    check(await pg.locator('#rt-home').count() === 1 && (await pg.locator('#rt-home').textContent()).length > 20, 'home shows the retention panel');
    const paceText = (await pg.locator('#rt-home').textContent()) || '';
    check(/phrase/.test(paceText), 'pace is counted in phrases');

    await pg.goto(base + 'index.php?view=phrase&id=family.speak-slowly'); await ready(pg);
    await pg.waitForSelector('#rt-complete [data-rt-mark-complete]');
    check(await pg.locator('#rt-complete [data-rt-mark-complete]').textContent().then((t) => /Mark practiced/.test(t)), 'phrase page has Mark practiced');
    await pg.mouse.wheel(0, 3000); await pg.waitForTimeout(300);
    check(await pg.locator('#rt-complete[data-rt-state="open"]').count() === 1, 'scrolling does not mark the phrase practiced');
    await pg.click('#rt-complete [data-rt-mark-complete]');
    await pg.waitForSelector('#rt-complete[data-rt-state="done"]');
    check(true, 'Mark practiced completes the phrase');
    await pg.waitForFunction(() => { try { return JSON.parse(localStorage.getItem('weng-learning-hub-v1:learn-chinese')).units.done >= 1; } catch (e) { return false; } }, null, { timeout: 5000 }).catch(() => {});
    const hub = await pg.evaluate(() => JSON.parse(localStorage.getItem('weng-learning-hub-v1:learn-chinese') || 'null'));
    check(hub && hub.units && hub.units.total === 211 && hub.units.done >= 1, 'dashboard snapshot counts every phrase (' + (hub && hub.units ? hub.units.done + '/' + hub.units.total : 'none') + ')');
    await pg.reload(); await ready(pg);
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

    await pg.goto(base); await ready(pg);
    const cta = await pg.locator('.hero-actions .btn.primary').getAttribute('href');
    check(/family\.say-again|id=family\./.test(cta) && !/speak-slowly/.test(cta), 'Continue moves on to the next unpracticed phrase');
    await pg.click('[data-rt-progress-btn]');
    await pg.waitForSelector('#rt-sheet', { timeout: 3000 }).catch(() => {});
    await pg.waitForTimeout(400);
    check(await pg.locator('#rt-sheet').count() === 1, 'streak button opens the progress panel');
    if (shots) await pg.screenshot({ path: path.join(shotDir, 'progress-panel.png') });
    await fresh.ctx.close();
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
