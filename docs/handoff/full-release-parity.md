# NXTU visual parity pass

December 9, 2026 · Mario. Every screen of the running prototype compared side by side with its board on the design canvas, at 390 and 1440. Read with `full-release-build-spec.md`.

## Why the screens drift

The Full release screens were built from the spec's content lists using the app's generic pieces (`.release-card`, plain rows, underlined links, native selects). The boards draw each part with its own kit: Space Mono tags in four colours, small chips, hard-shadow keys, compact tables, tall picture cards. The Home + Hub screens (Feed, Hub, Inbox, Groups, Orders, Vault, Search) were built from their boards and still match closely. The gap is almost all in the Full release and Onboarding screens.

Three things cause most of it:

1. **Type scale.** Board body copy is 12.5 to 14px Inter, labels are 10 to 10.5px Space Mono. Release screens render body copy at 15 to 18px and use Inter where the board uses Space Mono labels.
2. **No shared kit.** Tags, chips, keys and the gold, green, lilac and red tints exist on the boards as one set of classes. The release screens restyle each case by hand, mostly as grey.
3. **Layout per screen.** Boards use two- and three-column layouts on desktop (table plus detail pane, editor plus preview, main plus right column). Release screens stack everything in one column of full-width cards.

## Release kit (port first)

These classes appear identically on every Full release board. Port them into `src/index.css` as one kit (prefix them if needed, for example `.fr-btn`). Then use them on every release screen instead of one-off styles.

```css
.an{font-family:Anton,sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:.01em;line-height:1}
.mono{font-family:"Space Mono",monospace;font-weight:700;text-transform:uppercase;letter-spacing:.08em}
.k{font:700 10.5px "Space Mono",monospace;letter-spacing:.09em;text-transform:uppercase;color:#AEAEB8}
.card{background:#171719;border-radius:18px;box-shadow:inset 0 0 0 1.5px #2C2C31}
.mut{color:#AEAEB8}.hint{color:#91919D}.pu{color:#B997FF}.gold{color:#F5C542}.ok{color:#7ADDAD}.bad{color:#FF9D93}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 18px;border-radius:12px;font:800 14px Inter,sans-serif;white-space:nowrap}
.btn.pri{background:#6D24E5;color:#fff;box-shadow:0 3px 0 #3A1080}
.btn.neu{background:#EDEDF0;color:#101012;box-shadow:0 3px 0 #8E8E96}
.btn.gh{background:#26262B;color:#F3F3F5;box-shadow:inset 0 0 0 1.5px #414147}
.btn.sm{height:34px;padding:0 12px;border-radius:10px;font-size:12.5px}
.btn.lg{height:54px;padding:0 26px;border-radius:14px;font-size:16px}
.chip{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px;border-radius:15px;background:#26262B;color:#F3F3F5;font:700 12.5px Inter,sans-serif}
.chip.on{background:#EDEDF0;color:#101012}
.tag{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px;border-radius:6px;font:700 10px "Space Mono",monospace;letter-spacing:.07em;text-transform:uppercase;background:#26262B;color:#F3F3F5}
.tag.pu{background:#2A1D47;color:#CDB6FF}.tag.gold{background:#292417;color:#F5C542}.tag.ok{background:#10291E;color:#7ADDAD}.tag.bad{background:#3A1A18;color:#FF9D93}
```

Keys keep the Motion Guide press (shadow collapses, 80ms linear). Light theme maps the same roles to the light tokens already in `src/index.css`. Each board's own extra classes (story cards, timeline, numbers, admin tables) are in that board's HTML in `full-release-reference/`. Copy them from there rather than redrawing them.

**Shared rules on every release screen:**

