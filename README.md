# Device X site

The landing page for Device X, an Android app for texting people nearby over
Bluetooth Low Energy or Wi-Fi.

This repository holds the website only: `index.html`, `style.css`, `space.js`,
`main.js` and the app icons. The app itself (APK and Flutter source) is not here.

## Run it locally

Open `index.html` in a browser, or serve the folder:

    python3 -m http.server 8000

## Deploy

Static files, no build step. GitHub Pages serves it from the repository root
(Settings -> Pages -> Deploy from a branch -> main / root).

## Notes

- The Download button is intentionally not wired to a file yet.
- The screenshot frames on the page are empty placeholders.
