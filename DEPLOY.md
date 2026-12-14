# Deploying to GitHub Pages

This is the complete, build-verified project source (game engine + redesigned
UI). The simplest way to publish it is **Option B**: push it to GitHub and let
the included workflow build and deploy — it adapts to any repo name and runs
the full test suite (296 tests) before every deploy.

## Option B — push the source, let Actions deploy (recommended)

1. Unzip this archive into a local folder.
2. Push it to the `main` branch of your repository (any name works).
3. Repo **Settings → Pages**: Source **GitHub Actions**.
4. Done. On every push, `.github/workflows/pages.yml` runs the test suite,
   builds the site with the correct base path for your repo name, and
   publishes it automatically.

## Option A — upload a prebuilt static site (no tooling)

Build once locally, then upload the output:

    npm ci
    PAGES_BASE_PATH=/<repo-name> npm run build     # produces out/
    touch out/.nojekyll

Then upload the contents of `out/` to the repo root (web UI:
**Add file → Upload files**) and set Settings → Pages to
**Deploy from a branch** (`main`, `/ (root)`).

> The `.nojekyll` file must be uploaded too — it stops GitHub Pages from
> stripping the `_next/` and `__next…` files the game needs to load.
> If you use `git`, commit it explicitly: `git add -f .nojekyll`.

## What is inside

| Path | Purpose |
| --- | --- |
| `src/app/page.tsx` | Home screen: Sovereign and deck selection |
| `src/app/catalog/` | Card catalog — all 189 cards with filters |
| `src/app/lab/` | Balance Lab — headless match simulations |
| `src/lib/game/` | Rules engine: three-phase turns (Creation → Combat → Dawn), stack, Echoes |
| `.github/workflows/pages.yml` | Test + build + deploy pipeline for Pages |
| `DEPLOY.md` | This file |

The workflow derives the base path via `actions/configure-pages`, so it also
works unchanged for a user site (`<user>.github.io`, served at `/`).
