import { expect } from "@playwright/test";
import { openApp, test } from "./helpers";

test.describe("explore", () => {
  test("filters the feed", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await openApp(page, "/explore");

    await expect(page.getByRole("searchbox")).toHaveCount(0);
    const images = page.getByRole("tab", { name: /^Image/ });
    await images.click();
    await expect(images).toHaveAttribute("aria-selected", "true");
  });

  test("sorts by most liked", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await openApp(page, "/explore");

    const first = page.getByRole("article").first();
    const before = await first.textContent();

    await page.getByRole("button", { name: /Trending/ }).click();
    await page.getByRole("menuitem", { name: "Most liked" }).click();

    await expect(page.getByRole("article").first()).not.toHaveText(before ?? "");
  });
});
