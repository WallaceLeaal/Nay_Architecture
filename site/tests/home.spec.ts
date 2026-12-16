import { expect, test } from "@playwright/test";

test("apresentação e contato funcionam no tamanho da tela", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1")).toContainText("Do terreno nasce");
  await expect(page.locator('a[href="https://www.instagram.com/arquitetanayaraleal/"]').first()).toBeVisible();
  const width = await page.locator(".hero-image img").evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    return img.naturalWidth;
  });
  expect(width).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});
