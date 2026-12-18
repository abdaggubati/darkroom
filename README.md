# Darkroom

A pro-style photo editor that runs entirely on your own device: tone and color controls, tone curve, HSL mixer, color grading, portrait retouching, spot healing, AI subject selection with background blur or replacement, AI upscaling, about 130 presets, 49 one-click pro edits, and batch editing with zip export.

## Use it

- **Website:** `https://<your-github-name>.github.io/<repo-name>/` (after GitHub Pages is turned on — see below).
- **Windows app:** download `Darkroom-Setup-x.y.z.exe` from this repo's **Releases** page, or from the latest **Build Windows installer** run under **Actions**.

The installer is not code-signed, so Windows SmartScreen may say "Windows protected your PC". Choose **More info → Run anyway**.

## Repository layout

| Path | What it is |
| --- | --- |
| `web/` | The app itself: `index.html` plus the AI model files in `web/ai/`. This folder is what the website serves. |
| `main.js` | Desktop wrapper (Electron) that opens `web/` in its own window. |
| `build/` | App icons. |
| `.github/workflows/pages.yml` | Publishes `web/` to GitHub Pages on every push to `main`. |
| `.github/workflows/windows.yml` | Builds the Windows installer on every push; tagging `v*` also attaches it to a Release. |

## One-time setup on GitHub

1. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main` (or run the workflows from the **Actions** tab).

## Release a new version

1. Change `"version"` in `package.json`.
2. Commit, then tag and push:

   ```
   git tag v1.0.1
   git push origin v1.0.1
   ```

## Build on your own Windows machine

```
npm install
npm run dist
```

The installer appears in `dist/`. `npm start` runs the app without installing it.

## Third-party components

- Subject selection: ISNet model as packaged by `@imgly/background-removal-data` (AGPL-3.0), run with ONNX Runtime Web (MIT).
- Face finding and face map: `@vladmandic/face-api` (MIT).
- Upscaling: ESRGAN models from `@upscalerjs/esrgan-medium` (MIT), run with TensorFlow.js (Apache-2.0).
