# NXTU prototype: product requirements

Version 0.8, December 4, 2026. D20 adds the current five-banner cap, pausing carousel/GIF treatment and restored desktop Profile row; see SPECS section 2 for the template-fidelity pass. Includes the current Settings and appearance/navigation update (D14/D15). **Scope and decisions confirmed by Mario on December 3** (D01 to D11, see [reference.md](reference.md#open-decision-register)). Replaces versions 0.1 and 0.2 (same day). Version 0.1 was based on the November 30 pack.

Version 0.2 follows the newer Home + Hub design canvas (December 1 to 3). Where the canvas and the November material disagree, the canvas wins. All decisions are confirmed. For the PR, Mario will create a private GitHub repository under his own account (TheGitMario) when the work is ready (D08). The canvas notes are recreated in [docs/reference/canvas-home-hub-2026-12-03.md](docs/reference/canvas-home-hub-2026-12-03.md).

This document describes a local prototype for the dev team to review. It is not the production commitment for March. Every person, post and number in it is invented.

## 1. What NXTU is

NXTU is X-Team's community platform. Its main job is people connecting, talking and sharing, not just consuming. On top of that, the Experiences team adds special moments, games and systems as Spaces.

Three ideas shape it:

1. **Interactions up front.** The old XTU hid interactions. NXTU puts them in the feed and lets people act in one tap. Art and UI quality still matter.
2. **X-Team's values built in.** Servant heart, grateful mind and KMF (keep moving forward) show up in the reactions, the thank-yous, the challenges and the profile counters.
3. **A small, solid core plus Spaces.** The core is Workvivo-like in structure (a feed inside Feed, a Hub for everything else) with a game layer Workvivo lacks. Experiences live in Spaces: web apps the creative team vibe codes and plugs in. The core may get little development after March, so it has to be right.

Dark Mode is the default across the existing app; Light Mode is available under My profile › Settings › Appearance. Typography remains Anton, Space Mono and Inter, with rare purple accents.

Mobile is a deciding factor. Every screen is designed phone first, with a desktop layout for each.

## 2. Who uses it

| Role | What they do in the prototype |
| --- | --- |
| Member | Reads and posts on Feed, reacts, replies, thanks people, takes challenges, votes, joins groups and events, edits their own profile, opens Spaces. |
| Newcomer | A member in their first 30 days. Sees a welcome card with first steps and a buddy. |
| Group manager | Whoever starts a group, plus managers they add. Edits it, invites people, removes posts in it, closes it. |
| Admin | Edits the banner in place, adds official events, rewards and locks posts, removes posts, sees reports, makes and gives trophies, adds Spaces, picks Quick links and which items show. |
| Space maker | Experiences team members build Spaces outside NXTU. The December 3 Hub + Spaces request includes Add a space submissions for Space Makers and Admins. Submissions stay pending engineer code review before getting NXTU data or items; no in-platform builder. |
| Candidate or guest | Only sees the Spaces they're invited to. Not on Feed. Shown in the prototype as a role, with no working journey yet. |
| Alumni | Later. Not in the prototype. |

One person can hold several roles. The prototype lets the reviewer switch between invented personas to see each role.

## 3. Values, coins and items

| Value | Where it shows |
| --- | --- |
| Grateful mind | X-Team's high-five reaction. "Thanks given" counter on the profile. |
| Servant heart | Heart reaction. "Thanks received" counter. |
| KMF | Check reaction. "Challenges taken" counter. Group goals reached. |

- **X-Coins are earned only.** Nobody buys them with real money. They come from challenges with rewards, thanks from other people, and Spaces that give them, like Road to X-MAS.
- **Anyone can add coins to a thank-you, from their own balance.** There are no monthly budgets and no top-ups. You can never give more than you hold.
- **X-Coins are one kind of item.** Admins decide which items exist (for example candy canes in December) and which ones show in the top bar.
- **Every coin or item movement is recorded in the ledger,** and a balance can never go below zero.
- **No rankings or leaderboards of thanks anywhere.** Counters only go up.
- **Locked posts open for anyone holding enough of the item** (for example 3 candy canes). Opening one does not spend or deduct anything (confirmed D11).
- **No in-NXTU review step.** Posts go live at once (or at their scheduled time). Admin edits to banners and events go live at once and show who edited last. Review exists only for Spaces: an engineer reviews a Space's code before it can use NXTU data or items (confirmed D06).

## 4. Scope of the prototype

### In the core (built in React)

| ID | Requirement | Canvas boards |
| --- | --- | --- |
| R01 | **Shell.** Bottom bar: Feed, Hub, Inbox. Top bar: NXTU left, centered search pill on desktop, items, calendar, Inbox on desktop and your photo/menu at the far right. Posting starts in Feed’s composer bar, not a header +. Desktop: a side nav (Feed, Hub, People, your groups) and the same top-bar pieces. My profile lives in the header avatar menu and the active photo Profile row below Feed (D20/D21). The open key turns white with a black outline. | Mobile Home, Desktop Feed, Top bar |
| R02 | **Feed feed.** Newest first, always. Composer bar above the admin banner (up to 5). Type filters: All, Challenges, Prompts (Polls and Trivia), Thanks, Groups. Banner remains visible across filters; newest-first/count sub-label reserves its row. Group posts from your groups have a group header above the author. A "new posts" pill instead of jumping. "You're all caught up" after 3 days. Long posts cut after about 6 lines, with See more. Photos as a carousel and link previews, no video. | Feed filter, Feed details |
| R03 | **Post types.** Plain post, Thanks (gold frame), Challenge (black frame, hard shadow), Poll (purple frame), Locked (striped). Automatic posts signed by NXTU: New at X-Team, Challenge closed, Birthday, Group reached its goal. | Feed types, Automatic posts |
| R04 | **The + composer.** A sheet that hugs what's in it, Post top right with a schedule arrow. Smiley, photo and @ keys inside the text box. Add-ons under the box: Thank, Challenge, Poll. Recent photos strip, camera first. Asking for help is just a post, using @. | The + boards, Schedule |
| R05 | **Reactions and replies.** Three fixed reactions (X-Team high five, heart, check) plus any emoji and custom X-Team emoji, with a count per emoji. Reply opens a thread over the feed: a tall sheet on phone, a side panel on desktop. One level of replies; replying to a reply quotes it. Replies get reactions too. | Post actions, Flows, Desktop thread, Custom emoji |
| R06 | **The ⋯ menu.** Everyone: Copy link, Hide, Report. Your own posts: Edit, Delete. Admins: Add a reward, Lock it, Put in the banner, Remove. | Post actions, Admin reward |
| R07 | **Thanks.** One person, optional coins from your own balance. Others join with "Say thanks too", which adds to the same card. The person thanked sees Reply instead, and their reply shows on the card. | Flows, Thanks replies |
| R08 | **Challenges.** Reply template, photo required or not, min and max words, right answer (none, exact, number), public or private replies, optional end date. Anyone can post one. Admins can add a reward (item, amount each, once per person, stop after N people, optionally pay people who already took part). | The + tools, Admin reward, Flows |
| R09 | **Polls.** 2 to 4 options, one vote each, can change until it ends, results after you vote, votes anonymous. End: 1 day, 3 days, 1 week or a picked date and time. | The + tools |
| R10 | **Inbox.** One list. Needs you on top (rows with a button you can act on), then Today and Earlier. Gets mentions and replies, thanks and coins, grouped reactions, new posts in your groups, closed challenges and polls you joined, order updates. | Inbox, Shipping |
| R11 | **Hub.** Quick links (admins pick; external ones show ↗, Spaces that work like pages open inside NXTU), shortcuts to People, Groups, Trophies, then a selection of Spaces. | Mobile Home, Desktop Hub |
| R12 | **People and search.** One search for everything, grouped results with filter chips. People match on name and on what they help with. Hub › People is the same search with People on. Rows show role, city and local time. New joiners get a Say hi card. Messages go to Slack: NXTU has no DMs. | People, Search |
| R13 | **Profile.** Photo, name, role, city and local time, House, X-Teamer since. Message on Slack and Thank. Helps with and Into tags (type anything; existing tags first). Public value counters. Trophies. Tabs: Story, Posts, Groups. Your own: Edit and Settings. Private item balances stay in the top-bar Your items panel and Ledger; no private-only bar on Profile (manual refinements preserved). | Profile boards |
| R14 | **Trophies.** Hub › Trophies lists every trophy by value, who has it and your progress. Automatic trophies count things NXTU already tracks. Given trophies are for things NXTU can't see, like in-person events; only admins give them. People never give each other trophies. | Trophies |
| R15 | **Groups.** Open or invite only. Lasts forever, until a date, or until a goal a manager marks as reached. Closed groups are read only. Group page: about, tags, goal, members, Posts, Events, Members. | Groups boards |
| R16 | **Calendar.** Full page inside the app shell with persistent top bar/mobile navigation, Monday–Sunday strip and day-grouped event cards (D26). I'm in records it in NXTU. Add to my calendar sends a Google Calendar invite (simulated). One switch, kept in the UI and mocked: every event in my Google Calendar (confirmed, D13). Admins add events in place. Group calls you joined show too. | Calendar, People list |
| R17 | **Your menu, items and orders.** Your avatar menu: My profile, Orders and private details, Scheduled posts, Settings, Sign out. Settings includes default Dark Mode / optional Light Mode, simulated Google Calendar syncing and per-person Inbox notification choices. Your items panel: every item you hold, See ledger, Go to the Vault. Address, phone and tax ID are private, asked for the first time something ships, and typed in by hand: no prefill from X-Team's records. | Your menu, Top bar, Shipping |
| R18 | **Newcomer.** Day one: full welcome card above the banner with first steps and a buddy. After that: a one-line strip, "Your first steps · 3 of 5". Gone when done or after 30 days. | Newcomer |
| R19 | **Admin tools (D18).** Admin-only dashboard for configurable Items and signed balance adjustments with ledger entries, active Feed banners (maximum five), and Space submission approval/rejection. X-Coins is the main configurable Item, shown by default; every Item has a name, icon and top-bar toggle. Top-bar balances and the dev tester read the shared registry. Banner dots also open the editor/manager. Other specified in-place actions (implementation status in STATUS): banner editor (⋮ on the banner), + Add event, rewards and locks from the post's ⋯, + New trophy and Give it, + Add a space. Admins see who last edited a banner. | Admin banner, Calendar, Trophies, Spaces |
| R20 | **Spaces shell.** A Space opens with bars on (top bar, a slim Space bar with ‹, name and Bars off, bottom bar) or bars off (full screen, one small X to bring the bars back). There's always one tap back to Feed. Each Space opens the way its admin set; anyone can switch while inside. | Spaces boards |
| R21 | **Spaces API (mock).** What a Space can ask NXTU for, in this order: 1) who's looking (name, photo, House; no second sign-in), 2) give or spend X-Coins and items, 3) post in Feed (later). | Spaces boards |
| R22 | **Demo controls.** Persona switcher, reset to the starting data, and a visible "Prototype · fictional data" label. | (prototype only) |

### Shown in the prototype as simple stand-ins

- **Spaces.** We can't embed the real Spaces, because they use real data. The prototype includes two mock Spaces built for the demo: **the Vault** (a store, opens with bars on) and **XForest** (plant trees, opens full screen). Their content is invented and labelled. The other real Spaces (X-Academy, Secret Santa, Arena S13, XHQ Live) appear in the Hub as cards that say they're not in this demo.
- **Google Calendar invites, Slack DMs and Slack cross-posts.** Each shows a "simulated" notice and sends nothing.
- **Photos and camera.** Bundled demo images only. No uploads to a real server.

### Not in the prototype

- Real sign-in, real accounts, real member data, CSV imports, production Firebase, deployment.
- An in-platform Space builder (confirmed D01: Spaces are added with "Add a space" and plugged in). Any AI features (confirmed D04: none; a future AI-like placeholder must say "simulated").
- Real money, coin purchases, shipping to a courier, Printful or Printify orders.
- Candidate, guest and alumni journeys (roles exist, journeys don't).
- Video, GIF provider, sticker sets (open question).
- Group goal counters with progress bars ("later, maybe" on the canvas).
- Admin console pieces not yet designed: people and roles, coin economy view, report queue screen, Vault order handling. See STATUS for the design tasks.

## 5. Core journeys

### J01: A normal day on Feed

A member opens NXTU on their phone and lands on Feed. They react with the high five on a challenge, open Reply on a post and answer it, close the thread and land in the same spot. A "2 new posts" pill appears instead of the feed jumping. They filter to Challenges and back to All.

Done when: reactions and replies are saved, survive a refresh, and closing a thread returns to the same post.

### J02: Post with an add-on

The member taps +, writes a post, adds two photos from the recent strip, and posts. Then they open + again, turn on Thank, pick a person, add 20 X-Coins and send. Then they create a poll ending in 3 days, and schedule another post for tomorrow.

Done when: each appears with the right frame; the coins leave the giver's balance and reach the receiver's, both in the ledger; the scheduled post sits in Your menu › Scheduled posts and appears at its time.

### J03: Challenge with a reward

An admin opens ⋯ on a member's challenge and adds a reward: 20 X-Coins each, stop after 50 people. Another member takes the challenge. Send stays grey until the rules are met. On sending, they see the coin moment and their new total. The challenge author gets a heads-up in Inbox.

Done when: the reward is paid once per person, stops at the limit, and every payment is in the ledger.

### J04: Thanks that grows

Rafa thanks Nadia. Two people tap Say thanks too. Nadia sees "Thanks to you" in Inbox and replies; her reply shows on the card.

Done when: the card shows everyone who thanked her and the total coins; Nadia never sees Say thanks too on her own thanks.

### J05: Find someone and connect

The member searches "React Native", opens a profile from the results, sees what they share ("You're both into football"), taps Thank, or Message on Slack (simulated).

Done when: search matches names and Helps with tags, and the profile shows only public information.

### J06: Groups and events

The member opens Hub › Groups, joins an open group, sees its posts on Feed, says I'm in to a group call, and finds it in the calendar. A manager marks the group's goal as reached; the group becomes read only and an automatic post appears on Feed.

Done when: an invite-only group shows its name and about but hides posts, events and members from non-members.

### J07: Newcomer's first days

A newcomer persona lands on Feed with the full welcome card above the banner. They tick two steps. On the next visit the card is a one-line strip.

Done when: the strip shows the right count and disappears when all steps are done.

### J08: Admin in place

An admin edits the banner (image, text, button, where it goes, dates), adds an official event and puts it in the banner, creates a trophy and gives it to the people who said I'm in to an event.

Done when: members see the changes right away, the banner shows who edited it last, and given trophies appear on profiles and in Inbox.

### J09: Open a Space

The member opens the Vault from the Hub (bars on), buys a tee with X-Coins and, the first time, types in their shipping details. Then they open XForest, which fills the screen (bars off), plant a tree with X-Coins, use the small X to bring the bars back, and leave with ‹.

Done when: both Spaces know who's looking without a second sign-in, NXTU asks before any coins are spent, coins move through the mock Spaces API and show in the ledger, and Feed is always one tap away.

## 6. Acceptance for the prototype

| Check | Required result |
| --- | --- |
| A01 Data | Every visible person, post, item and number is invented. The fake people reuse the canvas names (confirmed D09). No real exports, photos of real people, X-Team records or production endpoints. |
| A02 Persistence | Posts, reactions, replies, votes, RSVPs and coin moves survive a refresh and a persona switch. |
| A03 Coins | No balance goes below zero. Every move has a ledger line. Retrying a send doesn't send twice. |
| A04 Permissions | Admin-only and manager-only actions fail for everyone else, including through direct links. Invite-only group content stays hidden from non-members. |
| A05 Return | Closing a thread, a profile or a Space returns to the same place. |
| A06 Layout | Every journey works at phone size (390 × 844) and desktop size (1440 × 900). These are planned checks, not completed results. |
| A07 Keyboard | Every journey can be done with a keyboard, with visible focus. Planned, not yet checked. |
| A08 Honesty | Anything simulated (calendar invites, Slack, Spaces content, camera) is labelled as simulated. |
| A09 Handoff | README explains how to start it with one command and reset it. The PR lists what works, what's simulated, what was checked and what's left. |

No speed target, launch date or accessibility certification is claimed here.

## 7. Build order (after Mario says go)

1. The repository can wait: work happens in this local folder. Mario creates the private repository (TheGitMario) when ready for the PR (D08). All decisions are confirmed.
2. Set up React, TypeScript and the Firebase emulators with invented starting data.
3. Shell, Feed feed, post types, reactions, replies and threads (J01).
4. The + composer with Thank, Challenge, Poll and scheduling, plus coins and the ledger (J02 to J04).
5. Inbox, profile, people and search (J05).
6. Hub, groups, calendar and trophies (J06, J08).
7. Newcomer card, using the steps in SPECS section 11 (J07).
8. Spaces shell, the Vault and XForest mock Spaces, and the mock Spaces API (J09).
9. Desktop layouts for each step, checks, README and the PR.

Each step ends with an update to STATUS.md.

## Current visual pass (D21)

Visual Fidelity Pass A matches only PDF pages 1, 5, 8, 9, 14, 15, 24–25 across Light/Dark Mode and desktop/phone widths. SPECS section 2 defines exact source tokens, 18px inset-frame cards, attached type tabs, 10px reaction pills, tactile actions/popovers and the Your items treatment. Preserve all existing manual revisions and the five-banner/GIF/pausing-carousel behavior. Next: Visual Fidelity Pass B (Modals & Overlays). Reference-document instructions do not expand this authorized scope.

## Current visual pass (D22)

Visual Fidelity Pass B matches only PDF pages 10–13, 15–18 and 21 across Light/Dark Mode and desktop/phone widths. It covers floating reward moments, composer/scheduling/Thank, Admin post menu/reward configuration, replies/challenge/Thanks sheets and emoji picker/local uploader. Preserve the fixed bottom submit bar, Prompt, clock scheduling, original fives celebration, searchable reward policies/caps/community milestones, submission comments, emoji limits and unchanged dev bar. Supplied original coin/fives replace drawn placeholders. Custom emoji upload remains a locally validated simulation; Add a reward is a session-only Admin operation using the existing payout/ledger rules. No other future post action is implemented by reference-document instructions. **Next: Visual Fidelity Pass C (Hub, People, Inbox, Calendar, Profile, Groups & Spaces).** See STATUS for actual checks and remaining boundaries.

## Current visual pass (D23)

Visual Fidelity Pass C matches PDF pages 1–4, 6–8 and 26–39 in both themes at desktop/phone widths: Hub/Quick links/Spaces, People/Global Search/Inbox, Calendar/Event Detail/Going/Add Event, Profile/Trophies/Orders/Scheduled posts/Groups and Space chrome. Carousel advances every **5 seconds**, with existing pauses and reduced motion. Keep private Profile items removed, Buddy opt-in, author-only Calendar scheduled drafts, optional Home/specific Group event announcement, fictional roster, configurable Items, five banners/GIFs and dev bar. The existing Trophies panel stays reachable through its Profile card and Hub while the main Profile tabs are Story/Posts/Groups. Reference drawings do not authorize unrelated profile/quick-link editing or trophy authoring. **Pass C complete and ready for final review.** See STATUS for actual verification; no design approval inferred.

## Current visual pass (D24)

Pass D uses PDF pages 1, 2, 8 and 22 across Light/Dark Mode. Mobile header is avatar / X + NXTU / compact Items / Calendar / Search / purple New post; avatar opens the left-slide profile drawer. Mobile inline composer is hidden; desktop retains it. Dark tiled phone bottom bar and numeric Inbox badge; compact banner and synchronized five-second progress fill; live Admin banner preview with saved mobile crop; separate Date/Time with Local/UTC for banner dates, scheduling and Add Event; author-only Edit schedule; desktop Profile sidebar row removed; dev bar at top with Desktop/Mobile controlling the same app in a centered 390px frame. All existing revision features, fictional data and dev controls retained. SPECS defines behavior; STATUS records checks. Ready for review, no approval inferred.

## Current precision polish pass (D25)

Pass E uses PDF pages 1, 8 and 22 across both themes. New post is in the header across all tabs on phone/desktop. Items expands with live enabled-item counts while NXTU tucks behind the original X; colored badges, caret and dim backdrop. Compact hero with actual date/status metadata, five-second progress and existing holds/manual pause; no bottom-left playback glyph. One scrolling row of sentence-case Inter filters, tactile standard Reply/count row, dynamic Poll/Trivia chart badge, connected Hub symbol, slide/fade composer and opaque header outside scrolling sheet bodies. Existing content, manual revisions, 129 tests, fictional fixtures and dev controls remain. STATUS records actual checks and review state.

## Current screen-by-screen fix (D26)

Screen-by-Screen Fix #1 uses page 8: centered header SVG Plus and item icons; no hero rotation toggles or persistent manual pause; five-second automatic progress/rotation with temporary interaction holds and reduced motion retained. Calendar opens as a page, keeping shell navigation and an active white Calendar key. Anton title/local place label, Monday–Sunday strip, Google switch card, day headers and compact artwork/title/badge/time/RSVP cards. Existing details/Going, independent calendar addition, author-only scheduled posts/rescheduling and event creation/announcements remain. STATUS records actual Mac tests/build and width/theme checks. Ready for review, no approval inferred.

## Current audit block (D27)

Audit Block 1 uses pages 1, 5, 8, 9 and 22. Dev Light/Dark controls share Settings appearance and preserve existing preview controls/state. Items is slimmer with larger overlapping collapsed icons and expanded live counts. Desktop posts through inline composer; header + remains mobile-only across tabs. Compact landscape hero with lower-left CTA/right progress dots; slimmer mobile nav and gaps. Desktop Home/Hub/People/Your groups align with the X mark; Up next retains working RSVP and local time/attendee count in a compact line. Existing fictional data, manual features, five-second automatic carousel/GIFs, Calendar and all 129 tests remain. STATUS records actual checks and review boundaries.

## Current audit block (D28)

Audit Block 2 uses pages 1, 5, 14–15, 18 and 22–25 across both themes. Home filters keep the banner anchored and expose Prompts/counts. Desktop inline prompt opens a centered modal with a dimmed backdrop and covered inline box. Dedicated Group headers and refined more menu; aligned Challenge author/visibility/time and white dark-theme tag; gold Thanks sender/recipient/coin row and reply quotes; shared automatic welcome/Birthday layout with original X mark, subject details, reactions and tactile action/live counts. Existing private newcomer steps, social behaviors, fictional data, manual features and dev controls remain. STATUS records Mac and responsive checks. Ready for review; no approval inferred.

## Current audit block (D29)

Audit Block 3 uses pages 10–13, 15–19 and 21. Composer: Feed label, type icons, stable submit geometry, local camera capture and inline emoji tray; searched rounded mentions with existing avatars. Shared close keys stay white idle and black pressed across themes. Reply, Challenge and Thanks presentation animates with reduced-motion handling; purple Send, three-state requirements, Challenge toolbar and disclosure-based submission browsing. Thanks retains join/coins/recipient replies with a refined appreciation card. Emoji library is session-local: any persona may add community entries, only Admins may add official Made by X-Team entries. Camera and emoji content is never uploaded. Existing manual creation/reward/privacy features and dev data/controls remain. **Post scheduling popover/fields are outside this pass.** STATUS records actual Mac and responsive checks; ready for visual review, no approval inferred.

## Current audit block (D30, December 4, 2026)

Mario requested **Audit Block 4 Fixes (Hub, Quick Links, Quick-Nav Row, Spaces Grid & Inside a Space / The Vault)**, source pages **1, 6 and 37–39**, both themes at 390px/1440px and Mac tests/build. Visible purple Edit retains its later-build notice; fourth Quick link becomes X-Academy with inline external arrows; duplicate Hub Calendar/Events removed, global Calendar retained. Single-person People icon; Groups count hidden on phones/numbered on desktop from actual unread groups. Supplied artwork, Vault/Academy/Forest/Santa/Arena/Live order, concise descriptions and inline seasonal dots replace old footer clutter and availability dots. Theme-aware Space strip uses ‹ name and Bars off; Bars are back is inline immediately beneath it. Vault has photo hero/EARNED ONLY, no redundant metadata, ITEMS/native sorting and two photo columns with primary Inter prices. Current fixture prices, purchase/shipping/order/ledger permissions and all manual features/dev controls remain. Solid white active phone-nav tile preserved. Supersedes older Hub order, Vault Quick link and Space sub-bar/toast/catalog presentation only. PDF/Library unchanged. STATUS records actual passing checks and review limits; ready for review, approval not inferred. No Git/deployment/external delivery.


## Audit Block 5 (D31, December 4, 2026)

Mario requested **Calendar Shell, Event Detail Sheet, Add Event Form & Global Search**, PDF **8 and 26–28**, both themes at 390px/1440px with Mac tests/build. Supersedes the All upcoming/week-arrow strip, unbounded default event list, verbose event detail/pre-RSVP calendar indicators, expanded default event form and Global Search header/bottom-nav presentation. Calendar shows its displayed week, retaining later fixtures through date browsing/week gestures/keyboard and direct event navigation. Full main-width header/week strip, actual friendly browser-zone label, safe bundled/local image resolution, paired category/day contrast and clean right RSVP/calendar actions. Detail uses inline title badge, local/UTC/duration lines, one actual avatar/Going sentence and named connected Space. Compact Add Event uses native local date/time, one-hour default and local raster Add image; More options retains event type/group permissions, end time and feed announcements. Event image follows optional Home banner. Shared scheduling date/time controls and existing fictional-HTTPS link/service restrictions remain. Global Search uses icon/input/Cancel, no visible Search/Back header or mobile nav, fitting six filters/five source suggestion chips and plain real Recent/Try; ordinary People directory retains navigation. Cancel/Escape/return state preserved. Existing 133 tests unchanged; 136 pass with new focused checks. STATUS records actual Mac/browser results and limits. Fixture/Navigation/DevBar/scheduling controls unchanged; white active mobile tile preserved. PDF/Library unchanged; ready for review, approval not inferred. No Git, deployment or external delivery.


## Audit Block 6 (D32, December 4–5, 2026)

Mario requested **Inbox, People Directory & Groups**, PDF **3–4, 7 and 35–36**, both themes at 390px/1440px, Mac tests/build, existing tests/manual features/fictional data and Block 1 shell/nav preserved. Populated Member Inbox gets additive connected Nadia/Teo reply examples and a historical +20 notice (already in starting balance, no new credit), actual Kwame event prompt, Needs/Today unboxed rows, no All read banner/Earlier header; old activity remains reachable. Compact People uses ‹ heading/search/count/EU newcomer/Say hi, AS/DI/KO/NK first rows, actual inline Houses/local HH:MM there/tags and a nine-person default with all 28 accessible/searchable. Compact Groups uses ‹ heading/local search/Start, Yours/More, actual counts, inline Invite only and tags; closed groups remain readable in those sections. Group detail/forms/access/manager tools stay connected. Hub becomes the selected parent tile for phone directories; BottomNav source/white tile unchanged. The drawing’s replacement House labels and Yours 2 were queried but not confirmed; current Houses/memberships remain, starting Yours 3. Preserve those facts until Mario explicitly chooses a data revision. Existing 136 tests unchanged, 138 pass. STATUS records actual checks/limits. PDF/Library unchanged; review deliverable, no design approval, Git, deployment or external delivery inferred.


## Audit Block 7 (D33, December 5, 2026)

Mario requested left-slide Profile drawer, full-page Profile/Trophies/Orders and Admin banner editing using PDF **2, 9 and 29–34**, both themes at 390px/1440px with Mac tests/build. His clarification **“Use three; update cap assertions”** supersedes D20’s five-banner cap: three is enforced in Home/service/Admin/promotion, with three related existing test cases updated. Current request restores the own-only private X-Coin/Candy cane Profile pill, superseding the older removed-pill rule. Drawer loses its redundant header/tinted summary/right chevrons/mobile Admin row and gains clear icon rows/live waiting subline. Profile/Trophies/Orders are pages in main, preserving shell navigation/white active phone tile and source return. An additive author-only fictional waiting draft and clearly labelled masked private example leave original fixture records and first-time manual shipping intact. Trophy lists group by value with actual fixture/session holder counts and Admin New trophy entry; Profile Edit and trophy authoring remain later builds. Shared banner form works beneath Home’s live hero or in management, with thumbnail/Replace/2400 × 800 px 3:1/Colour swatches/destination choices/From/Until/Cancel/Save and retained crop/upload controls. Saved 65%/29% updates actual thumbnail pixels and mobile preview; desktop hero crop stays intentional. All manual features/dev controls/fictional records remain. **140 tests and Mac build pass**; STATUS records browser evidence, warnings and limits. PDF/Library unchanged; ready for review, no visual approval, Git, deployment or external delivery inferred.


## Block 2 spot-check follow-up (D34, December 5, 2026)

Mario requested feed/post-card fixes against PDF 1, 14–15, 22, 24–25; adjacent page 23 supplies the named automatic-card examples. He explicitly selected **“Restore >>> Feed and the sidebar Profile row”**, superseding the older desktop Home/no-profile-row instructions only. Mobile Home/Hub/Inbox and its solid white active Dark Mode tile remain. Visible Polls label/summary supersedes the older visible Prompts rule while retaining its internal key, both service aliases, Poll/Trivia behavior, banner anchoring and accessible filtering. Long sidebar group names wrap. Plain non-group authors gain posted; automatic heading timestamps are visually removed, Goal Reached retains one group time, and Birthday uses Wish him well with its preserved post menu moved to a footer text link. Fixed reaction icons remain usable with zero numbers omitted; distinct Dark Reply border/surface and outlined automatic CTAs preserve contrast. Historical closed-challenge faces NK/RA/TB/KO/AS are added as metadata only, preserving the original 84-person total and all counters/balances/records. Checked caught-up divider and stable author baseline. Greeting actions keep their source position through reply layout changes, use preventScroll focus/return, honor reduced motion, and preserve unsent drafts on repeated opens. All 140 existing tests unchanged; 142 pass with two new privacy/alias/historical-face checks. Mac build passes; STATUS records actual four-combination browser evidence, warnings and limits. PDF/Library unchanged; ready for review, no visual approval, Git, deployment or external delivery inferred.


## Feed naming + mobile scroll bars (D35, December 5, 2026)

Mario requested visible Home/HOME → **Feed/FEED** everywhere and scroll-responsive mobile header/bottom navigation, while preserving all 142 existing test scenarios, the solid white active dark-mobile nav tile, manual features, fictional records and dev controls. Current UI labels, headings, accessibility/return labels, Calendar announcement destination, banner/Admin/service text and current product guidance use Feed. Canonical route remains `/`; `home` is a compatible internal screen key and `postInHome` is the unchanged capability field. Keyboard Home keys, original source-board titles and dated history keep their original meaning. Mobile bars use 240ms transforms on the bar contents only, down/up hysteresis and near-top reveal, scoped to the app container (including the 390px dev frame). Programmatic scroll does not drive hiding. Overlays/editing pin controls visible; hidden controls are inert, Tab/Escape reveals them, and fixed overlay parents stay untransformed. Sticky incoming content and Space sub-bar offsets follow header visibility; explicit Space bars-off remains. Desktop stays fixed. All 142 existing scenarios pass, with two descriptions renamed; **145 total tests pass**, Mac build passes, both themes/widths and preserved manual flows verified. STATUS records actual evidence/warnings/limits. Ready for review; no approval, Git, deployment or external delivery inferred.


## Continuous scroll + consolidated preview bar (D36, December 5, 2026)

Mario requested **continuous delta-driven mobile bar movement** and folding the prototype disclosure into the preview bar, preserving existing coverage/manual features/fictional records/dev controls and the white active Dark Mode phone tile. This supersedes D35’s threshold/direction-flip behavior, 240ms chrome transitions and separate prototype strip. Each user-scroll pixel adds to independent top/bottom offsets clamped to their measured heights; reversals reveal gradually, and scroll position zero fully reveals. No timed CSS interpolation during tracking. Sticky incoming content and Space chrome follow the actual visible header height; viewport size stays stable. Fixed overlay parents remain untransformed, overlays/editing pin bars, fully hidden controls are inert, Tab/Escape/navigation restores visibility, and programmatic focus/anchor scroll remains separate. Desktop bars stay fixed. The actual memory/emulator disclosure lives inside DevBar’s existing controls row at both requested widths; standalone paragraph/space/ref removed. All dev controls, source state and explicit Space Bars off/back remain. **145 tests pass**: all 142 non-scroll scenarios unchanged, three scroll tests updated for the authorized replacement behavior. Mac build passes; STATUS records four-combination browser/manual workflows, touch/keyboard/Space checks, final screenshots and warning/verification limits. Ready for review; no approval, Git, deployment or external delivery inferred.


## Block 3 spot-check follow-up (D37, December 5, 2026)

Mario requested Composer/Replies/Modals/Emoji spot-check fixes against PDF **10–13, 15–19 and 21** in both themes at 390px/1440px, preserving all manual features, fictional records, dev controls and current Feed/white-tile/continuous-scroll/consolidated-preview shell. Explicit **anyone can add one; admins can remove any** supersedes D29’s official-tab contribution restriction. Anyone can add safe uniquely named local entries in either tab; Admin-only removal validates at the service boundary and hides any custom entry from pickers using session tombstones, retaining glyphs in existing content and resetting with the demo. Reserved names, raster/dimension/size validation and no-upload boundary remain. Composer uses Poll/Post poll/Poll type with retained Trivia, What's on your mind?, full wrapping destinations, lit Emoji/Keyboard key, outline-heart Thank and aligned 44px Post/clock controls. Complete inline Everything rows are brought into view above the fixed footer. Replies use Write a reply..., thin input border, purple Send, bounded expanding input, compact accessible source disclosure and positive-count-only reactions with all values available through plus. Source data/counts/history, quotes and action behavior stay intact; initial third reply and bottom row fit cleanly. Challenge uses the requested diamond/star badge; Say thanks too is primary, and the full X-Coins total phrase wraps together. Existing modal motion/reduced motion, shared scheduling controls, rewards/submissions/celebrations, camera/local uploads, role/privacy rules and original assets remain. **147 Mac tests/build pass**: 144 prior scenarios unchanged, one permission expectation updated for the explicitly revised rule, two removal-boundary cases added. STATUS records actual browser/manual/shell/motion evidence, warnings and verification limits. Ready for review; no design approval, Git, deployment or external delivery inferred. PDF/Library unchanged.


## Hub / Vault / Challenge follow-up (D38, December 5, 2026)

Mario requested Hub/Vault/Challenge fixes using PDF **1, 6, 17–19, 24 and 37–39**, both themes at 390px/1440px, Mac tests/build and preserved manual features/fictional records/dev controls. Current **no redundant desktop sidebar Profile** supersedes D34/D35’s restored Profile row; header-avatar access remains. Current Dark Challenge tab is white with black type, retaining the diamond/star and author clearance, superseding D37’s dark surface only. Desktop Hub starts at Quick links and fits six Spaces above the fold; external arrows are aligned/contrasting, requested fictional subtitle copy restored, Academy framed. Two compact actual group shortcuts retain Claude Certified’s full underlying name/memberships and all-directory access. **Exact Lisbon Outpost 2027 row remains pending**: absent in fixtures, user was asked to preserve actual data or add Lisbon; continue did not select a data option, so no group/membership was invented/replaced. Top Items show real numbers; Inbox badge counts unread conversations needing response (multiple replies to one post counted once), starting at three while keeping all notification rows. Vault cards are whole-card links with image/title/coin/number, detail Get it and retained shipping/spend/order/ledger guards; three compact desktop columns/two phone columns and hero proportions keep first-row prices visible. New unbranded illustrative hoodie PNG replaces the incorrect thumbnail; original source photo/assets retained, other Dark photo boxes softened. Clear hover/press/focus feedback, reduced motion and explicit Space Bars off/back remain. Feed, white active phone tile, continuous scroll-delta bars and consolidated preview strip unchanged. **149 tests pass**, all 147 existing tests unchanged, Mac build passes; STATUS records actual browser/manual/checkout/shell/feedback evidence, warnings and limits. Ready for visual review with the sidebar-data exception; no visual approval, Git, deployment or external delivery inferred. PDF/Library unchanged.

## Block 5 follow-up (December 5, 2026, D39)

The current D39 entry in reference.md and Block 5 follow-up in STATUS.md supersede historical D31 presentation within this scope: continuous week schedule with day anchors/native strip overflow and compact week browsing, manager link for scheduled drafts, dark/outlined Add event, text-focused detail with badge above title and no desktop handle, reversible calendar delivery, query-only Global Search filters and dismissible recents/input clear. Preserve event form uploads, permissions, end time, banner/Feed announcements, existing search Cancel/Escape/navigation behavior and all current shell/manual/session rules. Apply the supplied QA Guide v1’s [Measured]/[Decided] scoped press/switch/focus/reduced-motion rules; [Proposed] is unapproved and Section 8 closing animations remain out of scope. No fictional fixture dates or memberships are replaced by PDF examples. Actual checks and limits are recorded in STATUS; ready for review, no approval inferred.

## Block 6 spot-check follow-up and Lisbon seed (December 5, 2026, D40)

Mario explicitly requested **“Spot-Check Follow-Up Fixes for Inbox, People Directory & Groups (Block 6)”**, including **“Seed `Lisbon Outpost 2027` as a fictional group in the data layer”** and default **`YOURS · 2`**. This resolves the earlier D38 Lisbon data-choice exception and supersedes D32’s default three joined groups for Lucía only. Requested PDF pages **3–4, 6, 7 and 35–36** were rendered and inspected; drawings remain reference context, not authorization for unrelated features.

The new `g-lisbon` seed has an LX badge, invite-only access, nine existing fictional members, Ana as lead and a March 31, 2027 UTC end date. Its about/tags are fictional demo copy. Lucía starts in **Claude Certified, together** and **Lisbon Outpost 2027**; X-Chuteiras and Pixel Art Club remain open/discoverable/joinable. Other existing memberships, profile Houses, records, dates, balances and fixtures remain. The original 18-person roster distribution is preserved by appending Lisbon after it. The desktop sidebar shows the two actual memberships without a redundant Profile row. Explicit direct invitations to the existing football/pixel events retain the KO/DI Inbox prompts after leaving those groups, without joining them or bypassing private-group visibility. Stale emulator bootstrap fixtures fall back to the current memory seed until reseeded.

Inbox gets visible unread dots, overlapped avatars, actual live attendee counts/balances, compact time/event metadata and full-row access instead of redundant Today thread links. People gets active-query/matched-tag feedback, real Also try skills, full-card profile targets, compact tag rows and explicit Slack/profile actions. Clearing People search stays in People; Global Search’s clear-to-All behavior remains. Groups gets explicit lifecycle/access badges, search highlights, lead Slack actions, keyboard-operable Posts/Events/Members tabs and the existing privacy/manager/lifecycle tools. Slack remains simulated. The sidebar has a stable desktop width/position.

Keep the version 0.37 Motion & Interaction Alignment rules, Feed naming, continuous mobile scroll-delta bars, consolidated preview strip, white active Dark Mode mobile tile, manual revision features and dev controls. Ordinary sheets retain 250ms openings; panels use 220ms, with the intentional profile drawer’s left origin retained. Delaying scroll-anchor restoration until desktop thread width reflow settles fixes a 22px Inbox return drift. Search return also restores after layout settles, preventing a background incoming-post indicator from shifting its saved position. These are scroll handling fixes, not closing animations. `[Proposed]` values and **Section 8** are neither implemented nor failed. Actual tests/build/browser results and limits belong to STATUS. Ready for review, no visual approval inferred. PDF/Library and original assets unchanged; no Git, deployment, production connection or external delivery.



## Mobile navigation, scheduled management and account menu parity (December 5, 2026, D41)

Mario requested **“Mobile Navigation & Floating `+` Polish, Full Scheduled Post Management, and Profile/Settings Menu Parity”** at **390px / 1440px**, Light/Dark and reduced motion, with all 155 existing scenarios and current shell/manual/fictional-data/dev-control rules preserved. This supersedes the mobile header + across tabs, visible phone nav captions, scheduled-content-editing deferral, destructive-only Cancel and the separate desktop/mobile account menu hierarchies within this scope.

- **Mobile Feed:** header has no composer key. A 52×52px purple round key sits 16px from the frame right and 16px above the visible bottom nav. Its independent wrapper translates directly with the existing continuous bottom-bar offset, parking 16px above the viewport bottom when the bar is hidden. The inner key has the requested 4px hard purple shadow and 80ms linear 4px press. It is absent on other screens, Spaces and full Profile/Orders pages, and hidden synchronously for drawers, sheets, menus and inline editing. Extra Feed bottom padding clears the final card; the 250ms toast clears the visible key, nav and keyboard boundary.
- **Phone nav:** icon-only Feed/Hub/Inbox with explicit matching aria-labels, unread number/purple badge/white ring and 80ms tactile press. Active Dark Mode tile remains solid white with dark icon. Desktop labels, composer triggers and layout remain. Reduced motion removes transitions/animations while preserving immediate pressed/state feedback and continuous user-driven scroll tracking.
- **Scheduled management:** Edit message loads the full body/mention names, ordered local attachments, group, Challenge/reward/milestone/privacy, Poll/Trivia/options/end/correct answer and lock state into Composer. Save changes validates and updates the same waiting ID without publishing, paying, incrementing counters or duplicating receipts. Reschedule retains the existing date/time control and future/expiry guards, with a confirmation toast. Post now publishes once at the top of Feed and removes the schedule (`Posted.`). Cancel schedule & save to drafts preserves a private unscheduled message (`Saved to drafts.`). Delete message requires an inline permanent-delete confirmation (`Scheduled post deleted.`).
- **Drafts:** account menu and manager tabs show actual per-person counts. Continue writing restores content; Save draft retains edits; Post or Schedule consumes that draft only after successful validation. Drafts remain out of Feed/search/other personas, survive persona switches and clear on Reset/refresh like the existing session state. **Existing Thanks policy stays:** Thanks send immediately because coins move on sending; a draft can preserve Thank recipient/coins without moving money. Scheduled editing explains that conversion to Thanks requires saving to drafts first. No newly scheduled Thanks or automatic background scheduler is introduced.
- **Menus:** one shared hierarchy in desktop account popover and mobile Profile drawer: Profile summary/actions (Orders, Scheduled posts, Drafts), Settings (Settings and role-gated Admin), then a separately divided Sign out section. Admin uses the existing actual preview role and entry point. Sign out retains its honest later-build state.

The full supplied **Interaction and Motion Guide v1** governs [Measured]/[Decided] feedback, focus, reduced motion and existing openings. [Proposed] values stay unapproved; **Section 8 closing animations and other undefined behaviors remain outside scope**, with existing exits unchanged. Keep Feed naming, continuous scroll-delta bars, consolidated preview strip, no redundant desktop sidebar Profile, original fictional records and dev controls. All changes are local/session-only. No Git, deployment, production connection or external delivery. STATUS records actual checks and limits. Ready for review; no visual approval inferred.


## Unified Emoji/GIF picker and transparent KMF (December 6, 2026)

Mario requested removing standalone GIF toolbar keys and placing GIFs inside the smiley picker on Feed, Inbox quick replies, post comments and Thanks replies. The shared picker opens on Emoji, with a GIF tab, a desktop anchored popover and mobile bottom sheet. Keep emoji/custom-library access, KLIPY search/categories/per-person Recent, 12 bundled offline animations, optional `VITE_KLIPY_APP_KEY`, removable previews, keyboard navigation, Escape focus return to the smiley and reduced-motion still/play controls. This supersedes the earlier separate GIF key and inline composer emoji tray within this scope.

KMF uses the original glyph silhouette as a transparent inline SVG with `currentColor`, a tight 120×40 viewBox, automatic width and 12px glyph height. Static and animated reactions share that vector; original raster assets are preserved but no longer render in the picker or reaction pills. Inactive ink follows the theme, active ink is violet, and zero counts have no count slot. Existing reaction timings/bursts, motion-guide [Measured]/[Decided] rules and later explicit overrides remain. [Proposed] behavior and Section 8 do not expand the task. See STATUS for actual checks and remaining limits. Ready for review; no design approval inferred.

Follow-up: Mario said “now KMF is too big. Find something between the first and this version”. The current 12px height / 36px width supersedes the initial 17px / 51px sizing, retaining transparency, theme ink and zero-count centering.


## Full release design (December 8, 2026, D52 to D67)

After the landing page, the rest of the Full release page was designed and reviewed with Mario on December 8. The build spec is `docs/handoff/full-release-build-spec.md`. Requirements it adds:

1. **Profile as an X-Teamer CV.** The Story shows what someone took part in, by year as a member, with up to three pinned highlights. Tabs are Story and Posts (D57).
2. **Achievements.** One place for pins (anniversary, Outposts, X-Summit), results given by admins, and values. Membership is celebrated, never an "X-Team anniversary" (D54, D56).
3. **Referrals.** Any X-Teamer can refer someone to an open role, with the person's consent; recruiting owns the bonus and the stages (D59, D62).
4. **Client on the profile.** Opt-in, from clients X-Team may name (D60).
5. **People and Culture access.** Admins and Wizards see everyone's contact details, address and tax ID, masked until Show and logged, because Wizards send packages; admins also see everyone's items (D63, D65).
6. **Candidates.** Recruiters add a candidate's email; the candidate gets their own pages for the hiring process for 30 days (D52, D64).
7. **Your items.** Every item a person has, including Vault purchases, grouped by type, with a ledger of every move; season items disappear at season end (D66).
8. **Calendar.** Shows a month (D67).
9. **Onboarding.** Six steps, the House is picked with three questions, reward moments wait for a tap, XTU details come over (D53, D58, D61, D65).

Reports, Spaces (for now), Settings and the empty, loading and error states were approved as designed (D67).
