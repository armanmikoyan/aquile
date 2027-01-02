import { expect, test } from "@playwright/test";

const session = "**/api/auth/session";
const user = { id: "test-owner", email: "owner@example.test" };

test("session retries stop after an outage and a manual retry restores login", async ({ page }) => {
  let checks = 0;
  let available = false;
  await page.route(session, (route) => {
    checks++;
    return available ? route.fulfill({ json: { user: null } }) : route.fulfill({ status: 503, json: {} });
  });

  await page.goto("/help", { waitUntil: "domcontentloaded" });
  const retry = page.getByRole("button", { name: "Retry session" }).first();
  await expect(retry).toBeVisible({ timeout: 15000 });
  expect(checks).toBe(4);
  available = true;
  await retry.click();
  await expect(page.getByRole("link", { name: "Log in", exact: true }).first()).toBeVisible();
  expect(checks).toBe(5);
});

test("sign-out clears unresolved generation keys across both tabs", async ({ context, page }) => {
  let signedIn = true;
  await context.route(session, (route) => {
    if (route.request().method() === "DELETE") {
      signedIn = false;
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ json: { user: signedIn ? user : null } });
  });

  const other = await context.newPage();
  const tabs = [page, other];
  for (const tab of tabs) {
    await tab.goto("/help", { waitUntil: "domcontentloaded" });
    await expect(tab.getByRole("button", { name: "Account menu" }).first()).toBeVisible();
    await tab.evaluate(() => sessionStorage.setItem("generation:test-owner:video", "private draft"));
  }

  await page.bringToFront();
  await page.getByRole("button", { name: "Account menu" }).first().click();
  await Promise.all([
    ...tabs.map((tab) => tab.waitForEvent("domcontentloaded")),
    page.getByRole("menuitem", { name: "Sign out" }).click(),
  ]);
  for (const tab of tabs) {
    await expect(tab.getByRole("link", { name: "Log in", exact: true }).first()).toBeVisible();
    expect(await tab.evaluate(() => sessionStorage.getItem("generation:test-owner:video"))).toBeNull();
  }
});
