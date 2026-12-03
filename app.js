const form = document.querySelector("#album-form");
const tableBody = document.querySelector("#collection-table-body");
const trackList = document.querySelector("#track-list");
const addTrackButton = document.querySelector("#add-track-button");
const saveButton = document.querySelector("#save-album-button");
const cancelEditButton = document.querySelector("#cancel-edit-button");
const formHeading = document.querySelector("#add-record-heading");
const collectionSearch = document.querySelector("#collection-search");
const collectionSort = document.querySelector("#collection-sort");
const replacementFilter = document.querySelector("#replacement-filter");
const genreFilter = document.querySelector("#genre-filter");
const ownerFilter = document.querySelector("#owner-filter");
const loanFilter = document.querySelector("#loan-filter");
const collectionSummary = document.querySelector("#collection-summary");
const collectionSection = document.querySelector("#collection-section");
const collectionDashboardContent = document.querySelector(
  "#collection-dashboard-content"
);
const storageWarning = document.querySelector("#storage-warning");
const collectionError = document.querySelector("#collection-error");
const exportCsvButton = document.querySelector("#export-csv-button");
const printInventoryButton = document.querySelector("#print-inventory-button");
const shareInventoryPrintButton = document.querySelector(
  "#share-inventory-print-button"
);
const iosPrintHelp = document.querySelector("#ios-print-help");
const shoppingViewToggle = document.querySelector("#shopping-view-toggle");
const tableViewToggle = document.querySelector("#table-view-toggle");
const galleryViewToggle = document.querySelector("#gallery-view-toggle");
const artistInput = document.querySelector("#artist");
const collectionTableView = document.querySelector("#collection-table-view");
const collectionGallery = document.querySelector("#collection-gallery");
const collectionViewContent = document.querySelector(".collection-view-content");
const artistLetterNav = document.querySelector("#artist-letter-nav");
const addRecordPanel = document.querySelector("#add-record-panel");
const addRecordSummary = document.querySelector("#add-record-summary");
const collectionHeading = document.querySelector("#collection-heading");
const vinylCatalogToggle = document.querySelector("#vinyl-catalog-toggle");
const movieCatalogToggle = document.querySelector("#movie-catalog-toggle");
const wishlistToggle = document.querySelector("#wishlist-toggle");
const wishlistSection = document.querySelector("#wishlist-section");
const wishlistSummary = document.querySelector("#wishlist-summary");
const wishlistError = document.querySelector("#wishlist-error");
const wishlistSearch = document.querySelector("#wishlist-search");
const wishlistMediaFilter = document.querySelector("#wishlist-media-filter");
const wishlistSort = document.querySelector("#wishlist-sort");
const wishlistTableBody = document.querySelector("#wishlist-table-body");
const wishlistLoadMoreButton = document.querySelector("#wishlist-load-more");
const wishlistFormPanel = document.querySelector("#wishlist-form-panel");
const wishlistFormSummary = document.querySelector("#wishlist-form-summary");
const wishlistForm = document.querySelector("#wishlist-form");
const saveWishlistItemButton = document.querySelector("#save-wishlist-item");
const cancelWishlistEditButton = document.querySelector("#cancel-wishlist-edit");
const wishlistConversionNote = document.querySelector(
  "#wishlist-conversion-note"
);
const recordNotesDetails = document.querySelector("#record-notes-details");
const loanDetails = document.querySelector("#loan-details");
const loanedOutInput = document.querySelector("#loaned-out");
const loanFields = document.querySelector("#loan-fields");
const loanedToInput = document.querySelector("#loaned-to");
const vinylFields = document.querySelector("#vinyl-fields");
const movieFields = document.querySelector("#movie-fields");
const vinylTableHeader = document.querySelector("#vinyl-table-header");
const movieTableHeader = document.querySelector("#movie-table-header");
const replacementFilterField = document.querySelector("#replacement-filter-field");
const coverImageLabel = document.querySelector("#cover-image-label");
const themeToggle = document.querySelector("#theme-toggle");
const themeSystemButton = document.querySelector("#theme-system-button");
const themeModeStatus = document.querySelector("#theme-mode-status");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
const themePreferenceKey = "analog-media-tracker-theme";
const collectionViewPreferenceKey = "analog-media-tracker-view";
const undoDeleteNotice = document.querySelector("#undo-delete-notice");
const undoDeleteMessage = document.querySelector("#undo-delete-message");
const undoDeleteButton = document.querySelector("#undo-delete-button");

const isIosDevice =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandaloneApp =
  navigator.standalone === true ||
  window.matchMedia("(display-mode: standalone)").matches;

if (isIosDevice && isStandaloneApp) {
  iosPrintHelp.hidden = false;
  shareInventoryPrintButton.hidden = false;
}

let themePreference = "system";
let undoDeleteAlbum = null;
let undoDeleteTimer = null;
let collectionViewMode = "table";
let catalogMode = "vinyl";
let activeSection = "collection";
let editingWishlistItemId = null;
let promotingWishlistItemId = null;
let wishlistVisibleCount = 50;
const wishlistPageSize = 50;

try {
  const savedCollectionView = localStorage.getItem(collectionViewPreferenceKey);
  if (savedCollectionView === "table" || savedCollectionView === "gallery") {
    collectionViewMode = savedCollectionView;
  }
} catch (error) {
  console.error("Could not read the saved collection view:", error);
}

function getRecordType(record) {
  return record.mediaType === "movie" ? "movie" : "vinyl";
}

function getDashboardBreakdown(records, field) {
  const counts = new Map();
  for (const record of records) {
    const label = (record[field] || "").trim() || "Not specified";
    const key = label.toLocaleLowerCase();
    const entry = counts.get(key) || { label, count: 0 };
    entry.count += 1;
    counts.set(key, entry);
  }

  return [...counts.values()]
    .sort((first, second) =>
      second.count - first.count ||
      first.label.localeCompare(second.label, undefined, { sensitivity: "base" })
    )
    .slice(0, 5);
}

function renderCollectionDashboard(records) {
  collectionDashboardContent.replaceChildren();

  const vinylRecords = records.filter(
    (record) => getRecordType(record) === "vinyl"
  );
  const movieRecords = records.filter(
    (record) => getRecordType(record) === "movie"
  );
  const totalCost = records.reduce((total, record) => {
    const price = Number(record.purchasePrice);
    return Number.isFinite(price) && price >= 0 ? total + price : total;
  }, 0);
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recentlyEdited = records.filter((record) => {
    const createdAt = Date.parse(record.createdAt);
    const updatedAt = Date.parse(record.updatedAt);
    return (
      Number.isFinite(createdAt) &&
      Number.isFinite(updatedAt) &&
      updatedAt > createdAt &&
      updatedAt >= thirtyDaysAgo
    );
  });
  const metrics = [
    ["Total items", records.length],
    ["Vinyl records", vinylRecords.length],
    ["Movies", movieRecords.length],
    [
      "Total recorded cost",
      new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "USD"
      }).format(totalCost)
    ],
    [
      "Vinyl needing replacement",
      vinylRecords.filter((record) => record.needsReplacement === true).length
    ],
    ["Edited in the last 30 days", recentlyEdited.length]
  ];
  const metricGrid = document.createElement("div");
  metricGrid.className = "dashboard-metrics";

  for (const [label, value] of metrics) {
    const metric = document.createElement("article");
    metric.className = "dashboard-metric";
    const metricLabel = document.createElement("span");
    metricLabel.textContent = label;
    const metricValue = document.createElement("strong");
    metricValue.textContent = value;
    metric.append(metricLabel, metricValue);
    metricGrid.appendChild(metric);
  }
  collectionDashboardContent.appendChild(metricGrid);

  const breakdownGrid = document.createElement("div");
  breakdownGrid.className = "dashboard-breakdowns";
  for (const [title, field] of [["Top genres", "genre"], ["Top owners", "owner"]]) {
    const panel = document.createElement("div");
    panel.className = "dashboard-panel";
    const heading = document.createElement("h3");
    heading.textContent = title;
    const list = document.createElement("ul");
    const entries = getDashboardBreakdown(records, field);

    if (entries.length === 0) {
      const emptyEntry = document.createElement("li");
      emptyEntry.textContent = "No records yet";
      list.appendChild(emptyEntry);
    } else {
      for (const entry of entries) {
        const item = document.createElement("li");
        item.textContent = `${entry.label}: ${entry.count}`;
        list.appendChild(item);
      }
    }

    panel.append(heading, list);
    breakdownGrid.appendChild(panel);
  }
  collectionDashboardContent.appendChild(breakdownGrid);

  const recentPanel = document.createElement("div");
  recentPanel.className = "dashboard-panel";
  const recentHeading = document.createElement("h3");
  recentHeading.textContent = "Recently added or edited";
  const recentList = document.createElement("ul");
  recentList.className = "dashboard-recent-list";
  const recentRecords = records
    .map((record) => ({
      record,
      timestamp: Date.parse(record.updatedAt || record.createdAt)
    }))
    .filter((entry) => Number.isFinite(entry.timestamp))
    .sort((first, second) => second.timestamp - first.timestamp)
    .slice(0, 5);

  if (recentRecords.length === 0) {
    const emptyEntry = document.createElement("li");
    emptyEntry.textContent = "No recent activity";
    recentList.appendChild(emptyEntry);
  } else {
    for (const { record, timestamp } of recentRecords) {
      const isMovie = getRecordType(record) === "movie";
      const title = isMovie ? record.title : record.album;
      const creator = isMovie ? record.director : record.artist;
      const item = document.createElement("li");
      item.textContent =
        `${isMovie ? "Movie" : "Vinyl"}: ${title || "Untitled"}` +
        `${creator ? ` — ${creator}` : ""} · ` +
        new Date(timestamp).toLocaleDateString();
      recentList.appendChild(item);
    }
  }

  recentPanel.append(recentHeading, recentList);
  collectionDashboardContent.appendChild(recentPanel);
}

