# Deploying to GitHub Pages

The game ships in two forms:

- **`echoes-of-eternity-github-pages.zip`** — a ready-made static build.
  Deploy it with **Option A**: no tooling, no build, upload and play.
- **`echoes-of-eternity.zip`** — the full project source for **Option B**:
  GitHub Actions builds and deploys on every push, and it adapts to any repo name.

The static build assumes the site is served under `/echoes-of-eternity/`,
which is where GitHub Pages puts a repository named `echoes-of-eternity`.

## Option A — upload the static build (fastest, no tooling)

1. Create a new **public** repository named exactly `echoes-of-eternity`.
2. Unzip `echoes-of-eternity-github-pages.zip` (you get `index.html`,
   `_next/`, `catalog/`, `lab/`, `.nojekyll`, …).
3. Upload every extracted file/folder to the repository root:
   repo page → **Add file → Upload files** → drag the extracted contents in.
4. Repo **Settings → Pages**: Source **Deploy from a branch**, branch `main`, folder `/ (root)`.
5. Wait a minute, then play at `https://<your-user>.github.io/echoes-of-eternity/`.

> The `.nojekyll` file must be uploaded too — it stops GitHub Pages from
> stripping the `_next/` and `__next…` files the game needs to load.
> If you use `git`, commit it explicitly: `git add -f .nojekyll`.

## Option B — push the source, let Actions deploy (recommended)

1. Unzip `echoes-of-eternity.zip` (the project source) into a local folder.
2. Push it to the `main` branch of your repository (any name works).
3. Repo **Settings → Pages**: Source **GitHub Actions**.
4. Done. On every push, `.github/workflows/pages.yml` runs the full test
   suite (296 tests), builds the site with the correct base path for your
   repo name, and publishes it automatically.

The workflow derives the base path via `actions/configure-pages`, so it also
works unchanged for a user site (`<user>.github.io`, served at `/`).

## If your repo has a different name

Option B handles any repo name automatically. For Option A the paths are
baked in at build time, so if the repo is not named `echoes-of-eternity`,
rebuild first:

    npm ci
    PAGES_BASE_PATH=/<repo-name> npm run build     # produces out/
    touch out/.nojekyll

Then upload the contents of `out/` as in Option A.

## What is inside

| Path | Purpose |
| --- | --- |
| `index.html` | Home screen: Sovereign and deck selection |
| `catalog/index.html` | Card catalog — all 189 cards with filters |
| `lab/index.html` | Balance Lab — headless match simulations |
| `_next/` | Framework code and assets (hashed, cache-friendly) |
| `404.html` | Custom "page not found" screen |
| `.nojekyll` | Required so Pages serves `_next/` and `__next…txt` files |
