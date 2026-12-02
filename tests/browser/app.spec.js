const { expect, test } = require("@playwright/test");
const fs = require("node:fs/promises");

async function addVinyl(page, artist, album) {
  await page.locator("#add-record-summary").click();
  await expect(page.locator("#artist")).toBeFocused();
  await page.locator("#artist").fill(artist);
  await page.locator("#album").fill(album);
  await page.locator("#save-album-button").click();
  await expect(
    page.locator("#collection-table-body tr[data-album-id]")
  ).toHaveCount(1);
}

async function uploadRestoreFile(page, backup) {
  await page.locator("#restore-backup-file").setInputFiles({
    name: "test-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup))
  });
  await expect(page.locator("#restore-preview-dialog")).toBeVisible();
}

async function confirmRestore(page) {
  const alertHandled = page.waitForEvent("dialog").then((dialog) => dialog.accept());
  await page
    .locator("#restore-preview-dialog")
    .getByRole("button", { name: "Restore backup" })
    .click();
  await alertHandled;
}

test("adds, edits, deletes, and undoes deleting a vinyl record", async ({ page }) => {
  await page.goto("/");
  await addVinyl(page, "Test Artist", "First Album");

  let row = page.locator("#collection-table-body tr[data-album-id]");
  await expect(row).toContainText("Test Artist");
  await row.getByRole("button", { name: "View / Edit" }).click();
  await page.locator("#album").fill("Updated Album");
  await page.locator("#save-album-button").click();
  await expect(row).toContainText("Updated Album");

  page.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Delete" }).click();
  await expect(
    page.locator("#collection-table-body tr[data-album-id]")
  ).toHaveCount(0);

  await page.locator("#undo-delete-button").click();
  await expect(
    page.locator("#collection-table-body tr[data-album-id]")
  ).toContainText("Updated Album");
});

test("restore skips older data and accepts a newer backup version", async ({ page }) => {
  await page.goto("/");
  await addVinyl(page, "Restore Artist", "Restore Album");
  await page.locator(".backup-help-panel > summary").click();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#export-backup-button").click()
  ]);
  const backupPath = await download.path();
  const backup = JSON.parse(await fs.readFile(backupPath, "utf8"));

  backup.albums[0].sleeveCondition = "Poor";
  backup.albums[0].updatedAt = "2000-01-01T00:00:00.000Z";
  await uploadRestoreFile(page, backup);
  await expect(page.locator("#restore-preview-skips")).toContainText(
    "newer local version"
  );
  await confirmRestore(page);

  const row = page.locator("#collection-table-body tr[data-album-id]");
  await row.getByRole("button", { name: "View / Edit" }).click();
  await expect(page.locator("#sleeve-condition")).toHaveValue("");
  await page.locator("#cancel-edit-button").click();

  backup.albums[0].updatedAt = "2099-01-01T00:00:00.000Z";
  await uploadRestoreFile(page, backup);
  await expect(page.locator("#restore-preview-updates")).toContainText("1 record");
  await confirmRestore(page);

  await row.getByRole("button", { name: "View / Edit" }).click();
  await expect(page.locator("#sleeve-condition")).toHaveValue("Poor");
  await page.locator("#cancel-edit-button").click();
});

test("exports catalog CSV and displays dashboard and print inventory", async ({
  page
}) => {
  await page.goto("/");
  await page.locator("#add-record-summary").click();
  await expect(page.locator("#artist")).toBeFocused();
  await page.locator("#artist").fill("Test Artist");
  await page.locator("#album").fill('Collection, "Special"');
  await page.locator("#genre").fill("Jazz");
  await page.locator("#owner").fill("Alex");
  await page.locator("#purchase-price").fill("12.50");
  await page.locator("#save-album-button").click();
  await expect(
    page.locator("#collection-table-body tr[data-album-id]")
  ).toHaveCount(1);

  await page.locator(".collection-dashboard > summary").click();
  const dashboard = page.locator("#collection-dashboard-content");
  await expect(dashboard).toContainText("Total items");
  await expect(dashboard).toContainText("$12.50");
  await expect(dashboard).toContainText("Jazz: 1");
  await expect(dashboard).toContainText("Alex: 1");

  await page.locator(".backup-help-panel > summary").click();
  await page.locator("#collection-search").fill("not in collection");
  await expect(page.locator("#collection-table-body")).toContainText(
    "No records match your search."
  );
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#export-csv-button").click()
  ]);
  const csv = await fs.readFile(await download.path(), "utf8");
  expect(csv).toContain('"Media type","Artist","Album"');
  expect(csv).toContain('"Collection, ""special"""');
  expect(csv).toContain('"Test Artist"');
  expect(csv).not.toContain("Side A, Track 1");

  await page.locator("#collection-search").fill("Collection");
  await page.locator("#gallery-view-toggle").click();
  await expect(
    page.locator("#collection-table-body tr[data-album-id]")
  ).toContainText("Collection");
  await page.evaluate(() => {
    window.print = () => {
      window.__printWasCalled = true;
    };
  });
  await page.locator("#print-inventory-button").click();
  expect(await page.evaluate(() => window.__printWasCalled)).toBe(true);

  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#collection-table-view")).toBeVisible();
  await expect(page.locator(".collection-controls")).toBeHidden();
  await expect(
    page.locator("#collection-table-body tr[data-album-id] td:last-child")
  ).toBeHidden();
});