- Page titles: Anton 44 to 64px with a `.tag` beside them ("24 in all · you have 9", "3 open", "Demo numbers"). Every admin page uses the same size; today Items and economy and Spaces use a small title.
- A back key (36px, `#1E1E22`) left of the title on phone sub-pages: Refer someone, Your items, Achievements, Settings, Your referrals, Groups.
- Status words are coloured `.tag`s, never plain text: Active (ok), Disabled (bad), Signed in (pu), Email sent · not in yet (gold), Hired (ok), Access ended (grey), Waiting (gold), New (grey), Talking (pu), Interviewing (pu), Not this time (grey), Can be named (ok), Can't be named (bad), Asked by (gold), On (ok) / Off (grey).
- Filters are small `.chip`s in a row, with the search field small and on the right. No full-width search inputs or native `<select>`s on desktop.
- Actions are keys (`.btn.sm`), never underlined links. Destructive actions are `.btn.gh` with red text (`.bad`).
- Phone sheets and full-screen flows (onboarding, candidate pages) have their own headers. They do not show the app top bar and bottom bar.

## Already fixed in the Dec 9 build (do not redo)

Houses (Chronos, Forge, Quantum, Tachyon). Lucía's role and photo. Nadia's years. The Achievements content (24 / 9, Outposts 5, X-Summit 2026 yours and 2022 before your time, Was there, values progress). Ledger coin lines with signed amounts. Vault items (tee, tree, statuses). Phone calendar dots. Desktop Coming up thumbnails. The private details footer copy. Admin nav counts, seeded reports and referrals, Ask for changes, Live · 13 / Ended · 3. Designed item icons.

## Per screen

Each line is Current → Expected. The side-by-side image for each screen is in `docs/verification/parity-2026-12-09/<name>.jpg` (board on the left, app on the right). That folder is git-ignored, local only.

### Profile and Story (`story-phone`, `story-desk`, `profile-yours`, `private`)

Boards: FR-Story-Phone, FR-Story-Desktop, FR-Profile-Yours, FR-Profile-Private. Route `/people/:id`.

