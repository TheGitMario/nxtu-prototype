# NXTU local prototype

React, TypeScript, Vite and Tailwind prototype with the NXTU Member Feed, a public entrance and fictional preview personas. See STATUS.md for the implementation record.

## Run

From this folder, run `npm run dev`, then open the local URL Vite prints. Dependencies are already installed; use `npm ci` on a fresh copy. Node 26.14.0 and npm 11.21.3 were used.

No Java, Firebase login, environment file or real account is needed. The app probes only localhost, falls back to an isolated in-memory fixture, and displays its data source. Refresh resets demo data and keeps the selected persona in the current browser tab. Switch personas, themes and test balances from the DevBar. The Space Maker persona has a separate sandbox with only its own fictional submissions. The tester never writes balances or grants roles in Firestore. Holding three candy canes opens the test state without spending them.

## Optional local emulators

Install a current Java runtime supported by Firebase before using Firestore emulation (Java is currently absent). In separate terminals:

1. `npm run emulators` starts Auth (9099), Firestore (8080), and the Emulator UI (4000), bound to 127.0.0.1 for `demo-nxtu` only.
2. `npm run emulators:seed` loads the fictional bootstrap fixture through the local emulator's admin endpoint.
3. `npm run dev`, or reload the running app after seeding.

The SDK uses anonymous emulator auth with in-memory persistence. It never signs in to real Firebase. A missing seed or unavailable emulator returns the same mock contract from memory within a bounded wait. If services stop later, reload to re-evaluate the source. The foundation loads a snapshot; real-time subscriptions and application write operations come later.

The preview uses only the emulator bootstrap read. The Firestore rules also define protected reads for provisioned accounts. A trusted provisioner must set each active account’s role index and candidate binding. Raw private records and writes go through trusted server operations. Real authentication, migrations and delivery integrations are pending.

## Checks

- `npm run build`: TypeScript and production build.
- `npm run lint`: scaffold's Oxlint checks.
- `npm test`: service, permissions and route tests.
- `node tests/browser-full-release.mjs`: Full Release Chrome checks at 390px and 1440px in Light and Dark Mode. Run after building.
- `node tests/browser-batch2.mjs`: Chrome regression checks against the production build. Run after `npm run build`. The runner follows the local Chrome driver used by the project’s verification scripts. Set `NXTU_CHROME_DRIVER` to use a different installation of that driver.

The preview people, balances, recruiting records and orders are fictional. Choose a persona in the DevBar to review the member, staff or candidate surfaces. Open Roles links to X-Team’s public job board.

## GitHub Pages

Use an empty GitHub repository named `nxtu-prototype`. In the repository’s **Settings → Pages**, set **Source** to **GitHub Actions**. The workflow tests and builds on pushes to `main`. It can also run from the Actions tab after Pages is configured.

`npm run dev` serves the app at `/`. The production build and `npm run preview` use `/nxtu-prototype/`. Pass `--base` to Vite to override that path. The build includes `404.html` so nested URLs still load the app shell on Pages. The app reads the requested path and renders the corresponding route. The root opens the public entrance, and nested Pages URLs use the built app shell even when Pages responds with its custom 404 status.

The deployment uploads only `dist/` and uses the bundled fictional data and GIFs. Emulator connections and the optional live GIF key are available during local development. On a personal GitHub account, the published Pages site is public even when the source repository is private.

Dependency notes: the compatible audit fix was applied, but npm still reports 18 upstream dependency advisories (13 moderate, 5 high). No forced downgrade was applied. Firebase CLI's transitive superstatic package declares Node 20/22/24 support; this application builds and tests on Node 26.14.0. Emulator startup cannot be verified until Java is available.


## Feed navigation and mobile bars

The main Feed remains at `/`. The internal `home` screen key and `postInHome` capability stay compatible with existing callers; navigation and announcement labels read Feed. At mobile app widths (including the dev bar’s 390px frame), each scroll delta moves the top controls and bottom nav pixel-for-pixel, clamped to their individual heights. Upward scrolling reveals them gradually; reaching the top shows both fully. Live tracking has no timed CSS transition. Menus, drawers and editors keep controls visible. The prototype/fictional-data/memory-or-emulator disclosure shares the preview controls row, with no separate strip. Desktop bars stay fixed. See STATUS for the current verification record.


## Composer, replies and custom emoji

The composer’s Poll entry retains Poll/Trivia options. Emoji opens inline with an active Keyboard key and complete scrollable rows; the fixed Post/schedule footer stays available. Replies keep only used reaction counts, with more reactions through plus, a compact expanding input and source-post disclosure. Anyone can add local custom emoji in either tab; Admins can use Manage emoji to remove any custom entry from pickers. Existing content keeps its glyphs; Reset clears the session library/removals. Raster validation and unique/reserved names remain. Nothing uploads. See STATUS for current checks.


## Hub and Vault presentation

Desktop Profile access is in the avatar menu. The sidebar shows Feed, Spaces and the Community destinations People, Groups, Achievements and Refer someone. Quick links stay in Hub. The icons-only top-bar key opens the items panel and links to the inventory and Ledger. Vault cards open the existing product details and spending confirmation.