function setCatalogMode(mode, render = true) {
  catalogMode = mode;
  activeSection = "collection";
  collectionSection.hidden = false;
  addRecordPanel.hidden = false;
  wishlistSection.hidden = true;
  const isMovies = mode === "movie";

  vinylCatalogToggle.setAttribute("aria-pressed", String(!isMovies));
  movieCatalogToggle.setAttribute("aria-pressed", String(isMovies));
  wishlistToggle.setAttribute("aria-pressed", "false");
  vinylFields.hidden = isMovies;
  vinylFields.disabled = isMovies;
  movieFields.hidden = !isMovies;
  movieFields.disabled = !isMovies;
  vinylTableHeader.hidden = isMovies;
  movieTableHeader.hidden = !isMovies;
  replacementFilterField.hidden = isMovies;
  shoppingViewToggle.hidden = isMovies || collectionViewMode === "gallery";
  collectionTableView.classList.toggle("movie-catalog", isMovies);
  if (isMovies) {
    tableBody.closest(".table-wrapper").classList.remove("shopping-view");
    shoppingViewToggle.setAttribute("aria-pressed", "false");
    shoppingViewToggle.textContent = "Shopping view";
  }
  collectionHeading.textContent = isMovies
    ? "My Movie Collection"
    : "My Vinyl Collection";
  addRecordSummary.textContent = isMovies ? "Add a movie" : "Add a record";
  formHeading.textContent = isMovies ? "Add a Movie" : "Add a Record";
  saveButton.textContent = isMovies ? "Save Movie" : "Save Record";
  coverImageLabel.textContent = isMovies ? "Movie cover art" : "Album Art";
  collectionSearch.placeholder = isMovies
    ? "Search title, director, actors, genre, or format"
    : "Search artist, album, track, or issue";

  const sortLabels = isMovies
    ? ["Director (A–Z)", "Title (A–Z)", "Release year (newest first)", "Release year (oldest first)"]
    : ["Artist (A–Z)", "Album (A–Z)", "Pressing year (newest first)", "Pressing year (oldest first)"];
  const sortOptions = [...collectionSort.options];
  sortOptions[0].textContent = sortLabels[0];
  sortOptions[1].textContent = sortLabels[1];
  sortOptions[2].textContent = sortLabels[2];
  sortOptions[3].textContent = sortLabels[3];

  if (render) {
    renderAlbums().catch((error) => {
      console.error("Could not change catalog:", error);
    });
  }
}

function showWishlist() {
  if (editingAlbumId !== null || promotingWishlistItemId !== null) {
    return;
  }

  activeSection = "wishlist";
  collectionSection.hidden = true;
  addRecordPanel.hidden = true;
  wishlistSection.hidden = false;
  vinylCatalogToggle.setAttribute("aria-pressed", "false");
  movieCatalogToggle.setAttribute("aria-pressed", "false");
  wishlistToggle.setAttribute("aria-pressed", "true");
  renderWishlist().catch((error) => {
    console.error("Could not load the wishlist:", error);
  });
}

try {
  const savedThemePreference = localStorage.getItem(themePreferenceKey);
  if (savedThemePreference === "light" || savedThemePreference === "dark") {
    themePreference = savedThemePreference;
  }
} catch (error) {
  console.error("Could not read the saved theme preference:", error);
}

function applyTheme(preference, persist = false) {
  themePreference = preference;
  const isDark =
    preference === "system" ? systemTheme.matches : preference === "dark";

  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeToggle.checked = isDark;
  themeSystemButton.disabled = preference === "system";
  themeModeStatus.textContent =
    preference === "system"
      ? `Using system theme (${isDark ? "dark" : "light"})`
      : `${isDark ? "Dark" : "Light"} theme selected`;
  themeColorMeta.content = isDark ? "#151311" : "#f5f1e8";

  if (persist) {
    try {
      if (preference === "system") {
        localStorage.removeItem(themePreferenceKey);
      } else {
        localStorage.setItem(themePreferenceKey, preference);
      }
    } catch (error) {
      console.error("Could not save the theme preference:", error);
      themeModeStatus.textContent =
        "Theme changed, but the preference could not be saved.";
    }
  }
}

applyTheme(themePreference);

themeToggle.addEventListener("change", () => {
  applyTheme(themeToggle.checked ? "dark" : "light", true);
});

themeSystemButton.addEventListener("click", () => {
  applyTheme("system", true);
});

systemTheme.addEventListener("change", () => {
  if (themePreference === "system") {
    applyTheme("system");
  }
});

function showUndoDeleteNotice(album) {
  if (undoDeleteTimer !== null) {
    clearTimeout(undoDeleteTimer);
  }

  undoDeleteAlbum = album;
  const isMovie = getRecordType(album) === "movie";
  const title = isMovie ? album.title : album.album;
  const creator = isMovie ? album.director : album.artist;
  undoDeleteMessage.textContent =
    `Deleted "${title}"${creator ? ` by ${creator}` : ""}.`;
  undoDeleteNotice.hidden = false;
  undoDeleteButton.disabled = false;
  undoDeleteTimer = window.setTimeout(() => {
    undoDeleteAlbum = null;
    undoDeleteNotice.hidden = true;
    undoDeleteTimer = null;
  }, 10000);
}

undoDeleteButton.addEventListener("click", async () => {
  const album = undoDeleteAlbum;
  if (!album) {
    return;
  }

  if (undoDeleteTimer !== null) {
    clearTimeout(undoDeleteTimer);
    undoDeleteTimer = null;
  }
  undoDeleteButton.disabled = true;

  try {
    await saveAlbum(album);
  } catch (error) {
    console.error("Could not undo record deletion:", error);
    undoDeleteButton.disabled = false;
    showUndoDeleteNotice(album);
    alert("The deleted record could not be restored. Please try again.");
    return;
  }

  undoDeleteAlbum = null;
  undoDeleteNotice.hidden = true;
  undoDeleteButton.disabled = false;

  try {
    await renderAlbums();
  } catch (error) {
    console.error("Could not refresh the collection after undo:", error);
    alert("The record was restored, but the collection could not be refreshed.");
  }
});


let editingAlbumId = null;
let wasNeedsReplacementWhenEditing = false;

