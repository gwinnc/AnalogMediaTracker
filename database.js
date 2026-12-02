const DB_NAME = "AnalogMediaTracker";
const STORE_NAME = "albums";
const WISHLIST_STORE_NAME = "wishlist";

function openCollectionDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);

    request.onupgradeneeded = (event) => {
      const database = event.target.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, {
          keyPath: "id"
        });
      }

      if (!database.objectStoreNames.contains(WISHLIST_STORE_NAME)) {
        database.createObjectStore(WISHLIST_STORE_NAME, {
          keyPath: "id"
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveAlbum(album) {
  const database = await openCollectionDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(album.id);

    request.onsuccess = () => {
      const existingAlbum = request.result;
      const now = new Date().toISOString();

      const albumToSave = {
        ...album,
        createdAt:
          album.createdAt || existingAlbum?.createdAt || now,
        updatedAt:
          album.updatedAt || now
      };

      store.put(albumToSave);
    };

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

async function saveAlbums(albums) {
  const database = await openCollectionDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const now = new Date().toISOString();

    for (const album of albums) {
      const request = store.get(album.id);
      request.onsuccess = () => {
        const existingAlbum = request.result;
        store.put({
          ...album,
          createdAt:
            album.createdAt || existingAlbum?.createdAt || now,
          updatedAt:
            album.updatedAt || now
        });
      };
    }

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

async function saveWishlistItem(item) {
  return saveBackupData([], [item]);
}

async function saveBackupData(albums, wishlistItems) {
  const database = await openCollectionDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      [STORE_NAME, WISHLIST_STORE_NAME],
      "readwrite"
    );
    const now = new Date().toISOString();
    const recordsByStore = [
      [STORE_NAME, albums],
      [WISHLIST_STORE_NAME, wishlistItems]
    ];

    for (const [storeName, records] of recordsByStore) {
      const store = transaction.objectStore(storeName);
      for (const record of records) {
        const request = store.get(record.id);
        request.onsuccess = () => {
          const existingRecord = request.result;
          store.put({
            ...record,
            createdAt:
              record.createdAt || existingRecord?.createdAt || now,
            updatedAt: record.updatedAt || now
          });
        };
      }
    }

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

async function saveAlbumAndDeleteWishlistItem(album, wishlistItemId) {
  const database = await openCollectionDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      [STORE_NAME, WISHLIST_STORE_NAME],
      "readwrite"
    );
    const albums = transaction.objectStore(STORE_NAME);
    const existingRequest = albums.get(album.id);
    const wishlist = transaction.objectStore(WISHLIST_STORE_NAME);
    const now = new Date().toISOString();

    existingRequest.onsuccess = () => {
      const existingAlbum = existingRequest.result;
      albums.put({
        ...album,
        createdAt: album.createdAt || existingAlbum?.createdAt || now,
        updatedAt: album.updatedAt || now
      });
      wishlist.delete(wishlistItemId);
    };

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

async function getAlbums() {
  const database = await openCollectionDB();

  return new Promise((resolve, reject) => {
    const request = database
      .transaction(STORE_NAME, "readonly")
      .objectStore(STORE_NAME)
      .getAll();

    request.onsuccess = () => {
      database.close();
      resolve(request.result);
    };

    request.onerror = () => {
      database.close();
      reject(request.error);
    };
  });
}

async function getWishlistItems() {
  const database = await openCollectionDB();

  return new Promise((resolve, reject) => {
    const request = database
      .transaction(WISHLIST_STORE_NAME, "readonly")
      .objectStore(WISHLIST_STORE_NAME)
      .getAll();

    request.onsuccess = () => {
      database.close();
      resolve(request.result);
    };

    request.onerror = () => {
      database.close();
      reject(request.error);
    };
  });
}

async function deleteAlbum(id) {
  const database = await openCollectionDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(id);

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

async function deleteWishlistItem(id) {
  const database = await openCollectionDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(WISHLIST_STORE_NAME, "readwrite");
    transaction.objectStore(WISHLIST_STORE_NAME).delete(id);

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      database.close();
      reject(transaction.error);
    };
  });
}