test("exports movie records with movie-specific CSV fields", async ({ page }) => {
  await page.goto("/");
  await page.locator("#movie-catalog-toggle").click();
  await page.locator("#add-record-summary").click();
  await expect(page.locator("#movie-title")).toBeFocused();
  await page.locator("#movie-title").fill("Test Movie");
  await page.locator("#movie-director").fill("Test Director");
  await page.locator("#save-album-button").click();
  await expect(
    page.locator("#collection-table-body tr[data-album-id]")
  ).toContainText("Test Movie");

  await page.locator(".backup-help-panel > summary").click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#export-csv-button").click()
  ]);
  const csv = await fs.readFile(await download.path(), "utf8");
  expect(download.suggestedFilename()).toContain("-movies-");
  expect(csv).toContain('"Movie"');
  expect(csv).toContain('"Test Movie"');
  expect(csv).toContain('"DVD"');
  expect(csv).toContain('"Test Director"');
});

test("shares the filtered inventory for printing in an iPhone standalone app", async ({
  page
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "userAgent", {
      configurable: true,
      value: "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X)"
    });
    Object.defineProperty(navigator, "standalone", {
      configurable: true,
      value: true
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data) => {
        window.__sharedInventory = data;
      }
    });
  });

  await page.goto("/");
  await page.locator("#add-record-summary").click();
  await expect(page.locator("#artist")).toBeFocused();
  await page.locator("#artist").fill("Included Artist");
  await page.locator("#album").fill("Visible Album");
  await page.locator("#save-album-button").click();
  await page.locator("#add-record-summary").click();
  await expect(page.locator("#artist")).toBeFocused();
  await page.locator("#artist").fill("Excluded Artist");
  await page.locator("#album").fill("Filtered Album");
  await page.locator("#save-album-button").click();

  await page.locator(".backup-help-panel > summary").click();
  await expect(page.locator("#share-inventory-print-button")).toBeVisible();
  await expect(page.locator("#ios-print-help")).toBeVisible();
  await page.locator("#collection-search").fill("Visible Album");
  await page.locator("#share-inventory-print-button").click();

  const sharedInventory = await page.evaluate(
    () => window.__sharedInventory
  );
  expect(sharedInventory.title).toBe("Vinyl Inventory");
  expect(sharedInventory.text).toContain("Visible Album");
  expect(sharedInventory.text).not.toContain("Filtered Album");
});

test("provides a valid Apple Home Screen icon", async ({ page }) => {
  await page.goto("/");
  const iconPath = await page
    .locator('link[rel="apple-touch-icon"]')
    .getAttribute("href");

  expect(iconPath).toBe("icons/apple-touch-icon.png");
  const dimensions = await page.evaluate(async (src) => {
    const response = await fetch(src);
    const image = await createImageBitmap(await response.blob());
    return { width: image.width, height: image.height };
  }, iconPath);

  expect(dimensions).toEqual({ width: 180, height: 180 });
});

test("offline reload works and app updates wait for the user", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (navigator.serviceWorker.controller) return;
    await new Promise((resolve) => {
      navigator.serviceWorker.addEventListener("controllerchange", resolve, {
        once: true
      });
    });
  });

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("#collection-heading")).toHaveText(
    "My Vinyl Collection"
  );
  await context.setOffline(false);

  await page.evaluate(async () => {
    const response = await fetch("/__test/bump-service-worker", {
      method: "POST"
    });
    if (!response.ok) throw new Error("Could not prepare the update test.");
    const registration = await navigator.serviceWorker.getRegistration();
    await registration.update();
  });

  await expect(page.locator("#app-update-banner")).toBeVisible({
    timeout: 15000
  });
  await page.locator("#app-update-button").click();
  await expect(page.locator("#app-update-banner")).toBeHidden({
    timeout: 15000
  });
});

test("warns when storage is nearly full and reports collection read failures", async ({
  browser
}) => {
  const fullStorageContext = await browser.newContext();
  await fullStorageContext.addInitScript(() => {
    Object.defineProperty(navigator, "storage", {
      configurable: true,
      value: {
        estimate: async () => ({ usage: 95, quota: 100 })
      }
    });
  });
  const fullStoragePage = await fullStorageContext.newPage();
  await fullStoragePage.goto("/");
  await expect(fullStoragePage.locator("#storage-warning")).toBeVisible();
  await fullStorageContext.close();

  const unavailableStorageContext = await browser.newContext();
  await unavailableStorageContext.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      configurable: true,
      value: undefined
    });
  });
  const unavailableStoragePage = await unavailableStorageContext.newPage();
  await unavailableStoragePage.goto("/");
  await expect(
    unavailableStoragePage.locator("#collection-error")
  ).toBeVisible();
  await unavailableStorageContext.close();
});
