# Emberwake

Single-player browser 2D survival game: keep a dying fire alive in a frozen gray world and bring back the dawn. Vanilla JavaScript and HTML5 Canvas, no dependencies, no backend. Act I is shipped. Public repo, deployed to GitHub Pages.

## Start here
- `README.md`: pitch, controls and design pillars.
- `docs/TECH-DECISIONS.md`: stack decisions and runtime rules. Read before changing architecture.
- `docs/CONCEPT.md`, `docs/STORY.md`, `docs/CRITICS.md`: design, story, critic findings.

## Run / build / test
- No build step. Serve the folder as static files over HTTP (ES modules need it) and open `index.html`.
- Deploys on push to `main` through `.github/workflows/deploy.yml`.
- Tests: none automated; manual and in-browser checks.

## Where things are
- `index.html`, `styles.css`: entry and styles.
- `src/`: ES modules: `main`, `game`, `world`, `render`, `input`, `ui`, `audio`, `fx`, `save`, `rng`, `content`.
- `assets/`: assets (procedural art, so mostly empty). `docs/`: design docs.

## Project rules
- No framework, bundler, backend or database; add a dependency only if a requirement buys it.
- Lighting is a cached radial-gradient overlay with no shadow casting.
- Saves are a seed plus mutation data, versioned, with try/catch and one backup slot; never dump live object graphs.
- Fixed-timestep sim; clamp frame delta; pause when the tab is hidden; start audio on a user gesture.
- Use relative paths only (served under a repo subpath, case-sensitive).
- Public repo: keep private notes and personal data out of every file.