function createRecordId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  return `record-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function updateStorageEstimate() {
  const stats = document.querySelector("#collection-stats");
  if (!stats || !navigator.storage || !navigator.storage.estimate) {
    storageWarning.hidden = true;
    return;
  }

  try {
    const estimate = await navigator.storage.estimate();
    if (!Number.isFinite(estimate.usage) || !Number.isFinite(estimate.quota)) {
      storageWarning.hidden = true;
      return;
    }

    storageWarning.hidden =
      estimate.quota <= 0 || estimate.usage / estimate.quota < 0.9;
    if (!storageWarning.hidden) {
      storageWarning.textContent =
        "Browser storage is running low. Export a backup and clear space to help avoid save failures.";
    }

    const usedMegabytes = estimate.usage / (1024 * 1024);
    const totalMegabytes = estimate.quota / (1024 * 1024);
    const storageText =
      `Browser storage: ${usedMegabytes < 0.1 ? "<0.1" : usedMegabytes.toFixed(1)} MB used`;
    const existingText = stats.textContent;
    stats.textContent =
      existingText && totalMegabytes > 0
        ? `${existingText} · ${storageText}`
        : storageText;
  } catch (error) {
    storageWarning.hidden = true;
    console.warn("Could not estimate browser storage:", error);
  }
}

function showCollectionError() {
  collectionError.textContent =
    "The collection could not be read from browser storage. Your records have not been deleted. Check browser storage and reload the app.";
  collectionError.hidden = false;
}

function createTrackRow(track = {}) {
  const previousRows = [...trackList.querySelectorAll(".track-row")];

  const previousSideInput = previousRows.length
    ? previousRows[previousRows.length - 1].querySelector('[name="side"]')
    : null;

  const defaultSide = previousSideInput
    ? previousSideInput.value.trim().toUpperCase() || "A"
    : "A";

  function getNextTrackNumber(side, rowsToCheck) {
    const numbers = rowsToCheck
      .filter((existingRow) => {
        const existingSide = existingRow
          .querySelector('[name="side"]')
          .value.trim()
          .toUpperCase();

        return existingSide === side;
      })
      .map((existingRow) =>
        Number(existingRow.querySelector('[name="trackNumber"]').value)
      )
      .filter((number) => Number.isInteger(number) && number > 0);

    return numbers.length ? Math.max(...numbers) + 1 : 1;
  }

  const initialSide = (track.side || defaultSide).trim().toUpperCase();
  const nextNumber = getNextTrackNumber(initialSide, previousRows);
  const initialTrackNumber =
    track.trackNumber !== undefined && track.trackNumber !== ""
      ? track.trackNumber
      : String(nextNumber);

  const row = document.createElement("fieldset");
  row.className = "track-row";

  const legend = document.createElement("legend");
  legend.textContent = "Track";
  row.appendChild(legend);

  row.append(
    createField("Side", "side", "text", initialSide),
    createField(
      "Track number",
      "trackNumber",
      "number",
      initialTrackNumber,
      "1"
    ),
    createField("Song title", "title", "text", track.title || ""),
    createField(
      "Issue or scratch notes",
      "issue",
      "text",
      track.issue || "None"
    )

  );

  const sideInput = row.querySelector('[name="side"]');
  const trackNumberInput = row.querySelector('[name="trackNumber"]');

  sideInput.addEventListener("change", () => {
    const newSide = sideInput.value.trim().toUpperCase();
    sideInput.value = newSide;

    const otherRows = [...trackList.querySelectorAll(".track-row")]
      .filter((existingRow) => existingRow !== row);

    trackNumberInput.value = getNextTrackNumber(newSide, otherRows);
  });

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.textContent = "Remove Track";
  removeButton.addEventListener("click", () => row.remove());

  row.appendChild(removeButton);
  return row;
}


function createField(labelText, name, type, value = "", placeholder = "") {
  const label = document.createElement("label");
  label.textContent = labelText;

  const input = document.createElement("input");
  input.name = name;
  input.type = type;
  input.value = value;
  input.placeholder = placeholder;

  label.appendChild(input);
  return label;
}

function addCell(row, text) {
  const cell = document.createElement("td");
  cell.textContent = text || "—";
  row.appendChild(cell);
}

function toTitleCase(text) {
  return text
    .toLocaleLowerCase()
    .replace(/(^|[\s-])([\p{L}\p{N}])/gu, (_, boundary, character) =>
      boundary + character.toLocaleUpperCase()
    );
}

function getTrackData() {
  return [...trackList.querySelectorAll(".track-row")]
    .map((row) => {
      const value = (name) =>
        row.querySelector(`[name="${name}"]`).value.trim();

      return {
        side: value("side").toUpperCase(),
        trackNumber: value("trackNumber"),
        title: toTitleCase(value("title")),
        issue: value("issue")
      };
    })
    .filter(
      (track) =>
        track.title ||
        (track.issue && track.issue.trim().toLowerCase() !== "none")
    )
    .sort((first, second) => {
      const sideOrder = first.side.localeCompare(second.side, undefined, {
        sensitivity: "base",
        numeric: true
      });

      if (sideOrder !== 0) return sideOrder;

      return first.trackNumber.localeCompare(second.trackNumber, undefined, {
        numeric: true
      });
    });

}


function summarizeIssues(tracks = []) {
  return tracks
        .filter(
      (track) =>
        track.issue &&
        track.issue.trim().toLowerCase() !== "none"
    )
    .map((track) => {
      const location = [
        track.side ? `Side ${track.side}` : "",
        track.trackNumber ? `Track ${track.trackNumber}` : "",
        track.title
      ]
        .filter(Boolean)
        .join(", ");

      return `${location}: ${track.issue}`;
    })
    .join("; ");
}

function updateGenreFilter(albums) {
  const selectedGenre = genreFilter.value;

  const genres = [
    ...new Map(
      albums
        .map((album) => (album.genre || "").trim())
        .filter(Boolean)
        .map((genre) => [genre.toLocaleLowerCase(), genre])
    ).values()
  ].sort((first, second) =>
    first.localeCompare(second, undefined, { sensitivity: "base" })
  );

  genreFilter.replaceChildren(new Option("All genres", ""));

  for (const genre of genres) {
    genreFilter.add(new Option(genre, genre));
  }

  // Preserve the selection if that genre is still in the collection.
  genreFilter.value =
    genres.find(
      (genre) =>
        genre.toLocaleLowerCase() === selectedGenre.toLocaleLowerCase()
    ) || "";
}

function updateOwnerFilter(albums) {
  const selectedOwner = ownerFilter.value;

  const owners = [
    ...new Map(
      albums
        .map((album) => (album.owner || "").trim())
        .filter(Boolean)
        .map((owner) => [owner.toLocaleLowerCase(), owner])
    ).values()
  ].sort((first, second) =>
    first.localeCompare(second, undefined, { sensitivity: "base" })
  );

  ownerFilter.replaceChildren(new Option("All owners", ""));

  for (const owner of owners) {
    ownerFilter.add(new Option(owner, owner));
  }

  ownerFilter.value =
    owners.find(
      (owner) =>
        owner.toLocaleLowerCase() === selectedOwner.toLocaleLowerCase()
    ) || "";
}


function albumMatchesFilters(album, searchTerm, selectedGenre, selectedOwner) {
  const searchableFields = getRecordType(album) === "movie"
    ? [
      album.title,
      album.director,
      album.cinematographer,
      album.actors,
      album.format,
      album.releaseYear,
      album.genre,
      album.owner,
      album.storageLocation,
      album.notes,
      album.loanedTo
    ]
    : [
      album.artist,
      album.album,
      album.genre,
      album.owner,
      album.storageLocation,
      album.notes,
      album.loanedTo,
      ...(album.tracks || []).flatMap((track) => [track.title, track.issue])
    ];
  const searchableText = searchableFields
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const matchesSearch = searchableText.includes(searchTerm);
  const matchesReplacement =
    getRecordType(album) === "movie" ||
    replacementFilter.value === "all" ||
    album.needsReplacement === true;
  const matchesGenre =
    !selectedGenre ||
    (album.genre || "").trim().toLocaleLowerCase() === selectedGenre;
  const matchesOwner =
    !selectedOwner ||
    (album.owner || "").trim().toLocaleLowerCase() === selectedOwner;
  const matchesLoan =
    loanFilter.value === "all" ||
    (loanFilter.value === "loaned"
      ? album.loanedOut === true
      : album.loanedOut !== true);

  return (
    matchesSearch &&
    matchesReplacement &&
    matchesGenre &&
    matchesOwner &&
    matchesLoan
  );
}

function getArtistSortName(artist) {
  return (artist || "").trim().replace(/^the\s+/i, "");
}

function compareAlbums(first, second, sortMode) {
      if (sortMode === "updated-desc") {
      const firstUpdated = Date.parse(first.updatedAt);
      const secondUpdated = Date.parse(second.updatedAt);

      // Keep albums without a valid update timestamp at the end.
      if (!Number.isFinite(firstUpdated) && Number.isFinite(secondUpdated)) return 1;
      if (Number.isFinite(firstUpdated) && !Number.isFinite(secondUpdated)) return -1;

      return (Number.isFinite(secondUpdated) ? secondUpdated : 0) -
        (Number.isFinite(firstUpdated) ? firstUpdated : 0);
    }
    
    if (sortMode === "created-desc") {
      const firstCreated = Date.parse(first.createdAt);
      const secondCreated = Date.parse(second.createdAt);

      // Keep albums without a valid creation timestamp at the end.
      if (!Number.isFinite(firstCreated) && Number.isFinite(secondCreated)) return 1;
      if (Number.isFinite(firstCreated) && !Number.isFinite(secondCreated)) return -1;

      return (Number.isFinite(secondCreated) ? secondCreated : 0) -
        (Number.isFinite(firstCreated) ? firstCreated : 0);
    }

    if (sortMode === "album-asc") {
      const firstTitle = getRecordType(first) === "movie" ? first.title : first.album;
      const secondTitle = getRecordType(second) === "movie" ? second.title : second.album;
      return (firstTitle || "").localeCompare(secondTitle || "", undefined, {
        sensitivity: "base",
        numeric: true
      });
    } 

    if (sortMode === "genre-asc") {
      const firstGenre = (first.genre || "").trim();
      const secondGenre = (second.genre || "").trim();

      // Keep albums with no genre at the end.
      if (!firstGenre && secondGenre) return 1;
      if (firstGenre && !secondGenre) return -1;

      return firstGenre.localeCompare(secondGenre, undefined, {
        sensitivity: "base",
        numeric: true
      });
    }

    if (sortMode === "year-desc" || sortMode === "year-asc") {
      const firstYear = Number(
        getRecordType(first) === "movie" ? first.releaseYear : first.pressingYear
      ) || 0;
      const secondYear = Number(
        getRecordType(second) === "movie" ? second.releaseYear : second.pressingYear
      ) || 0;

      // Keep albums with no pressing year at the end.
      if (!firstYear && secondYear) return 1;
      if (firstYear && !secondYear) return -1;

      return sortMode === "year-desc"
        ? secondYear - firstYear
        : firstYear - secondYear;
    }

    const firstCreator = getRecordType(first) === "movie" ? first.director : first.artist;
    const secondCreator = getRecordType(second) === "movie" ? second.director : second.artist;
    return getArtistSortName(firstCreator).localeCompare(
    getArtistSortName(secondCreator),
    undefined,
    {
      sensitivity: "base",
      numeric: true
    }
  );

}
function getArtistInitial(artist) {
  const name = (artist || "").trim().replace(/^the\s+/i, "");
  const initial = name.charAt(0).toLocaleUpperCase();
  return /^[A-Z]$/.test(initial) ? initial : "#";
}


function updateArtistLetterNav(albums, sortMode) {
  artistLetterNav.replaceChildren();

  if (
    catalogMode === "movie" ||
    sortMode !== "artist-asc" ||
    albums.length === 0
  ) {
    artistLetterNav.hidden = true;
    return;
  }

  const letters = [...new Set(
    albums.map((album) => getArtistInitial(album.artist))
  )];

  for (const letter of letters) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = letter;
    button.setAttribute(
      "aria-label",
      letter === "#"
        ? "Jump to artists starting with a number or symbol"
        : `Jump to artists starting with ${letter}`
    );

    button.addEventListener("click", () => {
      const targetContainer = collectionViewMode === "gallery"
        ? collectionGallery
        : tableBody;
      const target = targetContainer.querySelector(
        `[data-artist-initial="${letter}"]`
      );
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    artistLetterNav.appendChild(button);
  }

  artistLetterNav.hidden = false;
}

function openAlbumImageViewer(images, initialIndex = 0) {
  let currentIndex = initialIndex;

  const dialog = document.createElement("dialog");
  dialog.className = "album-art-viewer";
  dialog.setAttribute("aria-label", "Album art viewer");

  const controls = document.createElement("div");
  controls.className = "album-art-viewer-controls";

  const previousButton = document.createElement("button");
  previousButton.type = "button";
  previousButton.textContent = "Previous";

  const imageCount = document.createElement("span");

  const nextButton = document.createElement("button");
  nextButton.type = "button";
  nextButton.textContent = "Next";

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "Close";

  const largeImage = document.createElement("img");
  largeImage.className = "album-art-viewer-image";

  function showCurrentImage() {
    const image = images[currentIndex];
    largeImage.src = image.data;
    largeImage.alt = image.name;
    imageCount.textContent = `${currentIndex + 1} of ${images.length}`;
    previousButton.disabled = currentIndex === 0;
    nextButton.disabled = currentIndex === images.length - 1;
  }

  previousButton.addEventListener("click", () => {
    if (currentIndex > 0) {
      currentIndex -= 1;
      showCurrentImage();
    }
  });

  nextButton.addEventListener("click", () => {
    if (currentIndex < images.length - 1) {
      currentIndex += 1;
      showCurrentImage();
    }
  });

  closeButton.addEventListener("click", () => dialog.close());
  controls.append(previousButton, imageCount, nextButton, closeButton);
  dialog.append(controls, largeImage);
  document.body.appendChild(dialog);

  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  showCurrentImage();
  dialog.showModal();
}

function renderAlbumGallery(albums, searchTerm) {
  collectionGallery.replaceChildren();

  if (albums.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "collection-gallery-empty";
    emptyMessage.textContent = searchTerm
      ? "No records match your search."
      : "Your collection is empty.";
    collectionGallery.appendChild(emptyMessage);
    return;
  }

  for (const album of albums) {
    const isMovie = getRecordType(album) === "movie";
    const card = document.createElement("article");
    card.className = "album-gallery-card";
    card.dataset.artistInitial = getArtistInitial(
      isMovie ? album.director : album.artist
    );
    card.setAttribute("role", "listitem");

    const albumImages = Array.isArray(album.images) ? album.images : [];
    const coverData = albumImages[0]?.data;

    if (coverData) {
      const coverButton = document.createElement("button");
      coverButton.type = "button";
      coverButton.className = "album-gallery-cover-button";
      const recordTitle = isMovie ? album.title : album.album;
      coverButton.setAttribute("aria-label", `View cover art for ${recordTitle || "record"}`);

      const coverImage = document.createElement("img");
      coverImage.src = coverData;
      coverImage.alt = `Cover art for ${recordTitle || "record"}`;
      coverImage.loading = "lazy";
      coverButton.appendChild(coverImage);
      coverButton.addEventListener("click", () => {
        openAlbumImageViewer(albumImages);
      });
      card.appendChild(coverButton);
    } else {
      const coverPlaceholder = document.createElement("div");
      coverPlaceholder.className = "album-gallery-cover-placeholder";
      coverPlaceholder.setAttribute("role", "img");
      coverPlaceholder.setAttribute("aria-label", "No cover art");
      coverPlaceholder.textContent = "No cover art";
      card.appendChild(coverPlaceholder);
    }

    const content = document.createElement("div");
    content.className = "album-gallery-content";

    const title = document.createElement("h3");
    title.textContent = isMovie
      ? album.title || "Untitled movie"
      : album.album || "Untitled album";

    const artist = document.createElement("p");
    artist.className = "album-gallery-artist";
    artist.textContent = isMovie
      ? album.director || "Director not recorded"
      : album.artist || "Unknown artist";
    content.append(title, artist);

    appendLoanBadge(content, album);

    if (album.needsReplacement) {
      const replacementBadge = document.createElement("span");
      replacementBadge.className = "album-gallery-badge";
      replacementBadge.textContent = "Needs replacement";
      content.appendChild(replacementBadge);
    }

    const metadata = isMovie
      ? [
        ["Format", album.format],
        ["Release year", album.releaseYear],
        ["Cinematographer", album.cinematographer],
        ["Actors", album.actors],
        ["Genre", album.genre],
        ["Owner", album.owner]
      ].filter(([, value]) => value)
      : [
        ["Pressing year", album.pressingYear],
        ["Genre", album.genre],
        ["Condition", album.vinylCondition || album.condition],
        ["Owner", album.owner]
      ].filter(([, value]) => value);

    if (metadata.length > 0) {
      const metadataList = document.createElement("dl");
      metadataList.className = "album-gallery-metadata";

      for (const [label, value] of metadata) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = value;
        metadataList.append(term, description);
      }

      content.appendChild(metadataList);
    }

    appendRecordNote(content, album);

    const actions = document.createElement("div");
    actions.className = "album-gallery-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "album-gallery-edit";
    editButton.textContent = "View / Edit";
    editButton.addEventListener("click", () => loadAlbumForEditing(album));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "album-gallery-delete";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => {
      deleteAlbumFromCollection(album);
    });

    const returnButton = createReturnButton(album);
    actions.append(editButton);
    if (returnButton) actions.appendChild(returnButton);
    actions.appendChild(deleteButton);
    content.appendChild(actions);
    card.appendChild(content);
    collectionGallery.appendChild(card);
  }
}

function appendLoanBadge(container, record) {
  if (!record.loanedOut) return;

  const badge = document.createElement("span");
  badge.className = "loan-badge";
  badge.textContent = "On loan";
  badge.title = `On loan to ${record.loanedTo}`;
  container.appendChild(badge);
}

function appendRecordNote(container, record) {
  if (!record.notes) return;

  const note = document.createElement("span");
  note.className = "record-note-preview";
  note.textContent = `Notes: ${record.notes}`;
  container.appendChild(note);
}

function createReturnButton(record) {
  if (!record.loanedOut) return null;

  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Mark returned";
  button.addEventListener("click", async () => {
    const confirmed = window.confirm(
      `Mark "${record.title || record.album}" as returned?`
    );
    if (!confirmed) return;

    try {
      await saveAlbum({
        ...record,
        loanedOut: false,
        loanedTo: "",
        loanDate: "",
        loanDueDate: ""
      });
      await renderAlbums();
    } catch (error) {
      console.error("Could not mark the record as returned:", error);
      alert("The record could not be marked as returned. Please try again.");
    }
  });
  return button;
}

async function deleteAlbumFromCollection(album) {
  const isMovie = getRecordType(album) === "movie";
  const recordTitle = isMovie ? album.title : album.album;
  const creator = isMovie ? album.director : album.artist;
  const confirmed = window.confirm(
    `Delete "${recordTitle}"${creator ? ` by ${creator}` : ""}? ` +
    "You can undo this for 10 seconds."
  );

  if (!confirmed) {
    return;
  }

  try {
    await deleteAlbum(album.id);
  } catch (error) {
    console.error("Could not delete record:", error);
    alert(
      isStorageQuotaError(error)
        ? "The record could not be deleted because browser storage is unavailable."
        : "The record could not be deleted. Please try again."
    );
    return;
  }

  showUndoDeleteNotice(album);

  try {
    await renderAlbums();
  } catch (error) {
    console.error("Could not refresh the collection after deletion:", error);
    alert("The record was deleted, but the collection could not be refreshed.");
  }
}

function formatWishlistPrice(price) {
  if (price === "" || price === null || price === undefined) {
    return "—";
  }
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD"
  }).format(Number(price));
}

async function renderWishlist() {
  let wishlistItems;
  try {
    wishlistItems = await getWishlistItems();
    wishlistError.hidden = true;
  } catch (error) {
    wishlistError.textContent =
      "The wishlist could not be read from browser storage. Your items have not been deleted.";
    wishlistError.hidden = false;
    throw error;
  }

  const searchTerm = wishlistSearch.value.trim().toLocaleLowerCase();
  const mediaFilter = wishlistMediaFilter.value;
  const matchingItems = wishlistItems.filter((item) => {
    const searchableText = [
      item.title,
      item.creator,
      item.format,
      item.priority,
      item.notes
    ].join(" ").toLocaleLowerCase();
    return (
      (!searchTerm || searchableText.includes(searchTerm)) &&
      (!mediaFilter || item.mediaType === mediaFilter)
    );
  });

  matchingItems.sort((first, second) => {
    if (wishlistSort.value === "title-asc") {
      return first.title.localeCompare(second.title, undefined, {
        sensitivity: "base",
        numeric: true
      });
    }

    if (wishlistSort.value === "priority-desc") {
      const priority = { High: 3, Normal: 2, Low: 1 };
      return (
        priority[second.priority] - priority[first.priority] ||
        first.title.localeCompare(second.title, undefined, {
          sensitivity: "base"
        })
      );
    }

    const firstAdded = Date.parse(first.createdAt);
    const secondAdded = Date.parse(second.createdAt);
    return (
      (Number.isFinite(secondAdded) ? secondAdded : 0) -
      (Number.isFinite(firstAdded) ? firstAdded : 0)
    );
  });

  const visibleItems = matchingItems.slice(0, wishlistVisibleCount);
  wishlistSummary.textContent =
    `Showing ${visibleItems.length} of ${matchingItems.length} matching items` +
    (matchingItems.length !== wishlistItems.length
      ? ` · ${wishlistItems.length} total`
      : "");
  wishlistTableBody.replaceChildren();

  if (visibleItems.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 9;
    cell.textContent = wishlistItems.length === 0
      ? "Your wishlist is empty. Add an item below."
      : "No wishlist items match your search or filter.";
    row.appendChild(cell);
    wishlistTableBody.appendChild(row);
  }

  for (const item of visibleItems) {
    const row = document.createElement("tr");
    row.dataset.wishlistId = item.id;
    const values = [
      item.mediaType === "movie" ? "Movie" : "Vinyl",
      item.title,
      item.creator || "—",
      item.format || "—",
      formatWishlistPrice(item.targetPrice),
      item.priority,
      item.notes || "—",
      Number.isFinite(Date.parse(item.createdAt))
        ? new Date(item.createdAt).toLocaleDateString()
        : "—"
    ];

    for (const value of values) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    }

    const actions = document.createElement("td");
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => editWishlistItem(item));

    const acquiredButton = document.createElement("button");
    acquiredButton.type = "button";
    acquiredButton.textContent = "Add to Collection";
    acquiredButton.addEventListener("click", () => promoteWishlistItem(item));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => removeWishlistItem(item));

    actions.append(editButton, " ", acquiredButton, " ", deleteButton);
    row.appendChild(actions);
    wishlistTableBody.appendChild(row);
  }

  const remainingCount = matchingItems.length - visibleItems.length;
  wishlistLoadMoreButton.hidden = remainingCount <= 0;
  wishlistLoadMoreButton.textContent =
    `Load ${Math.min(wishlistPageSize, remainingCount)} more`;
}

function resetWishlistForm(keepPanelOpen = false) {
  editingWishlistItemId = null;
  wishlistForm.reset();
  saveWishlistItemButton.textContent = "Save wishlist item";
  cancelWishlistEditButton.hidden = true;
  wishlistFormSummary.textContent = "Add to wishlist";

  if (!keepPanelOpen) {
    wishlistFormPanel.open = false;
  }
}

function editWishlistItem(item) {
  editingWishlistItemId = item.id;
  wishlistForm.elements.title.value = item.title;
  wishlistForm.elements.mediaType.value = item.mediaType;
  wishlistForm.elements.creator.value = item.creator || "";
  wishlistForm.elements.format.value = item.format || "";
  wishlistForm.elements.targetPrice.value =
    item.targetPrice === undefined || item.targetPrice === null
      ? ""
      : item.targetPrice;
  wishlistForm.elements.priority.value = item.priority || "Normal";
  wishlistForm.elements.notes.value = item.notes || "";
  wishlistFormPanel.open = true;
  wishlistFormSummary.textContent = "Edit wishlist item";
  saveWishlistItemButton.textContent = "Save changes";
  cancelWishlistEditButton.hidden = false;
  wishlistForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function removeWishlistItem(item) {
  const confirmed = window.confirm(
    `Remove "${item.title}" from your wishlist?`
  );
  if (!confirmed) return;

  try {
    await deleteWishlistItem(item.id);
    wishlistVisibleCount = Math.max(wishlistPageSize, wishlistVisibleCount - 1);
    await renderWishlist();
  } catch (error) {
    console.error("Could not delete wishlist item:", error);
    alert("The wishlist item could not be deleted. Please try again.");
  }
}

function promoteWishlistItem(item) {
  setCatalogMode(item.mediaType, false);
  resetFormForNewAlbum(true);
  promotingWishlistItemId = item.id;
  addRecordPanel.open = true;

  if (item.mediaType === "movie") {
    form.elements.movieTitle.value = item.title;
    form.elements.format.value =
      ["DVD", "Blu-ray", "VHS"].includes(item.format) ? item.format : "DVD";
    form.elements.director.value = item.creator || "";
    formHeading.textContent = "Add acquired movie to collection";
    addRecordSummary.textContent = "Finish adding acquired movie";
  } else {
    form.elements.album.value = item.title;
    form.elements.artist.value = item.creator || "";
    formHeading.textContent = "Add acquired record to collection";
    addRecordSummary.textContent = "Finish adding acquired record";
  }

  const collectionNotes = [
    item.mediaType === "vinyl" && item.format
      ? `Wishlist format or edition: ${item.format}`
      : "",
    item.notes || ""
  ].filter(Boolean).join("\n\n");
  if (collectionNotes) {
    form.elements.notes.value = collectionNotes;
    recordNotesDetails.open = true;
  }

  const hasTargetPrice =
    item.targetPrice !== "" &&
    item.targetPrice !== null &&
    item.targetPrice !== undefined;
  const targetPriceText = hasTargetPrice
    ? `Wishlist target price: ${formatWishlistPrice(item.targetPrice)}.`
    : "No wishlist target price was set.";
  wishlistConversionNote.textContent =
    `${targetPriceText} Enter the actual amount paid above, or leave it blank ` +
    "if unknown. Wishlist notes transfer to the collection record.";
  wishlistConversionNote.hidden = false;
  saveButton.textContent = "Add to Collection";
  cancelEditButton.hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
  if (item.mediaType === "movie") {
    form.elements.purchasePrice.focus();
  } else if (item.creator) {
    form.elements.purchasePrice.focus();
  } else {
    artistInput.focus();
  }
}

function renderMovieTableRow(movie) {
  const row = document.createElement("tr");
  row.dataset.albumId = movie.id;

  const titleCell = document.createElement("td");
  const titleContent = document.createElement("div");
  titleContent.className = "album-cell-content";
  const movieImages = Array.isArray(movie.images) ? movie.images : [];
  const coverData = movieImages[0]?.data;

  if (coverData) {
    const coverButton = document.createElement("button");
    coverButton.type = "button";
    coverButton.setAttribute(
      "aria-label",
      `View cover art for ${movie.title || "movie"}`
    );
    coverButton.style.padding = "0";
    coverButton.style.border = "0";
    coverButton.style.background = "transparent";

    const coverImage = document.createElement("img");
    coverImage.src = coverData;
    coverImage.alt = `Cover art for ${movie.title || "movie"}`;
    coverImage.width = 56;
    coverImage.height = 56;
    coverImage.loading = "lazy";
    coverImage.style.objectFit = "cover";
    coverButton.appendChild(coverImage);
    coverButton.addEventListener("click", () => openAlbumImageViewer(movieImages));
    titleContent.appendChild(coverButton);
  }

  const title = document.createElement("span");
  title.textContent = movie.title || "—";
  titleContent.appendChild(title);
  appendRecordNote(titleContent, movie);
  appendLoanBadge(titleContent, movie);
  titleCell.appendChild(titleContent);
  row.appendChild(titleCell);

  addCell(row, movie.format);
  addCell(row, movie.director);
  addCell(row, movie.cinematographer);
  addCell(row, movie.actors);
  addCell(row, movie.genre);
  addCell(row, movie.storageLocation);
  addCell(row, movie.releaseYear);

  const hasPurchasePrice =
    movie.purchasePrice !== "" &&
    movie.purchasePrice !== null &&
    movie.purchasePrice !== undefined;
  addCell(
    row,
    hasPurchasePrice
      ? new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "USD"
      }).format(Number(movie.purchasePrice))
      : "No purchase price recorded"
  );
  addCell(row, movie.owner);

  const updatedAt = Date.parse(movie.updatedAt);
  addCell(
    row,
    Number.isFinite(updatedAt)
      ? new Date(updatedAt).toLocaleString()
      : "Not recorded"
  );

  const actionsCell = document.createElement("td");
  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.textContent = "View / Edit";
  editButton.addEventListener("click", () => loadAlbumForEditing(movie));

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.textContent = "Delete";
  deleteButton.addEventListener("click", () => deleteAlbumFromCollection(movie));

  const returnButton = createReturnButton(movie);
  actionsCell.append(editButton);
  if (returnButton) actionsCell.append(returnButton);
  actionsCell.append(deleteButton);
  row.appendChild(actionsCell);
  tableBody.appendChild(row);
}

async function renderAlbums() {
  let allRecords;
  try {
    allRecords = await getAlbums();
    collectionError.hidden = true;
  } catch (error) {
    showCollectionError();
    throw error;
  }
  renderCollectionDashboard(allRecords);
  const albums = allRecords.filter(
    (record) => getRecordType(record) === catalogMode
  );
  const searchTerm = collectionSearch.value.trim().toLowerCase();

  updateGenreFilter(albums);
  updateOwnerFilter(albums);

  const selectedGenre = genreFilter.value.toLocaleLowerCase();
  const selectedOwner = ownerFilter.value.toLocaleLowerCase();
  const matchingAlbums = albums.filter((album) =>
    albumMatchesFilters(album, searchTerm, selectedGenre, selectedOwner)
  );


  const totalSpent = albums.reduce((total, album) => {
    const price = Number(album.purchasePrice);
    return Number.isFinite(price) && price >= 0 ? total + price : total;
  }, 0);

  const formattedTotal = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD"
  }).format(totalSpent);

  if (catalogMode === "movie") {
    collectionSummary.textContent =
      `Showing ${matchingAlbums.length} of ${albums.length} movies · ` +
      `Total recorded cost: ${formattedTotal}`;
  } else {
    const totalTracks = albums.reduce(
      (count, album) => count + (album.tracks || []).length,
      0
    );
    collectionSummary.textContent =
      `Showing ${matchingAlbums.length} of ${albums.length} albums · ` +
      `${totalTracks} tracks total · Total recorded cost: ${formattedTotal}`;
  }

  const uniqueArtistCount = new Set(
    albums
      .map((album) =>
        ((catalogMode === "movie" ? album.director : album.artist) || "")
          .trim().toLocaleLowerCase()
      )
      .filter(Boolean)
  ).size;

  const uniqueGenreCount = new Set(
    albums
      .map((album) => (album.genre || "").trim().toLocaleLowerCase())
      .filter(Boolean)
  ).size;

  const replacementCount = albums.filter(
    (album) => album.needsReplacement === true
  ).length;

  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

  const recentlyAddedCount = albums.filter((album) => {
    const createdAt = Date.parse(album.createdAt);
    return Number.isFinite(createdAt) && createdAt >= thirtyDaysAgo;
  }).length;

    const recentlyEditedCount = albums.filter((album) => {
    const createdAt = Date.parse(album.createdAt);
    const updatedAt = Date.parse(album.updatedAt);

    return (
      Number.isFinite(createdAt) &&
      Number.isFinite(updatedAt) &&
      updatedAt > createdAt &&
      updatedAt >= thirtyDaysAgo
    );
  }).length;


  document.querySelector("#collection-stats").textContent =
    catalogMode === "movie"
      ? `${uniqueArtistCount} directors · ${uniqueGenreCount} genres entered · ` +
        `${recentlyAddedCount} added in the last 30 days · ` +
        `${recentlyEditedCount} edited in the last 30 days`
      : `${uniqueArtistCount} artists · ${uniqueGenreCount} genres entered · ` +
        `${replacementCount} records need replacement · ` +
        `${recentlyAddedCount} added in the last 30 days · ` +
        `${recentlyEditedCount} edited in the last 30 days`;

  updateStorageEstimate();

  const sortMode = collectionSort.value;

  matchingAlbums.sort((first, second) =>
    compareAlbums(first, second, sortMode)
  );
  updateArtistLetterNav(matchingAlbums, sortMode);
  renderAlbumGallery(matchingAlbums, searchTerm);
  tableBody.replaceChildren();

  if (matchingAlbums.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = catalogMode === "movie" ? 12 : 14;
    cell.textContent = searchTerm
      ? "No records match your search."
      : "Your collection is empty.";

    row.appendChild(cell);
    tableBody.appendChild(row);
    return;
  }

  for (const album of matchingAlbums) {
    if (catalogMode === "movie") {
      renderMovieTableRow(album);
      continue;
    }

    const row = document.createElement("tr");
    row.dataset.artistInitial = getArtistInitial(album.artist);
    row.dataset.albumId = album.id;
    addCell(row, album.artist);
    const albumCell = document.createElement("td");
    const albumContent = document.createElement("div");
    albumContent.className = "album-cell-content";

    const albumImages = album.images ?? [];
const coverData = albumImages[0]?.data;

if (coverData) {
  const coverButton = document.createElement("button");
  coverButton.type = "button";
  coverButton.setAttribute("aria-label", `View cover art for ${album.album || "album"}`);
  coverButton.style.padding = "0";
  coverButton.style.border = "0";
  coverButton.style.background = "transparent";
  coverButton.style.cursor = "pointer";

  const coverImage = document.createElement("img");
  coverImage.src = coverData;
  coverImage.alt = `Cover art for ${album.album || "album"}`;
  coverImage.width = 56;
  coverImage.height = 56;
  coverImage.loading = "lazy";
  coverImage.style.objectFit = "cover";

  coverButton.appendChild(coverImage);

  coverButton.addEventListener("click", () => {
    openAlbumImageViewer(albumImages);
  });

  albumContent.appendChild(coverButton);
}


    const albumTitle = document.createElement("span");
    albumTitle.textContent = album.album || "—";
    albumContent.appendChild(albumTitle);
    appendRecordNote(albumContent, album);
    appendLoanBadge(albumContent, album);

    albumCell.appendChild(albumContent);
    row.appendChild(albumCell);

    addCell(row, album.needsReplacement ? "Needs replacement" : "No");
    const tracks = album.tracks || [];
    const trackCell = document.createElement("td");
    const issueCount = tracks.filter(
    (track) => track.issue && track.issue.trim().toLowerCase() !== "none"
    ).length;

    trackCell.textContent =
      issueCount === 0
        ? "No issues"
        : `${issueCount} track${issueCount === 1 ? "" : "s"} with issues`;


    if (tracks.length > 0) {
      const trackDetails = document.createElement("details");
      const trackSummary = document.createElement("summary");
      trackSummary.textContent = `Show tracks (${tracks.length})`;

      const trackItems = document.createElement("ul");

      for (const track of tracks) {
        const item = document.createElement("li");
        const location = [
          track.side ? `Side ${track.side}` : "",
          track.trackNumber ? `Track ${track.trackNumber}` : "",
          track.title || ""
        ]
          .filter(Boolean)
          .join(", ");

        const hasIssue =
          track.issue && track.issue.trim().toLowerCase() !== "none";

        item.textContent = hasIssue
          ? `${location} — Issue: ${track.issue}`
          : location || "Track details not recorded";

        trackItems.appendChild(item);
      }

      trackDetails.append(trackSummary, trackItems);
      trackCell.appendChild(trackDetails);
    }

    row.appendChild(trackCell);
    addCell(row, album.vinylCondition || album.condition);
    addCell(row, album.sleeveCondition);
    addCell(row, album.genre);
    addCell(row, album.storageLocation);
    addCell(row, album.releaseDate);
    addCell(row, album.pressingYear);
    
    const hasPurchasePrice =
    album.purchasePrice !== "" &&
    album.purchasePrice !== null &&
    album.purchasePrice !== undefined;
    
    const formattedPurchasePrice = hasPurchasePrice
    ? new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "USD"
    }).format(Number(album.purchasePrice))
    : "No purchase price recorded";
  
    addCell(row, formattedPurchasePrice);
    addCell(row, album.owner);
    const updatedAt = Date.parse(album.updatedAt);
    const formattedUpdatedAt = Number.isFinite(updatedAt)
      ? new Date(updatedAt).toLocaleString()
      : "Not recorded";

    addCell(row, formattedUpdatedAt);

    const actionsCell = document.createElement("td");

      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.textContent = "View / Edit";
      editButton.addEventListener("click", () => loadAlbumForEditing(album));

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.textContent = "Delete";
      deleteButton.addEventListener("click", () => {
        deleteAlbumFromCollection(album);
      });

    const returnButton = createReturnButton(album);
    actionsCell.append(editButton);
    if (returnButton) actionsCell.append(returnButton);
    actionsCell.append(deleteButton);
    row.appendChild(actionsCell);
    tableBody.appendChild(row);
  }

}

function loadAlbumForEditing(album) {
  const isMovie = getRecordType(album) === "movie";
  setCatalogMode(isMovie ? "movie" : "vinyl");
  editingAlbumId = album.id;
  wasNeedsReplacementWhenEditing = album.needsReplacement === true;
  vinylCatalogToggle.disabled = true;
  movieCatalogToggle.disabled = true;
  albumImageInput.value = "";
  pendingAlbumImages = [];
  albumImagePreview.replaceChildren();
  editingAlbumImages = Array.isArray(album.images) ? album.images : [];
  renderAlbumImagePreview(editingAlbumImages);
  addRecordPanel.open = true;
  form.elements.artist.value = album.artist || "";
  form.elements.album.value = album.album || "";
  form.elements.genre.value = album.genre || "";
  form.elements.owner.value = album.owner || "";
  form.elements.notes.value = album.notes || "";
  recordNotesDetails.open = Boolean(album.notes);
  form.elements.storageLocation.value = album.storageLocation || "";
  form.elements.releaseDate.value = album.releaseDate || "";
  form.elements.pressingYear.value = album.pressingYear || "";
  form.elements.movieTitle.value = album.title || "";
  form.elements.format.value = album.format || "DVD";
  form.elements.director.value = album.director || "";
  form.elements.cinematographer.value = album.cinematographer || "";
  form.elements.actors.value = album.actors || "";
  form.elements.releaseYear.value = album.releaseYear || "";
  form.elements.purchasePrice.value = album.purchasePrice || "";
  form.elements.vinylCondition.value =
  album.vinylCondition || album.condition || "";
  form.elements.sleeveCondition.value = album.sleeveCondition || "";
  form.elements.needsReplacement.checked = Boolean(album.needsReplacement);
  loanedOutInput.checked = album.loanedOut === true;
  form.elements.loanedTo.value = album.loanedTo || "";
  form.elements.loanDate.value = album.loanDate || "";
  form.elements.loanDueDate.value = album.loanDueDate || "";
  updateLoanFields();
  loanDetails.open = loanedOutInput.checked;


  trackList.replaceChildren();

  if (album.tracks && album.tracks.length > 0) {
    album.tracks.forEach((track) => {
      trackList.appendChild(createTrackRow(track));
    });
  } else {
    trackList.appendChild(createTrackRow());
  }

  saveButton.textContent = "Save Changes";
  cancelEditButton.hidden = false;
  formHeading.textContent = isMovie ? "View / Edit Movie" : "View / Edit Record";
  addRecordSummary.textContent = isMovie ? "Edit movie" : "Edit record";

  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function resetFormForNewAlbum(keepPanelOpen = false) {
  editingAlbumId = null;
  wasNeedsReplacementWhenEditing = false;
  promotingWishlistItemId = null;
  vinylCatalogToggle.disabled = false;
  movieCatalogToggle.disabled = false;

  if (!keepPanelOpen) {
    addRecordPanel.open = false;
  }

  form.reset();
  updateLoanFields();
  loanDetails.open = false;
  recordNotesDetails.open = false;
  wishlistConversionNote.hidden = true;
  wishlistConversionNote.textContent = "";
  setCatalogMode(catalogMode, false);
  albumImageInput.value = "";
  pendingAlbumImages = [];
  editingAlbumImages = [];
  albumImagePreview.replaceChildren();
  trackList.replaceChildren(createTrackRow());
  saveButton.textContent = catalogMode === "movie" ? "Save Movie" : "Save Record";
  cancelEditButton.hidden = true;
  formHeading.textContent =
    catalogMode === "movie" ? "Add a Movie" : "Add a Record";
}

function updateLoanFields() {
  const enabled = loanedOutInput.checked;
  loanFields.disabled = !enabled;
  loanFields.hidden = !enabled;
  loanedToInput.required = enabled;
}

loanedOutInput.addEventListener("change", updateLoanFields);

function escapeCsvCell(value) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function getCsvTrackSummary(tracks = []) {
  return tracks.map((track) => {
    const location = [
      track.side ? `Side ${track.side}` : "",
      track.trackNumber ? `Track ${track.trackNumber}` : "",
      track.title || ""
    ]
      .filter(Boolean)
      .join(", ");
    const hasIssue = track.issue && track.issue.trim().toLowerCase() !== "none";
    return hasIssue ? `${location} — Issue: ${track.issue}` : location;
  }).join("; ");
}

function exportCatalogCsv(records) {
  const headers = [
    "Media type",
    "Artist",
    "Album",
    "Title",
    "Format",
    "Director",
    "Cinematographer",
    "Actors",
    "Release date",
    "Pressing year",
    "Release year",
    "Tracks and issues",
    "Vinyl condition",
    "Sleeve condition",
    "Needs replacement",
    "Genre",
    "Storage location",
    "Price paid (USD)",
    "Owner",
    "Notes",
    "On loan",
    "Loaned to",
    "Date lent",
    "Expected return date",
    "Date added",
    "Last edited",
    "Cover image names"
  ];
  const rows = records.map((record) => [
    getRecordType(record) === "movie" ? "Movie" : "Vinyl",
    record.artist,
    record.album,
    record.title,
    record.format,
    record.director,
    record.cinematographer,
    record.actors,
    record.releaseDate,
    record.pressingYear,
    record.releaseYear,
    getCsvTrackSummary(record.tracks || []),
    record.vinylCondition || record.condition,
    record.sleeveCondition,
    getRecordType(record) === "movie"
      ? ""
      : record.needsReplacement
        ? "Yes"
        : "No",
    record.genre,
    record.storageLocation,
    record.purchasePrice,
    record.owner,
    record.notes,
    record.loanedOut ? "Yes" : "No",
    record.loanedTo,
    record.loanDate,
    record.loanDueDate,
    record.createdAt,
    record.updatedAt,
    (record.images || []).map((image) => image.name).filter(Boolean).join("; ")
  ]);
  const csv = "\uFEFF" +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\r\n");
  const file = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const downloadUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);
  const mediaName = catalogMode === "movie" ? "movies" : "vinyl";

  link.href = downloadUrl;
  link.download = `analog-media-tracker-${mediaName}-${date}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
}

