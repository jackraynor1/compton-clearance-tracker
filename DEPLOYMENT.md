# GitHub Pages deployment

This is a static site. Relative links and fetch paths support a GitHub Pages project URL without a backend, API keys, paid hosting or a local server.

The workflow in `.github/workflows/pages.yml` runs on every push to `main` and can be run manually. It checks JavaScript and copies exactly seven reviewed assets from `public/` into `_site/`, then uploads that artifact to GitHub Pages. It never reads private CSVs. `publication.json` records the deployment timestamp, commit and research cutoff separately.

The GitHub repository must contain only reviewed site assets, this workflow, `scripts/pages-build.mjs`, public attribution and deployment documentation. Working CSVs, raw files, notes, private audit history and credentials stay local. The website JSON deliberately contains approved public victim records and source links.

Repository setup: create `jackraynor1/compton-clearance-tracker` as public for GitHub Free Pages, initialize `main`, upload the reviewed files, then choose Settings → Pages → Source → GitHub Actions. No billing or domain is needed.

Permanent public URL: https://jackraynor1.github.io/compton-clearance-tracker/ . First deployed and verified December 12, 2026. No local server or paid hosting is required.

Future updates: review changes locally, regenerate `public/data/compton-2026.json` when canonical data changes, run local validation, then push reviewed files to `main`. GitHub automatically checks and deploys them. Pushing private research is never necessary. `_site/` is generated and must not be committed.

The public repository was created with operator approval on December 12, 2026. Settings → Pages uses GitHub Actions with HTTPS. The first successful run deployed commit 234913f4d246ef664ac071ee1ba239cba2852004. Desktop and 390-pixel mobile rendering, filtering, empty state, charts, update log and methodology were verified. All seven live assets matched reviewed files; private research, configuration and script paths returned 404. The research cutoff remains December 11; publication date does not refresh evidence.
