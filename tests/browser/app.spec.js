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

test("offers to add newly flagged replacement records to the wishlist", async ({
  page
}) => {
  await page.goto("/");
  await page.locator("#add-record-summary").click();
  await page.locator("#artist").fill("Replacement Artist");
  await page.locator("#album").fill("Replacement Album");
  await page.locator("#needs-replacement").check();

  const acceptedPrompt = page.waitForEvent("dialog").then((dialog) => {
    expect(dialog.message()).toContain("Replacement Album");
    return dialog.accept();
  });
  await page.locator("#save-album-button").click();
  await acceptedPrompt;

  const collectionRow = page.locator("#collection-table-body tr[data-album-id]");
  await expect(collectionRow).toContainText("Needs replacement");
  await page.locator("#wishlist-toggle").click();
  const wishlistRow = page.locator("#wishlist-table-body tr[data-wishlist-id]");
  await expect(wishlistRow).toContainText("Replacement Album");
  await expect(wishlistRow).toContainText("Replacement Artist");
});

test("allows declining the replacement wishlist offer and prompts when editing", async ({
  page
}) => {
  await page.goto("/");
  await addVinyl(page, "Edit Artist", "Edit Album");
  const row = page.locator("#collection-table-body tr[data-album-id]");
  await row.getByRole("button", { name: "View / Edit" }).click();
  await page.locator("#needs-replacement").check();

  const dismissedPrompt = page.waitForEvent("dialog").then((dialog) => {
    expect(dialog.message()).toContain("Edit Album");
    return dialog.dismiss();
  });
  await page.locator("#save-album-button").click();
  await dismissedPrompt;

  await expect(row).toContainText("Needs replacement");
  await page.locator("#wishlist-toggle").click();
  await expect(page.locator("#wishlist-table-body")).toContainText(
    "Your wishlist is empty"
  );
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

test("adds wishlist entries and promotes an acquired vinyl record", async ({
  page
}) => {
  await page.goto("/");
  await page.locator("#wishlist-toggle").click();
  await page.locator("#wishlist-form-panel > summary").click();
  await expect(page.locator("#wishlist-title")).toBeFocused();
  await page.locator("#wishlist-title").fill("Blue Album");
  await page.locator("#wishlist-creator").fill("Joni Mitchell");
  await page.locator("#wishlist-format").fill("First pressing");
  await page.locator("#wishlist-target-price").fill("25");
  await page.locator("#wishlist-priority").selectOption("High");
  await page.locator("#wishlist-notes").fill("Mono pressing");
  await page.locator("#save-wishlist-item").click();

  let wishlistRow = page.locator("#wishlist-table-body tr[data-wishlist-id]");
  await expect(wishlistRow).toContainText("Blue Album");
  await expect(wishlistRow).toContainText("$25.00");
  await page.locator("#wishlist-search").fill("Joni Mitchell");
  await expect(wishlistRow).toHaveCount(1);

  await wishlistRow.getByRole("button", { name: "Edit" }).click();
  await page.locator("#wishlist-notes").fill("Keep an eye out");
  await page.locator("#save-wishlist-item").click();
  wishlistRow = page.locator("#wishlist-table-body tr[data-wishlist-id]");
  await expect(wishlistRow).toContainText("Keep an eye out");

  await wishlistRow.getByRole("button", { name: "Add to Collection" }).click();
  await expect(page.locator("#album")).toHaveValue("Blue Album");
  await expect(page.locator("#artist")).toHaveValue("Joni Mitchell");
  await expect(page.locator("#purchase-price")).toHaveValue("");
  await expect(page.locator("#record-notes")).toHaveValue(
    "Wishlist format or edition: First pressing\n\nKeep an eye out"
  );
  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("#save-album-button").click();
  await expect(
    page.locator("#collection-table-body tr[data-album-id]")
  ).toContainText("Blue Album");
  await expect(
    page.locator("#collection-table-body tr[data-album-id]")
  ).toContainText("Notes: Wishlist format or edition: First pressing Keep an eye out");
  await page.locator("#collection-search").fill("Keep an eye out");
  await expect(
    page.locator("#collection-table-body tr[data-album-id]")
  ).toHaveCount(1);
  await page.locator("#collection-search").fill("");

  await page.locator("#wishlist-toggle").click();
  await expect(page.locator("#wishlist-summary")).toContainText("0 of 0");
  await expect(page.locator("#wishlist-table-body")).toContainText(
    "Your wishlist is empty"
  );
});

test("can keep a wishlist entry after adding it to the collection", async ({
  page
}) => {
  await page.goto("/");
  await page.locator("#wishlist-toggle").click();
  await page.locator("#wishlist-form-panel > summary").click();
  await expect(page.locator("#wishlist-title")).toBeFocused();
  await page.locator("#wishlist-title").fill("Keep This Wishlist Item");
  await page.locator("#wishlist-creator").fill("Wishlist Artist");
  await page.locator("#save-wishlist-item").click();

  const wishlistRow = page.locator("#wishlist-table-body tr[data-wishlist-id]");
  await wishlistRow.getByRole("button", { name: "Add to Collection" }).click();
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.locator("#save-album-button").click();
  await expect(
    page.locator("#collection-table-body tr[data-album-id]")
  ).toContainText("Keep This Wishlist Item");
  await expect(wishlistRow).toContainText("Keep This Wishlist Item");
});

test("wishlist pagination shows 50 entries before loading more", async ({
  page
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    const items = Array.from({ length: 51 }, (_, index) => ({
      id: `wishlist-${index}`,
      title: `Wishlist item ${index}`,
      mediaType: "vinyl",
      creator: "",
      format: "",
      targetPrice: "",
      priority: "Normal",
      notes: ""
    }));
    await window.saveBackupData([], items);
  });

  await page.locator("#wishlist-toggle").click();
  await expect(
    page.locator("#wishlist-table-body tr[data-wishlist-id]")
  ).toHaveCount(50);
  await expect(page.locator("#wishlist-summary")).toContainText("50 of 51");
  await page.locator("#wishlist-load-more").click();
  await expect(
    page.locator("#wishlist-table-body tr[data-wishlist-id]")
  ).toHaveCount(51);
});

test("backup restores wishlist items without dropping older backup compatibility", async ({
  page
}) => {
  await page.goto("/");
  await page.locator("#wishlist-toggle").click();
  await page.locator("#wishlist-form-panel > summary").click();
  await expect(page.locator("#wishlist-title")).toBeFocused();
  await page.locator("#wishlist-title").fill("Restore Wishlist Album");
  await page.locator("#wishlist-creator").fill("Restore Artist");
  await page.locator("#save-wishlist-item").click();

  await page.locator("#vinyl-catalog-toggle").click();
  await page.locator(".backup-help-panel > summary").click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#export-backup-button").click()
  ]);
  const backup = JSON.parse(await fs.readFile(await download.path(), "utf8"));
  expect(backup.wishlist).toHaveLength(1);

  await page.locator("#wishlist-toggle").click();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .locator("#wishlist-table-body tr[data-wishlist-id]")
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(page.locator("#wishlist-table-body")).toContainText(
    "Your wishlist is empty"
  );

  await page.locator("#vinyl-catalog-toggle").click();
  await uploadRestoreFile(page, backup);
  await expect(page.locator("#restore-preview-wishlist")).toContainText("add 1");
  await confirmRestore(page);
  await page.locator("#wishlist-toggle").click();
  await expect(
    page.locator("#wishlist-table-body tr[data-wishlist-id]")
  ).toContainText("Restore Wishlist Album");
});

