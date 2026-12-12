# GitHub Pages deployment

This is a static site. Relative links and fetch paths support a GitHub Pages project URL without a backend, API keys, paid hosting or a local server.

The workflow in `.github/workflows/pages.yml` runs on every push to `main` and can be run manually. It checks JavaScript and copies exactly seven reviewed assets from `public/` into `_site/`, then uploads that artifact to GitHub Pages. It never reads private CSVs. `publication.json` records the deployment timestamp, commit and research cutoff separately.

The GitHub repository must contain only reviewed site assets, this workflow, `scripts/pages-build.mjs`, public attribution and deployment documentation. Working CSVs, raw files, notes, private audit history and credentials stay local. The website JSON deliberately contains approved public victim records and source links.

Repository setup: create `jackraynor1/compton-clearance-tracker` as public for GitHub Free Pages, initialize `main`, upload the reviewed files, then choose Settings → Pages → Source → GitHub Actions. No billing or domain is needed.

Expected permanent project URL after successful deployment: https://jackraynor1.github.io/compton-clearance-tracker/ . This is an expected URL until deployment succeeds and it has been checked live.

Future updates: review changes locally, regenerate `public/data/compton-2026.json` when canonical data changes, run local validation, then push reviewed files to `main`. GitHub automatically checks and deploys them. Pushing private research is never necessary. `_site/` is generated and must not be committed.

The repository was created December 12, 2026 with operator approval for public visibility. GitHub Pages configuration and live verification are being completed. The connected GitHub plugin handles code updates; repository administration uses the signed-in GitHub browser.
