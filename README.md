# Analog Media Tracker

Analog Media Tracker is a free, browser-based tool for organizing a vinyl record and movie collection. Open the [app](https://gwinnc.github.io/AnalogMediaTracker/) to start; no account or installation is required.

## What you can do

- Record artist, album, tracks, condition, pressing details, storage location, price, owner, and notes.
- Catalog movies separately, with DVD, Blu-ray, or VHS format, director, cinematographer, actors, genre, and storage details.
- Add cover-art images.
- Keep a separate, searchable wishlist and promote acquired items into the collection.
- Track loans with optional borrower and return dates.
- Browse vinyl and movies in a table or gallery, and sort, filter, or search each catalog.
- Review collection-wide totals, genre and owner breakdowns, replacement needs, and recent activity.
- Export a catalog as CSV or print the currently filtered inventory.
- Create JSON backups of your collection and wishlist, and restore them on another device.
- Use the app on desktop or mobile, including as a home-screen shortcut.
- Receive app updates while connected to the internet, with an optional reload prompt.

## Your collection and privacy

Your collection is stored in your browser on your device. It is not synced to other devices or shared with other people. Clearing the browser's site data may remove your records, so export backups regularly and keep them somewhere safe.

The app estimates browser-storage use when supported and warns when the browser estimates storage is nearly full. Restore operations only replace matching IDs when the backup has a newer valid timestamp; ambiguous timestamps preserve the local record. Duplicate or unchanged records are skipped. When an app update is ready, a reload banner appears. On iPhone, removing the Home Screen app can erase its local data, so export a full backup before removing or reinstalling it.

## User help

See the [User Manual](USER_MANUAL.md) or open the [mobile-friendly User Guide](https://gwinnc.github.io/AnalogMediaTracker/user-guide.html).

## Run tests

Run `npm install`, then `npm run test:all`. The browser tests use Chromium; install it with `npx playwright install chromium` if it is not already available.

## License

Analog Media Tracker is released under the [MIT License](LICENSE).
