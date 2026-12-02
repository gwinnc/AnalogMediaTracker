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

function hasOptionalStringFields(record, fields) {
  return fields.every(
    (field) => record[field] === undefined || typeof record[field] === "string"
  );
}

function isValidImages(images) {
  return (
    images === undefined ||
    (
      Array.isArray(images) &&
      images.every(
        (image) => {
          if (
            !image ||
            typeof image !== "object" ||
            typeof image.name !== "string" ||
            typeof image.type !== "string" ||
            typeof image.data !== "string"
          ) {
            return false;
          }

          const dataUrl = image.data.match(
            /^data:(image\/[a-z0-9.+-]+);base64,[a-z0-9+/]+={0,2}$/i
          );
          return (
            image.type.toLowerCase() ===
            (dataUrl ? dataUrl[1].toLowerCase() : "")
          );
        }
      )
    )
  );
}

function isValidPurchasePrice(price) {
  return (
    price === undefined ||
    (typeof price === "string" &&
      (price === "" ||
        (price.trim() !== "" &&
          Number.isFinite(Number(price)) &&
          Number(price) >= 0))) ||
    (typeof price === "number" && Number.isFinite(price) && price >= 0)
  );
}

function normalizedPrice(price) {
  if (price === undefined || price === "") {
    return "";
  }

  const numericPrice = Number(price);
  return Number.isFinite(numericPrice) ? numericPrice : price;
}

function isValidAlbum(album) {
  if (!album || typeof album !== "object" || Array.isArray(album)) {
    return false;
  }

  const commonFieldsAreValid =
    hasOptionalStringFields(album, [
      "genre",
      "owner",
      "storageLocation",
      "notes",
      "loanedTo",
      "loanDate",
      "loanDueDate",
      "createdAt",
      "updatedAt"
    ]) &&
    (album.loanedOut === undefined || typeof album.loanedOut === "boolean") &&
    (album.loanedOut !== true ||
      (typeof album.loanedTo === "string" && album.loanedTo.trim() !== "")) &&
    (album.needsReplacement === undefined ||
      typeof album.needsReplacement === "boolean") &&
    isValidPurchasePrice(album.purchasePrice) &&
    isValidImages(album.images);

  if (!commonFieldsAreValid) {
    return false;
  }

  if (album.mediaType === "movie") {
    return (
      typeof album.id === "string" &&
      album.id.trim() !== "" &&
      typeof album.title === "string" &&
      album.title.trim() !== "" &&
      ["DVD", "Blu-ray", "VHS"].includes(album.format) &&
      hasOptionalStringFields(album, [
        "director",
        "cinematographer",
        "actors",
        "releaseYear"
      ]) &&
      (album.tracks === undefined ||
        (Array.isArray(album.tracks) && album.tracks.every(isValidTrack)))
    );
  }

  return (
    (album.mediaType === undefined || album.mediaType === "vinyl") &&
    typeof album.id === "string" &&
    album.id.trim() !== "" &&
    typeof album.artist === "string" &&
    album.artist.trim() !== "" &&
    typeof album.album === "string" &&
    album.album.trim() !== "" &&
    hasOptionalStringFields(album, [
      "releaseDate",
      "pressingYear",
      "vinylCondition",
      "sleeveCondition",
      "condition"
    ]) &&
    (album.tracks === undefined ||
      (Array.isArray(album.tracks) && album.tracks.every(isValidTrack)))
  );
}

function hasUniqueAlbumIds(albums) {
  const ids = new Set();
  for (const album of albums) {
    if (ids.has(album.id)) {
      return false;
    }
    ids.add(album.id);
  }
  return true;
}

function isStorageQuotaError(error) {
  return (
    error &&
    (
      error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED"
    )
  );
}

function normalizedText(value) {
  return (value || "").trim().toLocaleLowerCase();
}

function albumSignature(album) {
  if (album.mediaType === "movie") {
    return JSON.stringify({
      mediaType: "movie",
      title: normalizedText(album.title),
      format: album.format || "",
      director: normalizedText(album.director),
      cinematographer: normalizedText(album.cinematographer),
      actors: normalizedText(album.actors),
      releaseYear: album.releaseYear || "",
      genre: normalizedText(album.genre),
      owner: normalizedText(album.owner),
      storageLocation: normalizedText(album.storageLocation),
      notes: normalizedText(album.notes),
      loanedOut: album.loanedOut === true,
      loanedTo: normalizedText(album.loanedTo),
      loanDate: album.loanDate || "",
      loanDueDate: album.loanDueDate || "",
      purchasePrice: normalizedPrice(album.purchasePrice),
      images: (album.images || []).map((image) => ({
        name: image.name,
        type: image.type,
        data: image.data
      }))
    });
  }

  const tracks = (album.tracks || [])
    .map((track) => ({
      side: (track.side || "").trim().toUpperCase(),
      trackNumber: track.trackNumber || "",
      title: normalizedText(track.title),
      issue: normalizedText(track.issue)
    }))
    .sort((a, b) =>
      `${a.side}|${a.trackNumber}|${a.title}|${a.issue}`.localeCompare(
        `${b.side}|${b.trackNumber}|${b.title}|${b.issue}`
      )
    );

  return JSON.stringify({
    mediaType: "vinyl",
    artist: normalizedText(album.artist),
    album: normalizedText(album.album),
    releaseDate: album.releaseDate || "",
    pressingYear: album.pressingYear || "",
    vinylCondition: album.vinylCondition || album.condition || "",
    sleeveCondition: album.sleeveCondition || "",
    needsReplacement: album.needsReplacement === true,
    genre: normalizedText(album.genre),
    owner: normalizedText(album.owner),
    storageLocation: normalizedText(album.storageLocation),
    notes: normalizedText(album.notes),
    loanedOut: album.loanedOut === true,
    loanedTo: normalizedText(album.loanedTo),
    loanDate: album.loanDate || "",
    loanDueDate: album.loanDueDate || "",
    purchasePrice: normalizedPrice(album.purchasePrice),
    tracks,
    images: (album.images || []).map((image) => ({
      name: image.name,
      type: image.type,
      data: image.data
    }))
  });
}