- Photo: no badge → the latest year pin art (`pin-anniversary-year-{n}-art`) in a 44px square with a 2px gold ring at the photo's bottom right.
- Member chip: grey with the packaged pin → gold `#292417` / `#F5C542`, 22px pin art.
- Sub line: Inter 13.5px muted, `@ client` in `#CDB6FF` bold.
- Keys: white and purple 44px, no icons, "Thank Nadia" → `.btn.neu.sm` with a Slack icon and `.btn.pri.sm` with a star, equal width, copy "Thank". Own profile: Edit profile (`.btn.neu.sm`, pencil) and Edit Story (`.btn.gh.sm`, pin).
- Own box: underlined links → a `.card` with two rows: coin icon, "1,550 X-Coins", `.k` "Ledger" and a chevron; lock icon, "Orders and private details" and a chevron.
- Tags: "Helps with"/"Into" labels with grey Space Mono chips → no labels, 26px Inter chips, lilac (`#2A1D47` / `#CDB6FF`) for Helps with, grey for Into.
- Tabs: two pills on the left → one segmented control at full width (`#1A1A1E`, 4px padding), Space Mono 11px, on `#EDEDF0`.
- Highlights: wide short banner cards → tall cards 244×300 on phone, image fill, dark gradient from the bottom, `.tag` plus Anton 26px title plus one line over the image, pin key top right. "Pinned by {name}" hint after the heading.
- **Image bug:** Lisbon Outpost 2026 uses `event-xoutpost-2027-banner` (a Kyoto 2027 Outpost banner) → `cover-xlbl-hoodie-sunset`. Same fix in Achievements › Was there.
- By the numbers: 2×2 large tiles → 4 tiles in one row: Anton 28px number, Inter 11px label, Space Mono 9px value name in colour (gold "Since 2019", red "Servant heart", gold "Grateful mind", lilac "KMF").
- Thanked for: plain card → `#292417` card with a `#5C4A1A` inset ring, the quote in `#F7EBC8`, then a 22px photo and "Rafa · Dec 2026 · +20 X-Coins" in `#C9B47A`. Fix the missing space in "Friday.Open thanks".
- Years: text list in one card per year → timeline. 2px `#2C2C31` line, 12px white square per year, Anton 26px year, 30px pin art, gold "Year 7 pin · Aug". Then `.card` rows: 58px thumbnail, `.tag`, bold 14px title, 12px muted line.
- Desktop (FR-Story-Desktop): one column → full-width cover with the photo overlapping, main column plus a right column (Thanked for, Anniversary pins 7 of 9 in a row, You're both into). Three highlight cards side by side.
- Private box (FR-Profile-Private): plain rows → `.card` with a 1.5px lilac ring, `.tag.pu` with a lock "Private" plus a hint "Admins and Wizards see this". Rows use `.k` labels on the left. Phone masked as "+234 ••• ••• 0142", address as "Lagos, Nigeria · street hidden", tax ID as "•••• •••• 0001", Show in lilac.
- **Mask bug:** the address shows "•••• reet" (the last 4 letters of "Street") → city and country shown, street hidden.
- Items box (admins): table with Space Mono headers, Earned in green, Spent in lilac, "Ledger" link top right, item icons.

### Achievements (`troph-phone`, `troph-desk`)

Boards: FR-Trophies-Phone, FR-Trophies-Desktop. Route `/achievements`.

- Phone header: title only → back key, Anton title, "9 of 24" right.
- Anniversary: 3 big tiles per row with Inter captions → 5 small pins per row (9 on desktop) with Space Mono "YEAR 1" captions, the current year in gold.
- Progress: text "Year 6 in 102 days · Mar 15" → a gold bar row: "Year 6 in 97 days", track with fill, "Mar 15".
- Outposts and X-Summit: separate stacked cards with a purple bar → on desktop one card with Outposts left and X-Summit right. Earned pins get a 2px gold ring card, with Anton captions and Space Mono counts ("3 OUTPOSTS").
- Was there and results: list rows with small thumbnails → three tall picture cards in a row on desktop (photo, gradient, `.tag`, title). Phone uses the same cards in a swipe row.
- Values: keep the progress bars. Use the value icons (`value-*`) and badges (`badge-*`) from the manifest as on the board.

### Your items (`ledger`)

Board: FR-Ledger. Routes `/items`, `/items/ledger`.

- Coin tiles: tall tiles with the count above the name → compact tiles (icon left, Anton count, name under, `.tag.gold` "Top bar" or `.tag.bad` "Gone after S13"), 4 per row.
- Vault status: plain grey → coloured: Shipped (ok), Delivered (muted), Planted (ok), Ordered · ships next week (gold).
- Search: full-width field under the title → a small field in the header row, right of the title.
- Filters: native select plus select → chips "All items ↓" and "In and out ↓" that open sheets.
- Ledger rows: coin icon for thanks and rewards → the giver's photo for people (Priya, Rafa), the item icon for items.
- Right column: "On your top bar" shows the items key plus the text "X-Coins, candy canes". Go to the Vault is `.btn.gh` with an arrow, not purple.

### Settings (`settings`)

Board: FR-Settings. Route `/settings`.

- Look: three small chips → three equal segmented keys with icons (moon, sun, device), the selected one ringed.
- Notifications: toggle switches → checkbox grid (purple filled ticks). Replies in Inbox is ticked and disabled ("always on"). Columns Inbox / Slack DM / Weekly email.
- Defaults (board): Slack DM on for Replies, Thanks and X-Coins, Event invites. Weekly email on for Thanks and X-Coins, Achievements, Group posts.
- Width: full-width cards → content max about 640px on desktop.

### Calendar (`cal-desk`, `cal-phone`)

Boards: FR-Calendar-Desktop, HS-Calendar.

- Desktop header: Today on its own row → one row: title plus time zone left; Today, ‹, "December 2026" (mixed case), › right.
- Grid: one bordered card around every cell → no outer card. In-month days are 118px `#171719` cards. Other-month days are bare muted numbers.
- Chips: Official `#2A1D47` with lilac text, Group `#1F2A3A`, You're in green with ✓.
- Right column: Coming up rows show the day ("Fri 11 · 12:00 · 13 going"). Joined events show a green "✓ In" key, not "I'm in".
- Legend: dots → the same three chips.
- Phone: big Today key and big arrows → "December 2026" small left with two small arrow keys right; each day a rounded pill, today filled black (light) or white (dark).

### Feed, floating + and pill (`fab`, `hs-home`, `hs-dfeed`, `hs-actions`, `hs-thread`)

Boards: FR-Fab-Pill, HS-Mobile-Home, HS-Desktop-Feed, HS-Post-Actions, HS-Desktop-Thread.

- Close to the boards. One defect: the floating + sits over the next card's type tag ("CHALLENGE"). Keep it 16px above the bottom bar and end the feed 90px early so nothing slides under it.
- The + in the phone top bar (Home + Hub board) is replaced by the floating + (Full release, approved). Keep the floating +.

### Refer someone (`refer`)

Board: FR-Referrals. Route `/refer`.

- Bonus: big Anton card → one gold line card: "**Referral bonus** if they're hired. Amount and rules: [set by recruiting]. Read the rules".
- Roles: rows with large type → compact rows (bold 14px title, 12px muted line, `.btn.pri.sm` Refer).
- "Not sure which role? Refer anyway": underlined link → full-width `.btn.gh`.
- Your referrals: name and tag only → each row with a stage `.tag` and a 5-step progress bar (lilac fill, green when hired) plus one plain line under it.

### Admin (`adm-reports`, `adm-people`, `adm-clients`, `adm-econ`, `adm-spaces`, `adm-onb`)

Boards: FR-Admin-*. Routes `/admin/*`.

- Shell: top bar with an "Admin" `.tag.pu` next to the logo and no items key. Sidebar with an icon per item, counts in 20px purple circles, the note "Most admin work happens in place…" at the bottom. Active item in a white pill.
- Reports: queue rows spread out with big gaps → compact list, selected row ringed. Detail pane to the right of the list: reason tags ("Off topic", "Reported by 2"), the post card with the author, "What reporters said", "{Name}'s history". Keys in one row: Keep it (`.btn.neu.sm` ✓), Remove with a reason (`.btn.gh.sm`, red text), Message on Slack (`.btn.gh.sm`).
- People and roles: one card per row → compact table (Person, Roles as tags, Status as tags). Pane in two columns: Roles (checkboxes, Admin disabled with "superadmins only"), House (crest, name, Switch House key, note), Access (Disable now, red ghost key) | Private details (`.k` labels, masked, Show) and Items table.
- Clients: plain rows → table Client / Can it be named? (tags) / On profiles / Last change, plus a request pane (photo, request, "Check the contract…", Can be named / Can't be named keys).
- Items and economy: small title → Anton title plus "Demo numbers" tag plus New item key top right. Stat tiles: Space Mono label, Anton number in colour (+green earned, −lilac spent). Chart: grouped bars Jul to Dec (green earned, lilac spent), not two horizontal bars. Thanks between people and Corrections card beside it. Compact table with On/Off tags.
- Spaces: text list with link actions → two-column cards with the cover picture, Anton name, status tag, sender line, setting tags ("Opens full screen", "No end date"), permission rows with icons and ✓ / No, Engineer review checklist, keys Approve (pri) / Ask for changes (gh) / Reject (gh, red). Add a space key top right.
- Onboarding: plain list → three columns: steps list (number, name, who it applies to, Suggested tag, Add a step), step editor (Headline, Text, Picture, Button, reward row), phone preview. Header: "Live · version 3" and "Draft changes" tags, See history, Publish changes; Preview as chips.

### Recruiting and candidate pages (`rec-cand`, `rec-ref`, `cand-phone`, `cand-desk`)

Boards: FR-Recruit-*, FR-Candidate-*.

- Recruiting shell: the main NXTU sidebar and Candidates / Referrals tabs → its own shell. "Recruiting" tag in the top bar, sidebar with Back to NXTU, Candidates, Referrals (count), and the note "Recruiters and admins see this page".
- Candidates: list rows with no headers → table Candidate / Applied for / Added by / Status (tag) / Access, plus the candidate pane (Stage select, Next step field, Extend 30 days, Send the link again, Mark as hired, End access in red). Add a candidate opens as a side panel on desktop.
- Referrals: table with Referred / For / Referred by (photo plus name) / Stage tag / Sent, plus the pane (quote, consent line, stage chips, Add as candidate).
- Candidate phone, Your application: five cramped boxes for stages → vertical tracker card (check circles, dates, "Next" in lilac). Next step card filled `#2A1D47`-ish purple with `.btn.neu.sm` Add to calendar and `.btn.gh.sm` How to get ready. Recruiter: big Anton card → compact row (photo, name, "Your recruiter · replies within a day", Email key).
- Get ready: empty state → guide rows (icon, title, "For your next step · 5 min read", chevron), the next one highlighted. Keep `[guides: recruiting to write]` as the placeholder tag. Head start card with Optional label.
- From the inside: 2×2 grid → hero photo (`wall-xsummit-2022-group`) with "Since 2006" and the Anton title over it, then list rows with thumbnails.
- Phone nav icons: box / check / people → flag / star / people.
- Desktop: one column → three columns. Left nav, main (application, Get ready guides in a row, From the inside cards in a row), right (recruiter, access line, Head start).
- Header logo: shrink to the board size (about 16px tall).

### Onboarding (`onb-flow`, `onb-desk`, `onb-wiz`)

Boards: FR-Onb-Flow, FR-Onb-Desktop, FR-Onb-Wizard, FR-Onb-Progress.

- The flow is full screen: no app top bar or bottom bar. Arrival: the Watchman (`character-the-watchman`) top, `.k` "Day one · You're in", Anton 44px heading, body, full-width `.btn.pri.lg` "Step in" at the bottom. Not the pixel hall in a card.
- Steps 2 to 6: header with back, a small card thumbnail, "YOUR CARD · 1 OF 6" and a six-piece meter that fills in colour, "Later" right where a step can be skipped.
- Desktop arrival: full-bleed dark with a purple glow, Anton 88px heading left, Watchman right, Step in key. No app shell.
- Joining this week (Wizards): big purple "Record a hello" keys and underlined names → `.tag.pu` "Wizard" over the title, row cards (photo, name, "New X-Teamer · starts Mon, Dec 7", status line in green or gold, chevron). Recording opens as a sheet.

### Home + Hub screens (`hs-*`)

Feed, Hub, Inbox, Groups, Orders, the Vault and Search match their boards closely in Light. Two fixes:

- People on desktop (HS-Desktop-People): two-column list with link actions → 4-column card grid (initials or photo, House tag top right, role, city and local time, lilac and grey chips, "Say hi" key on new people).
- Orders (HS-Shipping): the KMF desk mat row has no picture → `vault-kmf-wordmark`. Status: only shipped gets the lilac "Shipped · Track" chip; others plain muted text.

The bottom bar labels on the Home + Hub boards (HOME, HUB, INBOX) are older. D62 removed them. Keep the bar without labels.

## Checking parity

The pairs above were made with the scripts in `docs/verification/parity-2026-12-09/tools/`. A static server serves `dist/` at `/nxtu-prototype/` with an SPA fallback. Playwright then sets the DevBar mode, theme and role and captures each route at 390×844 and 1440×900 (three scrolled screens on phone, two on desktop). The boards render from the canvas files, and both get stitched side by side. Paths in the scripts point at the machine they ran on; change `root` and the board folder before reuse. Run it again after the parity pass and attach the new pairs to STATUS.md.