exportCsvButton.addEventListener("click", async () => {
  try {
    const records = (await getAlbums()).filter(
      (record) => getRecordType(record) === catalogMode
    );
    if (records.length === 0) {
      alert(`There are no ${catalogMode === "movie" ? "movies" : "vinyl records"} to export.`);
      return;
    }

    exportCatalogCsv(records);
  } catch (error) {
    console.error("Could not export catalog CSV:", error);
    alert("The catalog CSV could not be created. Please try again.");
  }
});

printInventoryButton.addEventListener("click", () => {
  window.print();
});

function getPrintableInventoryText() {
  const header = document.querySelector(`#${catalogMode}-table-header`);
  const headings = [...header.querySelectorAll("th")]
    .slice(0, -1)
    .map((cell) => cell.textContent.trim());
  const rows = [...tableBody.querySelectorAll("tr[data-album-id]")];
  const records = rows.map((row, index) => {
    const values = [...row.cells]
      .slice(0, headings.length)
      .map((cell) => {
        const trackItems = [...cell.querySelectorAll("details li")]
          .map((item) => item.textContent.trim())
          .filter(Boolean);
        const value = trackItems.length > 0
          ? trackItems.join("; ")
          : cell.textContent.trim();
        return value.replace(/\s+/g, " ") || "—";
      });

    return [
      `Item ${index + 1}`,
      ...headings.map((heading, headingIndex) =>
        `${heading}: ${values[headingIndex] || "—"}`
      )
    ].join("\n");
  });

  const catalogName = catalogMode === "movie" ? "Movie" : "Vinyl";
  return [
    `${catalogName} Inventory (${rows.length} items)`,
    new Date().toLocaleDateString(),
    "",
    records.join("\n\n")
  ].join("\n");
}

