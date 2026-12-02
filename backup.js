const exportBackupButton = document.getElementById("export-backup-button");
const exportOwnerBackupButton = document.getElementById("export-owner-backup-button");
const backupOwnerFilter = document.getElementById("owner-filter");

const restoreBackupFile = document.getElementById("restore-backup-file");
const restorePreviewDialog = document.getElementById("restore-preview-dialog");
const restorePreviewFile = document.getElementById("restore-preview-file");
const restorePreviewAdditions = document.getElementById("restore-preview-additions");
const restorePreviewUpdates = document.getElementById("restore-preview-updates");
const restorePreviewSkips = document.getElementById("restore-preview-skips");

function downloadBackup(albums, filenamePrefix) {
  const backup = {
    app: "AnalogMediaTracker",
    exportedAt: new Date().toISOString(),
    albums
  };

  const file = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const downloadUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);

  link.href = downloadUrl;
  link.download = `${filenamePrefix}-${date}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  // Give the browser time to start the download before releasing the URL.
  setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
}

exportBackupButton.addEventListener("click", async () => {
  try {
    const albums = await getAlbums();
    downloadBackup(albums, "analog-media-tracker-backup");
  } catch (error) {
    console.error("Could not export the collection backup:", error);
    alert("The backup could not be created. Check the browser console for details.");
  }
});

exportOwnerBackupButton.addEventListener("click", async () => {
 const selectedOwner = backupOwnerFilter.value.trim();

  if (!selectedOwner) {
    alert("Choose an owner in the Filter by owner list first.");
    return;
  }

  try {
    const albums = await getAlbums();
    const ownerAlbums = albums.filter(
      (album) =>
        (album.owner || "").trim().toLocaleLowerCase() ===
        selectedOwner.toLocaleLowerCase()
    );

    if (ownerAlbums.length === 0) {
      alert(`No records found for ${selectedOwner}.`);
      return;
    }

    const ownerSlug =
      selectedOwner
        .toLocaleLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "owner";

    downloadBackup(
      ownerAlbums,
      `analog-media-tracker-${ownerSlug}-backup`
    );
  } catch (error) {
    console.error("Could not export the owner's backup:", error);
    alert("The owner's backup could not be created. Check the browser console for details.");
  }
});

function confirmBackupRestore(file, plan) {
  restorePreviewFile.textContent = file.name;
  restorePreviewAdditions.textContent =
    `Add: ${plan.importedCount} record(s)`;
  restorePreviewUpdates.textContent =
    `Replace existing: ${plan.updatedCount} record(s) with matching IDs`;
  const matchingCount =
    plan.skippedCount -
    plan.skippedNewerCount -
    plan.skippedTimestampConflictCount;
  const skipReasons = [];
  if (matchingCount > 0) {
    skipReasons.push(`${matchingCount} already matching`);
  }
  if (plan.skippedNewerCount > 0) {
    skipReasons.push(`${plan.skippedNewerCount} newer local version(s)`);
  }
  if (plan.skippedTimestampConflictCount > 0) {
    skipReasons.push(
      `${plan.skippedTimestampConflictCount} with missing, invalid, or equal timestamps`
    );
  }
  restorePreviewSkips.textContent =
    `Skip: ${plan.skippedCount} record(s)` +
    (skipReasons.length ? ` (${skipReasons.join("; ")})` : "");

  return new Promise((resolve) => {
    restorePreviewDialog.addEventListener(
      "close",
      () => resolve(restorePreviewDialog.returnValue === "restore"),
      { once: true }
    );
    restorePreviewDialog.showModal();
  });
}

restoreBackupFile.addEventListener("change", async () => {
  const file = restoreBackupFile.files[0];

  if (!file) {
    return;
  }

  try {
    const backupText = await file.text();
    const backup = JSON.parse(backupText);

    if (
      !backup ||
      backup.app !== "AnalogMediaTracker" ||
      !Array.isArray(backup.albums)
    ) {
      throw new Error("This file does not look like an AnalogMediaTracker backup.");
    }

    if (!backup.albums.every(isValidAlbum)) {
      throw new Error(
        "One or more records, tracks, or images in the file are invalid."
      );
    }

    if (!hasUniqueAlbumIds(backup.albums)) {
      throw new Error("The backup contains duplicate record IDs.");
    }

    if (backup.albums.length === 0) {
      alert("This backup contains no records.");
      return;
    }

    const existingAlbums = await getAlbums();
    const plan = createBackupRestorePlan(backup.albums, existingAlbums);
    const confirmed = await confirmBackupRestore(file, plan);

    if (!confirmed) {
      return;
    }

    if (plan.operations.length > 0) {
      await saveAlbums(plan.operations);
    }

    try {
      await renderAlbums();
    } catch (error) {
      console.error("Backup restored, but the collection could not refresh:", error);
      alert(
        "The backup was restored, but the collection could not refresh. Reload the app to view it."
      );
      return;
    }

    const matchingSkippedCount =
      plan.skippedCount -
      plan.skippedNewerCount -
      plan.skippedTimestampConflictCount;
    const skipDetails = [];
    if (matchingSkippedCount > 0) {
      skipDetails.push(`${matchingSkippedCount} already matching`);
    }
    if (plan.skippedNewerCount > 0) {
      skipDetails.push(`${plan.skippedNewerCount} newer local version(s)`);
    }
    if (plan.skippedTimestampConflictCount > 0) {
      skipDetails.push(
        `${plan.skippedTimestampConflictCount} with conflicting timestamps`
      );
    }

    alert(
      `Added ${plan.importedCount} record(s), updated ${plan.updatedCount}, ` +
      `and skipped ${plan.skippedCount} record(s)` +
      (skipDetails.length ? ` (${skipDetails.join("; ")}).` : ".")
    );



  } catch (error) {
    console.error("Could not restore the backup:", error);
    alert(
      error && error.message === "The backup contains duplicate record IDs."
        ? "The backup contains duplicate record IDs and cannot be restored safely."
        : isStorageQuotaError(error)
          ? "The restore could not be completed because browser storage is full. The collection was left unchanged."
          : "The backup could not be restored. Make sure you selected a valid " +
            "AnalogMediaTracker JSON backup."
    );
  } finally {
    restoreBackupFile.value = "";
  }
});
