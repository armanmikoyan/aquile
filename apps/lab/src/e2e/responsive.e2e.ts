import { expect, type Page } from "@playwright/test";
import { expectNoHorizontalOverflow, openApp, test } from "./helpers";

const widths = [320, 390, 768, 1024, 1280, 1440];

// Playwright's touchscreen API only provides tap. Use real Chromium touch
// events so native scrolling and synthesized clicks participate in the test.
async function startDrag(page: Page, x: number, y: number) {
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  return {
    move: (dy: number) =>
      session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + dy }] }),
    end: async (cancel = false) => {
      await session.send("Input.dispatchTouchEvent", { type: cancel ? "touchCancel" : "touchEnd", touchPoints: [] });
      await session.detach();
    },
  };
}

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
      const brand = page.getByRole("link", { name: "Aquile.ai home" });
      const logo = (await brand.boundingBox())!;
      const menu = (await hamburger.boundingBox())!;
      const start = page.getByRole("link", { name: "Get started" });
      await expect(start).toHaveAttribute("href", "/login?next=%2Fcreate%2Fvideo");
      const startBox = (await start.boundingBox())!;
      expect(logo.x - (menu.x + menu.width)).toBeCloseTo(startBox.x - (logo.x + logo.width), 0);
      expect(startBox.x).toBeGreaterThan(logo.x + logo.width);
      await expect(page.getByRole("button", { name: "Notifications" })).toBeHidden();
    } else {
      await expect(hamburger).toBeHidden();
      await expect(toolNav).toBeVisible();
      await expect(page.getByRole("button", { name: "Notifications" })).toBeVisible();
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
    expect((await link.boundingBox())!.y).toBeGreaterThan(box!.height - 250);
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

  test("sign-in fits short phones without cookie consent", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("region", { name: "Cookie consent" })).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await expectNoHorizontalOverflow(page);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
      const privacy = page.getByRole("link", { name: "Privacy Policy", exact: true });
      await expect(privacy).toBeInViewport({ ratio: 1 });
    }
  });

  test("empty Assets offers three source buttons without zero counts", async ({ page }) => {
    await openApp(page, "/assets");
    const sources = page.getByRole("group", { name: "Filter by source" });
    await expect(sources.getByRole("button")).toHaveText(["All", "Generated", "Uploaded"]);
    await sources.getByRole("button", { name: "Uploaded" }).tap();
    await expect(sources.getByRole("button", { pressed: true })).toHaveText("Uploaded");
  });

  test("sidebar notifications open a bottom sheet and an outside tap returns focus", async ({ page }) => {
    await openApp(page, "/explore");
    await page.getByRole("button", { name: "Open navigation" }).tap();
    // Radix hides the underlying page from assistive tech while the sheet is open.
    const trigger = page.locator('[role="dialog"]').getByRole("button", { name: "Notifications", includeHidden: true });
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

  test("asset details stay stable while dragging and the media fills the stage", async ({ page }) => {
    await openApp(page, "/explore");
    await page
      .getByRole("button", { name: /^View / })
      .first()
      .tap();
    await page.waitForTimeout(350);

    const sheet = page.locator('[role="dialog"] aside');
    const collapsed = (await sheet.boundingBox())!;
    expect(collapsed.height).toBeLessThan(200);

    const close = sheet.getByRole("button", { name: "Close viewer" });
    const closeBox = (await close.boundingBox())!;
    const handleBox = (await sheet.getByRole("button", { name: "Expand asset details" }).boundingBox())!;
    expect(closeBox.height).toBeLessThan(40);
    expect(closeBox.y + closeBox.height / 2).toBeCloseTo(handleBox.y + handleBox.height / 2, 0);

    const titleBox = (await page.getByRole("heading").first().boundingBox())!;
    const drag = await startDrag(page, titleBox.x + titleBox.width / 2, titleBox.y + titleBox.height / 2);
    await drag.move(-32);
    await expect(sheet.getByText("Settings", { exact: true })).toBeHidden();
    await expect(sheet.locator('[aria-hidden="true"]').filter({ hasText: " · " })).toBeVisible();
    // Complete the drag deliberately instead of as a quick flick, which would
    // expand the sheet on release.
    await page.waitForTimeout(120);
    await drag.end();

    await sheet.getByRole("button", { name: "Expand asset details" }).tap();
    await expect(sheet.getByText("Settings", { exact: true })).toBeVisible();
    await expect(sheet.locator('[aria-hidden="true"]').filter({ hasText: " · " })).toBeHidden();
    const media = sheet.locator("xpath=preceding-sibling::div[1]").locator("img:not([aria-hidden]), video").first();
    await expect.poll(async () => (await media.boundingBox())?.width ?? 0).toBe(390);
  });

  test("a Studio dropdown tracks a drag from an option without selecting it", async ({ page }) => {
    await openApp(page, "/create/video");
    const trigger = page.locator("main [aria-haspopup=menu]").first();
    const original = await trigger.innerText();
    await trigger.tap();
    const menu = page.getByRole("menu");
    const row = menu.getByRole("menuitemradio").nth(1);
    await row.waitFor();
    await menu.evaluate((node) => Promise.all(node.getAnimations().map((animation) => animation.finished)));
    const top = (await menu.boundingBox())!.y;
    const box = (await row.boundingBox())!;
    const begin = () => startDrag(page, box.x + box.width / 2, box.y + box.height / 2);
    const cancelled = await begin();
    await cancelled.move(64);
    await cancelled.end(true);
    await expect(menu).toHaveCSS("translate", "none");
    await expect(menu).toBeVisible();

    const drag = await begin();
    for (const dy of [32, 72, 48]) {
      await drag.move(dy);
      expect((await menu.boundingBox())!.y).toBeCloseTo(top + dy, 0);
    }
    await drag.end();
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveText(original);
  });

  test("the model picker scrolls its list first and pulls down only at the top", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openApp(page, "/create/video");
    await page.locator("main aside [aria-haspopup=dialog]").first().tap();
    const picker = page.getByRole("dialog", { name: "Choose a model" });
    const list = picker.locator(".overflow-y-auto");
    const box = (await list.boundingBox())!;
    const begin = () => startDrag(page, box.x + box.width / 2, box.y + 80);
    await list.evaluate((node) => (node.scrollTop = 150));
    const initialScroll = await list.evaluate((node) => node.scrollTop);
    expect(initialScroll).toBeGreaterThan(0);
    const scroll = await begin();
    await scroll.move(60);
    await expect.poll(() => list.evaluate((node) => node.scrollTop)).toBeLessThan(initialScroll);
    await expect(picker).not.toHaveAttribute("data-dragging");
    await scroll.end(true);
    await list.evaluate((node) => (node.scrollTop = 0));
    const pull = await begin();
    await pull.move(64);
    await expect(picker).toHaveAttribute("data-dragging", "");
    await pull.end();
    await expect(picker).toBeHidden();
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

test("initial laptop prompt is visible without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/create/video", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("textbox", { name: "Prompt" })).toBeInViewport({ ratio: 1 });
});

test("the icon-only composer action fits landscape and laptops", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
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
  await expect
    .poll(() =>
      submit.evaluate((button) =>
        Math.round(window.innerHeight - window.scrollY - button.closest("form")!.getBoundingClientRect().bottom),
      ),
    )
    .toBe(20);
  expect(errors.filter((error) => /hydrat/i.test(error))).toEqual([]);
});
