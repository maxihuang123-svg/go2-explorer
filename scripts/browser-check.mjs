import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const origin = 'https://guide.test/go2-explorer/';
const out = new URL('../artifacts/test-results/', import.meta.url);
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_TEST_BINARY,
  headless: true,
  args: ['--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const errors = [],
  failed = [],
  checks = [];
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
const root = path.resolve('dist');
await context.route('**/*', (route) => {
  const url = route.request().url();
  if (!url.startsWith(origin)) return route.abort();
  const file = path.resolve(root, url.slice(origin.length) || 'index.html');
  if (!file.startsWith(root + path.sep)) return route.abort();
  return route.fulfill({ path: file });
});
const page = await context.newPage();
page.on('pageerror', (error) => errors.push(error.message));
page.on('requestfailed', (r) => failed.push(r.url()));
async function check(name, fn) {
  await fn();
  checks.push(name);
  console.log('PASS', name);
}
page.setDefaultTimeout(45000);
await page.goto(origin);
await page.locator('#robot-canvas[data-ready=true]').waitFor({ timeout: 45000 });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: fileURLToPath(new URL('initial.png', out)), fullPage: false });
await check('All eleven parts update the readable explanation', async () => {
  const ids = await page
    .locator('.parts-grid [data-part]')
    .evaluateAll((items) => items.map((x) => x.dataset.part));
  assert.equal(ids.length, 11);
  for (const id of ids) {
    await page.locator(`.parts-grid [data-part="${id}"]`).click();
    assert.equal(await page.locator('#part-detail h2').count(), 1);
    assert.equal(await page.locator(`.parts-grid [data-part="${id}"]`).getAttribute('aria-pressed'), 'true');
  }
  await page.locator('.parts-grid [data-part=lidar]').click();
});
await check('Camera presets, zoom, coverage and exploded controls operate', async () => {
  for (const name of ['side', 'front', 'top', 'perspective']) {
    await page.locator(`[data-view=${name}]`).click();
    assert(await page.locator(`[data-view=${name}]`).evaluate((e) => e.classList.contains('active')));
  }
  await page.locator('#zoom-in').click();
  await page.locator('#zoom-out').click();
  await page.locator('#reset-view').click();
  await page.locator('#coverage-toggle').click();
  assert.equal(await page.locator('#coverage-toggle').getAttribute('aria-pressed'), 'true');
  assert(await page.locator('#model-note').isVisible());
  await page.locator('#coverage-toggle').click();
  await page.locator('#explode-toggle').click();
  assert.equal(await page.locator('#explode-toggle').getAttribute('aria-pressed'), 'true');
  await page.locator('#explode-toggle').click();
});
await check('Dragging the model changes the rendered 3D view', async () => {
  const canvas = page.locator('#robot-canvas canvas');
  const box = await canvas.boundingBox();
  const before = await canvas.screenshot();
  await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.72);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.68, box.y + box.height * 0.65, { steps: 4 });
  await page.mouse.up();
  const after = await canvas.screenshot();
  assert.notDeepEqual(before, after);
  await page.locator('#reset-view').click();
});
await page.evaluate(() => scrollTo(0, 0));
await page.screenshot({ path: fileURLToPath(new URL('desktop.png', out)), fullPage: true });
await check('Sensor route survives navigation and part selection', async () => {
  await page.locator('[data-nav=sensors]').click();
  await page.locator('.sensor-selector [data-part=camera]').click();
  assert.equal(await page.locator('#part-detail h2').innerText(), 'Front camera');
  assert.equal(await page.locator('#coverage-toggle').getAttribute('aria-pressed'), 'true');
});
await check('Motion illustrations play and stop without a robot connection', async () => {
  await page.locator('[data-nav=capabilities]').click();
  await page.locator('[data-motion=walk]').click();
  assert(await page.locator('#motion-note').isVisible());
  await page.locator('#stop-motion').click();
  assert(!(await page.locator('#motion-note').isVisible()));
  await page.locator('[data-capability=stand]').click();
  await page.locator('[data-motion=crouch]').click();
  assert(await page.locator('#motion-note').isVisible());
  await page.locator('#stop-motion').click();
  for (const id of ['avoid', 'mapping', 'vision', 'carry', 'advanced', 'voice'])
    await page.locator(`[data-capability=${id}]`).click();
});
await check('Software layers expose explanations', async () => {
  await page.locator('[data-nav=software]').click();
  for (const id of ['bridge', 'controller', 'hardware', 'application'])
    await page.locator(`[data-layer=${id}]`).click();
  assert.equal(await page.locator('.software-detail h2').innerText(), 'Your application');
});
await check('Every OpenClaw request scenario exposes requirements', async () => {
  await page.locator('[data-nav=openclaw]').click();
  for (const id of ['vision', 'move', 'navigate', 'status'])
    await page.locator(`[data-scenario=${id}]`).click();
  assert.equal(await page.locator('#scenario-detail code').innerText(), 'robot_status()');
  await page.screenshot({ path: fileURLToPath(new URL('openclaw-desktop.png', out)), fullPage: true });
});
await check('Hardware notes and learning progress persist locally', async () => {
  await page.locator('[data-nav=reference]').click();
  await page.locator('#config-lidar').selectOption('l1');
  await page.locator('[data-task=hardware]').check();
  await page.reload();
  assert.equal(await page.locator('#config-lidar').inputValue(), 'l1');
  assert(await page.locator('[data-task=hardware]').isChecked());
  await page.locator('#config-lidar').selectOption('unknown');
  await page.locator('[data-task=hardware]').uncheck();
});
await check('Desktop and mobile pages reflow without horizontal overflow', async () => {
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['explore', 'sensors', 'capabilities', 'software', 'openclaw', 'reference']) {
      await page.locator(`[data-nav=${route}]`).click();
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `${route} overflows at ${width}`,
      );
    }
  }
});
await page.setViewportSize({ width: 390, height: 844 });
await page.locator('[data-nav=explore]').click();
await page.locator('.parts-grid [data-part=lidar]').click();
await page.evaluate(() => scrollTo(0, 0));
await page.screenshot({ path: fileURLToPath(new URL('mobile.png', out)), fullPage: true });
await page.locator('[data-nav=openclaw]').click();
await page.screenshot({ path: fileURLToPath(new URL('openclaw-mobile.png', out)), fullPage: true });
await check('Primary navigation and part list work with keyboard focus', async () => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator('[data-nav=explore]').focus();
  await page.keyboard.press('Enter');
  await page.locator('.parts-grid [data-part=imu]').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#part-detail h2').innerText(), 'Body IMU');
  assert(
    await page
      .locator('.parts-grid [data-part=imu]')
      .evaluate((e) => getComputedStyle(e).outlineStyle === 'solid'),
  );
});
await check('The production guide works offline', async () => {
  await page.reload();
  await page.locator('#robot-canvas[data-ready=true]').waitFor({ timeout: 45000 });
  assert(await page.locator('#page-title').isVisible());
});
await check('Portable file opens without a server', async () => {
  const portable = await browser.newPage();
  portable.on('pageerror', (err) => errors.push(err.message));
  portable.on('request', (req) => {
    if (/^https?:/.test(req.url())) failed.push(req.url());
  });
  await portable.goto(new URL('../artifacts/offline/index.html', import.meta.url).href);
  await portable.locator('#robot-canvas[data-ready=true]').waitFor({ timeout: 45000 });
  await portable.close();
});
assert.deepEqual(errors, [], 'Browser JavaScript errors');
assert.deepEqual(failed, [], 'Failed local requests');
await fs.writeFile(
  new URL('checks.json', out),
  JSON.stringify(
    { checkedAt: new Date().toISOString(), browser: 'Headless Chromium', checks, errors, failed },
    null,
    2,
  ),
);
console.log(JSON.stringify({ passed: checks.length, checks, errors, failed }, null, 2));
await browser.close();
