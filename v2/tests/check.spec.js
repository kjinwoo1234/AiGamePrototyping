import { test, expect } from '@playwright/test';

// 실행 확인: 오류 없이 뜨고, 시작 후 키 입력으로 게임이 돌아가는지 본다.
test('게임이 오류 없이 뜨고 돌아간다', async ({ page }) => {
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto('/');
  await page.getByRole('button', { name: '시작', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.game.session.state)).toBe('playing');

  const start = await page.evaluate(() => window.game.session.player.position);
  await page.keyboard.down('KeyD');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1500);
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(1000);
  await page.keyboard.up('KeyA');
  await page.screenshot({ path: 'test-results/play.png' });

  const after = await page.evaluate(() => {
    const s = window.game.session;
    return { pos: s.player.position, timeLeft: s.timeLeft, enemies: s.enemies.length };
  });
  expect(Math.hypot(after.pos.x - start.x, after.pos.z - start.z)).toBeGreaterThan(1); // 플레이어가 움직였다
  expect(after.enemies).toBeGreaterThan(0); // 적이 생겼다

  // 충돌체 표시와 결과 화면도 한 번 그려 본다
  await page.evaluate(async () => {
    const { debugFlags } = await import('/src/game/debugFlags.js');
    debugFlags.showColliders = true;
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/colliders.png' });
  await page.evaluate(() => window.game.session.end('won'));
  await expect(page.getByRole('button', { name: '다시 시작', exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/result.png' });

  expect(errors).toEqual([]);
});
