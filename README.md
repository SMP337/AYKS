# AYKS

Electron (JavaScript) 2D canvas prototype targeting Windows, with packaging + auto-update via GitHub Releases.

## Dev

```powershell
npm install
npm run dev
```

## Build (Windows installer)

```powershell
npm run dist
```

Outputs go to `dist/`.

## Auto update

Auto update checks only run in packaged builds (`npm run dist`), and expect releases to be published on GitHub.

Update this field before releasing:

- `package.json` -> `repository.url` (`YOUR_GITHUB_USERNAME/AYKS`)

## Release (GitHub)

This repo includes a GitHub Actions workflow that runs on tag push and publishes installers to GitHub Releases.

Typical flow:

```powershell
git tag v0.1.0
git push origin v0.1.0
```
