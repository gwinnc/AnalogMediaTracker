const exportBackupButton = document.getElementById("export-backup-button");
const exportOwnerBackupButton = document.getElementById("export-owner-backup-button");
const backupOwnerFilter = document.getElementById("owner-filter");

const restoreBackupFile = document.getElementById("restore-backup-file");
const restorePreviewDialog = document.getElementById("restore-preview-dialog");
const restorePreviewFile = document.getElementById("restore-preview-file");
const restorePreviewAdditions = document.getElementById("restore-preview-additions");
const restorePreviewUpdates = document.getElementById("restore-preview-updates");
const restorePreviewSkips = document.getElementById("restore-preview-skips");

function isValidTrack(track) {
  return (
    track &&
    typeof track === "object" &&
    typeof track.side === "string" &&
    typeof track.trackNumber === "string" &&
    typeof track.title === "string" &&
    typeof track.issue === "string"
  );
}

function isValidAlbum(album) {
  if (
    album &&
    typeof album === "object" &&
    album.mediaType === "movie"
  ) {
    return (
      typeof album.id === "string" &&
      album.id.trim() !== "" &&
      typeof album.title === "string" &&
      album.title.trim() !== "" &&
      ["DVD", "Blu-ray", "VHS"].includes(album.format) &&
      typeof album.director === "string" &&
      typeof album.cinematographer === "string" &&
      typeof album.actors === "string" &&
      typeof album.releaseYear === "string"
    );
  }

  return (
    album &&
    typeof album === "object" &&
    (album.mediaType === undefined || album.mediaType === "vinyl") &&
    typeof album.id === "string" &&
    album.id.trim() !== "" &&
    typeof album.artist === "string" &&
    typeof album.album === "string" &&
    typeof album.releaseDate === "string" &&
    typeof album.pressingYear === "string" &&
    typeof album.condition === "string" &&
    Array.isArray(album.tracks) &&
    album.tracks.every(isValidTrack)
  );
}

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

function albumSignature(album) {
  if (album.mediaType === "movie") {
    return JSON.stringify({
      mediaType: "movie",
      title: (album.title || "").trim().toLowerCase(),
      format: album.format || "",
      director: (album.director || "").trim().toLowerCase(),
      cinematographer: (album.cinematographer || "").trim().toLowerCase(),
      actors: (album.actors || "").trim().toLowerCase(),
      releaseYear: album.releaseYear || ""
    });
  }

  // Compare album contents without using the ID.
  // Sorting track copies makes track order irrelevant to duplicate detection.
  const tracks = (album.tracks || [])
    .map((track) => ({
      side: track.side || "",
      trackNumber: track.trackNumber || "",
      title: track.title || "",
      issue: track.issue || ""
    }))
    .sort((a, b) =>
      `${a.side}|${a.trackNumber}|${a.title}|${a.issue}`.localeCompare(
        `${b.side}|${b.trackNumber}|${b.title}|${b.issue}`
      )
    );

  return JSON.stringify({
    artist: (album.artist || "").trim().toLowerCase(),
    album: (album.album || "").trim().toLowerCase(),
    releaseDate: album.releaseDate || "",
    pressingYear: album.pressingYear || "",
    condition: album.condition || "",
    tracks
  });
}

function createBackupRestorePlan(backupAlbums, existingAlbums) {
  const knownAlbums = [...existingAlbums];
  const indexById = new Map(
    existingAlbums.map((album, index) => [album.id, index])
  );
  const operations = [];
  let importedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  for (const originalAlbum of backupAlbums) {
    const album = {
      ...originalAlbum,
      ...(Array.isArray(originalAlbum.tracks)
        ? { tracks: originalAlbum.tracks.map((track) => ({ ...track })) }
        : {})
    };

    const existingIndex = indexById.get(album.id);

    if (existingIndex !== undefined) {
      operations.push(album);
      knownAlbums[existingIndex] = album;
      updatedCount += 1;
      continue;
    }

    const matchingContent = knownAlbums.some(
      (existingAlbum) =>
        albumSignature(existingAlbum) === albumSignature(album)
    );

    if (matchingContent) {
      skippedCount += 1;
      continue;
    }

    operations.push(album);
    indexById.set(album.id, knownAlbums.length);
    knownAlbums.push(album);
    importedCount += 1;
  }

  return { operations, importedCount, updatedCount, skippedCount };
}

function confirmBackupRestore(file, plan) {
  restorePreviewFile.textContent = file.name;
  restorePreviewAdditions.textContent =
    `Add: ${plan.importedCount} record(s)`;
  restorePreviewUpdates.textContent =
    `Replace existing: ${plan.updatedCount} record(s) with matching IDs`;
  restorePreviewSkips.textContent =
    `Skip: ${plan.skippedCount} record(s) with matching content`;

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
      throw new Error("One or more records or tracks in the file are invalid.");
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

    for (const album of plan.operations) {
      await saveAlbum(album);
    }

    await renderAlbums();

    alert(
      `Added ${plan.importedCount} record(s), updated or re-saved ${plan.updatedCount}, ` +
      `and skipped ${plan.skippedCount} record(s) with matching content.`
    );



  } catch (error) {
    console.error("Could not restore the backup:", error);
    alert(
      "The backup could not be restored. Make sure you selected a valid " +
      "AnalogMediaTracker JSON backup."
    );
  } finally {
    restoreBackupFile.value = "";
  }
});
