# NXTU prototype: functional and technical specification

Version 0.17, December 4, 2026. Audit Block 3 (application version 0.26, D29) supersedes simulation-only composer camera, standalone composer emoji popup, segmented Challenge activity selector, anyone-adds-official-emoji and earlier modal close/participation presentation. Scheduling popover/fields excluded.  Audit Block 2 (application version 0.25, D28) supersedes filter-hidden banners, visible Polls filter label and earlier group/Thanks/automatic-card presentation; desktop composer is a centered modal.  Audit Block 1 (application version 0.24, D27) supersedes desktop header +, Feed label and earlier shell/banner/rail proportions. Screen-by-Screen Fix #1 (application version 0.23, D26) supersedes persistent manual banner pause/rotation toggles and Calendar sheet presentation. Pass E (application version 0.22, D25) supersedes earlier Home-only/header-hidden New post, wrapping filters and bottom-left banner playback descriptions within its scope. Pass D (application version 0.21, D24) supersedes earlier mobile header/composer, desktop Profile row and scheduling-control descriptions within this scope. Template-Fidelity Visual Polish Pass (application version 0.17, D20) supersedes earlier three-banner, static-carousel and sidebar-profile rules. The historical version 0.16 three-banner correction is superseded within this scope. Includes the explicitly requested manual refinements (application version 0.15). Includes the current mockup alignment pass (D16). **Includes Mario’s current Settings, default Dark Mode and desktop navigation updates. Functional contracts remain proposals for the dev team; implemented prototype work and checks are recorded in STATUS.md.** Replaces versions 0.1 and 0.2. Version 0.1 specified a Welcome, Questions and in-platform Builder prototype based on the November 30 pack; that builder is dropped (D01).

**Naming, December 8, 2026 (D56, D57).** “Trophies” in this spec now means **Achievements** in the product. Profile tabs are Story and Posts (no Groups tab).

**Batch 2, December 7, 2026.** The finalized access model in section 3 and implemented routing in section 4 supersede earlier role and URL proposals. The public entrance is a preview. Candidate redemption and the Recruiter, Candidate and Wizard workspaces are scheduled for Batch 3.

