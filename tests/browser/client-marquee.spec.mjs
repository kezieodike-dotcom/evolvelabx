import { test, expect } from '@playwright/test';

test('client logos form an edge-to-edge loop that can be paused and read with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  await page.goto('/');
  const section = page.getByRole('region', { name: 'Companies we have worked for' });
  const track = section.locator('.client-marquee-track');
  const viewport = section.locator('.client-marquee');
  const box = await viewport.boundingBox();
  expect([box.x, box.width]).toEqual([0, 430]);
  await expect(section.getByRole('list')).toHaveCount(1);
  await expect(section.getByRole('listitem')).toHaveCount(4);
  await expect(track).toHaveCSS('animation-iteration-count', 'infinite');
  const [first, repeat] = await track.locator('ul').evaluateAll(lists => lists.map(list => {
    const items = [...list.children].map(item => item.getBoundingClientRect());
    return { width: list.offsetWidth, tops: items.map(box => box.top) };
  }));
  expect(first.width).toBe(repeat.width);
  expect(first.width).toBeGreaterThanOrEqual(430);
  expect(new Set(first.tops).size).toBe(1);

  const pause = section.getByRole('button', { name: 'Pause logo animation' });
  await pause.click();
  await expect(track).toHaveCSS('animation-play-state', 'paused');
  await section.getByRole('button', { name: 'Play logo animation' }).click();
  await expect(track).toHaveCSS('animation-play-state', 'running');

  await page.keyboard.press('Tab');
  const edutu = section.getByRole('link', { name: 'Edutu' });
  await expect(edutu).toBeFocused();
  await expect(edutu).toBeInViewport();
  await expect(track).toHaveCSS('animation-name', 'none');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(pause).toBeHidden();
  await expect(track).toHaveCSS('animation-name', 'none');
  await expect(viewport).toHaveCSS('overflow-x', 'auto');
});
