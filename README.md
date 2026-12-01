# Taps

A home-screen web app for trigger-action plans: *When ___, I will ___.*

Static files, no build step, no backend. Plans are stored on the device (localStorage) and can be exported or imported as JSON from the More tab.

## Put it on your iPhone (free, GitHub Pages)

1. Sign in at github.com and create a new **public** repository, e.g. `taps`. (Free GitHub Pages needs a public repo. Only the app's code is public; your plans never leave your phone.)
2. On the repo page choose **Add file → Upload files**, drag in everything from this folder (including the `icons` folder), and commit.
3. Go to **Settings → Pages**. Under "Build and deployment" pick **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
4. After a minute or two the app is live at `https://YOUR-USERNAME.github.io/taps/`.
5. On the iPhone open that address in **Safari**, tap **Share**, then **Add to Home Screen**, then **Add**.

Open it once from the home screen while online. After that it works with no connection.

## Updating

Change the files, bump `VERSION` in `sw.js` (e.g. `taps-v2`), and upload again. The phone picks up the new version the second time you open the app.

## Try it on this Mac

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

## Files

- `index.html`, `app.css`, `app.js`: the app
- `sw.js`: offline cache
- `manifest.webmanifest`, `icons/`: home-screen name and icon