Read [PRD.md](PRD.md) first. Confirmed decisions are in [reference.md](reference.md#open-decision-register). Demo copy (newcomer steps, trophies, store items, Quick links, automatic posts) is in section 11. The design canvas notes are in [docs/reference/canvas-home-hub-2026-12-03.md](docs/reference/canvas-home-hub-2026-12-03.md). Screen IDs below point to the canvas board that shows them.

Everything here is a proposal for a local prototype. None of it claims to match the production XTU system, which has not been inspected.

## 1. Application boundary

- **Frontend:** React with TypeScript. Phone first, with a desktop layout for every screen.
- **Backend:** Firebase emulators only, under the demo project ID `demo-nxtu`: Authentication (fake personas), Firestore (data), Functions (every write that matters), Storage emulator (bundled demo images only). No live Firebase project, real Google account, API key or production connection.
- **Trusted writes:** anything that moves coins or items, changes counts, grants roles or touches someone else's content goes through a Function (section 8). The browser never sets balances, counts, roles, timestamps or authors. Hiding a button in React is not security; Firestore rules and Functions enforce the access table in section 3.
- **Simulated services:** Google Calendar invites, Slack DMs, Slack cross-posts, the camera and the GIF picker show a clear "Simulated in the prototype" notice and send nothing.
- **Spaces:** no real Space is ever loaded. Two mock Spaces, **the Vault** and **XForest**, are built inside the prototype (sections 9 and 11) and talk to NXTU through the mock Spaces API (section 7). There is no in-platform Space builder (D01).
- **No AI features** in the prototype (D04). Any future AI-like placeholder must carry a visible "simulated" label.
- **No review step inside NXTU** (D06). Posts go live at once or at their scheduled time; admin edits go live at once and record who edited last. Review applies to Spaces only, outside the prototype.

## 2. Look and feel

Follows the November review pack’s Anton / Space Mono / Inter identity, refined on the canvas. Mario’s December 3 update (D14/D15) supersedes the light-only appearance and desktop profile sidebar entry. **Dark Mode is the default throughout the app; Light Mode is selectable in My profile › Settings › Appearance**, also accessible directly from the avatar menu. Appearance changes immediately, stays the same across persona switches, and is the only preference saved locally in this browser (`nxtu-appearance`, either `dark` or `light`). An absent/invalid preference defaults to dark, regardless of the operating system. Storage failure falls back to session-only operation. Apply the saved appearance before paint; native fields, scrollbars and the browser theme color follow it.

| Role | Dark Mode (default) | Light Mode | Used for |
| --- | --- | --- | --- |
| Ink | `#F3F3F5` | `#0B0B0C` | Main text and strong outlines |
| Page / card | `#0B0B0C` / `#171719` | `#F6F5F1` / `#FFFFFF` | Page, sheets, cards, menus and dev bar |
| Muted / hint | `#AEAEB8` / `#91919D` | `#6B6B73` / `#6B6B73` | Metadata, placeholders and inactive controls |
| Lines / soft surface | `#414147` / `#26262B` | `#E7E6E1` / `#F3F2EE` | Dividers, fields and subdued surfaces |
| Purple fill / readable purple text | `#6D24E5` / `#B997FF` | `#6D24E5` / `#6D24E5` | Rare primary action, polls, links and focus. Purple fills have `#FFFFFF` text in both modes. |
| Neutral action / action text | `#EDEDF0` / `#101012` | `#0B0B0C` / `#FFFFFF` | Selected tabs and neutral action buttons |
| Gold / thanks surface | `#F5C542` / `#292417` | `#F5C542` / `#FFFBEF` | Thanks frames and coins; solid gold always uses `#0B0B0C` text |
| Success / success surface | `#7ADDAD` / `#10291E` | `#0B7A47` / `#E9F8F0` | Success and private-detail notices |
| Destructive text | `#FF9D93` | `#D7263D` | Delete, remove and report |
| Titles | Anton, uppercase | Same | Screen titles, names on profiles, big numbers |
| Labels | Space Mono, uppercase, spaced | Same | Section labels, tabs, captions |
| Body | Inter 400 to 800 | Same | Everything else |

- **Shape update (D21, supersedes D16 within this pass):** post and widget cards use 18px corners, 1.5px inset line frames and 16px / 14px padding. Thanks, Challenge, Poll and Locked variants use 2px inset frames and 28px top padding; Challenge adds a 4px hard bottom shadow. Reaction pills use 10px corners. Type tabs attach to the top edge with rounded bottom corners, leaving the header’s top-right menu clear. Reward cards use 14px corners.
- **Tactile keys/actions (D21):** black `0 3px 0 #000`, purple `0 3px 0 #3A1080`, white `0 3px 0 #8E8E96`; neutral dark-theme actions retain readable semantic foreground/background roles. Post/header popovers and standard sheets use `0 0 0 1.5px #0B0B0C, 0 5px 0 #0B0B0C, 0 24px 40px -18px rgba(0,0,0,.45)`. Existing reward-moment geometry and dev controls retain their behavior. Modal/overlay fidelity beyond these shared styles is Pass B.
- **Themes cover all existing screens:** Feed, Thread, Composer and its panels, Inbox, Profile/Trophies, Ledger, scheduled posts, menus, auxiliary sheets and dev controls. Backdrops and overlay shadows remain black; changing foreground ink must never turn a backdrop white.
- **Header (D16):** desktop shows the original X mark plus NXTU at the left, a wide pill-shaped `Search people, posts, pages` control aligned with the feed, then items/Vault, Calendar, Inbox with a purple unread badge, and the active persona avatar on the far right. The avatar opens My profile / Settings / Scheduled posts etc. Purple header `+` is available on mobile tabs; desktop retains its inline composer (D27). Phone uses the avatar first before X + NXTU, then a compact Items pill, Calendar, Search and a far-right purple New post key; Inbox stays in the dark tiled bottom bar. The avatar opens the left-slide Profile drawer (D24).
- **Feed composer (D16):** visible on desktop only (D24), first in the feed above the hero banner (and newcomer content). Rounded avatar, `What’s on your mind?` prompt and purple `+ Post`; prompt and button open the existing Composer. Type filters remain on a single horizontally scrollable row in sentence-case Inter Bold (D25). Banner height and text width must prevent clipped titles/actions.
- **Up next (D16):** one rounded sidebar card, Anton heading, purple Open calendar link, event rows with date tiles, UTC time, counts and purple I’m in / green Going buttons. The same rows appear in the calendar popover, sharing in-memory RSVP state per fictional persona; canceling restores the count. The Google Calendar preference marks new RSVPs as added only in the simulation, with no external call. No full Calendar screen or RSVP reminder workflow is claimed by this UI pass.
- **People + Search (December 3, version 0.11):** implemented over the fictional fixture and live in-memory posts. The desktop header pill is the search input; phone Search has an input in the content area. People uses the same search with People selected, reached from the desktop sidebar or the phone Hub shortcut. Cards show role, city, local time/zone, House, purple Helps with and grey Into tags. Global results group People, Groups, Posts, Spaces/pages and Events, with kind filters, highlighted matches and See all. Profile tags/Houses use this index. Scheduled drafts, private replies/details and inaccessible group/locked post content are excluded. Group/page results open limited context previews and links to existing sections; full group workflows, Hub + Spaces and Calendar remain later builds. All groups retains its later-build notice.
- **Gold and banner artwork** retain their material colors and readable paired text, rather than blindly inverting. Version 0.16 uses bundled workspace illustrations and original Watchman artwork. No real-person photography is used; version 0.17 uses synthetic portraits for preview personas and initials for other fictional people.
- **Admin dots (⋮)** remain plain and use contrast appropriate to their banner corner.
- **Thanks / fives:** Thanks uses the same existing `HighFiveIcon` component as the fixed fives reaction, in its composer control, post tab and full-moment celebration. This reuses the current reaction artwork; no new official asset or logo is invented.

### Audit Block 1 (December 4, version 0.24, D27)

Source pages 1, 5, 8, 9 and 22. Dev Light/Dark buttons sit beside Desktop/Mobile and use the existing theme state, Settings controls, validated browser persistence and persona/Reset behavior. Existing role/item/balance/reset/view controls remain; phone controls are compact enough to remain usable.

Items pill is 32px high in both states. Original coin and badge boxes are 22px, centered and overlap by 6px when collapsed; expanded live counts/registry, scrolling, tuck, caret and backdrop remain. Header New post is hidden at app-container widths ≥1024px; the desktop inline composer remains. Mobile retains the centered SVG + across tabs.

Hero minimum height is 220px desktop / 160px phone, with content-driven growth for long edits. CTA bottom auto-spacing leaves 16px / 12px inset, with a width reserve beside the dots. Progress targets are grouped nearer the right edge with tighter spacing; their height remains 40px. Five-second automatic elapsed progress/advance, temporary interaction/hidden/menu holds, no rotation toggles, reduced motion, five banners and GIFs remain. Shared editor preview/focal crop tracks actual mobile height.

Phone shell: 58px header; 12px content/feed gaps; slightly tighter post padding; 50px nav tiles within a 62px baseline safe-area-aware bottom bar. Original content/controls/counts are retained. Desktop uses a full-width shared layout: nav icons align at the original X mark’s 24px inset, with Home replacing Feed. Up next uses compact date/title/action rows and a local weekday/time/attendee-count line; removed IANA zone, duplicate UTC and Calendar simulated text only from this rail. RSVP/count/preference behavior and Calendar detail information remain unchanged. STATUS records actual tests/build and browser checks; review pending.

### Screen-by-Screen Fix #1 (December 4, version 0.23, D26)

Source page 8, both themes. Top-bar New post uses centered SVG PlusIcon and flex alignment. Item icon boxes are equally sized and vertically centered, including picture/img display rules to remove inline baselines. Existing original art/registry and balance behavior remain.

No hero play, pause or resume controls, visible or keyboard-only. No permanent manual pause state. Automatic elapsed-time progress/advance remains five seconds; manual dots/arrows/swipe reset progress, and rotation resumes once hover/touch/focus holds end. Hidden-tab/menu holds, reduced motion, five banners, GIFs and editor/focal crop remain.

Calendar is `screen === 'calendar'` within main and the app shell, not a Sheet. Header Calendar key inverts white/dark, mobile bottom bar stays visible with Home active, desktop side navigation remains. Event Detail, Going and Add event retain foreground sheets. Header uses Anton CALENDAR. plus a friendly browser-zone place label; Monday–Sunday tiles follow directly. Local date is derived from the viewer’s actual zone, then date-only week arithmetic/display uses UTC to avoid cross-zone date drift. Active day is dark in both themes with purple event/draft dots. Compact Previous/Next week controls and All upcoming remain below the Google card, without the old date-range bar.

Google switch card follows the strip with calendar icon, requested title/subtitle and right toggle. Removed the old visible simulation/clock helper, retaining existing simulated state/action notices. Combined event/draft rows group by actual local day; no fixture date substitutions. 18px compact event cards use square local art, inline black OFFICIAL/soft-purple GROUP labels, local 24-hour time and group/going-count meta, right RSVP control. Calendar link shows for joined/already-added events; independent calendar addition, UTC, Going and timing remain in Event Detail. Scheduled cards stay author-only with manager/rescheduling. Event authoring, Local/UTC date controls, group/privacy checks and optional feed announcement are unchanged. STATUS records verification and review state.

### Pass E (December 4, version 0.22, D25)

Current scope: PDF pages **1, 8 and 22**, all eight listed precision changes, both themes. Shared 36px header keys include New post on Home/Hub/Inbox at every width. Items uses the live configurable registry: expanded white pill/dark outline/counts, original X stays while the NXTU span animates width/opacity/translation, background dims below the header, and a caret anchors the popover. Built-in cane/arena presets render red/amber rounded-square white-star badges. Header/popover use the original static coin frame; other coin moments keep the original animation. No lock policy or balance change.

Mobile hero has a 176px baseline with content-driven growth and no article border. Live/status line is Space Mono uppercase with `--live` coral; dates come from banner start/end, linked event times or the linked challenge’s existing end label. No fixture dates invented. The bottom-left playback glyph is removed. Five-second advance and progress share elapsed time; hover/touch/focus/hidden/menu holds retain progress. Dot/manual swipe preserves pause; text Resume rotation appears at the upper edge while manually paused, and Pause rotation is available on keyboard focus. Reduced motion disables automatic rotation. Five-banner cap, GIFs, live editor/focal crop remain.

Filters use sentence-case Inter Bold with tight padding, no wrapping and local horizontal scrolling. Standard post reactions precede black tactile Reply with a separate live count. Challenge thread shortcut stays beside reactions. Poll/Trivia tab derives from `poll.promptType` and uses left-medium/middle-tall/right-short bars. Hub uses four connected corner nodes. Composer dismissal delays unmount 200ms for translateY/backdrop fade, with immediate reduced-motion dismissal, focus return and existing fixed submit controls. All shared sheets place an opaque header at top:0 outside the independently scrolling padded body; floating rewards and left Profile drawer retain their separate geometry. STATUS records verification and review boundaries.

### Pass D (December 4, version 0.21, D24)

The current seven-update request uses PDF pages **1, 2, 8 and 22** in both themes. Mobile avatar precedes X + NXTU, followed by compact configurable Items, Calendar, Search and the tactile purple New post key. Mobile inline Home composer is hidden; desktop retains it. The desktop sidebar Profile row is removed; profile access remains in the desktop header menu. Mobile avatar opens a left-slide drawer with dim backdrop, X / outside tap / left swipe / Escape dismissal and focus return; profile summary, private orders/details, scheduled posts, Settings, Sign out and authorized Admin entry. Sign out remains labelled later build.

The mobile bottom navigation is #0B0B0C in both themes, with three rounded rectangular HOME / HUB / INBOX tiles: white active tile and dark icon/label, dark inactive tiles with muted labels, and a purple numeric Inbox unread badge. Incoming-post pill occupies an opaque sticky row in normal flow below the header. Mobile banner uses a compact 190px baseline at 390px, allowing height growth for long editable copy.

Carousel progress uses the same elapsed clock as the **5-second** advance. Hover/focus/hidden/menu pauses retain progress; manual navigation resets and pauses until Resume. Reduced motion disables auto-rotation and displays a static active indicator. Existing five banners, keyboard/arrows/swipe and GIF support remain.

Admin Banners uses shared Home card rendering for live title/subtitle/button-color/style/image preview. Mobile/Desktop preview toggle and a draggable/keyboard-operable mobile safe-zone rectangle. `Banner.mobileFocal?: { x: number; y: number }`, finite percentages in **[0,100]**, is checked by `administer(save_banner)` and stored in the shared session override. Mobile `object-position` uses it; desktop retains its crop. The safe rectangle is derived from natural image and mobile card aspect ratios. Preview renders a 358px card (390px viewport less feed margins), scaled when the editor is narrower. Center crop is reversible; nothing uploads or persists beyond existing session behavior.

`DateTimeField` supplies separate rounded Date calendar and Time (hour/minute/AM–PM) controls, plus Local time / UTC and a readable zone label. Admin banner start/end remain optional and clearable; composer scheduling, manager Edit schedule and Add Event use the same controls. Values entering/leaving the shared control are UTC ISO instants. Changing display zone preserves the instant; local date conversion rejects overflow and nonexistent DST times. Existing fixed-demo-clock future/end validation remains. `reschedulePost` changes only an existing author's waiting instant, rejecting missing posts, past/invalid instants and scheduling at/after challenge/poll expiry; no content, counters, payments or visibility changes. Full scheduled-post content editing remains deferred.

Dev bar is at the top with all role/configured Item/balance/reset controls and Desktop/Mobile toggle. Mobile constrains the **same mounted app** to a centered 390px viewport; Desktop restores full width. Named app-container queries replace browser-width layout decisions, preserving mobile behavior without window resizing. Fixed sheets and portaled Calendar/emoji/post-menu layers use the app frame and local coordinates; Search focuses its visible input. Switching views preserves shared session state and closes a mobile drawer when returning to desktop. STATUS records actual Mac tests/build and six theme/layout workflows. Ready for review; no visual approval inferred.

### Visual Fidelity Pass C (December 4, version 0.20, D23)

Current source scope: PDF pages **1–4, 6–8 and 26–39**, both themes and desktop/phone widths. The banner interval is **5 seconds**, superseding D20/D21’s former 6.5 seconds. Hover/focus/manual/hidden-tab/menu pauses and reduced motion remain unchanged, with five active banners and local GIF support.

Hub uses a rounded Quick links panel, dark monogram badges, Admin Edit entry (still a labelled later build), three equal People/Groups/Trophies shortcuts and 14px artwork Space cards. Six local thumbnail crops come from the supplied PDF page 6; no screenshot text is substituted for live fixture records. People shows fixture Houses/local times and HELPS WITH/INTO chips, Slack simulation and Profile action. Search opens RECENT/TRY chips and preserves all grouped result/access rules.

Inbox has inline NEEDS YOU replies and joined-group event I’m in/Can’t actions; responses use the existing shared RSVP and mark-done state. Invitations exclude closed/muted/nonmember groups and self-invitations. Calendar keeps its author-only scheduled drafts, seven-day strip, mocked Google switch, separate RSVP/calendar actions, local/UTC times and Event Detail; GOING opens a searchable foreground sheet. Event creation retains optional Home/specific Group announcements and existing validation.

Profile uses the shared fictional portrait, Anton name, House pill, three value counters, trophy card/earned strip and Story/Posts/Groups tabs; the trophy card and Hub open the existing Trophies/progress panel. Private Profile items remain removed and Settings Buddy opt-in remains. Groups retain access/manager/lifecycle behavior with Yours/More groups/Closed, lock/goal states and Posts/Events/Members. Orders/private details, Scheduled manager, Vault/XForest spending, bar switching and dev controls remain connected. No newly implemented editing/authoring is implied by the reference drawings. STATUS and the Pass C verification directory record actual checks. **Complete and ready for final review; no design approval inferred.**

### Visual Fidelity Pass B (December 3–4, version 0.19, D22)

Only PDF pages **10–13, 15–18 and 21** were rendered/reviewed for this pass. Page 19 is excluded by the explicit whitelist. Source tokens remain locked: 18px inner surfaces, 22px sheets (phone top corners; centered desktop), 20px reward card, hard offset shadows, Anton headings, Space Mono labels and Light Mode #F3F2EE fields with semantic dark equivalents.

- Composer has NEW POST., POST IN pills, shared type controls and schedule chips. Fixed footer, direct clock, Remove schedule, unified Prompt/Trivia and immediate Thank/coin behavior remain. No redundant composer Post now choice. The original fives replaces its drawn placeholder and retains the celebration/reduced-motion behavior.
- Floating reward retains actual configured Item/amount/resulting balance, an overlapping original coin/Item icon and full-width black tactile Nice. Focus/Escape/backdrop return behavior is retained.
- Admin post menus and emoji pickers use viewport-bounded portals to escape scrolling feed/sheet clipping, with outside/Escape dismissal and focus return. Admin menu has ADMINS ONLY, descriptive icon rows and red Remove post. Existing unimplemented actions remain disabled.
- Add a reward now opens a standalone sheet on unrewarded challenges; composer and sheet share the same searchable Item, frequency/cap/recipient-limit and community-milestone controls. `administer(add_reward)` checks active and actual fixture Admin roles before retries, binds actor/intent to the request key, validates existing open/accessible challenge and known Items/policy/goal, and stores a fictional post override plus audit. Existing payout/ledger functions consume the override; seed records stay immutable. No immediate retroactive payout: new qualifying submissions use the reward, with the existing earlier-participant payout at a reward milestone. Existing rewards cannot be overwritten through this action.
- Replies/challenge/Thanks sheets use rounded context/input/row surfaces and inline status chips. Submission privacy/browsing and quoted comments remain unchanged.
- Shared Emoji/X-Team tabs, search, sample favourites/demo-art grids and Add tile. Uploader has preview/Replace, shortcode-name field, reaction/text examples, Max 128×128px · 256KB · PNG/GIF helper and existing PNG/GIF/WebP validation. Nothing uploads or persists as a custom library. Built-in original artwork is separate from uploader limits.
- Supplied original GIF/fives are copied unchanged to `public/art/xcoin-original.gif` and `public/art/fives-original.png`. `public/art/xcoin-still.png` is the extracted reduced-motion frame, selected with a media source. No drawn replacement logo or external asset call.

All fixture records, dev bar source and existing tests are preserved. STATUS and `docs/verification/visual-fidelity-pass-b-2026-12-03/` record actual checks. **Next: Visual Fidelity Pass C (Hub, People, Inbox, Calendar, Profile, Groups & Spaces).** Ready for review; no visual approval or production claim inferred.

### Visual Fidelity Pass A (December 3, version 0.18, D21)

Only PDF pages **1, 5, 8, 9, 14, 15, 24–25** were rendered and reviewed. Their visual examples are reference material, not permission to implement unrelated screens or reverse the manual refinements. The exact source palette is exposed in CSS as:

```css
--ink: #0B0B0C; --purple: #6D24E5; --purple-dk: #3A1080;
--purple-lt: #EFE7FF; --page: #F6F5F1; --chip: #F3F2EE;
--line: #E7E6E1; --muted: #6B6B73; --grey-8E: #8E8E96;
--gold: #F5C542; --gold-bg: #FFFBEF; --green: #0B7A47;
--green-bg: #E9F8F0; --red: #D7263D; --live: #FF8A98;
```

Semantic `--color-*` roles retain the harmonious neutral Dark Mode palette above; Light Mode uses the source values. Grey-8E is a material shadow token, not small body text. Inter body, Anton 22px wordmark/display and 34px large display; local Space Mono 700 uppercase labels/tags, 10.5px labels and 10px live labels. Exact source colors remain available separately from dark surface roles.

The shell retains the original X mark plus NXTU, active photo Profile row, navigation icons, colored group monograms and purple unread state. Lisbon monograms use LX when that group is present; fixture membership is unchanged. Your items gains an Anton heading, Earned only note, large balances, per-item descriptions and paired tactile Ledger/Vault actions; every configurable Item remains listed. Newcomer’s collapsed strip uses the same fixed dark material/progress treatment as its full card.

Existing full-bleed carousel, interior dots, desktop hover/focus arrows, phone swipe, 5-second pausing/reduced-motion rotation, **maximum five active banners**, exact PNG/JPG/WebP/GIF accept list and **Max 3MB for GIFs** guidance are retained and rechecked. The existing 5MB hard file limit still applies. No server upload is introduced.

Manual refinements remain intact: overlapping contacts/+28, fixed bottom composer, Prompt, fives celebration, Kickstarter-style shared milestone rewards, Buddy volunteer toggle, Profile without the private-only bar and unchanged dev bar. **Next: Visual Fidelity Pass B (Modals & Overlays)**, not implemented beyond shared token/shadow styling in this pass.

### Hub + Spaces implementation (December 3, version 0.12)

Admins can submit Space metadata from the live directory. Space Makers can submit their own builds from the isolated sandbox. Sandbox submissions stay pending engineer review and cannot access live identity, Feed, Inbox, candidates or items. A submission never runs executable code or publishes a Space.

Hub Groups and Calendar are entry points to existing search/context previews and the RSVP popover, not the next full build. Trophies reuses the existing own progress view. The current request’s clean Back to Hub header stays visible in full-screen Spaces alongside Home and the X / Bars on control; demo controls and fictional-data labels remain. Vault and XForest use the same socialState balance/ledger; orders/details/plantings/submissions are session-only. See STATUS for actual checks and remaining production boundaries.

### Groups + Calendar implementation (December 3, version 0.13)

The completed memory-only build in STATUS supersedes the earlier “later build” descriptions of Groups and Calendar in this document. S19 is now a responsive Calendar sheet over the current screen; S20–S22 provide directory, group detail, membership, manager controls and lifecycle. Existing Home/Composer/Search/Profile/Inbox connections use the current group state. Calendar, group Events and Up next share RSVP state and attendee counts. Browser-local IANA time and UTC are shown; official event creation is Admin-only, group event creation is for that group’s managers/Admins, checked against the actual fixture account.

Seed attendees are explicit fictional persona IDs, with counts computed consistently with live RSVP overrides; canceling a seeded RSVP subtracts one. Add to my calendar is simulated and independent of RSVP; the global switch applies to future RSVPs. Links appear ten minutes before the start; Inbox reminders appear in the one-hour window. All time gates and automatic date closure use the existing fixed demo clock. Closed groups retain reads and reject interactions/new membership. No production writes, persistence or external invitations are implied.

All fixtures live in mockData. Fictional .example picture/link inputs are stored without loading remote media or navigating externally. Event banners now use the D20 five-banner behavior and open their event. Admin was not part of the Groups + Calendar pass; the subsequent version 0.14 implementation is described below. See STATUS and `docs/verification/groups-calendar-2026-12-03/` for exact checks and limits.

### Admin implementation (December 3, version 0.14, D18)

Mario’s current explicit request adds an Admin dashboard with **Items, Banners and Space Submissions**, superseding the old blanket no-panel wording for these three areas. It is reached from the avatar menu only in the Admin preview role; the service resolves the current fictional account again and rejects spoofed/revoked roles. This does not add the later report queue, people/roles, economy analytics, fulfillment or trophy authoring.

Items are a live registry with stable IDs, names, presets/emoji/badges/fictional HTTPS `.example` image metadata and a Show on top bar toggle. X-Coins is `xcoin`, the main Item used by thanks and store prices, on by default and configurable like other Items. All enabled Items display the active persona’s balances; long lists scroll within the compact header control. Every Item remains available in the top-bar Your items panel, Ledger, rewards/locks and the dev tester. The Profile private-items bar is removed in version 0.15. URL pictures are never fetched; their explicit stand-in preserves the existing no-remote-image boundary.

Admin grants/corrections use signed nonzero whole adjustments (up to 1,000,000 each), require a fictional recipient, a known Item and a reason, reject negative/unsafe balances and atomically write the private ledger plus an Admin audit entry. Request keys bind to actor and intent, check permission before replay and cannot repeat an adjustment. The explicitly requested any-item dev tester changes the active persona’s shared session balance and now also writes a clearly marked fictional ledger correction, replacing the older candy-only override. It does not grant Admin permissions.

Banner tools edit image metadata/preset, title, one line, button label/colour, style, destination and optional UTC dates; reorder or take down with confirmation; maximum five active banners (D20). Edits and reorder record the fictional Admin and demo timestamp. Destinations use existing public unlocked posts, Spaces, events or simulated fictional links. Images stay the existing pixel-art stand-in. Date gates use the fixed demo clock. Older Composer/event banner promotion retains its maximum-five, oldest-steps-down behavior.

Hub submissions and fixture examples share the Admin review list. Approve/Reject requires a reason and resolves each submission once. Approval adds a safe fictional preview to the live Hub/Search directory, visible across personas; rejection leaves it out. This is explicitly simulated engineer review, never actual code approval, app execution or a grant of identity/items capabilities. Refresh/Reset clears changes; no external messages, requests, deployment or real data.

### Manual refinements implementation (December 3, version 0.15)

Mario’s current request authorizes the six refinement areas only, across desktop/phone and both themes. It supersedes earlier top-right submit/schedule-arrow, separate Poll-only add-on, once-only rewards and Profile private-item-bar descriptions. Composer, Take the challenge and Say thanks too use a scrollable body with an opaque submit footer fixed within the sheet; content scrolls behind the footer while actions remain visible. The clock beside submit opens the date/time scheduling menu directly. There is no redundant Post now menu choice in the composer; Remove schedule clears a selection. The existing Post now action remains in Scheduled posts. Thanks still sends immediately because coins move at send time.

Prompt currently offers Poll and simulated Trivia through one selector. Thanks retains its existing recipient search and uses the current fives reaction artwork; its celebration honors reduced motion. Configured Items, recurring reward caps, milestone unlocks, challenge browsing/comments, Calendar drafts, optional event announcements, emoji upload guidance, buddy opt-in and removal of Profile private balances are connected to the existing fictional session state. Wizard alignment is TBD. No new dependency, production service, persistence, deployment or external delivery is introduced. See STATUS for checks actually run. **The subsequent version 0.16 pass is described below.**

### Historical Visual Polish & Asset Pass (December 3, version 0.16; superseded by D20 below)

**Historical scope (superseded by D20):** Mario requested the visual/asset pass, then explicitly corrected it: “sorry, keep the original 3 banner limit”. **Maximum three active banners remains unchanged everywhere**, including Admin, Home, post/event promotions and the existing oldest-steps-down rule. This implementation supersedes older pixel-art-only / image-metadata-only descriptions for banners. It does not authorize other future product work.

- **Carousel:** one full-width active slide at every width, native horizontal scrolling/swipe with snap, smooth dot/desktop-arrow navigation and left/right keyboard navigation when the slide container is focused. Dot targets are at least 44×44 px on phones. Previous/next wrap on desktop; mobile dots support taps. No automatic rotation. Inactive slide actions are inert, the current slide has an announcement, and reduced motion uses immediate navigation. Resize and edits keep the selected banner aligned. Admin’s ⋮ remains distinct from navigation dots.
- **Banner images:** Admin › Banners selects one of three bundled images or opens a simulated local file picker. PNG/JPG/WebP, nonempty and at most 5MB; the browser decodes the image and rejects corrupt files or more than 20 megapixels. Save is disabled during decoding; a failed selection preserves the last valid image. The local data URL is retained in the shared in-memory banner only after Save. No network upload, server storage or new browser persistence. Refresh/Reset restores fixture art. Legacy fictional HTTPS `.example` image metadata remains accepted without fetching it; Home falls back to bundled artwork.
- **Guidance:** desktop 1600×500px (16:5), mobile 800×500px (8:5) crop, key subjects/text in the middle 800×500px. An image preview marks that centered safe zone. Phone Home presents an 8:5 centered artwork crop above the written title, line and action; desktop places art alongside the written content. Text stays live, readable and separate from artwork at both widths.
- **Asset use:** original character art and two previously created workspace illustrations replace checkerboards in banners, post/thread demo galleries, composer thumbnails and selected Hub previews. See `docs/verification/visual-polish-2026-12-03/assets.md` for source filenames. No real-person portraits exist in the inspected prototype asset set, so people retain fictional initials. No official logo was drawn, recolored or distorted. Store product drawings, tree illustrations, reaction icons and unavailable-Space notices retain their intended demo meaning.
- **Welcome card:** fixed dark material surface in both appearances, yellow progress bar, purple completed checks, strikethrough labels and a purple Slack action. Two fictional sample steps (Meet your House and Join the call) start complete to demonstrate the treatment. The UI explicitly labels progress as a preview: live newcomer tracking/profile editing are still not connected. Slack remains simulated.
- **Roster:** preserve all ten original personas and add the 18 explicitly supplied fictional profiles, for 28 total. Role, city, IANA time zone, House and Helps with are in `mockData.ts`; UID suffixes distinguish Nadia Benali from Nadia Khan and Diego Morales from Diego Ibarra. Seed each requested buddy Yes/No preference without changing existing personas’ default-off setting. All 18 join fictional groups; six add challenge submission examples and selected profiles RSVP to events. Group-event attendees must be members and all event counts are recomputed from attendee IDs. Existing challenge contact stacks keep three overlapping initials and an accurate overflow count. Old emulator fixtures missing the roster/preferences fall back to the full memory fixture.
- **Cleanup/preservation:** remove the duplicate Open group action beside an already clickable group heading. Keep the required Profile/Settings entry points, desktop sidebar, mobile tabs, dev controls, fonts, palettes and exact permission checks. These are review deliverables, not approved designs. No external service, new dependency, Git operation or deployment.

Checks actually performed are recorded in STATUS; remaining historical sections below describe broader proposed contracts, not newly completed backend work.

### Template-Fidelity Visual Polish Pass (December 3, version 0.17, D20)

Mario’s current request explicitly sets **five active banners**, restoring the desktop own-profile row and the X logo mark beside NXTU. These instructions supersede D19’s earlier three-banner correction and D15/D16’s conflicting shell details. Historical implementation entries below retain their original context.

- **Challenge cards:** rounded flag tab at top right; author/action and group/time hierarchy; post menu in the header; prominent bold title. Rounded dark reward card in both themes with the configured Item icon, white reward title and concise rule subtitle. Privacy, expiry and remaining rewards stay readable. Reactions and add-reaction remain on one horizontal row; arbitrary extra reactions scroll within their row. Take the challenge and the overlapping participant stack align beneath reactions. Existing private-entry, reward-frequency and milestone rules remain.
- **Carousel:** full-bleed artwork with a dark legibility fade and live text at every width; active pill/inactive dot indicators inside the bottom right. Subtle hover/focus arrows on desktop, native swipe on phones, keyboard arrows, and inert inactive slides. Rotate every **5 seconds**, pausing on hover, focus, hidden browser tab or menu. Manual navigation/swipe pauses until the explicit Resume control is used; reduced motion disables rotation and smooth scrolling. Resize retains selection. A visible pause/resume control is available when motion is allowed.
- **Banner cap:** five across Home, Admin, service validation, reorder and Composer/event promotion. A new promotion puts the newest first and steps the oldest down only after five. The fixture still starts with its three original banners. Admin blocks adding a sixth.
- **GIFs:** picker accepts exactly `image/png,image/jpeg,image/webp,image/gif`; decoded local previews retain GIF data. Existing 5MB hard limit and 20-megapixel decode validation apply; guidance recommends **Max 3MB for GIFs**. Local previews remain session-only, cleared by refresh/Reset, with no server upload. Crop/safe-zone guidance remains; phone copy now overlays the artwork. GIFs are user-selected local images, separate from the deferred GIF-provider integration.
- **Sidebar and identity:** original X-Team mark, with unchanged source paths/colors, is displayed beside NXTU. Feed, Hub, People and Your groups use outline icons. Active-persona Profile row sits below Feed, opens the existing Profile, and shares its synthetic portrait with Home’s composer and the header. All four preview roles have generated, entirely fictional photo portraits; other personas retain initials. Groups have colored rounded-square monograms and existing per-person purple unread indicators. No real member photos or external avatar requests.
- **Post menu:** header-anchored rounded popover with the D21 hard offset shadow, action icons and subtitles. Copy link; Hide this post / Gone from your feed only; divider; red Report... / Only admins see reports. Existing owner/Admin/manager options and permission checks remain.
- **Reward moment:** centered floating rounded card on phones and desktop; large configured Item icon overlaps the top; Anton reward amount, concise completed-door/challenge line and actual resulting fictional balance; compact Nice action. Existing focus trap, Escape/backdrop dismissal, focus return, nonreward/capped-result messaging and reduced motion remain.

This pass is implemented for review. It preserves the dev bar, fictional data, session-only state and existing permission boundaries. STATUS and the verification directory record the checks actually performed; no visual approval, production security certification or external publishing is inferred.

### Settings behavior (S18)

- Accessible from the active persona’s own Profile and directly from the header avatar menu. It uses the existing responsive sheet, preserving Profile tabs and scroll on return.
- **Appearance:** Dark Mode (default) or Light Mode. Browser-local, applied across all personas. Reset demo preserves this display choice.
- **Buddy:** `Volunteer to be a buddy`, default off, independent of Wizards. Wizard alignment is **TBD**. Opt-in records willingness only; it does not assign a newcomer, contact anyone or grant a role.
- **Calendar:** `Every event in my Google Calendar`, default off. Represents the mocked future I’m in behavior from D13. Clearly labelled simulated: no Google account, invitation or API call. The full calendar/RSVP flow remains a later build.
- **Inbox notifications:** Replies and mentions; Thanks and rewards; Reactions; Trophy unlocks. All default on. Turning a category off hides its rows and removes them from unread counts without deleting activity, read state, transactions, awards or counters. Turning it back on restores those rows. This is an in-app preference, not email/push/Slack delivery.
- Buddy, calendar and notification settings belong to the active fictional persona in memory. They survive persona switches, reset on refresh or Reset demo, and cannot change another persona’s choices. No external notifications are sent.

## 3. Roles and access

Each identity has one **account type**. `visitor` is unauthenticated, `candidate` is an invited applicant, and `member` is an X-Teamer. Newcomer is a stage of membership. Group `member` and `manager` roles belong to an individual group. A disabled account loses all access.

A member can hold **additive scoped grants**. An active Space Maker identity uses the sandbox boundary even if other grants are attached. People who also use the community sign in under a separate member identity from their sandbox account.

| Capability | Account type or grant required |
| --- | --- |
| Public entrance, Open Roles and candidate email link | Visitor, candidate or member. The candidate door answers the same way for every email and exposes no candidate records (D52). |
| Community Feed, Inbox, Search, People, Calendar and published Spaces | Active member identity with no Space Maker grant. Group membership and item-lock checks still apply. |
| Post, reply, react, thank, vote, take challenges, join open groups and manage own posts | Member, subject to the target's membership, lock and read-only rules. Thanks may transfer held X-Coins. |
| Manage members, content and events in a group | That group's manager or Admin, subject to group rules. Admin has system-wide moderation. |
| Manage roles and create, configure or archive published Spaces | **Admin**. |
| Issue X-Coins | **Admin**. Auditable issuance records identify the issuing Admin, recipient, amount, reason, time and request ID, and link to the recipient's ledger entry. A retry cannot issue twice. Member transfers and Admin-configured rewards use separate ledger reasons. Spaces cannot mint X-Coins. |
| Run community and experience operations in existing Spaces | **Wizard**, for assigned existing Space IDs. Includes events, challenges, pinning, trophies, moderation and member support. Wizards also access Candidate Areas. Space creation, global governance and X-Coin issuance require Admin. |
| Add candidate emails, extend and end candidate access, and oversee or interact in Candidate Areas | **Recruiter** or **Admin**. Recruiter has no live Space governance or issuance grant. |
| Access Candidate Areas | The candidate for their own records and area, plus Wizard, Recruiter and Admin staff. |
| Create and build in a Space sandbox | **Space Maker** in the sandbox identified by the grant. Own sandbox artifacts/submissions and synthetic test inputs only. No live community, identity, balance, Inbox or candidate access. |
| Fulfill Vault orders and reveal fulfillment fields | **Vault team**. The grant adds only order fulfillment and logged access to the fields required for it. Member access comes from the account type. |
| Read own private details, items and ledger | The owning member under the corresponding surface and privacy rules. Candidate onboarding lives in a separate account-owned record. |

Apply the same authorization before each read, write and direct-link open. Invite-only group posts do not appear for unauthorized viewers in Feed, Search, profiles or Inbox. In the static preview, these are in-app and in-memory service checks over fictional fixtures. The production sandbox requires separate data storage and server-side checks before connecting live data. Browser state and route visibility do not serve as a production trust boundary.

### Candidate lifecycle and graduation

1. **No invite codes (D52, December 8).** A Recruiter or Admin adds the candidate's name and email in Recruiting › Candidates. Store the email (trimmed, lowercased), name, role applied for (optional), adding UID, access end date (30 days, D52; the recruiter can extend it) and status (active, hired, ended). NXTU sends a welcome email with a one-time sign-in link right away. Until the real sender and wording are set, it uses the dummy sender `welcome@x-team.example` and the draft on the canvas board Candidate sign-in. Extend or end only active access.
2. Sign-in is an email link to that exact address. Links sign in once and expire after 24 hours. The landing-page door asks for a fresh link and the server answers the same way whether or not the email is on the list, so nobody can check who is a candidate. Rate-limit link requests per email and per client. On first sign-in, bind the candidate UID to the access record atomically. A link for ended or expired access never signs in.
3. On confirmed hire, a trusted operation changes the same UID from `candidate` to `member`. Keep the complete account-owned profile, onboarding answers and step completion under that UID. Populate the member profile and onboarding views from the retained record automatically. Keep candidate-only records and permissions private. A repeated graduation must preserve the transferred data and never ask the X-Teamer to re-enter it.

Batch 2 models these records and permission scopes. Batch 3 supplies the candidate access and graduation workflows.

## 4. Screens

The public entrance is `/`. **Sign in** enters the fictional member preview at `/feed`. **Open Roles** goes to X-Team's job board. **Have a recruiter invite?** opens `/candidate` (prototype today; in the full release the landing page's candidate door emails a sign-in link instead, D52). That route shows a public invite placeholder and a separate authorized staff placeholder. The Space Maker DevBar persona opens `/sandbox`.

