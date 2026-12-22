import { expect } from "@playwright/test";
import { expectNoHorizontalOverflow, openApp, test } from "./helpers";

const widths = [320, 390, 768, 1024, 1280, 1440];

for (const width of widths) {
  test(`layout holds at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openApp(page, "/assets");

    await expectNoHorizontalOverflow(page);

    const hamburger = page.getByRole("button", { name: "Open navigation" });
    const toolNav = page.locator('nav[aria-label="Studio tools"]');

    if (width < 1024) {
      await expect(hamburger).toBeVisible();
      await expect(toolNav).toBeHidden();
    } else {
      await expect(hamburger).toBeHidden();
      await expect(toolNav).toBeVisible();
    }
  });
}

test("every page fits the viewport on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });

  for (const path of ["/", "/assets", "/explore", "/pricing", "/settings/billing"]) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await expectNoHorizontalOverflow(page);
  }
});

test("every page fits the viewport on a tablet", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });

  for (const path of ["/", "/assets", "/explore", "/pricing", "/settings/billing"]) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await expectNoHorizontalOverflow(page);
  }
});

test("the drawer leaves the page visible and anchors secondary links at the bottom", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await openApp(page, "/assets");

  await page.getByRole("button", { name: "Open navigation" }).click();
  const drawer = page.getByRole("dialog");
  const box = await drawer.boundingBox();

  expect(box!.width / 360).toBeGreaterThan(0.7);
  expect(box!.width / 360).toBeLessThan(0.95);
  for (const name of ["Pricing", "Help", "Log in"]) {
    const link = drawer.getByRole("link", { name, exact: true });
    await expect(link).toBeInViewport({ ratio: 1 });
    expect((await link.boundingBox())!.y).toBeGreaterThan(box!.height - 200);
  }
});

test("Studio tabs match the viewport before hydration", async ({ page }) => {
  const scripts = Promise.withResolvers<void>();
  await page.route("**/_next/static/**/*.js*", async (route) => {
    await scripts.promise;
    await route.continue();
  });
  const current = page.getByRole("tablist", { name: "Preview" }).getByRole("tab", { selected: true });
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/create/video", { waitUntil: "commit" });
    await expect(current).toHaveAccessibleName("Create");
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(current).toHaveAccessibleName("How it works");
    await page.setViewportSize({ width: 1023, height: 768 });
    await expect(current).toHaveAccessibleName("Create");
  } finally {
    scripts.resolve();
  }
  await page.waitForFunction(() => document.documentElement.dataset.hydrated === "true");
  await expect(current).toHaveAccessibleName("Create");
});

test.describe("phone controls", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("empty Assets offers three source buttons without zero counts", async ({ page }) => {
    await openApp(page, "/assets");
    const sources = page.getByRole("group", { name: "Filter by source" });
    await expect(sources.getByRole("button")).toHaveText(["All", "Generated", "Uploaded"]);
    await sources.getByRole("button", { name: "Uploaded" }).tap();
    await expect(sources.getByRole("button", { pressed: true })).toHaveText("Uploaded");
  });

  test("a tap opens a bottom sheet and an outside tap returns focus", async ({ page }) => {
    await openApp(page, "/explore");
    // Radix hides the underlying page from assistive tech while the sheet is open.
    const trigger = page.getByRole("button", { name: "Notifications", includeHidden: true });
    const restingColor = await trigger.evaluate((element) => getComputedStyle(element).backgroundColor);
    await trigger.tap();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect
      .poll(async () => {
        const box = await menu.boundingBox();
        return box && Math.round(box.y + box.height);
      })
      .toBe(844);
    await expect(menu).toHaveCSS("width", "390px");
    await expect(trigger).toHaveCSS("background-color", restingColor);
    await page.touchscreen.tap(30, 160);
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("switches between creation and history without losing the prompt", async ({ page }) => {
    await openApp(page, "/create/video");
    const prompt = page.getByRole("textbox", { name: "Prompt" });
    await prompt.fill("A lighthouse");
    await page.getByRole("tab", { name: "My generations" }).tap();
    await expect(prompt).toBeHidden();
    await page.getByRole("tab", { name: "Create" }).tap();
    await expect(prompt).toHaveValue("A lighthouse");
  });
});

test("tablet model choices fit on screen at both ends of the stacked layout", async ({ page }) => {
  for (const width of [768, 1023]) {
    await page.setViewportSize({ width, height: 1024 });
    await openApp(page, "/create/video");
    await page.locator("main aside [aria-haspopup=dialog]").first().click();
    const picker = page.getByRole("dialog", { name: "Choose a model" });
    await expect(picker).toBeInViewport({ ratio: 1 });
    await expect(picker.getByPlaceholder("Search models")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(picker).toBeHidden();
  }
});

test("initial laptop prompt clears the pinned action before consent", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/create/video", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("region", { name: "Cookie consent" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Prompt" })).toBeInViewport({ ratio: 1 });
});

test("the icon-only composer action clears cookie consent in landscape and on laptops", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const consent = page.getByRole("button", { name: "Essential only" });
  await expect(consent).toBeVisible();
  const submit = page.getByRole("button", { name: "Continue to Studio" });
  for (const [width, height] of [
    [844, 390],
    [568, 320],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(submit).toHaveText("");
    await expect(submit).toBeInViewport({ ratio: 1 });
    // Check the initial position; even a trial click can scroll the hero.
    await expect
      .poll(() =>
        submit.evaluate((button) => {
          const { x, y, width, height } = button.getBoundingClientRect();
          return button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
        }),
      )
      .toBe(true);
  }
  await consent.click();
  await expect(consent).toBeHidden();
  await expect
    .poll(() =>
      submit.evaluate((button) =>
        Math.round(window.innerHeight - window.scrollY - button.closest("form")!.getBoundingClientRect().bottom),
      ),
    )
    .toBe(20);
  expect(errors.filter((error) => /hydrat/i.test(error))).toEqual([]);
});