shareInventoryPrintButton.addEventListener("click", async () => {
  const records = tableBody.querySelectorAll("tr[data-album-id]");
  if (records.length === 0) {
    alert("There are no visible records to share.");
    return;
  }

  try {
    await navigator.share({
      title: `${catalogMode === "movie" ? "Movie" : "Vinyl"} Inventory`,
      text: getPrintableInventoryText()
    });
  } catch (error) {
    if (error.name === "AbortError") return;
    console.error("Could not share the inventory for printing:", error);
    alert("The inventory could not be shared. Open the app in Safari to print.");
  }
});

addRecordPanel.addEventListener("toggle", () => {
  if (
    addRecordPanel.open &&
    editingAlbumId === null &&
    promotingWishlistItemId === null
  ) {
    resetFormForNewAlbum(true);
    if (catalogMode === "vinyl") {
      artistInput.focus();
    } else {
      form.elements.movieTitle.focus();
    }
  }
});

addTrackButton.addEventListener("click", () => {
  const newTrackRow = createTrackRow();
  trackList.appendChild(newTrackRow);
  newTrackRow.querySelector('[name="title"]').focus();
});

cancelEditButton.addEventListener("click", () => {
  resetFormForNewAlbum();
});


const albumImageInput = document.getElementById("album-images");
const albumImagePreview = document.getElementById("album-image-preview");