function isValidWishlistItem(item) {
  return (
    !!item &&
    typeof item === "object" &&
    !Array.isArray(item) &&
    typeof item.id === "string" &&
    item.id.trim() !== "" &&
    typeof item.title === "string" &&
    item.title.trim() !== "" &&
    ["vinyl", "movie"].includes(item.mediaType) &&
    hasOptionalStringFields(item, [
      "creator",
      "format",
      "notes",
      "createdAt",
      "updatedAt"
    ]) &&
    ["Low", "Normal", "High"].includes(item.priority) &&
    isValidPurchasePrice(item.targetPrice)
  );
}

function wishlistSignature(item) {
  return JSON.stringify({
    mediaType: item.mediaType,
    title: normalizedText(item.title),
    creator: normalizedText(item.creator),
    format: normalizedText(item.format),
    targetPrice: normalizedPrice(item.targetPrice),
    priority: item.priority,
    notes: normalizedText(item.notes)
  });
}

function timestampValue(record) {
  const updatedAt = record && record.updatedAt;
  if (typeof updatedAt !== "string") {
    return null;
  }

  const timestamp = Date.parse(updatedAt);
  return Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString() === updatedAt
    ? timestamp
    : null;
}

function createBackupRestorePlan(
  backupAlbums,
  existingAlbums,
  getSignature = albumSignature
) {
  if (!hasUniqueAlbumIds(backupAlbums)) {
    throw new Error("The backup contains duplicate record IDs.");
  }

  const knownAlbums = [...existingAlbums];
  const indexById = new Map(
    existingAlbums.map((album, index) => [album.id, index])
  );
  const signatureCounts = new Map();
  const operations = [];
  let importedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let skippedNewerCount = 0;
  let skippedTimestampConflictCount = 0;

  function addSignature(album) {
    const signature = getSignature(album);
    signatureCounts.set(signature, (signatureCounts.get(signature) || 0) + 1);
    return signature;
  }

  function removeSignature(album) {
    const signature = getSignature(album);
    const count = signatureCounts.get(signature);
    if (count === 1) {
      signatureCounts.delete(signature);
    } else if (count > 1) {
      signatureCounts.set(signature, count - 1);
    }
  }

  knownAlbums.forEach(addSignature);

  for (const originalAlbum of backupAlbums) {
    const album = {
      ...originalAlbum,
      ...(Array.isArray(originalAlbum.tracks)
        ? { tracks: originalAlbum.tracks.map((track) => ({ ...track })) }
        : {}),
      ...(Array.isArray(originalAlbum.images)
        ? { images: originalAlbum.images.map((image) => ({ ...image })) }
        : {})
    };

    const existingIndex = indexById.get(album.id);

    if (existingIndex !== undefined) {
      const existingAlbum = knownAlbums[existingIndex];

      if (
        getSignature(existingAlbum) === getSignature(album)
      ) {
        skippedCount += 1;
        continue;
      }

      const existingTimestamp = timestampValue(existingAlbum);
      const backupTimestamp = timestampValue(album);

      if (existingTimestamp === null || backupTimestamp === null) {
        skippedCount += 1;
        skippedTimestampConflictCount += 1;
        continue;
      }

      if (backupTimestamp <= existingTimestamp) {
        skippedCount += 1;
        if (backupTimestamp < existingTimestamp) {
          skippedNewerCount += 1;
        } else {
          skippedTimestampConflictCount += 1;
        }
        continue;
      }

      operations.push(album);
      removeSignature(existingAlbum);
      knownAlbums[existingIndex] = album;
      addSignature(album);
      updatedCount += 1;
      continue;
    }

    const signature = getSignature(album);

    if (signatureCounts.has(signature)) {
      skippedCount += 1;
      continue;
    }

    operations.push(album);
    indexById.set(album.id, knownAlbums.length);
    knownAlbums.push(album);
    addSignature(album);
    importedCount += 1;
  }

  return {
    operations,
    importedCount,
    updatedCount,
    skippedCount,
    skippedNewerCount,
    skippedTimestampConflictCount
  };
}

function createWishlistRestorePlan(backupItems, existingItems) {
  return createBackupRestorePlan(
    backupItems,
    existingItems,
    wishlistSignature
  );
}
