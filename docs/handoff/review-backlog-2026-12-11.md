# NXTU review backlog (December 11, 2026)

These come from Vale's list (Slack DM, Dec 11, items 6 to 20), her improvements prototype, her acceptance report, and Mario's notes.

Items 1 to 5 of Vale's list were never posted, so ask her for them.

**Status key**
- **Idea:** needs a decision or a design.
- **Design:** Mario designs it on the canvas.
- **Dev:** goes to the dev team as a prompt.
- **QA:** a person has to test it.
- **Done:** finished.

## Add (new features)

| # | Item | Source | Status |
| --- | --- | --- | --- |
| 1 | Favorites: star a Space to pin it (rail, "Your spaces" card, Favorites filter on the Feed; "Your spaces" strip on phone Home). Option B puts favorites in Spaces/Hub instead: Mario picks | Vale's prototype, DM Dec 10 | Design |
| 2 | Spaces from the Feed: a Spaces block under Up next with live dots | Vale's prototype | Design |
| 3 | Edit and delete your own post: "(edited)", delete asks first, leaves "This message was deleted" so replies stay, undo for a few seconds | Vale's prototype | Design |
| 4 | Rewards panel from the X-Coins pill: how to earn, history, trophy progress, "Trophy unlocked" toast (her values are examples) | Vale's prototype | Design |
| 5 | Users with extra permissions (roles that can do more than a member) | Vale #6 | Idea |
| 6 | Simpler sign-in without MFA | Vale #7 | Idea |
| 7 | Promotions in the app | Vale #8 | Idea |
| 8 | Banner with 3 to 5 slides, and a way to edit it | Vale #10, #13 | Design |
| 9 | Rich text editor in the composer | Vale #14 | Design |
| 10 | Image and @mention in the composer: own buttons or not | Vale #15 | Idea |
| 11 | Sharing videos: allowed or not | Vale #16 | Idea |
| 12 | Notifications: inside Inbox or their own place | Vale #17 | Idea |
| 13 | Direct messages between members | Vale #19 | Idea |
| 14 | XSpace (needs defining) | Vale #20 | Idea |

## Review and fix (from the acceptance checks)

| # | Item | Status |
| --- | --- | --- |
| 15 | Profile editor lets keyboard focus escape the dialog | Dev |
| 16 | Light-mode contrast under 4.5:1 on 9 pages (red keys and tags, grey on violet): pick new tokens | Design, then Dev |
| 17 | Avatar-only buttons in Feed posts have no name. The Feed behind the reward isn't inert | Dev |
| 18 | ARIA fixes: Inbox unread dots, Pinned items, Admin filter tabs, definition lists, unreachable scrollers, separator in the Feed list | Dev |
| 19 | Onboarding on desktop: built Dec 11 on branch `nxtu/onboarding-desktop`, not merged yet | QA |
| 20 | Onboarding on phone: 20px inset, 46px titles, 54px keys, full-width panel, tag chips on Make your mark, key says "Find my House" (decided Dec 11). Built Dec 11 on branch `nxtu/onboarding-desktop` | QA |
| 21 | Admin and Recruiting: table and pane widths, row and key heights, filter chips on the right, Candidates detail below the table, Economy with two charts. For each, the app changes or Mario approves the difference | Design decision, then Dev |
| 22 | Smaller fixes: Your items tiles, Settings rows on phone, Calendar desktop cells, Candidate tiles and keys | Dev |
| 23 | Home + Hub structure: Hub, Groups, Orders, Search and People on phone too tall or reshaped, missing nav labels, extra filter chip row on the Feed | Design check, then Dev |
| 24 | Button interactions, messy component layout, Dark and Light mode (Vale #11, #12, #18) | Overlaps 19 to 23 |

## Still to check

| # | Item | Status |
| --- | --- | --- |
| 25 | Real microphone (Wizard hello) and VoiceOver: Vale is doing them | QA |
| 26 | Re-run Vale's scripts after the fixes. Her suggestion: add the axe and focus checks to the deploy workflow | QA |

## Done

- Nothing from this list yet.
