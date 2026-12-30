import { test, expect } from "@playwright/test";
const adminURL = "http://127.0.0.1:3195";
test.beforeEach(async ({ page }) => {
  await page.route("https://www.google.com/**", (r) => r.abort());
});
test("venue highlights and direct enquiries without an on-site booking flow", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("SREE RKV PALACE");
  await expect(page.locator(".place")).toContainText("Kanchipuram");
  await expect(page.locator("#venue")).toContainText("Ganesha temple");
  await expect(page.locator("#home + #inauguration video")).toHaveAttribute(
    "controls",
    "",
  );
  await expect(page.locator("#temple")).toContainText("Lord Ganesha");
  await expect(page.locator("#venue")).toContainText("vegetarian food only");
  await expect(page.locator("#venue .stats h3")).toHaveText([
    "1,000",
    "300",
    "100",
  ]);
  await expect(page.locator("#events .rail h3")).toHaveText([
    "Weddings",
    "Engagements",
    "Receptions",
    "Birthdays",
    "Other family functions",
  ]);
  await page.getByLabel("Pause video").click();
  await expect(page.getByLabel("Play video")).toBeVisible();
  await expect(
    page.locator("#availability, a[href='#availability']"),
  ).toHaveCount(0);
  await page.getByText("View rooms", { exact: true }).click();
  await expect(page.locator(".room-options article").first()).toContainText(
    "₹3,000 + tax",
  );
  await expect(page.locator(".room-options article").last()).toContainText(
    "₹2,000 + tax",
  );
  await expect(page.locator("main")).not.toContainText(
    /20 (guest )?rooms|valet parking|backup power/i,
  );
  await expect(page.locator("main .calendar,main input,main form")).toHaveCount(
    0,
  );
  for (const number of ["919566577437", "919344657437"]) {
    await expect(
      page.locator('#rooms a[href="tel:+' + number + '"]'),
    ).toHaveCount(1);
    await expect(
      page.locator('#rooms a[href^="https://wa.me/' + number + '?"]'),
    ).toHaveCount(1);
  }
  await page.getByText("Book on Agoda").scrollIntoViewIfNeeded();
  await page.getByText("Book on Agoda").click({ trial: true });
  await expect(page.getByText("Book on Agoda")).toHaveAttribute(
    "href",
    "https://www.agoda.com/hotel-sree-rkv-palace-a-premium-rooms/hotel/kanchipuram-in.html?cid=1844104",
  );
  await page.locator("#events .rail button").first().click();
  await expect(page.locator('dialog a[href="tel:+918610855441"]')).toHaveCount(
    1,
  );
  await expect(
    page.locator('dialog a[href^="https://wa.me/918610855441?"]'),
  ).toHaveAttribute("href", /Weddings/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("gallery fills every grid cell in previews, full views and albums", async ({ page }) => {
  await page.goto("/#gallery");
  const tiles = page.locator(".tiles");
  async function checkGrid(count: number) {
    await expect(tiles.locator("button")).toHaveCount(count);
    for (const width of [390, 760, 768, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      const holes = await tiles.evaluate((grid) => {
        const style = getComputedStyle(grid);
        const columns = style.gridTemplateColumns.split(" ").length;
        const rows = style.gridTemplateRows.split(" ").length;
        const box = grid.getBoundingClientRect();
        const photos = Array.from(grid.children, (item) => item.getBoundingClientRect());
        const missing = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < columns; c++) {
            const x = box.left + ((c + 0.5) * box.width) / columns;
            const y = box.top + ((r + 0.5) * box.height) / rows;
            if (!photos.some((p) => p.left < x && p.right > x && p.top < y && p.bottom > y))
              missing.push([r + 1, c + 1]);
          }
        }
        return missing;
      });
      expect(holes, `${count} gallery items at ${width}px`).toEqual([]);
    }
  }
  await checkGrid(10);
  await page.getByText("View full gallery").click();
  await checkGrid(33);
  for (const [name, count] of Object.entries({
    "The venue": 12, "Guest rooms": 9, Facilities: 11, Films: 1,
  })) {
    await page.locator(".filters").getByText(name, { exact: true }).click();
    await checkGrid(count);
  }
});
test("gallery filters, keyboard controls, touch swipe and video", async ({
  page,
}) => {
  await page.goto("/#gallery");
  await expect(page.locator(".tiles button")).toHaveCount(10);
  await page.getByText("View full gallery").click();
  await expect(page.locator(".tiles button")).toHaveCount(33);
  await page.getByRole("button", { name: "Guest rooms", exact: true }).click();
  await page.locator(".tiles button").first().click();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".viewer figcaption")).toContainText("2 / 9");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(".viewer figcaption")).toContainText("1 / 9");
  const cdp = await page.context().newCDPSession(page);
  for (const x of [750, 680, 620, 520])
    await cdp.send("Input.dispatchTouchEvent", {
      type: x === 750 ? "touchStart" : "touchMove",
      touchPoints: [{ x, y: 400 }],
    });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(page.locator(".viewer figcaption")).toContainText("2 / 9");
  await page.getByLabel("Close").click();
  await page.getByRole("button", { name: "Films" }).click();
  await page.locator(".tiles button").first().click();
  await expect(page.locator("dialog video")).toBeVisible();
});
for (const width of [360, 768, 1280, 1920])
  test("responsive layout and reduced motion at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByLabel("Play video")).toBeVisible();
    await expect(page.locator(".backdrop")).toHaveJSProperty("paused", true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    if (width <= 768) {
      await page.getByLabel("Menu").click();
      await page.locator(".mobile-links a").getByText("Events").click();
    }
    await page.locator(".rail button").first().click();
    await expect(page.locator("dialog h2")).toHaveText("Weddings");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
test("the public gallery survives a failed database read without opening admin access", async ({
  page, request,
}) => {
  const url = "http://127.0.0.1:3197";
  await page.goto(url);
  await expect(page.locator("h1")).toHaveText("SREE RKV PALACE");
  await expect(page.locator(".tiles button")).toHaveCount(10);
  for (const path of ["/api/admin", "/api/admin/stays"]) {
    const response = await request.get(url + path);
    expect(response.status()).toBe(401);
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
});
test("public inventory and reservations are closed", async ({
  page,
  request,
}) => {
  expect(
    (await request.get("/api/availability?month=2027-01-01")).status(),
  ).toBe(410);
  expect((await request.get("/api/stays")).status()).toBe(410);
  expect((await request.post("/api/stays", { data: {} })).status()).toBe(410);
  expect((await request.get(adminURL + "/api/admin/stays")).status()).toBe(401);
  await page.goto("/admin");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeDisabled();
  expect((await request.get(adminURL + "/api/admin")).status()).toBe(401);
  expect(
    (
      await request.post(adminURL + "/api/admin", {
        headers: { Origin: "https://other.invalid" },
        data: { action: "save" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post(adminURL + "/api/admin", {
        headers: { Origin: adminURL },
        data: { action: "publish" },
      })
    ).status(),
  ).toBe(401);
});
test("admin password setup requires a recovery link and matching browser verifier", async ({
  page,
  browser,
}) => {
  await page.goto(adminURL + "/admin");
  await page.getByText("Set or reset password").click();
  await page.getByLabel("Email address").fill("host@example.test");
  await page.getByRole("button", { name: "Send setup link" }).click();
  await expect(page.getByRole("status")).toContainText("same browser");
  const other = await browser.newPage();
  for (const target of [other, page]) {
    await target.goto(adminURL + "/admin?code=fixture-code");
    await target
      .getByLabel("New password", { exact: false })
      .fill("new-fixture-password");
    await target.getByLabel("Confirm password").fill("new-fixture-password");
    await target.getByRole("button", { name: "Save password" }).click();
    if (target === other) {
      await expect(target.getByRole("status")).toContainText("fresh link");
      await other.close();
    }
  }
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page).toHaveURL(adminURL + "/admin");
});
test("Tamil preference and bilingual guide remember choices in this tab", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".concierge-trigger").click();
  await page.getByText("Can I stay without an event?", { exact: true }).click();
  await expect(page.locator(".transcript")).toContainText("Suite or Studio");
  await page.keyboard.press("Escape");
  await page.locator(".language").click();
  await expect(page.locator("#rooms")).toContainText("தங்குமிடம்");
  await page.reload();
  await expect(page.locator("#rooms")).toContainText("தங்குமிடம்");
  await page.locator(".concierge-trigger").click();
  await expect(page.locator(".transcript")).toContainText("விழா இல்லாமல்");
  await page.locator(".guide-top button").first().click();
  await expect(page.locator(".question")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("inauguration video plays on demand", async ({ page }) => {
  await page.goto("/#inauguration");
  const film = page.locator("#inauguration video");
  await expect(film).toHaveJSProperty("paused", true);
  await film.evaluate((v) => (v as HTMLVideoElement).play());
  await expect
    .poll(() => film.evaluate((v) => (v as HTMLVideoElement).currentTime))
    .toBeGreaterThan(0);
});
test("admin session, reservation, edit, cancellation, preview, publication and logout", async ({
  page,
}) => {
  await page.goto(adminURL + "/admin");
  await page.getByLabel("Email address").fill("host@example.test");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await page.reload();
  await page.getByText("Reservations", { exact: true }).first().click();
  await page.getByLabel("Customer").fill("Guest");
  await page
    .getByRole("combobox", { name: "Event", exact: true })
    .fill("Dinner");
  await page.getByLabel("Private notes").fill("Confidential");
  await page.getByText("Confirm booking").click();
  await expect(page.locator(".record")).toContainText("Guest");
  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Customer").fill("New guest");
  await page.getByText("Save changes").click();
  await expect(page.locator(".record")).toContainText("New guest");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator(".record")).toHaveCount(0);
  await page.getByRole("button", { name: "Venue", exact: true }).click();
  await page.getByLabel("Venue name").fill("Test Palace");
  await page.getByLabel("WhatsApp with country code").fill("12345678901");
  await page.getByText("Preview", { exact: true }).click();
  await expect(page.locator("h1")).toHaveText("Test Palace");
  await page.getByText("Exit preview").click();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Changes published");
  await page.getByRole("button", { name: "Media", exact: true }).click();
  await page
    .getByLabel("Add a photo or film")
    .setInputFiles("public/demo/sign.webp");
  await expect(page.locator(".upload-status")).toContainText("File uploaded");
  await page
    .getByLabel("Caption and alternative text")
    .first()
    .fill("New wedding rings");
  await page
    .getByRole("button", { name: "Announcements", exact: true })
    .click();
  await page.getByText("Add announcement").click();
  await page
    .getByLabel("Announcement", { exact: true })
    .fill("Schedule a venue tour");
  await page.getByLabel("Start", { exact: true }).fill("2020-01-01");
  await page.getByLabel("Published", { exact: true }).check();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Changes published");
  await page.getByRole("button", { name: "Events", exact: true }).click();
  await page.getByLabel("Visible").first().uncheck();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Changes published");
  await page.getByText("Sign out").click();
  await expect(page.getByLabel("Password")).toBeVisible();
  await page.goto(adminURL);
  await expect(page.locator("h1")).toHaveText("Test Palace");
  await expect(page.locator(".notice")).toHaveText("Schedule a venue tour");
  await expect(page.locator(".rail h3").first()).toHaveText("Engagements");
  await expect(page.getByLabel("View New wedding rings")).toHaveCount(1);
  const uploaded = page.getByRole("img", { name: "New wedding rings" });
  await uploaded.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      uploaded.evaluate((el) => (el as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.locator(".actions button").click();
  await expect(
    page.locator('dialog a[href^="https://wa.me/"]').first(),
  ).toHaveAttribute(
    "href",
    /^https:\/\/wa.me\/12345678901\?text=Hello%20Test%20Palace/,
  );
});
