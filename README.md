# Al Mahmood Musjid PWA

Static mobile-first prayer timetable for GitHub Pages.

## Deploy

1. Create/use the GitHub repository named `almahmood`.
2. Upload the contents of this ZIP to the repository root (not the ZIP file itself).
3. In **Settings → Pages**, select **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Keep the custom domain configured on your existing GitHub Pages user-site repository. Do not add `neerooayusuf.com` as the custom domain of this project repository.
5. After deployment, open: https://neerooayusuf.com/almahmood/

## Included

- `index.html`: app and UI
- `manifest.webmanifest`: PWA metadata
- `sw.js`: app-shell and offline prayer-response caching
- `icons/`: app icons

## Important behaviour

- One prayer API request per page load.
- One internet-time request per page load; device clock is used if it fails.
- Countdown and clock update locally; they do not make requests.
- Prayer API response is cached by the service worker for offline fallback.
- The app does not refresh itself automatically. Use **Refresh timetable** or reload the page.
- When updating the app, change `CACHE_VERSION` in `sw.js` to invalidate the previous app-shell cache.

## PWA installation

A first-visit install popup appears after a short delay. If dismissed, it waits seven days before appearing again. It does not appear when the app is already installed.

On Android, Chrome can show its native **Install app** prompt. On iPhone/iPad, the popup gives the Safari → Share → Add to Home Screen instructions.

## Troubleshooting

- If prayer times fail to load, check that the WordPress API permits cross-origin requests from `https://neerooayusuf.com` (CORS).
- If the app loads but the icon/manifest does not, verify that all paths begin under `/almahmood/` and that GitHub Pages has finished deploying.
- GitHub Pages must be served over HTTPS for service workers and PWA installation.
- Offline mode can show only the last cached timetable; it cannot obtain fresh prayer times or internet time.


The prominent next-prayer countdown and the timetable's NEXT highlight follow the upcoming Jamaat time. The Jumu'ah rows are labelled Azan and Khutbah.
