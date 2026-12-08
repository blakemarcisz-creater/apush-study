import { expect, test } from '@playwright/test';

// Stub YouTube so the "opens YouTube" checks don't depend on the network.
test.beforeEach(async ({ context }) => {
  await context.route(/https:\/\/(www\.)?youtube\.com\/.*/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<title>YouTube stub</title>' }),
  );
});

test('5-question diagnostic produces a study plan with Heimler links', async ({ page, context }) => {
  await page.goto('/#/diagnostic?n=5');
  await page.getByTestId('start-diagnostic').click();

  for (let i = 1; i <= 5; i++) {
    await expect(page.getByText(`Question ${i} of 5`)).toBeVisible();
    await page.getByRole('radio', { name: /I don.t know/ }).click();
  }
  await page.getByTestId('finish').click();

  await expect(page.getByTestId('score-percent')).toHaveText('0%');
  await expect(page.getByRole('heading', { name: 'Your study plan' })).toBeVisible();
  await expect(page.getByTestId('plan-item').first()).toBeVisible();

  const links = page.getByTestId('heimler-link');
  expect(await links.count()).toBeGreaterThan(0);
  for (const link of await links.all()) {
    expect(await link.getAttribute('href')).toMatch(/^https:\/\/(www\.)?youtube\.com\//);
    expect(await link.getAttribute('target')).toBe('_blank');
  }

  const [popup] = await Promise.all([context.waitForEvent('page'), links.first().click()]);
  await popup.waitForLoadState();
  expect(popup.url()).toMatch(/^https:\/\/(www\.)?youtube\.com\//);

  await expect(page.getByTestId('retry-missed')).toContainText('(5)');
});

test('flashcards flip, show a Heimler button, and advance', async ({ page, context }) => {
  await page.goto('/#/flashcards');
  const card = page.getByTestId('flashcard');
  await expect(card).toBeVisible();
  await expect(page.getByText(/^Card 1 of/)).toBeVisible();

  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  const link = page.getByTestId('flashcard-back').getByTestId('heimler-link');
  await expect(link).toBeVisible();
  expect(await link.getAttribute('href')).toMatch(/^https:\/\/www\.youtube\.com\/results\?search_query=heimler%27s\+history\+/);

  const [popup] = await Promise.all([context.waitForEvent('page'), link.click()]);
  await popup.waitForLoadState();
  expect(popup.url()).toContain('youtube.com');

  await page.getByTestId('know').click();
  await expect(page.getByText(/^Card 2 of/)).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('flashcard')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByText(/^Card 3 of/)).toBeVisible();
});

test('home dashboard shows mastery and main buttons', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'APUSH Final Review' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mastery by unit' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Diagnostic test/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Flashcards/ }).first()).toBeVisible();
});

test('tapping the bottom tabs always shows the page (no blank screen)', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Bottom' });
  for (const [tab, heading] of [
    ['Diagnostic', 'Diagnostic test'],
    ['Flashcards', 'Flashcards'],
    ['Home', 'APUSH Final Review'],
    ['Diagnostic', 'Diagnostic test'],
  ] as const) {
    await nav.getByRole('link', { name: tab }).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  }
});
