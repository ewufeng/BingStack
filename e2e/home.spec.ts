import { expect, test } from '@playwright/test';

test('home page introduces BingStack and links to the course directory', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/BingStack/);
  await expect(page.getByRole('heading', { level: 1, name: /Campus life, in the same place\./ })).toBeVisible();

  await page.getByRole('main').getByRole('link', { name: /Explore courses/ }).click();
  await expect(page).toHaveURL(/\/courses$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
