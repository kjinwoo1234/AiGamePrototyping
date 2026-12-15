import { test, expect } from '@playwright/test';

// 창 없이(headless) 돈다. 마우스 잠금은 요청하지 않고 window.__test로 시점을 돌린다.
function collectErrors(page) {
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

test('페이지가 오류 없이 뜬다', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await expect(page.locator('canvas').first()).toBeVisible();
  await expect(page.getByRole('button', { name: '시작', exact: true })).toBeVisible();
  await page.waitForTimeout(1000);
  expect(errors).toEqual([]);
});

test('시작하고 움직이고 쏘면 게임이 돌아간다', async ({ page }) => {
  test.setTimeout(90000);
  const errors = collectErrors(page);
  await page.goto('/');
  await page.getByRole('button', { name: '시작', exact: true }).click();
  await page.waitForFunction(() => window.__test?.state().state === 'playing');
  const before = await page.evaluate(() => window.__test.state());

  // 앞으로 걷기
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1500);
  await page.keyboard.up('KeyW');
  // 시점 돌리고 쏘기
  await page.evaluate(() => window.__test.look(-120, 0));
  for (let i = 0; i < 4; i++) {
    await page.mouse.click(640, 360);
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(1000);

  const after = await page.evaluate(() => window.__test.state());
  expect(after.position.z).toBeLessThan(before.position.z); // 앞(-Z)으로 움직였다
  expect(after.yaw).not.toBe(before.yaw); // 시점이 돌았다
  expect(['playing', 'won', 'lost']).toContain(after.state);
  await page.screenshot({ path: 'test-results/play.png' });
  expect(errors).toEqual([]);
});

test('연출 끄기를 켜도 오류 없이 돈다', async ({ page }) => {
  test.setTimeout(60000);
  const errors = collectErrors(page);
  await page.goto('/');
  await page.getByRole('checkbox', { name: '연출 끄기' }).check();
  expect(await page.evaluate(async () => (await import('/src/config.js')).CONFIG.debug.effectsOff)).toBe(true);
  await page.getByRole('button', { name: '시작', exact: true }).click();
  await page.waitForFunction(() => window.__test?.state().state === 'playing');
  await page.evaluate(() => window.__test.aimAt(0));
  for (let i = 0; i < 3; i++) {
    await page.mouse.click(640, 360);
    await page.waitForTimeout(300);
  }
  expect(errors).toEqual([]);
});
