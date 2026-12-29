# Reading Room
A personal, offline-capable reading tracker. There are 37 poetry books and 30 fiction/nonfiction books in the two preloaded reading queues.

## Deploy for free with GitHub Pages
1. Sign in to a free GitHub account at https://github.com/ and choose **New repository**.
2. Name it e.g. `reading-room`, select **Public**, then **Create repository**. Do not add sensitive information. The site's code and preloaded list are public.
3. Extract the downloaded ZIP. Upload all files inside the extracted folder (not the ZIP itself) to the repository root via **Add file → Upload files**, then commit. Ensure `index.html`, `sw.js`, the manifest, icons, CSS and both JavaScript files are at the root.
4. Open **Settings → Pages**. Under Build and deployment choose **Deploy from a branch**, set branch to **main**, folder to **/ (root)** and save.
5. Wait for GitHub Pages to finish deployment. Return to Settings → Pages and open the displayed site URL.
6. Open it on your iPhone in Safari. Tap Share → Add to Home Screen → turn on Open as Web App if offered → Add. Launch from its new icon. Open the app once while connected to the internet; when the offline cache succeeds, it should work without a connection.

Official help: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
Apple guide: https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios

## How to use it
- Today displays the first book in each queue and the next book.
- Mark finished and choose the actual completion date. The book advances to history and the next item becomes current. Dates determine which year counts toward your goal.
- Use pass to drop/defer the current book or swap it with the next. The three passes are shared across both tracks for the selected year. A swapped book becomes next and another swap cannot interrupt the return. Requeueing a dropped book does not refund a pass.
- Queues shows both ordered lists. Add books to the end.
- History displays completed books, deferred books and pass usage. You may edit completion dates or requeue deferred books.
- Settings allows changing the reading year and goal, exporting a JSON backup, and restoring it. The stretch goals are twice and three times the minimum.
- Undo restores the immediately previous change (except a backup restore).

## Privacy and limitations
No account or server database. No Goodreads connection. Your progress is saved in local browser storage on the device; it does not sync automatically. Browser data can be cleared, and the Home Screen app may have separate storage from Safari tabs. Export backups regularly from Settings to Files/iCloud Drive. Restore on a new device or installation. The site and preloaded titles are publicly visible on GitHub Pages, but your local reading progress is not uploaded. HTTPS hosting is needed for offline caching; opening the HTML directly from a file does not provide PWA installation. The first visit requires internet. Do not use private browsing if you want data saved long-term.
