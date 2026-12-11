# NXTU handoff index

Everything from the December 2026 design work, by location. Root docs are the source of truth; `docs/handoff/`, `public/landing/` and `public/full-release/` are tracked by Git; `docs/reference/` and `docs/verification/` are local only (listed in `.gitignore`), because the GitHub repo is public.

## Root (tracked)

| File | What it is |
| --- | --- |
| `PRD.md` | Product requirements |
| `SPECS.md` | Detailed specs |
| `STATUS.md` | Running build and design log, newest first |
| `reference.md` | Decision register (D01 to D67) |
| `README.md` | How to run the prototype |

## docs/handoff/ (tracked)

| File | What it is |
| --- | --- |
| `README.md` | This index |
| `landing-build-spec.md` | Landing page build spec: structure, actions and routes, dark and light tokens, motion, responsive, states, accessibility, asset manifest. Live version: https://claude.ai/artifact/XVjbMfagPEnbD1fbGcEp3i |
| `landing-reference/index.html` | Static HTML/CSS/JS reference of the landing page, with motion. Open in a browser; it loads images from `public/landing/original/` |
| `nxtu-interaction-and-motion-guide-v1-2026-12-05.md` | NXTU Interaction and Motion Guide, v1, December 5, 2026 |
| `full-release-build-spec.md` | Full release build spec: every board designed after the landing on Dec 8 (D52 to D67). Shared rules, role permissions, each screen's layout, states, copy and motion, data and privacy, assets, open items, acceptance checklist |
| `full-release-reference/index.html` | Static HTML/CSS reference: one page per Full release and onboarding board (41, including the 7 desktop onboarding boards from Dec 11), exactly as on the canvas. Loads images from `public/full-release/original/` and `public/landing/original/` |
| `design-canvas-index-2026-12-08.md` | Every board on the design canvas, by page, with the canvas link and its static reference file |

## public/landing/ (tracked, served by Vite as `/landing/...`)

| Path | What it is |
| --- | --- |
| `original/` | 32 landing images with final names (JPG/PNG) |
| `web/` | WebP and AVIF at 1x and 2x (116 files) |
| `manifest.json` | Per image: section, sizes, focal points for desktop and phone, alt text, web files |
| `README.txt` | Notes for the engineer |

## public/full-release/ (tracked, served by Vite as `/full-release/...`)

| Path | What it is |
| --- | --- |
| `original/` | 48 images with final names (JPG/PNG): fictional persona portraits, pins, badges, item and brand icons, event and Space art, Vault pictures, the Watchman |
| `web/` | WebP and AVIF at 1x and 2x (192 files) |
| `manifest.json` | Per image: group, sizes, display width, focal point, alt text, boards that use it, web files; `shared_from_landing` lists the 18 images reused from `public/landing/` |
| `README.txt` | Notes for the engineer |

## docs/reference/ (local only)

| File | What it is |
| --- | --- |
| `full-release-review-notes-2026-12-08.md` | Working notes from the Dec 8 review: Mario's words per board, open questions, what changed where |
| `canvas-generators/` | The Python scripts that generate the Full release and onboarding boards (`python3 index.py` rebuilds the canvas layout). Working files, not product code |
| `dave-founder-interview-transcript.txt` | Transcript of the founder interview with Dave (Cleo and Mario) |
| `people-and-roles.md` | Who is who around NXTU |
| `nxtu-march-scope.md` | March scope note (Nov 27) |
| `nxtu-liveliness-playbook.md` | Liveliness rules learned from Secret Santa 2026 |
| `source/NXTU Design Ideas.pdf` | The design ideas PDF the build passes refer to |
| `source/NXTU use guide.pdf` | NXTU use guide |
| Earlier notes | `board-assessment-2026-11-30.md`, `canvas-home-hub-2026-12-03.md`, `decisions-since-brief-2026-11-30.md`, `design-boards-index.md`, `march-brief-2026-11-27.md`, `march-brief-figures.md`, `okaydev-signup-notes-2026-12-06.md`, `proposed-backlog-2026-11-30.md`, `prototype-reference-notes.md`, `review-pack-readme.md`, `source-manifest.md` |

**Fix prompts**

- `landing-phone-hero-fix-prompt.md`: ChatGPT prompt (Dec 8) to fix the phone hero, the nav on scroll, the word band X marks and two copy slips in the built landing page.
- `onboarding-desktop-fix-prompt.md`: prompt (Dec 11) to build the desktop onboarding and the Newcomer's first day in the Feed from the 7 new boards (`full-release-reference/FR-Onb-D-*.html`).

**Working notes (Dec 11)**

- `session-handoff-2026-12-11.md`: where everything is and what state it's in. Read it first in a new work chat.
- `review-backlog-2026-12-11.md`: the open list from Mario and Vale (features to add, fixes, checks still to run).