let pendingAlbumImages = [];
let editingAlbumImages = [];

function renderAlbumImagePreview(images) {
  albumImagePreview.replaceChildren();
  albumImagePreview.style.display = "flex";
  albumImagePreview.style.flexWrap = "wrap";
  albumImagePreview.style.alignItems = "flex-start";
  albumImagePreview.style.gap = "1.5rem 1.25rem";

  images.forEach((image, imageIndex) => {
    const thumbnailButton = document.createElement("button");
    thumbnailButton.type = "button";
    thumbnailButton.style.display = "block";
    thumbnailButton.style.padding = "0.25rem";
    thumbnailButton.setAttribute(
      "aria-label",
      `View image ${imageIndex + 1}: ${image.name}`
    );

    const thumbnail = document.createElement("img");
    thumbnail.src = image.data;
    thumbnail.alt = image.name;
    thumbnail.style.maxWidth = "120px";
    thumbnail.style.maxHeight = "120px";
    thumbnail.style.objectFit = "contain";

    thumbnailButton.appendChild(thumbnail);
    const makeCoverButton = document.createElement("button");
    makeCoverButton.type = "button";
    makeCoverButton.style.padding = "0.25rem 0.5rem";
    makeCoverButton.textContent = imageIndex === 0 ? "Current cover" : "Make cover";
    makeCoverButton.disabled = imageIndex === 0;
    makeCoverButton.setAttribute(
      "aria-label",
      imageIndex === 0 ? "Current cover" : `Make ${image.name} the cover`
    );

    makeCoverButton.addEventListener("click", () => {
      if (editingAlbumImages.includes(image)) {
        editingAlbumImages = [
          image,
          ...editingAlbumImages.filter((savedImage) => savedImage !== image)
        ];
      } else {
        editingAlbumImages = [
          image,
          ...editingAlbumImages.filter((savedImage) => savedImage !== image)
        ];
        pendingAlbumImages = pendingAlbumImages.filter(
          (pendingImage) => pendingImage !== image
        );
      }

      renderAlbumImagePreview([...editingAlbumImages, ...pendingAlbumImages]);
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    const removeIcon = document.createElement("span");
    removeIcon.textContent = "×";
    removeIcon.style.transform = "translateY(-3px)";
    removeButton.appendChild(removeIcon);
    removeButton.setAttribute("aria-label", `Remove image: ${image.name}`);
    removeButton.title = "Remove image";
    removeButton.style.position = "absolute";
    removeButton.style.top = "-14px";
    removeButton.style.right = "-14px";
    removeButton.style.width = "28px";
    removeButton.style.height = "28px";
    removeButton.style.minWidth = "28px";
    removeButton.style.maxWidth = "28px";
    removeButton.style.minHeight = "28px";
    removeButton.style.maxHeight = "28px";
    removeButton.style.boxSizing = "border-box";
    removeButton.style.display = "grid";
    removeButton.style.placeItems = "center";
    removeButton.style.flexShrink = "0";
    removeButton.style.padding = "0";
    removeButton.style.border = "2px solid #c62828";
    removeButton.style.borderRadius = "50%";
    removeButton.style.backgroundColor = "#222";
    removeButton.style.color = "#c62828";
    removeButton.style.fontSize = "20px";
    removeButton.style.lineHeight = "1";
    removeButton.style.cursor = "pointer";
    removeButton.style.zIndex = "1";
    removeButton.style.cursor = "pointer";


    removeButton.addEventListener("click", () => {
      editingAlbumImages = editingAlbumImages.filter(
        (savedImage) => savedImage !== image
      );
      pendingAlbumImages = pendingAlbumImages.filter(
        (pendingImage) => pendingImage !== image
      );

      renderAlbumImagePreview([...editingAlbumImages, ...pendingAlbumImages]);
    });

    thumbnailButton.addEventListener("click", () => {
      openAlbumImageViewer(images, imageIndex);
    });

    const thumbnailItem = document.createElement("div");
    thumbnailItem.style.display = "inline-flex";
    thumbnailItem.style.flexDirection = "column";
    thumbnailItem.style.alignItems = "center";
    thumbnailItem.style.gap = "0.35rem";

    const thumbnailFrame = document.createElement("div");
    thumbnailFrame.style.position = "relative";
    thumbnailFrame.style.display = "inline-block";
    thumbnailFrame.append(thumbnailButton, removeButton);
    thumbnailItem.append(thumbnailFrame, makeCoverButton);
    albumImagePreview.appendChild(thumbnailItem);

  });
}



albumImageInput.addEventListener("change", async () => {
  const files = [...albumImageInput.files];

  if (editingAlbumImages.length + files.length > 4) {
    alert(
      "You can keep up to 4 images per record. Remove an existing image before adding more."
    );
    albumImageInput.value = "";
    return;
  }

  try {
    const compressedImages = [];

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        throw new Error("Choose image files only.");
      }

      const bitmap = await createImageBitmap(file);
      const maxDimension = 1200;
      const scale = Math.min(
        1,
        maxDimension / Math.max(bitmap.width, bitmap.height)
      );
      const canvas = document.createElement("canvas");

      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));

      const context = canvas.getContext("2d");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) {
              resolve(result);
            } else {
              reject(new Error("The image could not be compressed."));
            }
          },
          "image/jpeg",
          0.78
        );
      });

      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });

      compressedImages.push({
        name: file.name,
        type: "image/jpeg",
        data
      });
    }

    pendingAlbumImages = compressedImages;
    renderAlbumImagePreview([...editingAlbumImages, ...pendingAlbumImages]);
    
  } catch (error) {
    console.error("Could not prepare album art:", error);
    alert("One or more images could not be prepared. Try different image files.");
    albumImageInput.value = "";
    pendingAlbumImages = [];
    albumImagePreview.replaceChildren();
  }
});


