# Analog Media Tracker User Manual

Open [Analog Media Tracker](https://gwinnc.github.io/AnalogMediaTracker/) in a web browser. No account is needed.

## Your collection and your data

Your records are saved in the browser on the device you use. They are not synced between devices or shared with other people. If you clear this browser's site data, you may lose your collection. On iPhone, removing the Home Screen app can also erase its local data. Export a full backup before removing or reinstalling it, including when refreshing its icon, and keep backups somewhere safe.

## Add or edit vinyl and movies

Choose **Vinyl** or **Movies** above the collection to switch catalogs.

- In **Vinyl**, enter the artist and album name, then add tracks and any pressing, condition, replacement, genre, storage, price, or owner details.
- When you save a vinyl record newly marked **Needs replacement**, the app asks whether to add it to your wishlist. Choose **OK** to add the album and artist, or **Cancel** to skip it.
- In **Movies**, enter a title. Choose DVD, Blu-ray, or VHS (DVD is selected by default); director, cinematographer, actors, release year, genre, storage location, price, and owner are optional.
- Add optional **Notes** for details you want to keep with a record. Open **Loan details** to record who borrowed it and when; borrower is required when **Loaned out** is selected.
- Optionally add up to four cover-art images. The first image is the cover. Choose **Make cover** under another image to change it. Select × to remove an image, or select an image to view it larger.
- Choose **Save Record** or **Save Movie**.

To edit a record, choose **View / Edit** in Table or Gallery view. Make your changes and save them. Choose **Cancel Edit** to leave without saving.

## Browse your collection

- Open **Collection dashboard** for total counts and cost across both catalogs, top genres and owners, vinyl replacement needs, and recent activity.
- Switch between **Table**, a list of records, and **Gallery**, album cards with cover art.
- Select a cover image to open it larger.
- Use **Sort by**, **Filter by genre**, and **Filter by owner** to sort or narrow either catalog. Vinyl also has a replacement filter. The **Loan status** filter shows records that are on loan or available; choose **Mark returned** when an item comes back. Search movies by title, director, actors, cinematographer, format, genre, owner, storage location, notes, or borrower; search vinyl by artist, album, genre, owner, storage location, notes, borrower, track titles, and issue notes.
- When sorted by **Artist (A–Z)**, use the A–Z buttons to jump to an artist. In mobile Gallery view, the letter menu is beside the cards on the right.
- **Shopping view** is available in Table view. It hides some details while you shop; choose **Show full collection** to return.
- Use the **Dark mode** switch to choose a theme, or choose **Use system** to follow your device setting.

## Keep a wishlist

- Choose **Wishlist** above the collection to keep items you may want to buy. Add vinyl or movies with a title, optional artist/director, format, target price, priority, and notes.
- Search the wishlist, filter by media type, and sort by newest, title, or priority. The list initially shows 50 items; choose **Load more** for additional entries.
- Choose **Add to Collection** when you acquire an item. The title and creator are prefilled, and wishlist notes are copied into the collection Notes. A vinyl wishlist format or edition is also copied into Notes.
- The target price is only a reference; it is never copied into **Price paid**. Enter the actual amount paid, or leave it blank.
- When saving an acquired item, confirm to remove it from the wishlist, or cancel to keep it there.

## Export or print an inventory

- Open **Backup and help**, then choose **Export catalog CSV** to download all records in the selected catalog. The CSV includes the catalog's details, track and issue notes, dates, and cover-image filenames.
- Choose **Print visible inventory** to print the current table results. Search and filters apply; the print layout includes track details and omits action buttons.
- In the iPhone Home Screen app, use **Share inventory for printing** and choose **Print** from the iOS share sheet. If Print is not available there, open the app in Safari and use **Print visible inventory**.

## Delete a record

Choose **Delete** and confirm. You can choose **Undo** within 10 seconds. After that, restore the record from a backup if you have one.

## Back up or move your collection

- Open **Backup and help** to find backup and guide controls. Choose **Export Backup** to download a backup of all records.
- To back up only one owner's records, select that owner in **Filter by owner**, then choose **Export Selected Owner**.
- A full JSON backup includes collection records, wishlist items, and album-art images. An owner-only backup contains only that owner's collection records. Keep backups somewhere safe; they may contain personal information.
- To move records to another device, transfer the backup file there, select it under **Restore from backup file**, review the preview, and choose **Restore backup**.
- Restoring adds records not already present. It updates a record with a matching ID only when the backup has a valid timestamp newer than the local version. If timestamps match or either timestamp is missing or invalid, the local version is kept. Restoring does not remove records absent from the backup, and matching contents are skipped.

## Add the app to your device

Adding an icon creates a shortcut to the website; it does not sync your collection between devices.

### iPhone or iPad

1. Open the app in **Safari**.
2. Tap **Share** (the square with the upward arrow).
3. Choose **Add to Home Screen**. You may need to scroll the share options.
4. If offered, turn on **Open as Web App**, then tap **Add**.
5. Open Analog Media Tracker from the new Home Screen icon.

The iPhone Home Screen icon uses a dedicated Apple icon. Before removing the
old Home Screen app to refresh its icon, export a full backup: removing the app
can erase its local collection. After saving the backup somewhere safe, remove
the old app and add it again.

Two icon lettering styles are available: the active clean sans-serif `MT`
design (`icons/apple-touch-icon.png` and `icons/record-icon.svg`) and a retro
serif `MT` design (`icons/apple-touch-icon-retro.png` and
`icons/record-icon-retro.svg`). To use the retro version, update the Apple icon
link in `index.html` and the matching PNG and SVG paths in `manifest.json`, then
remove and re-add the Home Screen app to refresh its icon.

### Android phone or tablet

1. Open the app in **Chrome**.
2. Tap the three-dot menu.
3. Choose **Install app** or **Add to Home screen**, then confirm.
4. Open Media Tracker from the Home Screen.

Menu wording varies by device and browser. If **Install app** is not shown, choose **Add to Home screen**.

### Windows

- In Microsoft Edge, open the app menu and choose **Apps** > **Install this site as an app**.
- In Chrome, look in the browser menu for **Install page as app** or **Create shortcut**.

### Mac

- In Safari on macOS Sonoma or newer, open the app and choose **File** > **Add to Dock**.
- In Chrome, use **Install page as app** in the browser menu if available.

## Updates and offline use

Open the app while online from time to time so it can receive updates. When a new app version is ready, an **An update is ready** banner appears; choose **Reload** to activate it.

After the first successful online visit, the app may remain available offline. Keep a backup even if you use it offline.

The collection page may show estimated browser-storage use below the collection controls. If the browser estimates storage is nearly full, a warning appears. If storage becomes full, saving or deleting records may stop working until storage is freed or a backup is exported.
