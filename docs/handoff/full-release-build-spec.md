# NXTU Full release: build spec

December 8, 2026 · Mario · Covers every board designed after the landing page on December 8 (decisions D52 to D67).

## What this is

This spec describes how to build the signed-in NXTU screens designed on December 8, after the landing page: the profile Story, Achievements and pins, Referrals, the client on the profile, private details for admins and Wizards, Your items (which replaces the Ledger), Settings, the month Calendar, the floating + and new posts pill, empty/loading/error states, the admin pages, recruiting and the candidate pages, and the onboarding review.

- **Design source:** the NXTU design canvas, https://claude.ai/artifact/1o5cmzSX582gxZVZycUkc9, pages **Full release** and **Onboarding**, plus **Home + Hub › Calendar** (phone month grid). If this spec and the canvas disagree, the canvas wins. One board per screen (D50): changes go into that board, never into a copy.
- **Static reference:** `docs/handoff/full-release-reference/` has every board as a plain HTML page, with images from `public/`. Open `index.html`.
- **Visual parity:** `docs/handoff/full-release-parity.md` (Dec 9) lists, screen by screen, where the built app still differs from the boards in layout, colour and type, plus the release kit of shared classes to port first.
- **Decisions:** D52 to D62 and D63 to D67 in `reference.md`. Mario's exact words are quoted there and in the canvas notes.
- **Not in scope:** the landing page (see `landing-build-spec.md`), the Vault's own screens, Space internals, and the real welcome email copy ("We can see the email copy later", Mario, Dec 8).
- **Demo content:** every name, email, number, address and tax ID on the boards is fictional. Placeholders are marked `[like this]`.

## How to read it

Each screen section lists **Board** (canvas board and static file), **Route** (proposed; confirm with the dev team), **Who sees it**, **Layout and parts**, **States**, **Copy** (final unless marked) and **Motion**. Shared rules come first so they are not repeated per screen.

## Shared rules

### Theme and tokens

Dark is the default (D14). Use the app tokens already in `src/index.css`; the landing spec lists them under Theme tokens. Values used on these boards:

| Use | Value |
| --- | --- |
| Page | #0B0B0C |
| Card | #171719 with inset 0 0 0 1.5px #2C2C31 |
| Raised field / input | #0B0B0C with inset 0 0 0 1.5px #414147; focus inset 0 0 0 2px #B997FF |
| Ink / muted / hint | #F3F3F5 / #AEAEB8 / #91919D |
| Purple (primary) | #6D24E5, shadow 0 3px 0 #3A1080 |
| Lilac (accent, links) | #B997FF; pale #CDB6FF on #2A1D47 |
| Gold (pins, Head start, warnings) | #F5C542 on #292417 |
| Green (done, in, earned) | #7ADDAD on #10291E |
| Red (remove, out, spent badge) | #FF9D93 on #3A1A18 |
| Fonts | Anton (titles, uppercase), Space Mono 700 (labels and tags, uppercase), Inter 500 to 800 (everything else) |
| Radii | cards 16 to 20px, phone sheets 24px top, chips 15px (30px tall), tags 6px (22px tall), keys 10 to 11px |

Buttons follow the Interaction and Motion Guide (section 4.1): purple, white and ghost keys with a hard shadow that collapses on press, 80ms linear.

### Top bar items key (established, D27 and S14)

Phone and desktop top bars show one **items key**: the icons of the items admins put on the top bar, overlapping, with **no counts** (today: the X-Coin and the candy cane badge). Tapping it opens the Your items panel (S14) with See all your items. Admins choose which items go there in Items and economy (D66). Do not show an X-Coins count in the top bar.

### Desktop sidebar (D62)

One sidebar on every desktop screen: **Feed**, **Spaces**, then a **Community** label with **People**, **Groups**, **Achievements**, **Refer someone**. Phone keeps the bottom bar Feed, Hub, Inbox with no labels. Refer is a tile in Hub on phone and is not in Your menu.

### Roles and permissions

