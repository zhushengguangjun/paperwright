import { test, expect } from '@playwright/test';

const APP_URL = '/?storage=fallback';

test('create project → see gantt → click topic → see step detail', async ({ page }) => {
  await page.goto(APP_URL);

  await page.getByRole('button', { name: '＋ 新建论文项目' }).click();

  await page.locator('input[placeholder="论文标题"]').fill('Smoke Paper');

  await page.getByRole('button', { name: '创建并打开' }).click();

  await expect(page.locator('h1')).toContainText('Smoke Paper');

  await expect(page.getByText('选题').first()).toBeVisible();

  await page.locator('[role="button"]').filter({ hasText: 'AI' }).first().click();

  await expect(page.getByText('区 2 · 内容整理').first()).toBeVisible();
  await expect(page.getByText('区 3 · 我的笔记').first()).toBeVisible();
});
