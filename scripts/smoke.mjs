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

  async function newPage(opts) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 860 } }, opts || {}));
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