form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (catalogMode === "vinyl") {
    const trackRows = [...trackList.querySelectorAll(".track-row")];

    for (const row of trackRows) {
      const sideInput = row.querySelector('[name="side"]');
      const numberInput = row.querySelector('[name="trackNumber"]');

      const side = sideInput.value.trim().toUpperCase();
      const trackNumber = numberInput.value.trim();

      if (!["A", "B", "C", "D"].includes(side)) {
        alert("Track sides must be A, B, C, or D.");
        sideInput.focus();
        return;
      }

      if (
        trackNumber !== "" &&
        (!/^\d+$/.test(trackNumber) || Number(trackNumber) < 1)
      ) {
        alert("Track numbers must be positive whole numbers, or left blank.");
        numberInput.focus();
        return;
      }
    }
  }

  const formData = new FormData(form);

  const record = catalogMode === "movie"
    ? {
      id: editingAlbumId || createRecordId(),
      mediaType: "movie",
      title: toTitleCase(formData.get("movieTitle").trim()),
      format: formData.get("format"),
      director: toTitleCase((formData.get("director") || "").trim()),
      cinematographer: toTitleCase(
        (formData.get("cinematographer") || "").trim()
      ),
      actors: (formData.get("actors") || "").trim(),
      releaseYear: formData.get("releaseYear"),
      genre: formData.get("genre").trim(),
      owner: (formData.get("owner") || "").trim(),
      notes: formData.get("notes").trim(),
      storageLocation: formData.get("storageLocation").trim(),
      purchasePrice: formData.get("purchasePrice"),
      loanedOut: loanedOutInput.checked,
      loanedTo: loanedOutInput.checked
        ? formData.get("loanedTo").trim()
        : "",
      loanDate: loanedOutInput.checked ? formData.get("loanDate") : "",
      loanDueDate: loanedOutInput.checked
        ? formData.get("loanDueDate")
        : "",
      images: [...editingAlbumImages, ...pendingAlbumImages]
    }
    : {
      id: editingAlbumId || createRecordId(),
      mediaType: "vinyl",
      artist: toTitleCase(formData.get("artist").trim()),
      album: toTitleCase(formData.get("album").trim()),
      genre: formData.get("genre").trim(),
      owner: (formData.get("owner") || "").trim(),
      notes: formData.get("notes").trim(),
      storageLocation: formData.get("storageLocation").trim(),
      releaseDate: formData.get("releaseDate"),
      pressingYear: formData.get("pressingYear"),
      purchasePrice: formData.get("purchasePrice"),
      loanedOut: loanedOutInput.checked,
      loanedTo: loanedOutInput.checked
        ? formData.get("loanedTo").trim()
        : "",
      loanDate: loanedOutInput.checked ? formData.get("loanDate") : "",
      loanDueDate: loanedOutInput.checked
        ? formData.get("loanDueDate")
        : "",
      condition: formData.get("vinylCondition") || "",
      vinylCondition: formData.get("vinylCondition") || "",
      sleeveCondition: formData.get("sleeveCondition") || "",
      needsReplacement: form.elements.needsReplacement.checked,
      images: [...editingAlbumImages, ...pendingAlbumImages],
      tracks: getTrackData()
    };

  const wishlistItemId = promotingWishlistItemId;
  const shouldOfferReplacementWishlist =
    record.mediaType === "vinyl" &&
    record.needsReplacement === true &&
    !wasNeedsReplacementWhenEditing;
  const removeFromWishlist = wishlistItemId
    ? window.confirm(
      "The wishlist notes will transfer, but target price is not the price paid. " +
      "Remove this item from the wishlist after saving?"
    )
    : false;
  try {
    if (wishlistItemId && removeFromWishlist) {
      await saveAlbumAndDeleteWishlistItem(record, wishlistItemId);
    } else {
      await saveAlbum(record);
    }
  } catch (error) {
    console.error("Could not save record:", error);
    alert(
      isStorageQuotaError(error)
        ? "The record could not be saved because browser storage is full. Export a backup and remove some cover art or records."
        : "The record could not be saved. Please try again."
    );
    return;
  }

  const addReplacementToWishlist = shouldOfferReplacementWishlist &&
    window.confirm(
      `"${record.album}" is marked as needing replacement. Add it to your wishlist?`
    );
  if (addReplacementToWishlist) {
    try {
      await saveWishlistItem({
        id: createRecordId(),
        mediaType: "vinyl",
        title: record.album,
        creator: record.artist,
        format: "",
        targetPrice: "",
        priority: "Normal",
        notes: ""
      });
    } catch (error) {
      console.error("Could not add replacement to the wishlist:", error);
      alert(
        isStorageQuotaError(error)
          ? "The record was saved, but the wishlist item could not be added because browser storage is full."
          : "The record was saved, but the wishlist item could not be added."
      );
    }
  }

  resetFormForNewAlbum();
  try {
    await renderAlbums();
    if (wishlistItemId) {
      await renderWishlist();
    }
  } catch (error) {
    console.error("Record saved, but the views could not refresh:", error);
    alert("The record was saved, but the collection could not refresh. Reload the app to view it.");
  }
});