The primary routes are `/feed`, `/inbox`, `/spaces`, `/spaces/:id`, `/calendar`, `/people`, `/people/:id`, `/p/:id`, and `/admin`. Search and groups use `/search`, `/groups` and `/groups/:id`. Address changes use browser history under the configured Vite base. The Pages fallback serves the app shell at direct and refreshed nested URLs. Missing or inaccessible destinations show a return action without exposing protected content. A direct thread opens over Feed, and a direct Space returns to the directory. In-app details return to the actual originating surface and restore its scroll and focus wherever the originating control is available. Feed retains its scroll offset across tab changes.

A sheet opens over the current screen and closes back to the same place. Route entries that are still proposals are identified below.

| ID | Screen and route | What it does | Canvas board |
| --- | --- | --- | --- |
| S01 | Public entrance `/` | Sign in, Open Roles and recruiter invite entry. DevBar remains available for QA. | (prototype only) |
| S02 | Feed `/feed` | Composer bar first, then newcomer card or strip, banner (up to 5, swipe), type filters (All, Challenges, Prompts, Thanks, Groups), feed. Filters retain the banner and show a newest-first/count line without changing the filter row position. "New posts" pill. "You're all caught up" after 3 days. | Mobile Home, Feed filter, Feed details, Newcomer |
| S03 | Post card (component) | Header (who, where from, time, edited), body cut at about 6 lines with See more, photo carousel, link preview, type frame and tab, reactions row, Reply with count, ⋯ menu. Type-specific parts in section 6. | Feed types, Post actions |
| S04 | Thread `/p/:postId` (sheet on phone, right panel on desktop) | Replies oldest first, reply box (smiley, photo, @), quote on reply-to-reply, reactions on replies. Thanks threads show who thanked first, then the conversation. | Flows, Thanks replies, Desktop thread |
| S05 | Composer (sheet) | Text box with smiley, photo and @ keys inside; Thank, Challenge, Prompt under it; Prompt selects Poll or simulated Trivia; recent photos strip (camera first); fixed bottom submit bar and adjacent scheduling clock; "Post in" picker (Everyone or one of your groups). The sheet grows with the add-on. | The + boards, Schedule |
| S06 | Emoji picker (sheet) | Existing quick picker plus Add an emoji guidance/upload simulation: Max 128×128px · 256KB, PNG/GIF/WebP. Local size/dimension/type checks; no upload, file retention or custom library persistence. | Post actions, Custom emoji |
| S07 | People list (sheet) | Name, city, local time, you first, search when long. Used for going, reacted (a tab per emoji), took a challenge, joined a thanks. Poll votes are never listed. | People list |
| S08 | Inbox `/inbox` | Needs you (rows with an action), then Today and Earlier. Acting in place moves the row to Today. Mark all read. | Inbox |
| S09 | Hub `/spaces` | Quick links, People / Groups / Achievements / Refer tiles (D56, D62), Spaces selection with See all. | Mobile Home, Desktop Hub |
| S10 | Search `/search` | One box. Before typing: recent and a few ideas. While typing: grouped results (People, Groups, Posts, Spaces, Events) with See all and filter chips. Hub › People is `/people`. | Search, People |
| S11 | Profile `/people/:uid` | Story as an X-Teamer CV (D57): cover, membership chip with the year pin, Message on Slack, Thank, Helps with and Into, optional @ client (D60), tabs Story / Posts (no Groups tab), Highlights (3), By the numbers, Thanked for, years as a member. Admins and Wizards also see a Private box; admins an Items box (D63). Your own: Edit profile, Edit Story, X-Coins and Orders and private details. See `docs/handoff/full-release-build-spec.md` sections 1 to 4. | Profile · Story, yours, your client, private details |
| S12 | Edit profile (sheet) | Photo, Helps with, Into (type anything, existing tags first with counts, Add as new), read-only role, city, House, pointer to private details. | Profile: Edit |
| S13 | Your menu (sheet from your photo) | My profile, Orders and private details, Scheduled posts, Settings, Sign out. | Your menu |
| S14 | Your items (panel from the items key) | Every item you hold, See ledger, Go to the Vault. NXTU letters tuck behind the X while open. | Top bar |
| S15 | Your items `/items` (replaces the Ledger, D66) | Items tab grouped by type (coins and tokens, from the Vault, collectibles) with search; Ledger tab `/items/ledger` with every move, an item picker and In and out. Season items disappear at season end. Build spec section 7. | Your items |
| S16 | Orders and private details (proposed URL `/orders`) | Private details card (masked), Edit, your orders with status. | Shipping |
| S17 | Scheduled posts (proposed URL `/scheduled`) | Waiting posts with Edit, Post now, Cancel. | Your menu |
| S18 | Settings (proposed URL `/settings`) (sheet in this prototype) | Own Profile and avatar-menu entry points; Dark/Light Appearance, simulated Google Calendar switch, four Inbox notification categories. Details in section 2. | December 3 update |
| S19 | Calendar `/calendar` (full page from the calendar key; D26, D67) | Month grid on desktop (chips per day, +N more, selected day and Coming up on the right) and phone (month grid with dots, then the day's events); "Every event in my Google Calendar" switch, I'm in, Add to my calendar, event sheet (your time and UTC, about, link shown 10 minutes before, who's going, its Space). Admin: + Add event in place. | Calendar (Home + Hub phone, Full release desktop) |
| S20 | Groups `/groups` | Yours first, then the rest, then Closed. Find a group, + Start one. | Groups |
| S21 | Group `/groups/:groupId` | About, tags, goal, faces, Joined ▾ (Mute, Leave), Post in box, tabs Posts / Events / Members. Invite-only and not a member: about only, "Message [manager] on Slack". Closed: read only. Managers: ⋯ with Edit, Invite people, Managers, We reached the goal (or Close it). | Groups, Groups life |
| S22 | New group (sheet) | Name, picture, about, tags (up to 3), Who can join (Anyone, Invite only), How long (Forever, Until a date, Until a goal), the goal. | Groups life, Into |
| S23 | Achievements `/achievements` and on profiles (D56) | Pins in their packaging (anniversary Series 01 by year as a member, Outposts Bronze 3 / Silver 8 / Gold 12, X-Summit), Was there and results, Values with milestones. Pin detail, anniversary day moment (waits for a tap). Admin: + New achievement, Give it. Build spec section 5. | Achievements |
| S24 | Spaces `/spaces` | Open Spaces. Admin: + Add a space (Hub picture, name, link, opens with, until, permissions). | Spaces: add |
| S25 | Space `/spaces/:spaceId` | Bars on: top bar, Space bar (‹, name, Bars off), bottom bar. Bars off: full screen with the small X. Toast when bars come back. | Spaces |
| S26 | Banner editor (sheet from ⋮ on the banner) | Edit, Add (up to 5), Change order, Take it down. Image, title, one line, button text and colour, goes to (Space, post or link), dates, last edited by. | Admin banner |
| S27 | Admin reward and lock (sheets from ⋯) | Reward: searchable configured Item, amount each, Once / Daily / Weekly / Monthly / Always / Max amount per person, distinct-recipient limit, and optional community milestone. Lock: item and how many. | Admin reward |
| S28 | Admin pages `/admin/...` | Reports, People and roles (roles, Switch House, access, private details, items), Clients, Items and economy (types, top bar, ends with season), Spaces, Onboarding. Build spec sections 12 and 14. | Admin |
| S29 | Take the challenge (sheet) | The prompt, Your submission / Submissions, permission-filtered entries with Comment on submission, live checks and fixed bottom Send bar, item moment after a reward. Comment opens the shared Thread with the chosen entry quoted. Secure right-answer challenges remain deferred. | Flows, After |
| S30 | Say thanks too (sheet) | The original line for context, your line, optional coins. | Flows |
| S31 | Refer someone `/refer` (D59, D62) | Open roles from jobs.x-team.com, bonus line set by recruiting, form with required consent, Your referrals by stage. Phone: Refer tile in Hub; desktop: sidebar after Achievements. | Referrals |
| S32 | Recruiting › Candidates and Referrals `/recruiting/...` (D52, D59, D64) | Recruiters and admins: add a candidate by email (30 days, extend, resend, mark as hired, end access), set stage and next step; referrals with stage and Add as candidate. | Recruiting |
| S33 | Candidate pages `/candidate` (D64) | Outside candidates only (email a recruiter added): Your application, Get ready, X-Team from the inside. No feed, People or profiles. | Candidate pages |
| S34 | Onboarding `/welcome` (D53, D58, D61, D65) | Six steps with a card meter, House questions, reward moments that wait for a tap, XTU and hired-candidate cases, Wizard side, call booking, admin editor. Build spec section 14. | Onboarding page |

Desktop: one sidebar on every screen (D62): Feed, Spaces, then Community with People, Groups, Achievements, Refer someone; My profile and Settings in the header avatar menu, the desktop header layout from section 2, thread in a right panel, "Up next" column on Feed.

## 5. Data conventions

Kept from version 0.1, because they hold for any design:

| Rule | Meaning |
| --- | --- |
| IDs | Opaque, 1 to 80 characters (letters, digits, `_`, `-`). Never an email. Demo user IDs start with `demo-`. |
| `schemaVersion` | Integer `1` on every stored document. |
| `createdAt`, `updatedAt` | Set by the server in UTC, never by the browser. |
| Text | Plain text, trimmed, length counted in characters. Never rendered as HTML. Mentions are stored as `@{uid}` tokens and shown as names. |
| Revisions | Edits send the revision they expect. A mismatch fails instead of overwriting. |
| Time zones | IANA names (`America/Sao_Paulo`). Times stored in UTC, shown in the viewer's zone. |
| Request keys | Every write carries a `requestId`. Repeating the same request returns the first result; this is what stops a coin send from happening twice. |
| Unknown fields | Rejected. |

## 6. Stored data

Every document also has `schemaVersion`, `createdAt`, `updatedAt`. Limits are proposals.

### People

| Path | Fields | Who writes / reads |
| --- | --- | --- |
| `accounts/{uid}` | `accountType`, `grants` (scoped array), `status` active or disabled, `newcomerUntil` (timestamp or null) | Seed and admin functions. Owner and admins read. |
| `candidateAccess/{accessId}` | Candidate email (lowercased), name, role applied for, adding UID, access end date, active/hired/ended state, bound candidate UID after first sign-in, welcome email sent time | Trusted recruiting operations only. Recruiters and Admins read. |
| `onboarding/{uid}` | Candidate and member profile fields, answers and completed steps under the same UID | Candidate or member owner and authorized staff, with candidate-only access preserved after graduation. |
| `coinIssuanceAudit/{id}` | Actor UID, recipient UID, amount, reason, request ID, timestamp and linked ledger transaction | Trusted Admin issuance operation. Authorized audit readers only. |
| `profiles/{uid}` | `displayName` 1 to 80, `roleTitle`, `city`, `timeZone`, `house` (label or null; the person picks it in onboarding, then only an Admin can switch it, usually between seasons, with a reason when mid-season, D53), `xteamerSince` (month), `avatarAssetId` or null (initials shown), `helpsWith` up to 5 tag IDs, `into` up to 5 tag IDs, `favoriteEmoji` up to 16 | Owner edits photo and tags through a function; the rest comes from "X-Team's records" (seed). All members read. |
| `privateDetails/{uid}` | `addressLines`, `city`, `region`, `postalCode`, `country`, `phone`, `taxId`, `taxIdLabel` (CPF, NIF, RFC…) | Owner types them in; never prefilled from X-Team's records (D10). Owner and Vault team read. Shown masked; Show is logged. All values invented. |
| `counters/{uid}` | `thanksGiven`, `thanksReceived`, `challengesTaken`, `eventsAttended`, `posts`, `replies` | Functions only. All members read. Only ever go up. |
| `tags/{tagId}` | `label`, `key` (lowercased, trimmed, accents removed; unique), `peopleCount`, `groupCount` | Functions create on "Add as new". All read. |
| `newcomer/{uid}` | `steps` (array of `key`, `label`, `doneAt`), `buddyUid`, `endsAt` | Seed; owner ticks steps through a function. |
| `users/{uid}/hidden/{postId}` | (empty) | Owner only. |
| `users/{uid}/settings/main` | `buddyVolunteer` (default false; Wizard alignment TBD), `allEventsToGoogle`, `repliesAndMentions`, `thanksAndRewards`, `reactions`, `trophies` (bools). Memory-only in this prototype. Appearance is a browser-local `dark` / `light` preference. | Owner only. |

### Posts

`posts/{postId}`:

| Field | Rule |
| --- | --- |
| `type` | `plain`, `thanks`, `challenge`, `poll`, `auto` |
| `authorUid` | The poster, or `nxtu` for automatic posts |
| `groupId` | null for Everyone, or a group ID |
| `body` | 0 to 4,000 characters (required unless photos are attached) |
| `photos` | up to 10 asset IDs, in order |
| `linkPreview` | null or `{url, title, site}` from a fixed demo list (no live fetching) |
| `status` | `scheduled`, `visible`, `removed` |
| `scheduledFor`, `publishedAt` | UTC; `scheduledFor` only while scheduled |
| `editedAt` | null or UTC; shows "edited" |
| `replyCount`, `reactionCounts` | Functions only. `reactionCounts` maps emoji key to count. |
| `thanks` | Thanks only: `toUid`, `coins` (0 or more), `joinCount`, `totalCoins` |
| `challenge` | Challenge only: `template` text, `photoRequired`, `minWords`, `maxWords` (or null), `answerKind` none / exact / number, `answer` (hidden from members), `replies` public or private, `endsAt` or null, `takenCount` |
| `poll` | Prompt data: `promptType` poll / trivia, `options` 2 to 4 labels, `endsAt`, `voteCounts`, optional `correctIndex` for explicitly simulated trivia only |
| `reward` | Admin only, challenge only: `itemTypeId`, `amountEach`, distinct-recipient `maxPeople` or null, `paidCount`, `frequency` (once / daily / weekly / monthly / always / max_amount), `maxAmount` in item units per person or null |
| `milestone` | Admin-only challenge goal: `target` distinct participants, `action` reward / item, `itemTypeId`. Session state records one-time unlocks. |
| `eventId` | Optional event announcement reference; View event details opens the existing event sheet. |
| `lock` | Admin only: `itemTypeId`, `amount` |
| `banner` | true while it's the target of a banner |
| `auto` | Automatic only: `kind` new_member, challenge_closed, birthday, group_goal; `refId` |

Sub-collections of a post:

| Path | Fields | Notes |
| --- | --- | --- |
| `replies/{replyId}` | `authorUid`, `body`, `photos`, `quotedReplyId` or null, `reactionCounts`, `status`, `byThanked` (true when the person thanked replies on their own thanks) | One level only. |
| `reactions/{uid}` | `emoji` (array of keys) | Counts updated by a function. Same shape under each reply. |
| `thanksJoins/{uid}` | `line` 1 to 280, `coins` | Say thanks too. |
| `entries/{uid}` | `replyId`, `correct` (true, false or null), `rewarded` (bool) | Take the challenge. One per person. |
| `votes/{uid}` | `option` index | Only the voter reads their own vote. Counts are on the post. |

### Groups and events

| Path | Fields |
| --- | --- |
| `groups/{groupId}` | `name`, `about`, `pictureAssetId`, `tags` up to 3, `access` open or invite_only, `lifetime` forever / until_date / until_goal, `endsAt`, `goal`, `status` open or closed, `closedAt`, `closedHow` date / goal / manual, `memberCount` |
| `groups/{groupId}/members/{uid}` | `role` member or manager, `muted` |
| `groups/{groupId}/invites/{uid}` | `invitedByUid` |
| `events/{eventId}` | `title`, `about`, `startsAt`, `endsAt`, `creatorTimeZone`, `link` (shown 10 minutes before), `imageAssetId`, `kind` official or group, `groupId`, `spaceId`, `goingCount` |
| `events/{eventId}/rsvps/{uid}` | `addedToCalendar` (bool, simulated) |

### Items, coins, trophies, orders

| Path | Fields |
| --- | --- |
| `itemTypes/{itemTypeId}` | `name`, `iconAssetId`, `showInTopBar`, `active`. X-Coins is `xcoin`. The memory prototype stores `icon` as `preset:`, `emoji:`, `badge:` or fictional `image:` URL metadata; active items are the configurable registry. |
| `balances/{uid}` | Map of item type to amount. Functions only. Never below zero. |
| `ledger/{entryId}` | `uid`, `itemTypeId`, `delta`, `balanceAfter`, `why` (thanks_sent, thanks_received, reward, space_spend, space_give, trophy, admin_correction), `refType`, `refId`, `otherUid` or `nxtu` |
| `trophies/{trophyId}` | `name`, `artAssetId`, `value` grateful_mind / servant_heart / kmf / was_there, `kind` automatic or given, `metric` (thanks_given, thanks_received, challenges_taken, events_attended, posts, replies) and `threshold` for automatic, `holdersCount` |
| `trophyAwards/{trophyId}_{uid}` | `awardedAt`, `givenByUid` or null, `eventId` or null |
| `orders/{orderId}` | `uid`, `spaceId`, `itemLabel`, `price` (item type and amount), `status` placed / shipped / delivered |

### Everything else

| Path | Fields |
| --- | --- |
| `appSettings/main` | `quickLinks` (label, kind external or space, target), `feedPageSize` 20, `caughtUpDays` 3, `newcomerDays` 30 |
| `banners/{bannerId}` | `order` 1 to 5, `imageAssetId`, `title`, `line`, `buttonText`, `buttonColor` white / black / purple, `target` (space, post or link), `startsAt`, `endsAt`, `mobileFocal` optional finite x/y percentages 0–100, `dotTone` light or dark, `lastEditedByUid`, `lastEditedAt` |
| `customEmoji/{name}` | `assetId`, `addedByUid`. Names unique, `:like_this:`. |
| `spaces/{spaceId}` | `name`, `hubImageAssetId`, `route` (mock Space inside the prototype), `opensWith` bars_on or bars_off, `endsAt`, `status`, `permissions` (whoIsLooking, items, postInHome), `inQuickLinks`, `givePerPersonMax` |
| `inbox/{uid}/items/{itemId}` | `kind` (mention, reply, thanks, coins, reactions, group_post, closed, order, trophy, reward_added, event), `needsAction`, `refs`, `readAt`, `doneAt` |
| `reports/{reportId}` | `reporterUid`, `postId`, `replyId`, `reason`, `note`, `status` open / dismissed / removed, `resolvedByUid` |
| `auditEvents/{eventId}` | Admin and money actions: who, what, target, reason, time. Never stores post text. |
| `operationReceipts/{id}` | Request keys already handled, so a retry returns the first result. |

## 7. Rules

### Feed

- Order: `publishedAt` newest first, 20 per page. Filters keep the same order.
- Feed shows: visible posts to Everyone, plus posts from groups you belong to (not muted), minus posts you hid.
- Scheduled posts become visible at `scheduledFor`. In the prototype a function releases due posts when any screen loads, and a demo control can "move time forward".
- "New posts" pill counts newer posts since the feed loaded; tapping it scrolls to the top.

### Posts and replies

- Edit keeps the post's place and sets `editedAt`. Delete sets `removed`; Inbox rows that pointed to it say "This post was removed".
- Replies are oldest first, one level. Replying to a reply quotes it.
- Hide only affects your own feed. Reports never hide anything automatically.

### Reactions

- The three fixed reactions are always shown, even at zero. Other emoji appear once someone uses them.
- A person can use several different emoji on one post, each once. Tapping again removes it.
- Long-press adds an emoji to your favourites.

### Thanks

- Search recipients by name; select one fictional person, excluding yourself. The selected person can be changed. Sending or joining Thanks starts a full-screen fives/confetti moment, including zero-coin Thanks, with a reduced-motion fallback and dismissal.
- One recipient. Coins are optional, from 0 up to your balance (shortcuts 10, 20, 50).
- Sending moves coins in one step: ledger line for the giver, ledger line for the receiver, counters up, Inbox row for the receiver.
- Say thanks too adds a join to the same card, with the same coin rules. The recipient can't join their own thanks; they see Reply.
- The recipient's replies are marked Thanked and the latest one shows on the card.

### Challenges

- Send is blocked until the photo, word count and other rules are met.
- With a right answer, the check happens on the server and the person sees right or wrong at once. The answer is never sent to members' browsers.
- Private replies are seen by the author and admins only.
- Rewards select a stable ID through a searchable dropdown backed by the live configurable Item registry. Lock and milestone Item controls use the same component; free text never creates an unknown Item.
- **Frequency is per person:** Once allows one submission/payout; Daily, Weekly and Monthly allow one qualifying submission/payout in each UTC calendar period (weeks start Monday); Always pays each qualifying submission. Max amount allows repeated submissions and caps lifetime item units per person for this challenge, with a partial final payout up to the exact remaining cap. Once remains the default for existing challenges. The separate stop-after-people limit counts distinct paid recipients, and does not block an already-paid recurring recipient’s later eligible payout. Every payout has its own ledger line; retries cannot pay twice or change actor/intent. The UI uses the fixed demo clock; period boundaries are exercised through service tests, without a new time-advance control.
- **Community milestones:** the Admin composer can set a distinct-participant target and either unlock the configured reward or make a selected configured Item visible in the shared top bar/dock. Progress is live on the challenge card. Repeated submissions by one person never advance the participant total. A reward milestone withholds payouts until the goal, pays earlier qualifying participants once in first-submission order subject to the same caps, then uses the chosen frequency for later submissions. Item visibility unlocks once, grants no balance and spends nothing. NXTU pays rewards (`otherUid` = `nxtu`).
- **Social proof:** up to three overlapping fictional initials avatars, sorted by shared-group/direct-thanks closeness in the demo, plus the remaining participant count. No external contacts or real profiles. Seed totals may include fictional off-demo participants; no extra identities are fabricated to fill missing avatars. Clicking the avatars or Take the challenge opens submission browsing and submission entry. Already-submitted people can still browse and comment. Private entries and comments quoting them retain the entry’s access rules.
- When a challenge ends, an automatic "Challenge closed" post goes out and people who took part get an Inbox row.

### Polls

- Poll and Trivia share one extensible Prompt selector. One vote each, changeable until `endsAt`; poll results show after voting as anonymous percentages. Simulated Trivia additionally shows correct/not-quite feedback and the configured answer after voting. Its answer is browser-visible demo data, has no reward and makes no secure assessment claim. Secure right-answer Challenges remain deferred.

### Locked posts

- A locked post shows what it needs and how many you hold ("Needs 3 candy canes to open. You have 2.").
- **Holding enough opens it. Nothing is spent or deducted** (confirmed D11). No ledger line is written.
- It stays open for that person while they hold enough; if their balance drops below the amount, it locks again for them.
- Admins set the lock from ⋯ (item and amount) and can remove it.

### Groups

- Open groups: anyone joins. Invite-only: only invited people join; non-members see name, about, tags, member count and who runs it.
- Until a date: the group closes itself at `endsAt`. Until a goal: a manager taps We reached the goal. Forever: a manager can still close it.
- Closing makes it read only (no posts, replies, reactions or joins) and, for a goal, sends an automatic "reached its goal" post to Feed.
- Muted groups stay joined but their posts leave your Feed and Inbox.

### Events

- Calendar combines accessible events and the active persona’s scheduled drafts in chronological order, with local time and UTC, shared day filters and day dots. Drafts are labelled Scheduled post · Only you, link to the existing Scheduled posts manager, and disappear on publish/cancel. Other personas never see them.
- Event creation includes an optional Also post this to a feed switch and Feed / specific Group selector. Official events may announce on Feed or a joined open group. Group event announcements remain in their own group to preserve the existing event visibility rule. Validate both event and destination before either change; announcement posts reuse normal feed/group access, reactions, replies and an event-details link. This is an internal in-memory post, with no Slack/email/external send.

- I'm in records the RSVP in NXTU and adds an Inbox reminder. Add to my calendar is separate and simulated. The Google Calendar switch, when on, marks every future I'm in as added (simulated).
- Times show in your zone and in UTC. The link appears 10 minutes before the start.

### Trophies

- Automatic trophies are awarded by a function whenever a counter passes a threshold, including at creation for people who already qualify.
- Given trophies: an admin starts from an event's I'm in list, unticks people, adds others by name, and gives it. Each award creates an Inbox row and a Story line.

### Coins and items

- Only functions change balances. Every change writes a ledger line in the same step. A move that would go below zero fails.
- Spaces can give items other than X-Coins only up to `givePerPersonMax` per person (set by the admin when adding the Space).

### Spaces API (mock)

The mock Spaces run inside the prototype and use this TypeScript interface. A real version would go through an engineer's review per Space.

| Call | Needs permission | Returns |
| --- | --- | --- |
| `whoIsLooking()` | whoIsLooking | `uid`, `displayName`, `avatarUrl`, `house` |
| `getBalance(itemTypeId)` | items | amount |
| `requestSpend(itemTypeId, amount, reason)` | items | NXTU shows its own confirm sheet ("Spend 600 X-Coins at The Vault?"). On yes: `ok`, `balanceAfter`, `ledgerEntryId`. On no: `ok: false`. |
| `give(itemTypeId, amount, reason)` | items | `ok`, `balanceAfter`. Rejects X-Coin issuance and amounts past `givePerPersonMax`. |
| `postInHome(text)` | postInHome | Not built in the prototype ("later"). |

The confirm sheet for spending is a proposal from this spec, not from the canvas: a Space should never take coins without NXTU asking the person first.

### Newcomer

- While `newcomerUntil` is in the future and steps remain: day one shows the full card above the banner; later visits show the one-line strip. Done steps or 30 days remove it.

## 8. Write operations (Functions)

Every operation checks the current account type and scoped grants, takes a `requestId`, and either fully succeeds or changes nothing.

| Area | Operations |
| --- | --- |
| Posts | createPost (with optional schedule, group, thanks, challenge or poll), editPost, deletePost, releaseDuePosts, hidePost |
| Reactions and replies | toggleReaction, createReply, editReply, deleteReply |
| Thanks | sendThanks (inside createPost), joinThanks |
| Challenges and polls | takeChallenge, vote |
| Admin on posts | addReward, lockPost, putInBanner, removeContent, resolveReport |
| Reports | reportContent |
| Banners | saveBanner, reorderBanners, takeDownBanner |
| Events | rsvp, cancelRsvp, addToCalendar (simulated), addEvent |
| Groups | createGroup, editGroup, joinGroup, leaveGroup, muteGroup, inviteToGroup, setManager, closeGroup |
| Trophies | createTrophy, giveTrophy (plus the automatic award trigger) |
| Profile | saveProfileTags, savePhoto, savePrivateDetails, revealPrivateDetail (Vault team, logged) |
| Spaces | addSpace, closeSpace, spacesApi.spend, spacesApi.give |
| Emoji | addCustomEmoji, removeCustomEmoji |
| Inbox and newcomer | markInboxDone, markAllRead, tickNewcomerStep |
| Demo | resetDemo (refuses any project other than `demo-nxtu`), advanceDemoClock |

Responses: `{ ok: true, data }` or `{ ok: false, error: { code, message, retryable } }`. Error codes: unauthenticated, forbidden, account_disabled, not_found, validation_failed, revision_conflict, insufficient_balance, limit_reached, closed, request_key_reused.

## 9. Demo data

New fixtures, all invented. They reuse the canvas names, as confirmed (D09). Zero real user data. Version 0.17 uses entirely synthetic photo avatars for the preview personas, with initials for other fictional people. No real-person photography.

| Persona | Account type and grant | Used to show |
| --- | --- | --- |
| Lucía Martín | member | The main viewer: posts, thanks, groups, Vault order |
| Nadia Khan | member | Receiving thanks and replying on the card |
| Rafa Alves | member + wizard | Thanking, joining thanks and Candidate Area access |
| Teo Benítez | member | Challenges and replies |
| Kwame Owusu | member, group manager | Group posts, group events |
| Priya Rao | member | Road to X-MAS style challenge author |
| Ana Silva | member + admin | Banner, events, rewards, trophies, Spaces |
| Eugenia Sosa | member, newcomer | Welcome card and strip, New at X-Team post |
| Diego Ibarra | member + recruiter | Birthday automatic post and Candidate Area access |
| Vault Demo | member + vault_team | Seeing masked fulfillment details |
| Space Maker | member + space_maker | Isolated Space submissions |
| Public Visitor | visitor | Public entrance and invite placeholder |

Seed at least: 2 banners, 12 posts covering every type, replies and reactions, 1 thanks with joins, 1 reward challenge, 1 poll, 1 locked post, 4 groups (open, invite only, until a date, until a goal), 5 events, the 13 trophies in section 11, the item types and Quick links in section 11, starting balances, 2 custom emoji drawn for the demo, and 2 mock Spaces:

- **The Vault** (opens with bars on): a store using whoIsLooking and requestSpend, with orders and the first-time shipping ask. Items in section 11.
- **XForest** (opens with bars off): plant real trees with X-Coins, using whoIsLooking and requestSpend, with a forest count and a House tally.

Both carry a "Demo Space" label (confirmed D03). Their look is invented for the demo, not copied from the real Spaces.

## 10. Planned checks

None of these have been run. There's no application yet.

- Every journey in PRD section 5, at 390 × 844 and 1440 × 900.
- Coins: give, join, reward, spend, give from a Space, insufficient balance, double-tap and retry.
- Access: admin-only actions, invite-only groups, private challenge replies, private details, disabled account mid-session, direct links.
- Return: thread, profile, Space and filter all come back to the same place.
- Keyboard-only completion and visible focus.
- Reset leaves the starting data exactly as seeded.

## 11. Demo content

Draft copy for the prototype, written December 3 from the canvas. Everything here is demo content: names are the invented canvas personas, numbers and prices are made up, and nothing claims to match the real Vault, XForest or X-Team records. Curly braces like `{Name}` are filled in by the app.

### 11.1 Newcomer's first steps

Each step ticks itself when the newcomer does the thing. Nobody ticks by hand.

| # | Step label | Small line under it | Ticks when |
| --- | --- | --- | --- |
| 1 | Make your card | Add a photo and what you can help with. | They save their profile with a photo and at least one Helps with tag. |
| 2 | Meet your House | See who else is in {House}. | They tap their House on their profile (it opens search for that House). |
| 3 | Say hi in the feed | Post anything, or reply to someone. | Their first post or reply on Feed. |
| 4 | Join the New at X-Team call | Say I'm in to the next one. | They tap I'm in on the next "New in {Month}" event. |
| 5 | Thank someone | Anyone who helped you this week. | They send their first thanks (coins optional). |

Card copy:

- Label: `ONLY YOU SEE THIS · DAY 1`
- Title: `WELCOME, {FIRST NAME}.`
- Progress: `{done} of 5`
- Buddy row: `{Buddy first name} is your buddy` / `Ask them anything, any time.` / button `Slack` (simulated)
- Strip after day one: `Your first steps · {done} of 5`
- When all five are done, once: `All 5 done. Welcome to X-Team.` The card is gone on the next visit.

The buddy is set by admins (seeded in the prototype: Rafa is Eugenia's buddy). The card also disappears after 30 days.

### 11.2 Items and starting balances

| Item | ID | In the top bar | What it's for |
| --- | --- | --- | --- |
| X-Coins | `xcoin` | Yes by default; Admin can toggle | Earned from rewards, thanks and Spaces. Spent in the Vault and XForest. |
| Candy canes | `candy_cane` | Yes in the demo (December) | Open locked posts. Holding enough is what counts; they're never spent on a lock. |
| Arena tokens | `arena_token` | No | Shows that some items exist without being in the top bar. |

Starting balances: Lucía 1,550 X-Coins, 2 candy canes, 4 Arena tokens (as on the canvas). Every other persona: 500 X-Coins, 3 candy canes, 0 Arena tokens. Rafa starts with 1,000 X-Coins so the thanks journey has room.

### 11.3 The Vault (demo store)

Demo prices in X-Coins. Not the real Vault's items or prices.

| Item | Price | Ships? | Note |
| --- | --- | --- | --- |
| XLBL hoodie | 1,200 | Yes | Lucía already has one on the way (order placed Nov 28, status Shipped). |
| X-Team tee | 600 | Yes | The one J09 buys. |
| Cap | 500 | Yes | |
| Mug | 400 | Yes | |
| Socks | 300 | Yes | |
| Sticker pack | 150 | Yes | |
| Phone wallpaper pack | 50 | No (digital) | Shows a purchase that never asks for shipping. |

Store copy:

- Top: `THE VAULT` / `Spend your X-Coins on X-Team gear. Shipped to you.` / button `Your orders`
- Balance line: `You have {n} X-Coins` / `See ledger`
- NXTU's confirm sheet (from requestSpend): `Spend {price} X-Coins at the Vault?` / `You'll have {after} left.` / `Get it` / `Not now`
- First physical order: `Where should we ship it?` / `We need your address, a phone and a tax ID for customs, once. Only you and the Vault team see them.` / `Add shipping details`
- Not enough coins: `You need {missing} more X-Coins.`

### 11.4 XForest (demo full-screen Space)

- Opens with bars off.
- Top: `XFOREST` / `Real trees, planted for real` (the demo plants nothing; a small `Demo Space` label says so)
- Counters: `{n} trees planted`, `{n} planted by you`, `{House} leads`
- Button: `Plant a tree · 200 X-Coins` (goes through NXTU's confirm sheet: `Spend 200 X-Coins at XForest?`)
- After planting: `Your tree is in. Tree #{n}.`
- House tally: trees per House, highest first. This is a Space's own game, not a ranking of people or thanks.

### 11.5 Trophies (13)

| Value | Trophy | Kind | Counts |
| --- | --- | --- | --- |
| Servant heart | 10 thanks received | Automatic | thanks received ≥ 10 |
| Servant heart | 25 thanks received | Automatic | ≥ 25 |
| Servant heart | 50 thanks received | Automatic | ≥ 50 |
| Servant heart | 100 thanks received | Automatic | ≥ 100 |
| Grateful mind | First thanks given | Automatic | thanks given ≥ 1 |
| Grateful mind | 10 thanks given | Automatic | ≥ 10 |
| Grateful mind | 50 thanks given | Automatic | ≥ 50 |
| Grateful mind | 100 thanks given | Automatic | ≥ 100 |
| KMF | First challenge | Automatic | challenges taken ≥ 1 |
| KMF | 10 challenges taken | Automatic | ≥ 10 |
| KMF | 25 challenges taken | Automatic | ≥ 25 |
| KMF | 5 events attended | Automatic | events attended ≥ 5 |
| Was there | Lisbon Outpost 2026 | Given | Given by Ana to people who said I'm in to the Outpost event (example name) |

Seed so the canvas stays true: Lucía holds 3 (10 thanks received, First thanks given, First challenge) with 23 of 25 thanks received and 9 of 10 challenges. Nadia holds 5 (10 and 25 thanks received, First thanks given, First challenge, 10 challenges taken) with 48 of 50 thanks received and 31 of 50 thanks given. Art is placeholder: a circle in bronze, silver or gold with the value's icon.

Inbox copy: `You unlocked {Trophy}` (automatic) or `{Admin first name} gave you {Trophy}` (given). Story line: `Unlocked {Trophy}` or `Was there: {Trophy}`.

### 11.6 Quick links and Hub Spaces

Quick links (admins pick; this is the demo set):

| Label | Kind | In the prototype |
| --- | --- | --- |
| Deel | External ↗ | Shows "Opens Deel (simulated)" |
| Slack | External ↗ | Simulated |
| Outposts | External ↗ | Simulated |
| The Vault | Space, opens inside NXTU | Works |
| Discord | External ↗ | Simulated |
| Help center | External ↗ | Simulated |

The canvas shows X-Academy in Quick links. In the prototype the Vault takes that spot, because X-Academy isn't one of the two demo Spaces.

Hub Spaces, in order: The Vault, XForest (both work), then X-Academy, Secret Santa 2026, Arena S13 and XHQ Live as cards that open `{Name} is a real X-Team Space. It isn't part of this prototype.`

### 11.7 Automatic posts

All are signed by NXTU with a small label above the text and get the same reactions and replies as any post.

| Kind | Label | Text | Button | Count line |
| --- | --- | --- | --- | --- |
| New member | `NEW AT X-TEAM` | `{Name} joined X-Team` / `{Role} · {City}` | `Say hi` (adds 👋 and opens a reply box with `Welcome, {first name}!`, editable) | `{n} said hi` |
| Challenge closed | `CHALLENGE CLOSED` | `{Challenge title} is done: {n} people took it` / faces of the first five / optional line from the author, e.g. `Door 2 opens tomorrow` | `See the replies` | (none) |
| Birthday | `BIRTHDAY` | `{Name} turns another year awesome today 🎂` / `{City}` | `Wish {first name} well` | `{n} wishes` |
| Group goal | `GOAL REACHED` | `{Group name} reached its goal` / `{Goal}` / member faces | `See the group` | (none) |

No ages, no "years at X-Team" unless the person chose to show it.

Slack teasers (simulated in the prototype; one-way, each with one button back to NXTU):

- New member: `👋 {Name} just joined X-Team as {Role}, from {City}.` / `{n} people already waved on NXTU.` / `Say hi on NXTU`
- Challenge closed: `{Challenge title} is done. {n} people took it.` / `{Name}'s reply got the most love.` / `See it on NXTU`
- Birthday: `🎂 It's {Name}'s birthday.` / `Wish {first name} well on NXTU`
- Group goal: `🏁 {Group name} reached its goal: {Goal}.` / `Cheer them on NXTU`

### 11.8 Inbox rows

| Kind | Text | Action |
| --- | --- | --- |
| Mention | `{Name} mentioned you: “{first line}”` | Reply box in place (Needs you) |
| Reply | `{Name} replied to your post “{first line}”` | Reply box in place (Needs you) |
| Thanks | `{Name} thanked you: “{line}”` + `+{n} X-Coins` if any | Reply |
| Reactions | `{Name}, {Name} and {n} others reacted to your post` | Opens the post |
| Group post | `{Name} in {Group}: {first line}` | Opens the post; I'm in / Can't for group calls (Needs you) |
| Reward added | `{Admin first name} added a reward to your challenge: {n} {item} each` | Opens the post |
| Challenge closed | `{Challenge title} closed. {n} people took it.` | See the replies |
| Poll closed | `Your poll ended. {Option} won.` (for voters: `A poll you voted in ended.`) | See results |
| Event | `{Event} starts in 1 hour. You're in.` | Open the event |
| Order | `Your {item} shipped. Tracking is in your order.` | See order |
| Trophy | see 11.5 | Opens Trophies |
| Removed | `This post was removed` | (none) |

## Audit Block 2 presentation contract (D28)

- Prompts filters the existing `poll` post type, including Trivia. The legacy `Polls` service alias remains compatible; it is not displayed. Count reflects visible accessible posts after hiding and group permissions. All reserves the sub-label row with no visible label so filters do not jump. The same banner instance remains mounted through filter changes.
- Desktop (app width ≥1024px) composer is centered, 640px wide, with a dim backdrop. Inline composer retains flow space but is concealed while open. Existing focus trap/return, mobile animation, fixed submit bar and manual creation/scheduling tools remain.
- Group monogram/name/time precede the author row. Header opens the existing group page. Name/action share a baseline and metadata uses consistent Inter metrics. Challenge tag matches the frame in Dark Mode with dark text/icon; light theme retains black/white.
- Thanks uses warm gold border/tint, fives tag, sender → recipient and actual coin amount, message, gold-accented join/latest-recipient-reply quotes, reaction row and existing join/thread actions. Joining updates quote/summary/total coins; recipient gets Reply; author/joiners show their joined state. Existing permissions and coin deductions remain service-controlled.
- Automatic welcome/Birthday cards use the original X + uppercase label, real fictional subject/avatar/headline/detail, reactions then black action and live count. Say hi adds one wave and opens the prefilled thread; Birthday adds one cake and opens its thread. Repeated action does not inflate counts. Closed-challenge/group-goal actions and the separate private newcomer checklist are retained.
- More menu uses link, X, flag and appropriate administrative icons, report/admin dividers, opaque rounded panel and dim outside backdrop. Existing permissions/deferred actions, arrow/Tab navigation, Escape/outside dismissal and opener focus return remain.

## Audit Block 3 presentation and local-media contract (D29)

- All shared Sheet/header close keys and Thread use white/black idle and black/white pressed states across themes. Opener focus, Escape/backdrop dismissal and independent scroll bodies remain. Composer, Challenge and Thanks have transform/backdrop opening/closing motion; Thread slides up on phone and retains its desktop side-panel placement. Reduced motion suppresses animation and close delay.
- Composer default destination label Feed still stores null groupId. Every type has its icon; Challenge uses the requested pink diamond frame/yellow four-point star SVG. Enabled/disabled Post retains identical 90×44px geometry/padding. Emoji replaces the recent-photo region inline; it preserves text/cursor/selected photos. Mention popovers are bounded portals with rounded search, name and existing synthetic avatar/monogram, filtering out the viewer and inserting existing mention tokens through the service.
- Camera tile opens an `image/*` capture input with environment preference. Desktop may show a file chooser. Local JPEG/PNG/WebP/GIF up to 5MB are decoded before preview; existing ten-photo cap still applies. Optional PostInput/Post photoUrls preserves ordered local images with the post. The createPost boundary validates count, known demo paths or bounded raster data URLs; rejects remote, active and oversized content. Demo gallery remains. No upload/account/library integration; refresh/Reset clears session posts. Hardware behavior depends on the device/browser and was not physically tested.
- Challenge checks: zero words/missing photo gray; nonzero incomplete/over-limit words amber; completed words/photo green; visibility neutral. Actual limits and eligibility remain service-owned. Shared Emoji/Photos/@ editor supports mentions. Replace segmented activity tabs with View submissions disclosure, expanded when the viewer cannot submit again; preserve permission-filtered entries, comments, period rules, reward moments and fixed submit.
- Thanks: original author/avatar/message in a gold block; existing line/coins join service and shortcuts/Exact controls retained. Primary Say thanks too and smaller secondary Reply/count on cards; recipient still gets Reply. Joined card header shows participant avatars/summary, original line, latest joins/recipient reply, received total and joined state. No fixture count/coin substitution.
- Made by X-Team is the official tab. The session addLocalEmoji boundary permits official entries only for Admin; community entries available to every persona in Emoji. Names are unique, 1–32 alphanumeric/underscore characters; reserved fixture names cannot be replaced. Picker UI retains 128×128px/256KB PNG/GIF/WebP validation. Bounded raster data URLs only; no remote/active media. Entries render in picker/reactions/body text, survive persona switches, clear on Reset/refresh. Remove the reaction/in-text preview bar. This is local simulation, not a production authorization service.
- DateTimeField, scheduling helpers, scheduling popover and its fields remain unchanged in this pass.

## Audit Block 4 presentation contract (D30, December 4, 2026)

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


## Full release screens (December 8, 2026, D52 to D67)

The signed-in screens designed after the landing page are specified in `docs/handoff/full-release-build-spec.md`, with a static reference per board in `docs/handoff/full-release-reference/` and images in `public/full-release/` (`manifest.json` has sizes, focal points and alt text). Summary of what changes here:

- **Top bar:** the items key shows the icons of the items admins put on the top bar, no counts (D27, S14, D66).
- **Roles:** Wizards and admins see a Private box on every profile (work and personal email, phone, address, tax ID; hidden until Show, every Show logged). Admins also see every item count and anyone's ledger (D63). Private details come over from XTU (D65); `privateDetails/{uid}` is no longer owner-typed only.
- **Items:** each item type gets a `type` (coins and tokens, from the Vault, collectibles) and an optional end (with a season). Vault purchases are items. Season items are removed at season end with one ledger line each (D66).
- **Candidates:** email-link access added by a recruiter, 30 days, links valid 24 hours, and their own pages with stage and next step set by the recruiter (D52, D64).
- **Referrals:** consent required before sending; the referrer sees only the stage (D59).
- **Client on the profile:** opt-in, only clients admins mark as Can be named (D60).
- **Calendar:** a month at a time (D67).
- **Achievements:** renamed from Trophies; pins in packaging; membership wording, never "X-Team anniversary" (D56).
