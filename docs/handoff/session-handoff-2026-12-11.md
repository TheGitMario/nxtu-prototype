# NXTU handoff for the next work chat (December 11, 2026)

Read this first. It says where everything is and what state it's in.

## Who does what

- **Mario** designs NXTU on the Claude Design canvas and writes the fix prompts.
- **The dev team** changes the app code from those prompts. Claude does NOT edit app code (`src/`, `tests/`, `public/`).
- **Vale** (Valeria Pace) does QA. She's working on a separate branch for the missing items without touching Mario's work, and reviews it with Mario before merging. She's also making her own comparison list to check against Mario's.
- **Cleo** is the product owner.

## Where things are

| What | Where |
| --- | --- |
| Repo folder (on Mario's Mac) | `/Users/m-iii/Documents/GitHub/nxtu-prototype` (the folder connected to the chat) |
| Public repo | https://github.com/TheGitMario/nxtu-prototype |
| Live prototype | https://thegitmario.github.io/nxtu-prototype/ (revision `bbf4460`; JS `assets/index-DFOtikIf.js`) |
| Running log, newest first | `STATUS.md` (read "Design and QA follow-up (December 11, 2026)" and "Release acceptance checks") |
| Product and spec | `PRD.md`, `SPECS.md`, `reference.md` (decisions D01 to D67) |
| How the whole app should behave | `docs/handoff/full-release-build-spec.md` |
| Motion and interaction rules | `docs/handoff/nxtu-interaction-and-motion-guide-v1-2026-12-05.md` |
| Visual gaps live vs boards | `docs/handoff/full-release-parity.md` |
| Design canvas (pages: Home + Hub, Onboarding, Full release) | https://claude.ai/artifact/1o5cmzSX582gxZVZycUkc9 |
| Every board as a static page | `docs/handoff/full-release-reference/index.html` (images load from `public/`, so open it inside the repo) |
| Index of every board | `docs/handoff/design-canvas-index-2026-12-08.md` (the 7 new desktop onboarding boards are listed in `full-release-reference/index.html`) |
| Desktop onboarding boards (new, Dec 11) | Canvas, Onboarding page, bottom section; static copies at `docs/handoff/full-release-reference/FR-Onb-D-*.html` |
| Desktop onboarding fix prompt (ready, not run yet) | `docs/handoff/onboarding-desktop-fix-prompt.md` |
| Other fix prompts | `docs/handoff/landing-phone-hero-fix-prompt.md` |
| Open backlog (Mario and Vale) | `docs/handoff/review-backlog-2026-12-11.md` |
| Mario's acceptance checks (Dec 9) | `docs/verification/acceptance-2026-12-09/` (scripts: measure, axe, keyboard, mic) |
| Vale's acceptance report (Dec 10) | `docs/verification/vale-acceptance-2026-12-10/report.html` and `conclusion.md` |
| Handoff zip sent to Vale | `docs/verification/nxtu-acceptance-handoff-2026-12-09.zip` |
| Vale's improvements prototype (favorites, Spaces from the Feed, edit and delete posts, rewards panel) | https://claude.ai/artifact/MfM4cx57eMCCxbCF3Jvu7C |
| Slack DM with Vale | In Slack, from Dec 9 (the link is in the NXTU Claude project) |
| Slack group with Vale and Laura | In Slack (the link is in the NXTU Claude project) |
| Script that builds the desktop onboarding boards | `docs/reference/canvas-generators/onb_desktop.py` (local only) |

`docs/reference/` and `docs/verification/` are local only (gitignored, because the repo is public). Never commit or publish them.

## State on December 11

- **Acceptance (`bbf4460`):** not ready.
  - Visual parity and accessibility fail. The list is in `STATUS.md` and Vale's `conclusion.md`. Live and local give identical results.
  - Real microphone and VoiceOver are still unverified. Vale is on them.
- **Desktop onboarding:**
  - Today the app shows the phone layout in a 582px column. Arrival counts as a step, the Wizard comes after "All 6 done", and the Feed still says "Rafa is your buddy".
  - The 7 desktop boards are done and the fix prompt is ready. Next step: Mario runs it with the dev team.
- **Decided Dec 11:** booking the Wizard call is not required. "I'll book it later" finishes onboarding, and the call stays in the Feed's first steps.
- **Decided Dec 11:** the Make your mark key says "Find my House" on phone and desktop. The next screen is the House picker, and the card only shows up two steps later. The phone board (FR-Onb-Flow) is updated on the canvas and in the static copy.
- **Open:**
  - Vale's list items 1 to 5 were never posted.
  - Favorites placement: option A (Feed and Home) or option B (Spaces and Hub).

## Rules for the chat

- **Writing:** no em dashes, no corporate language, short paragraphs, plain words.
- **App code:** don't edit it. Docs and design only. Write fix prompts for the dev team instead.
- **Before acting:** don't deploy, push, open PRs, send Slack messages or delete anything without Mario's OK.
- **Data:** fictional demo data only. The demo personas are Eugenia (Newcomer), Rafa (Wizard), Lucía (from XTU) and Mateo (hired candidate).
- **Measuring:** against the boards at 390 × 844 (phone, Dark) and 1440 × 900 (desktop, Dark), ±4px. The prototype's preview bar sits above the app (125px on phone, 59px on desktop), so measure from the top of the app area.

## Practical notes

- **Opening the live site:** the cloud shell can't reach github.io or the GitHub API. Use the built-in browser.
  - Preview role, Desktop or Mobile, and Light or Dark are in the bar at the top. "Reset demo" clears everything.
  - Onboarding is at `/nxtu-prototype/welcome`. Navigate inside the app (`history.pushState` and a `popstate` event), because a reload wipes the in-memory demo.
- **Running commands on the Mac:** the repo folder mounts in the device shell (`$HOME/mnt/nxtu-prototype`) once it's connected to the chat, so files can be read and edited there directly.
- **Slack files:** the Slack connector can read messages but not download files. Download them with Chrome (ask Mario first), then read them from Downloads.
- **Editing the canvas:** follow its own `SKILL.md`. Re-read `project/canvas.json` and any board before you change them, because Mario edits by hand too.