| Can do or see | X-Teamer | Wizard | Admin | Recruiter | Vault team | Candidate |
| --- | --- | --- | --- | --- | --- | --- |
| Profiles, Story, Posts, Achievements of anyone | Yes | Yes | Yes | Yes | Yes | No |
| Own X-Coins box, Orders and private details | Own | Own | Own | Own | Own | n/a |
| **Private box** on anyone's profile (work and personal email, phone, address, tax ID) | No | Yes, phone/street/tax ID hidden until Show, every Show logged (D63, D65) | Yes, same | No | Fulfilment fields only, masked, logged | No |
| **Items box** on anyone (every item, earned, spent) and their ledger | No | No | Yes (D63) | No | No | No |
| Your items and Ledger | Own | Own | Own, plus anyone's | Own | Own | No |
| Switch someone's House | No | No | Yes, mid-season asks for a reason (D53) | No | No | No |
| Give Was there, results, X-Summit pins; create achievements | No | No | Yes | No | No | No |
| Clients list (can be named) | Opt in, pick | Opt in, pick | Edits the list | Opt in | Opt in | No |
| Refer someone | Yes | Yes | Yes | Yes | Yes | No |
| Recruiting › Candidates and Referrals | No | No | Yes | Yes | No | No |
| Candidate pages (`/candidate`) | No | No | No | No | No | Yes, only the email a recruiter added, 30 days (D52) |
| Joining this week (newcomers) | No | Their newcomers | All | No | No | No |
| Admin › Reports, People and roles, Clients, Items and economy, Spaces, Onboarding | No | No | Yes; USD value of X-Coins superadmins only | No | No | No |
| + Add event on the Calendar | No | No | Yes | No | No | No |

Server-side checks enforce all of this; the UI only hides what a role can't use. Every Show on private details and every admin correction writes an audit entry (who, what, when).

### Shared states

Every list and page uses the patterns on **FR-States**: Empty (one line on what will show up plus one way out; the Watchman stands in for an illustration), Loading (grey shapes the size of real cards, no spinners, never longer than real content), Error and offline (say what happened in plain words, keep what the person wrote, one Retry).

### Motion

Follow `nxtu-interaction-and-motion-guide-v1-2026-12-05.md`. Specific to these screens:

| Moment | Rule | Guide tag |
| --- | --- | --- |
| Key press, chip press, toggle | 80ms drop, chip 96%, toggle 150ms | Measured |
| Sheets (Your client, pickers, Add event) | Dim 200ms, slide up 250ms cubic-bezier(.2,.9,.3,1); desktop centred 580px card | Measured |
| Reward moments (onboarding step done, anniversary day, achievement given) | Rise 16px and fade 600ms, pop 350ms; **wait for a tap**, never auto-dismiss (D61) | Measured motion, Decided wait |
| Big coin on rewards | Spins twice, 1.6s | Measured |
| Progress meters (onboarding card, values, Outpost count) | Width or fill grows 400ms linear | Measured |
| New posts pill | Slides down under the top bar; tap scrolls to the new post, pill leaves, the post outline glows purple 1.2s then settles | Decided behaviour, Proposed timing |
| Private details Show | Value swaps in place, no animation; the log line appears at once | Proposed |
| Calendar month change | Grid swaps at once, 120ms fade | Proposed |
| Reduced motion | Everything appears without movement; reward moments still wait for a tap | Measured |
| Re-render | Entrance and reward animations never replay on the same screen | Measured |

## Screens

### 1. Profile: Story as an X-Teamer CV (D57)

**Boards:** FR-Story-Phone (2 phones), FR-Story-Desktop (1440×2280), FR-Story-Edit (2 phones). Static: `FR-Story-*.html`.
**Route:** `/people/:uid` (S11). **Who sees it:** every X-Teamer.

Mario, Dec 8: "It's like a CV for an X-Teamer, noting the amazing things they participated in. It should be very visual and inspiring."

Layout, top to bottom:

1. Cover image (person's choice), photo with the latest anniversary pin badge, name in Anton.
2. Sub line: role, **@ client** (only when turned on, see section 3), city, local time ("10:45 there"), House.
3. Membership chip: "7 years as a member · since Aug 2019" with the year pin. Never "X-Team anniversary".
4. Message on Slack (white key) and Thank (purple key). Helps with tags (purple) and Into tags (grey).
5. Tabs: **Story** and **Posts** only. The Groups tab is gone; Posts shows the person's posts, including posts in groups that aren't invite-only.
6. Highlights: up to 3 pinned by the person, big visual cards (Was there, Certified, Competition), one swipe each on phone.
7. By the numbers: years as a member, thanks received (Servant heart), thanks given (Grateful mind), events and Outposts (KMF).
8. Thanked for: two quotes and "All 31" link.
9. Her years as a member: one block per year with that year's pin, the moments that mattered; older years fold under "Show 2020 to 2024". The first year reads "Became a member".
10. Desktop right column: anniversary pins row (7 of 9 earned, the rest dark), "You're both into".

What goes in the Story: pins, Was there and results, certificates, shows hosted, value milestones (25, 50, 100 thanks), groups led to their goal, things people add themselves. What stays out: replies, reactions and posts (those are in Posts).

**Edit (FR-Story-Edit):** tap the pin to put an item in Highlights (3 max; a fourth asks which to replace), the eye hides an item from the Story. "Add something NXTU can't see" adds certificates, talks and outside awards, marked **Added by you**; NXTU-recorded items show a check.

**States:** no highlights yet ("Pin up to 3 things you're proud of", own profile only; others see the section hidden). A brand-new member's Story shows Became a member and the empty-state line.

### 2. Profile: yours

**Board:** FR-Profile-Yours (3 phones). **Route:** `/people/me`.

Your own profile is the same page everyone sees plus **Edit profile**, **Edit Story** and a box only you see: your X-Coins (link to Ledger) and **Orders and private details**. Edit your card: photo, Helps with and Into (type anything; tags people already use come first with a count), Your client row (off until turned on), and "From X-Team's records" rows that can't be edited (role and city, House for the year, X-Teamer since). Hint: "Address, phone and tax ID are private. Change them in Orders and private details." Thanked for, all of it: Received and Given tabs, cards newest first; only public thanks show.

### 3. Profile: your client (D60)

**Board:** FR-Profile-Client (3 phones). **Who:** the person opts in; admins keep the list.

- On the profile: "Mobile Engineer **@ Riot Games**" in lilac under the name, only when turned on. Same on their card in People and Search.
- Turn it on: Edit your card › Your client sheet. Switch "Show my client on my profile" (off by default, "Only people at X-Team see it"), search field, list shows only clients marked **Can be named**, preview of the card line. Save top right.
- Not on the list: "My client isn't listed · Ask to add it". The row shows "Asked · waiting for an admin"; the card reads "@ a client" until an admin decides. The answer lands in the Inbox.
- If an admin switches a client to Can't be named, every card using it goes back to "@ a client" at once.

### 4. Profile: private details and items, for admins and Wizards (D63, D65)

**Board:** FR-Profile-Private (2 phones), plus the pane in FR-Admin-People.

Mario, Dec 8: "As an admin and a wizard, I should be able to see everyone's full info, such as address, tax ID, contact info, etc." "Admins also see their full item counters." Then: "Wizards are part of the People & Culture team. They need to send out packages all the time, which requires tax id." And: "yes, they come over from XTU."

- **Private box** (admins and Wizards only, on every profile, above the tabs): tag "Private · Admins and Wizards see this". Rows: Personal email (shown), Phone, Address (city and country shown, street hidden), Tax ID. Phone, street and tax ID show masked with a **Show** link. Footer: "Hidden until you tap Show, so nobody reads them over your shoulder. Each Show is logged."
- After Show: values in full, footer "You opened these just now. Each Show is logged with who and when."
- **Items box** (admins only): every item the person holds with Holds, Earned, Spent columns and a Ledger link. Hidden items they never had.
- Source: address, phone, personal email and tax ID come over from XTU (admins and devs move them); people new to X-Team add theirs at their first Vault order that ships. Tax ID keeps a country label (CPF, NIF, RFC...) as in SPECS `privateDetails`.
- The person never sees this box; they manage their own details in Orders and private details.

### 5. Achievements and pins (D54, D56)

**Boards:** FR-Trophies-Phone (5 phones), FR-Trophies-Desktop (1440×1600). **Route:** `/achievements` and on each profile.

Trophies is renamed **Achievements** everywhere. Mario: "We celebrate a membership on NXTU." No physical-pin wording anywhere.

- **Pins** (one section, every pin in its packaging, earned in colour, the rest dark):
  - Anniversary, Series 01, years 1 to 9: "One for every year as a member, on the day you joined". Progress chip: "Year 6 in 97 days · Mar 15". Dates: newcomers count from the day they join NXTU; everyone already at X-Team counts from their X-Team join date (D54). Years 10 and up: Series 02 art from Creative Services `[pending]`.
  - Outposts: Bronze at 3, Silver at 8, Gold at 12, counted from the Outposts admins give. "5 so far · 3 more for Silver". Bronze art is a recolour of silver until Creative Services delivers.
  - X-Summit: given by admins, one per Summit ("Yours", or "Before your time" dark).
- **Was there and results:** cards given by admins for things NXTU can't see (Outposts, competition results, finalists, shows hosted).
- **Values:** Servant heart, Grateful mind, Keep moving forward, each with milestones (10, 25, 50, 100) and progress bars; "Yours" tag when earned; "2 have it" counts never rank people.
- **Pin detail:** the pin big, when you got it, who else has it, when the next one comes, Share (posts the celebration to the feed).
- **Anniversary day:** the first time you open NXTU that day, the pin lands full screen once and waits for a tap. Share posts "Lucía celebrates 5 years as a member" with Say congrats. "Share my anniversary on the feed" in Settings is off by default.
- **Admins:** + New achievement (automatic: pick what NXTU counts and how many; or given by hand). Give it from the achievement's ⋮: start from the event's I'm in list, untick no-shows, add anyone by name. It lands in their Inbox and on their Story.

### 6. Referrals (D59, D62)

**Boards:** FR-Referrals (3 phones), FR-Recruit-Referrals (desktop). **Route:** `/refer`, `/recruiting/referrals`.

- **Refer someone:** "Know a great developer? Send them our way. Recruiting takes it from there and keeps you posted." Gold bonus card: "Referral bonus if they're hired. Amount and rules: [set by recruiting]." Read the rules. Open roles from jobs.x-team.com (title, type, time zones, Refer key) and "Not sure which role? Refer anyway".
- **Form:** For (role, Change), Their name, Their email, LinkedIn or GitHub (optional), How do you know them? Required checkbox: "{Name} knows I'm referring her and is happy for X-Team recruiting to email her." Send stays disabled until it's ticked (GDPR: no consent, no send). Footer: "Recruiting only uses this to contact {Name} about X-Team."
- **Your referrals:** stages Sent, Talking, Interviewing, Hired, Not this time, each with one plain line. The referrer only ever sees the stage; every change lands in their Inbox.
- **Recruiting › Referrals (recruiters and admins):** Open, Hired, Closed chips; table Referred, For, Referred by, Stage, Sent; detail pane with the note, "confirmed {Name} agreed to be contacted", stage selector (New, Talking, Interviewing, Hired, Not this time) and **Add as candidate** (opens Add a candidate prefilled).
- Entry points: phone, the Refer tile in Hub; desktop, Refer someone in the sidebar after Achievements. Not in Your menu.

### 7. Your items (replaces the Ledger, D66)

**Board:** FR-Ledger (desktop Items tab and phone Ledger tab). **Route:** `/items` and `/items/ledger`.

Mario, Dec 8: "What if there are many more? 16?" "The admin picks what gets shown in the top bar, we already established that. Vault items are items too. I don't think that the ledger can work as is atm." Then: "leftover items disappear."

- Header "Your items", tag "Only you and admins", search **Find an item**, tabs **Items · 13** and **Ledger**.
- **Items tab**, grouped by the type admins give each item:
  - Coins and tokens: tiles, 4 per row on desktop (icon, count in Anton, name). Season items carry "Gone after S13". Items at 0 fade and go last.
  - From the Vault: picture cards with status ("Shipped Dec 2", "Ordered · ships next week", "Delivered", "Planted"). Your orders link.
  - Collectibles: tiles.
  - Items someone never had don't show.
- Desktop right column: On your top bar (the items key, "Admins pick what shows there. Everything else lives here."), How this page stays tidy, Go to the Vault.
- **Ledger tab:** every move newest first, grouped by day. Each line: item icon or picture, what it was for, who, amount (+ green, − red) and the count after ("3 keys", "1,550"). Filters: **All items** (opens a picker with search and the same groups; works for 16 items or 60) and **In and out**. A Vault order shows both lines: the coins out and the thing in.
- **Season end:** leftover season items disappear from Your items; each person's ledger keeps one line saying so. Admins still see the item under Ended in Items and economy.
- X-Coins are earned only; nobody can buy them and nothing here is real money.

### 8. Settings

**Board:** FR-Settings (desktop with phone). **Route:** `/settings`. Approved (D67).

Look: Dark (default), Light, Match my device. Notifications grid: rows Replies and mentions, Thanks and X-Coins, Event invites, Reactions (grouped, never one by one), Achievements and anniversaries, Group posts; columns Inbox (always on for replies), Slack DM, Weekly email. Calendar and buddy: Every event in my Google Calendar, Volunteer to be a buddy. Your Story: Share my anniversary on the feed (off by default). "Changes apply right away." Slack DMs and the weekly email need the X-Team Slack app and an email sender `[open]`.

### 9. Calendar, a month at a time (D67)

**Boards:** FR-Calendar-Desktop, HS-Calendar (phone, Home + Hub page). **Route:** `/calendar`.

Mario, Dec 8: "one week is too little, it needs to be at least 2, ideally one month."

- **Desktop:** title, the viewer's time zone ("Brasília time"), Today key, ‹ December 2026 ›. Month grid, Monday first, 7 columns, 118px cells. Each day shows up to two event chips and "+N more". Chip colours: Official (#2A1D47 on lilac text), Group (#1F2A3A), You're in (green with ✓). Today has a white ring and its number in a white pill. Days from other months are blank numbers. Legend under the grid. Right column: the selected day ("Tue 8 · Today") with I'm in / In keys, Coming up (next three), the Google Calendar switch, and the note that scheduled posts live in Your menu › Scheduled posts.
- **Phone:** under the title a compact month grid (30px cells, dot for days with events, today in black on light), ‹ › arrows, then the Google Calendar switch and the day's events as before. Tapping an event opens the detail sheet; admins get + Add event in place.
- **States:** a day with nothing ("Nothing on this day"), a month with nothing (empty state with the Google Calendar switch as the way out).

### 10. Floating + and the new posts pill

**Board:** FR-Fab-Pill (3 phones). Approved.

Floating + 56px, 16px above the bottom bar; a clear zone keeps action keys out from under it and the feed ends 90px early. New posts pill: when posts arrive while scrolled down the feed doesn't jump; the pill shows who posted. Mario: "the pill disappears once you click on it and leads you to the new post." The newest post gets a short purple outline, then settles.

### 11. Empty, loading and error states

**Board:** FR-States (3 phones). Approved ("States are great"). See Shared states.

### 12. Admin pages

**Boards:** FR-Admin-Reports, FR-Admin-People, FR-Admin-Clients, FR-Admin-Economy, FR-Admin-Spaces (all 1440×1000). **Routes:** `/admin/reports`, `/admin/people`, `/admin/clients`, `/admin/items`, `/admin/spaces`. Reached from Your menu › Admin. Most admin work stays in place (⋯ on posts, ⋮ on the banner, + New achievement).

Admin nav: Back to NXTU, then Reports, People and roles, Clients, Onboarding, Items and economy, Spaces, Banners, Achievements.

- **Reports** (approved): Open/Done; queue with reason and count; detail with the post, what reporters said, history, Keep it / Remove with a reason / Message on Slack. Reporters stay anonymous; Remove sends the reason to the author's Inbox.
- **People and roles:** filters Everyone, Admins, Wizards, Recruiters, Space Makers, Disabled; table Person, Roles, Status. Pane: Roles (Wizard with Spaces, Recruiter, Space Maker, Vault team; Admin for superadmins only), House with Switch House ("Only admins can switch someone's House. Usually between seasons, not in the middle of one: mid-season asks for a reason."), Access (turns off when the Slack account is deactivated; Disable now), **Private details** (work email, personal email, phone, address, tax ID; Show, logged) and **Items** (Holds, Earned, Spent, Open ledger, "Fix a count with a correction: it needs a reason").
- **Clients:** table Client, Can it be named? (Can be named / Can't be named / Asked by), On profiles, Last change. Request pane: "Check the contract before you say yes", Can be named / Can't be named; the person hears back in the Inbox.
- **Items and economy:** tiles In circulation, Earned this month, Spent this month, USD value (superadmins only). Earned and spent chart, Thanks between people, Corrections. Items table with Live · 13 / Ended · 3, All types, Find an item; columns Item, Type, Held, Top bar (On/Off), Ends (Never / With Season 13), Edit. Item types: Coins and tokens, From the Vault, Collectibles. New item.
- **Spaces** (good for now): Waiting/Live/Ended; cards with what the Space can do in plain words (knows who's looking, gives and spends X-Coins with the person's OK, posts in the feed), engineer review status, Approve / Ask for changes / Reject.

### 13. Recruiting and candidate pages (D52, D64)

**Boards:** FR-Recruit-Candidates, FR-Recruit-Flow, FR-Recruit-Referrals, FR-Candidate-Phone, FR-Candidate-Desktop. **Routes:** `/recruiting/candidates`, `/candidate`, `/candidate/ready`, `/candidate/inside`.

Mario, Dec 8: "Instead of codes, recruiters will add the candidates email in their recruiter panel to give access to outside candidates." "candidate access is 30 days and can be extended by recruiter." "24 hours is ok." "Once the candidates sign in, they get to this separate recruitment pages that are supposed to support the recruitment process."

- **Recruiting › Candidates** (recruiters and admins): Active/Hired/Ended; table Candidate, Applied for, Added by, Status (Signed in, Email sent · not in yet, Hired, Access ended), Access (until date). Candidate pane: **Stage** selector and **Next step** field (shown on the candidate's page, in their time zone; notes stay in the hiring system), Extend 30 days, Send the link again, Mark as hired (moves what they filled in to the new X-Team account), End access. Add a candidate: Name, Email ("Use the email they applied with"), Applied for (optional), Access until (always starts at 30 days), "Add and send the email".
- **Sign-in flow:** landing candidate door returns the same message for any email ("Check your inbox. If your recruiter added this email, a sign-in link is on its way. It works for 24 hours."). Welcome email is a dummy (`welcome@x-team.example`, marked DUMMY). Expired or used link: Send a new link; ended access can't sign in.
- **Candidate pages** (separate area, no NXTU feed, People or profiles): header X-Team logo, Candidate tag, initials. Phone bottom bar with three icons; desktop sidebar.
  - **Your application:** "Hi Lena.", role, stage tracker (Applied, Intro call, Technical interview, Client interview, Offer: `[stages for recruiting to confirm]`), Next step card (date and time in their time zone, length, who, Add to calendar, How to get ready), recruiter card with Email, access line "Your access is open until Jan 7, 2027. Diego can extend it."
  - **Get ready:** recruiting's guides, one per step, next one on top `[guides: recruiting to write]`; Head start card "Start your X-Team card" (photo, Helps with, Into; if they join they choose what moves over).
  - **X-Team from the inside:** four cards from the landing material (Every day online, Then we meet up, A Wizard for you, Seasons and Houses). "Picked by recruiting. Candidates don't see the feed, People or anyone's profile."
  - Desktop adds "Your CV and interview notes stay with recruiting. They never show here."

### 14. Onboarding review (D53, D58, D61, D65)

**Boards:** FR-Onb-Flow (9 phones), FR-Onb-Cases (4), FR-Onb-Desktop, FR-Onb-Wizard (3), FR-Onb-Privacy (2), FR-Onb-Progress (3), FR-Onb-Booking (4), FR-Admin-Onboarding, FR-Onb-DataMap. **Route:** `/welcome`.

- **Flow, six steps, card meter of six pieces:** 1 Arrival (no skip), 2 Before we start (what NXTU keeps and how we reach you on one screen; nothing outside NXTU on until turned on; choices logged), 3 Is this you? (prefilled with source and visibility; email and X-Teamer since fixed), 4 Make your mark (tags with counts; birthday optional), 5 Find your House (the three questions from the earlier build, one at a time, then a Suggested House; any can be picked; XTU people keep theirs and skip), 6 Your card (goes up as the New at X-Team post; #xhq is a choice, off by default), then Your Wizard (voice hello with a text version, book the call). Then Feed.
- **Reward moments** after each step wait for a tap (D61). All done: the card, the Arrived achievement and 100 X-Coins (admins set the amount).
- **From XTU:** check what came over (Keep or Edit; X-Teamer since fixed); **Your private details** shows address, phone, personal email and tax ID from XTU with Keep or Edit, "Only you, admins, Wizards and the Vault team see these." What we didn't bring: payment details, rates, invoices and nationality (stay in XHQ). Meter has five pieces.
- **Hired candidate:** linked by recruiting, not by matching emails; House questions like a new X-Teamer; recruiting answers off until turned on; CV and interviews never reach NXTU.
- **Wizard side:** Joining this week (their newcomers, case, what's done; tap a row to open the profile, where the Private box shows), record a hello (30 seconds plus text), the card in #xhq only if the newcomer turned it on.
- **Booking:** free/busy from the Wizard's Google Calendar, one tap creates the event with a Meet link in both calendars; no free time jumps to next week and tells the Wizard.
- **Admin › Onboarding:** steps list with Suggested tags, nothing locked ("Moving or turning off a Suggested step shows a short warning first, then it's your call."), Preview as New X-Teamer / From XTU / Hired candidate, publish keeps history; people mid-way keep their version.
- **Data map** (for the ISMS and data protection owner): every field with source, purpose, who sees it and retention. Updated rows: Work email (you, admins and Wizards); X-Coins and items (you and admins, every count); Address, phone, personal email, tax ID (moved from XTU; you, admins, Wizards and the Vault team; hidden until Show, every Show logged; purpose: Vault orders and the packages Wizards send).

## Data and privacy

- ISO 27001 and GDPR: every new access to private data has a stated purpose (Wizards send packages; Vault ships orders; admins look after people), is limited by role, is masked until Show, and is logged. The data protection owner reviews the data map before build.
- Never in NXTU: payment details, rates, invoices, nationality, CVs, interview notes, pay expectations.
- Candidates only reach their own pages. Links sign in once and last 24 hours; access lasts 30 days unless extended.
- Referral details are used only to contact that person; consent is required before sending.
- Client names show only for clients X-Team's contracts allow.

## Responsive

Phone boards are 390×844; desktop boards are 1440 wide (content max 1440, 22 to 28px side padding, 200 to 240px sidebar). Desktop may use a layout different from phone (Mario, Dec 8: "It's ok if the desktop version has an optimized layout"). Tables collapse to stacked cards under 768px. The month grid keeps 7 columns down to 390px.

## Accessibility

- Text contrast at least 4.5:1 on its surface; tags and chips at least 3:1 with a text label (never colour alone, e.g. Calendar chips keep "✓" for You're in).
- Every key reachable by keyboard with a visible focus ring (#B997FF, 2px).
- Masked values have accessible names ("Phone, hidden. Show phone"); Show announces the revealed value.
- Pins and badges have alt text from `public/full-release/manifest.json`; decorative icons are empty alt.
- Reward moments are dialogs with focus on the Continue key; Esc does not dismiss them without a choice.

## Asset manifest

New images are in `public/full-release/` (served by Vite as `/full-release/...`): `original/` (48 files, final names), `web/` (WebP and AVIF at 1x and 2x of the largest display width, 192 files, 2x capped at source width), `manifest.json` (group, size, display width, focal point, alt text, boards, web files) and `README.txt`. Images these boards share with the landing page stay in `public/landing/original/` and are listed under `shared_from_landing` (18 files). Nothing is copied twice.

| Group | Files |
| --- | --- |
| Personas (fictional demo portraits) | `persona-ana-silva.png`, `persona-rafa-alves.png`, `persona-diego-ibarra.png`, `persona-priya-rao.png`, `persona-eugenia-sosa.png`, `persona-kwame-owusu.png`, `persona-teo-benitez.png`, `persona-nadia-khan.png`, `persona-lucia-martin.jpg`, `persona-mateo-alvarez.png`, `persona-amara-thompson.png` |
| Items and brand | `item-x-coin.png`, `brand-x-mark-black.png` |
| Pins | `pin-anniversary-year-1.png` to `pin-anniversary-year-9.png` (in packaging), `pin-anniversary-year-{1,5,6,7}-art.png`, `pin-outpost-bronze.png`, `pin-outpost-silver.png`, `pin-outpost-gold.png`, `pin-xsummit-2022.png`, `pin-xsummit-2026.png` |
| Achievements (stand-in badges) | `badge-clutch.png`, `badge-first.png`, `badge-ready.png`, `badge-servant-heart.png`, `badge-teacher.png` |
| Events and Spaces | `space-x-academy-banner.jpg`, `space-xforest-cover.jpg`, `event-road-to-xmas-door.jpg`, `event-new-at-x-team.png`, `event-secret-santa-banner.jpg`, `event-xoutpost-2027-banner.jpg`, `event-pixel-clock-room.jpg`, `event-pixel-tower-room.png` (pixel art: `image-rendering: pixelated`) |
| Covers and Vault | `cover-xlbl-hoodie-sunset.jpg`, `vault-xlbl-tee-back.jpg`, `vault-kmf-wordmark.png` |
| Characters | `character-the-watchman.png` |
| Shared from landing | houses, value icons, brand logo and mark, Season 13 art, Wizards huddle, X-Summit 2022, From anywhere, The Idol, Arena, XHQ Live, welcome kit |

## Open items

- [ ] Real welcome email sender and wording, and an email sender service (also for the weekly email).
- [ ] Recruiting confirms candidate stages and writes the Get ready guides.
- [ ] Recruiting sets the referral bonus amount and rules.
- [ ] Creative Services: Series 02 anniversary art (years 10 and up) and the real bronze Outpost pin.
- [ ] Data protection owner reviews the data map, including Wizards' access to tax IDs and retention for private details, voice hellos and consent logs.
- [ ] Which HR system feeds role and start date; Google Workspace admin approval for calendar access; the X-Team Slack app.
- [ ] Admin questions still open: are admin corrections the only manual coin adds; can Wizards handle reports in their Spaces; who reviews Space code by default.
- [ ] Confirm the proposed routes with the dev team.
- [ ] Dev team: switch `LandingInvite.tsx` to the email link (D52) and adopt the D62 sidebar.

## Acceptance checklist

- [ ] Each screen matches its board at 390 and 1440 within 4px of spacing.
- [ ] The top bar shows the items key (icons only) on every screen.
- [ ] The desktop sidebar is the D62 one everywhere.
- [ ] Role checks match the permissions table on the server, not only in the UI.
- [ ] Every Show on private details and every admin correction writes an audit entry.
- [ ] Referrals can't be sent without consent; candidates can't see anything outside their pages.
- [ ] Your items stays readable with 16 items and the item picker works with 60.
- [ ] Season items disappear at season end and leave one ledger line.
- [ ] The Calendar shows a full month on desktop and phone.
- [ ] Reward moments wait for a tap and never replay on re-render; reduced motion shows everything without movement.
- [ ] No "Trophies", "X-Team anniversary" or physical-pin wording anywhere.

## Static HTML reference

| File | What it is |
| --- | --- |
| `docs/handoff/full-release-reference/index.html` | Index of all 34 boards, grouped like this spec |
| `docs/handoff/full-release-reference/FR-*.html`, `HS-Calendar.html` | Each board exactly as on the canvas, plain HTML and CSS. Images load from `public/full-release/original/` and `public/landing/original/`; fonts from Google Fonts |
