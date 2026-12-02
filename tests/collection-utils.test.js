const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(
  require("node:path").join(__dirname, "..", "collection-utils.js"),
  "utf8"
);
const context = vm.createContext({});
vm.runInContext(source, context);

const {
  albumSignature,
  createBackupRestorePlan,
  hasUniqueAlbumIds,
  isValidAlbum
} = context;

function vinyl(overrides = {}) {
  return {
    id: "record-1",
    mediaType: "vinyl",
    artist: "Artist",
    album: "Album",
    releaseDate: "1970-01-01",
    pressingYear: "1971",
    vinylCondition: "Good",
    sleeveCondition: "Fair",
    genre: "Rock",
    owner: "Alex",
    storageLocation: "Shelf 2",
    purchasePrice: "20",
    needsReplacement: false,
    tracks: [],
    images: [],
    updatedAt: "2026-01-01T12:00:00.000Z",
    ...overrides
  };
}

test("duplicate signatures include metadata omitted by the old implementation", () => {
  const first = vinyl();
  const second = vinyl({ sleeveCondition: "Poor" });

  assert.notEqual(albumSignature(first), albumSignature(second));
});

test("duplicate signatures distinguish different image data of equal length", () => {
  const first = vinyl({
    images: [{ name: "cover.jpg", type: "image/jpeg", data: "data:image/jpeg;base64,AAAA" }]
  });
  const second = vinyl({
    images: [{ name: "cover.jpg", type: "image/jpeg", data: "data:image/jpeg;base64,BBBB" }]
  });

  assert.notEqual(albumSignature(first), albumSignature(second));
});

test("track order is ignored in duplicate signatures", () => {
  const first = vinyl({
    tracks: [
      { side: "A", trackNumber: "1", title: "Song", issue: "None" },
      { side: "B", trackNumber: "1", title: "Other", issue: "Pop" }
    ]
  });
  const second = vinyl({
    tracks: [
      { side: "B", trackNumber: "1", title: "Other", issue: "Pop" },
      { side: "A", trackNumber: "1", title: "Song", issue: "None" }
    ]
  });

  assert.equal(albumSignature(first), albumSignature(second));
});

test("an older backup does not replace a newer matching record", () => {
  const existing = vinyl({
    sleeveCondition: "Good",
    updatedAt: "2026-02-01T12:00:00.000Z"
  });
  const oldBackup = vinyl({
    sleeveCondition: "Poor",
    updatedAt: "2026-01-01T12:00:00.000Z"
  });

  const plan = createBackupRestorePlan([oldBackup], [existing]);

  assert.equal(plan.operations.length, 0);
  assert.equal(plan.updatedCount, 0);
  assert.equal(plan.skippedNewerCount, 1);
});

test("a newer backup replaces a matching existing ID", () => {
  const existing = vinyl({
    sleeveCondition: "Poor",
    updatedAt: "2026-01-01T12:00:00.000Z"
  });
  const newBackup = vinyl({
    sleeveCondition: "Good",
    updatedAt: "2026-02-01T12:00:00.000Z"
  });

  const plan = createBackupRestorePlan([newBackup], [existing]);

  assert.equal(plan.operations.length, 1);
  assert.equal(plan.updatedCount, 1);
  assert.equal(plan.skippedCount, 0);
});

test("duplicate checks use updated local content after a replacement", () => {
  const existing = vinyl({
    sleeveCondition: "Good",
    updatedAt: "2026-01-01T12:00:00.000Z"
  });
  const updated = vinyl({
    sleeveCondition: "Poor",
    updatedAt: "2026-02-01T12:00:00.000Z"
  });
  const separateOldCopy = vinyl({
    id: "record-2",
    sleeveCondition: "Good",
    updatedAt: "2026-01-01T12:00:00.000Z"
  });

  const plan = createBackupRestorePlan(
    [updated, separateOldCopy],
    [existing]
  );

  assert.equal(plan.operations.length, 2);
  assert.equal(plan.updatedCount, 1);
  assert.equal(plan.importedCount, 1);
});

test("a backup with an equal timestamp cannot overwrite differing local content", () => {
  const existing = vinyl({ sleeveCondition: "Good" });
  const backup = vinyl({ sleeveCondition: "Poor" });

  const plan = createBackupRestorePlan([backup], [existing]);

  assert.equal(plan.operations.length, 0);
  assert.equal(plan.skippedTimestampConflictCount, 1);
});

test("records with missing or invalid timestamps are not overwritten by ID", () => {
  const timestampCases = [
    [vinyl({ updatedAt: undefined }), vinyl()],
    [vinyl(), vinyl({ updatedAt: "not-a-timestamp" })],
    [vinyl({ updatedAt: "not-a-timestamp" }), vinyl()]
  ];

  for (const [existing, backup] of timestampCases) {
    const changedBackup = { ...backup, sleeveCondition: "Poor" };
    const plan = createBackupRestorePlan([changedBackup], [existing]);

    assert.equal(plan.operations.length, 0);
    assert.equal(plan.skippedTimestampConflictCount, 1);
  }
});

test("matching content gets skipped and only one copy is imported", () => {
  const existing = vinyl();
  const duplicate = vinyl({ id: "record-2" });

  const plan = createBackupRestorePlan([duplicate], [existing]);

  assert.equal(plan.operations.length, 0);
  assert.equal(plan.importedCount, 0);
  assert.equal(plan.skippedCount, 1);
});

test("restore rejects duplicate IDs inside a backup", () => {
  const duplicateRecords = [vinyl(), vinyl({ sleeveCondition: "Poor" })];

  assert.equal(hasUniqueAlbumIds(duplicateRecords), false);
  assert.throws(
    () => createBackupRestorePlan(duplicateRecords, []),
    /duplicate record IDs/
  );
});

test("vinyl backups remain valid without legacy condition field", () => {
  const currentRecord = vinyl();
  delete currentRecord.condition;
  delete currentRecord.vinylCondition;

  assert.equal(isValidAlbum(currentRecord), true);
});

test("backup validation rejects malformed metadata and image data", () => {
  assert.equal(isValidAlbum(vinyl({ needsReplacement: "yes" })), false);
  assert.equal(isValidAlbum(vinyl({ purchasePrice: -1 })), false);
  assert.equal(isValidAlbum(vinyl({ purchasePrice: "unknown" })), false);
  assert.equal(isValidAlbum(vinyl({ owner: 42 })), false);
  assert.equal(
    isValidAlbum(vinyl({
      images: [{ name: "cover.jpg", type: "image/jpeg", data: "not-image-data" }]
    })),
    false
  );
  assert.equal(
    isValidAlbum(vinyl({ needsReplacement: "no" })),
    false
  );
});

test("backup validation accepts image counts from older app versions", () => {
  const legacyImages = Array(5).fill({
    name: "cover.jpg",
    type: "image/jpeg",
    data: "data:image/jpeg;base64,AAAA"
  });

  assert.equal(isValidAlbum(vinyl({ images: legacyImages })), true);
});