test("tracks loans, filters them, and marks a record returned", async ({
  page
}) => {
  await page.goto("/");
  await page.locator("#add-record-summary").click();
  await expect(page.locator("#artist")).toBeFocused();
  await page.locator("#artist").fill("Loan Artist");
  await page.locator("#album").fill("Loan Album");
  await page.locator("#loan-details > summary").click();
  await page.locator("#loaned-out").check();
  await expect(page.locator("#loaned-to")).toBeVisible();
  await page.locator("#loaned-to").fill("Sam");
  await page.locator("#loan-date").fill("2026-12-01");
  await page.locator("#loan-due-date").fill("2026-12-15");
  await page.locator("#save-album-button").click();

  const row = page.locator("#collection-table-body tr[data-album-id]");
  await expect(row).toContainText("On loan");
  await expect(row.locator(".loan-badge")).toHaveAttribute(
    "title",
    "On loan to Sam"
  );
  await page.locator("#loan-filter").selectOption("loaned");
  await expect(row).toHaveCount(1);

  page.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Mark returned" }).click();
  await expect(
    page.locator("#collection-table-body tr[data-album-id]")
  ).toHaveCount(0);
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

test("hides the last-edited date in vinyl shopping view", async ({ page }) => {
  await page.goto("/");
  await addVinyl(page, "Shopping Artist", "Shopping Album");

  const lastEditedHeader = page
    .locator("#vinyl-table-header th")
    .filter({ hasText: "Last edited" });
  const lastEditedCell = page
    .locator("#collection-table-body tr[data-album-id] td")
    .nth(12);
  await expect(lastEditedHeader).toBeVisible();
  await expect(lastEditedCell).toBeVisible();

  await page.locator("#shopping-view-toggle").click();
  await expect(lastEditedHeader).toBeHidden();
  await expect(lastEditedCell).toBeHidden();

  await page.locator("#shopping-view-toggle").click();
  await expect(lastEditedHeader).toBeVisible();
  await expect(lastEditedCell).toBeVisible();
});

test("keeps artist navigation clear of collection data and Back to top", async ({
  page
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await addVinyl(page, "A Artist", "Navigation Album");
  await page.evaluate(() => {
    const navigation = document.querySelector("#artist-letter-nav");
    document.querySelector("#collection-table-view").style.minHeight =
      "1600px";
    for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ#") {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = letter;
      navigation.appendChild(button);
    }
    navigation.hidden = false;
  });

  const mobileLayout = await page.evaluate(() => {
    const navigation = document
      .querySelector("#artist-letter-nav")
      .getBoundingClientRect();
    const collection = document
      .querySelector("#collection-table-view")
      .getBoundingClientRect();
    return {
      navigationDirection: getComputedStyle(
        document.querySelector("#artist-letter-nav")
      ).flexDirection,
      navigationLeft: navigation.left,
      navigationBottom: navigation.bottom,
      navigationScrollHeight: document.querySelector(
        "#artist-letter-nav"
      ).scrollHeight,
      navigationClientHeight: document.querySelector(
        "#artist-letter-nav"
      ).clientHeight,
      collectionRight: collection.right
    };
  });
  expect(mobileLayout.navigationDirection).toBe("column");
  expect(mobileLayout.navigationLeft).toBeGreaterThanOrEqual(
    mobileLayout.collectionRight
  );
  expect(mobileLayout.navigationScrollHeight).toBeGreaterThan(
    mobileLayout.navigationClientHeight
  );

  await page.evaluate(() => {
    const navigation = document.querySelector("#artist-letter-nav");
    window.scrollTo(
      0,
      navigation.getBoundingClientRect().top + window.scrollY + 100
    );
  });
  await expect(page.locator("#back-to-top-button")).toBeVisible();

  const scrolledMobileLayout = await page.evaluate(() => {
    const navigation = document
      .querySelector("#artist-letter-nav")
      .getBoundingClientRect();
    const backToTop = document
      .querySelector("#back-to-top-button")
      .getBoundingClientRect();
    return {
      navigationTop: navigation.top,
      navigationBottom: navigation.bottom,
      backToTopTop: backToTop.top
    };
  });
  expect(scrolledMobileLayout.navigationTop).toBeGreaterThanOrEqual(0);
  expect(scrolledMobileLayout.navigationTop).toBeLessThan(20);
  expect(scrolledMobileLayout.navigationBottom).toBeLessThan(
    scrolledMobileLayout.backToTopTop
  );

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => {
    const navigation = document.querySelector("#artist-letter-nav");
    window.scrollTo(
      0,
      navigation.getBoundingClientRect().top + window.scrollY + 100
    );
  });
  const desktopLayout = await page.evaluate(() => {
    const navigation = document
      .querySelector("#artist-letter-nav")
      .getBoundingClientRect();
    const backToTop = document
      .querySelector("#back-to-top-button")
      .getBoundingClientRect();
    const collection = document
      .querySelector("#collection-table-view")
      .getBoundingClientRect();
    return {
      navigationTop: navigation.top,
      navigationBottom: navigation.bottom,
      backToTopTop: backToTop.top,
      navigationLeft: navigation.left,
      collectionRight: collection.right
    };
  });
  expect(desktopLayout.navigationTop).toBeGreaterThanOrEqual(0);
  expect(desktopLayout.navigationTop).toBeLessThan(20);
  expect(desktopLayout.navigationBottom).toBeLessThan(
    desktopLayout.backToTopTop
  );
  expect(desktopLayout.navigationLeft).toBeGreaterThanOrEqual(
    desktopLayout.collectionRight
  );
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