collectionSearch.addEventListener("input", () => {
  renderAlbums().catch((error) => {
    console.error("Could not search records:", error);
  });
});

collectionSort.addEventListener("change", () => {
  renderAlbums().catch((error) => {
    console.error("Could not sort records:", error);
  });
});

replacementFilter.addEventListener("change", () => {
  renderAlbums().catch((error) => {
    console.error("Could not filter records:", error);
  });
});

genreFilter.addEventListener("change", () => {
  renderAlbums().catch((error) => {
    console.error("Could not filter by genre:", error);
  });
});

ownerFilter.addEventListener("change", () => {
  renderAlbums().catch((error) => {
    console.error("Could not filter by owner:", error);
  });
});

loanFilter.addEventListener("change", () => {
  renderAlbums().catch((error) => {
    console.error("Could not filter loan status:", error);
  });
});

wishlistFormPanel.addEventListener("toggle", () => {
  if (wishlistFormPanel.open && editingWishlistItemId === null) {
    resetWishlistForm(true);
    wishlistForm.elements.title.focus();
  }
});

wishlistForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(wishlistForm);
  const item = {
    id: editingWishlistItemId || createRecordId(),
    title: toTitleCase(formData.get("title").trim()),
    mediaType: formData.get("mediaType"),
    creator: toTitleCase((formData.get("creator") || "").trim()),
    format: formData.get("format").trim(),
    targetPrice: formData.get("targetPrice"),
    priority: formData.get("priority"),
    notes: formData.get("notes").trim()
  };

  try {
    await saveWishlistItem(item);
  } catch (error) {
    console.error("Could not save wishlist item:", error);
    alert(
      isStorageQuotaError(error)
        ? "The wishlist item could not be saved because browser storage is full. Export a backup and clear space."
        : "The wishlist item could not be saved. Please try again."
    );
    return;
  }

  resetWishlistForm();
  wishlistVisibleCount = wishlistPageSize;
  try {
    await renderWishlist();
  } catch (error) {
    console.error("Wishlist item saved, but the wishlist could not refresh:", error);
    alert("The wishlist item was saved, but the view could not refresh. Reload the app to view it.");
  }
});

cancelWishlistEditButton.addEventListener("click", () => {
  resetWishlistForm();
});

for (const control of [wishlistSearch, wishlistMediaFilter, wishlistSort]) {
  control.addEventListener(
    control === wishlistSearch ? "input" : "change",
    () => {
      wishlistVisibleCount = wishlistPageSize;
      renderWishlist().catch((error) => {
        console.error("Could not filter or sort the wishlist:", error);
      });
    }
  );
}

wishlistLoadMoreButton.addEventListener("click", () => {
  wishlistVisibleCount += wishlistPageSize;
  renderWishlist().catch((error) => {
    console.error("Could not load more wishlist items:", error);
  });
});

function setCollectionView(mode, persist = true, shouldRender = true) {
  collectionViewMode = mode;
  const isGalleryView = mode === "gallery";

  collectionViewContent.classList.toggle("gallery-mode", isGalleryView);
  collectionTableView.hidden = isGalleryView;
  collectionGallery.hidden = !isGalleryView;
  shoppingViewToggle.hidden =
    isGalleryView || catalogMode === "movie";
  tableViewToggle.setAttribute("aria-pressed", String(!isGalleryView));
  galleryViewToggle.setAttribute("aria-pressed", String(isGalleryView));

  if (persist) {
    try {
      localStorage.setItem(collectionViewPreferenceKey, mode);
    } catch (error) {
      console.error("Could not save the collection view:", error);
    }
  }

  if (shouldRender) {
    renderAlbums().catch((error) => {
      console.error("Could not change collection view:", error);
    });
  }
}

tableViewToggle.addEventListener("click", () => setCollectionView("table"));
galleryViewToggle.addEventListener("click", () => setCollectionView("gallery"));
vinylCatalogToggle.addEventListener("click", () => {
  if (editingAlbumId === null && promotingWishlistItemId === null) {
    setCatalogMode("vinyl");
  }
});
movieCatalogToggle.addEventListener("click", () => {
  if (editingAlbumId === null && promotingWishlistItemId === null) {
    setCatalogMode("movie");
  }
});
wishlistToggle.addEventListener("click", showWishlist);

shoppingViewToggle.addEventListener("click", () => {
  const tableWrapper = tableBody.closest(".table-wrapper");
  const isShoppingView = tableWrapper.classList.toggle("shopping-view");

  shoppingViewToggle.setAttribute("aria-pressed", String(isShoppingView));
  shoppingViewToggle.textContent = isShoppingView
    ? "Show full collection"
    : "Shopping view";
});


trackList.appendChild(createTrackRow());

setCatalogMode("vinyl", false);
setCollectionView(collectionViewMode, false, false);
renderAlbums().catch((error) => {
  console.error("Could not load records:", error);
});
