# Fix prompt: NXTU onboarding on desktop (December 11, 2026)

Copy everything below the line into the coding agent.

---

You're working in the NXTU prototype repo (React, TypeScript, Vite, Tailwind v4). The live build is https://thegitmario.github.io/nxtu-prototype/ (revision `bbf4460`).

The task is to make the **Newcomer onboarding on desktop** match the new design boards pixel for pixel, plus the Newcomer's first day in the desktop Feed. Today, desktop shows the phone layout stretched into a 582px column on the left of a 1440px screen. Most of the designed content is missing too.

## 1. Source of truth

Open these in a browser from inside the repo (they load images from `public/`):

| Board | File |
| --- | --- |
| Arrival (already built, keep) | `docs/handoff/full-release-reference/FR-Onb-Desktop.html` |
| Before we start | `docs/handoff/full-release-reference/FR-Onb-D-Notice.html` |
| Is this you? | `docs/handoff/full-release-reference/FR-Onb-D-Details.html` |
| Make your mark | `docs/handoff/full-release-reference/FR-Onb-D-Tags.html` |
| Find your House | `docs/handoff/full-release-reference/FR-Onb-D-House.html` |
| Your card | `docs/handoff/full-release-reference/FR-Onb-D-Card.html` |
| Your Wizard | `docs/handoff/full-release-reference/FR-Onb-D-Wizard.html` |
| First day in the Feed | `docs/handoff/full-release-reference/FR-Onb-D-Feed.html` |
| Phone flow, same steps and copy | `docs/handoff/full-release-reference/FR-Onb-Flow.html` |
| Reward moment and the meter | `docs/handoff/full-release-reference/FR-Onb-Progress.html` |
| Booking the Wizard call | `docs/handoff/full-release-reference/FR-Onb-Booking.html` |
| XTU and hired-candidate cases | `docs/handoff/full-release-reference/FR-Onb-Cases.html` |

The canvas is https://claude.ai/artifact/1o5cmzSX582gxZVZycUkc9 (Onboarding page, bottom section "Onboarding on desktop").

**The reference HTML files are the spec.** Every class in their `<style>` block is a real value: copy sizes, colours, radii, shadows, gaps and copy from there. Where this prompt and a board disagree, the board wins, except for the items marked **Exception** below.

## 2. Rules

- **Code:** only touch the onboarding files and the Newcomer Feed card:
  - `src/components/Onboarding.tsx`
  - `src/services/onboarding.ts`
  - `src/components/NewcomerCard.tsx`
  - the Feed wiring in `src/components/Home.tsx` and `src/App.tsx`
  - their CSS in `src/index.css`
  - one new component for the X-Teamer card
- **Other pages:** don't change them.
- **Phone:** don't change the phone layout, except the shared logic in section 5 (the piece model, steps and copy), which the phone boards show too.
- **Images:** use the existing images in `public/`:
  - `persona-eugenia-sosa.png` and `persona-rafa-alves.png`
  - `house-chronos.png`, `house-forge.png`, `house-quantum.png` and `house-tachyon.png`
  - `brand-x-mark-white.png`
  - `event-new-at-x-team.png`
  - `item-x-coin.png`

  Don't add new images.
- **Fonts:** Anton for titles, Inter for text and Space Mono for labels. They're already loaded.
- **Theme:** Dark only. There are no Light boards for these screens. In Light mode, keep the same layout and use the existing Light tokens.
- **Breakpoint:** desktop means the same breakpoint the desktop sidebar uses (Tailwind `lg`, 1024px and up). Below that, show the phone layout exactly as today.
- **Accessibility:**
  - Every control is a real `<button>`, `<input>` + `<label>`, or `<a href>`.
  - Switches are `<button role="switch" aria-checked>`.
  - Chips, House tiles, answers and swatches are `<button aria-pressed>`.
  - Text contrast is at least 4.5:1.
  - Touch targets are at least 34px tall, and the primary keys are 54px.
- **Data:** fictional only.
- **Repo:** don't deploy, push or open a PR. Commit locally on a branch named `nxtu/onboarding-desktop`.

## 3. What's wrong now (live, 1440 wide, Newcomer)

| Screen | Live today | Board |
| --- | --- | --- |
| Shell, every step | Phone column: content 486px wide at x 48, a progress row with an avatar and 6 segments, a 36px back key | A full-width page: a 68px top bar with NXTU on the left, the card meter in the centre and Back on the right. Below it, two columns: steps on the left (716px), the X-Teamer card building up on the right (380px) |
| Before we start | Two plain checkboxes (Slack DMs, Google Calendar) and Continue | Two panels side by side: "What NXTU keeps" (3 rows) and "How we reach you" (4 switches, Inbox locked on). Key: "Got it", with the privacy notice link beside it |
| Is this you? | Avatar, name, one line and "Keep details" | Photo row with "Change photo", 4 field cards in a 2 by 2 grid, each with its visibility and source, Edit or Fixed, the "Missing: your time zone" box and "That's me" |
| Make your mark | Two comma-separated text fields and a date picker with a year | Tag chips with counts in two panels, "+ Add", a birthday field for day and month only, "Find my House" and a count line |
| Find your House | Stacked full-width answer buttons, then a separate screen with small House tiles and a `<select>` | The question card (2 by 2 answers, 3 dots) and the four House tiles on the same screen, with lean bars, the Suggested tag and "Join Chronos" |
| Your card | Avatar, name, a checkbox and "Finish my card" | The big X-Teamer card on the right, "This is you." at 88px, colour swatches, the #xhq switch and "Share my card" |
| Your Wizard | Shown after "All 6 done". Plain text, inline time slots, "Go to Feed" | Shown as piece 6 before "All done": Rafa's photo, quote, voice hello, "Rafa helps with", "Book your call with Rafa", "Message Rafa on Slack" and "I'll book it later" |
| Meter | Counts Arrival as step 1. The Wizard isn't a piece | Six pieces: Notice, Details, Tags, House, Card, Wizard. Arrival isn't counted |
| Feed card | "Welcome, Eugenia." with the old steps, "Open your welcome card", "Rafa is your buddy" and "Show less" | "Your first steps" with the 5 new steps in two columns, the New at X-Team post with the mini card, and a "Your Wizard" box in the right rail |

## 4. The desktop onboarding shell (every step after Arrival)

Measured at 1440 × 900, from the top of the app area (below the prototype's preview bar). The values must be within ±4px of these.

**Page**
- Full width and at least the viewport height.
- `background: radial-gradient(900px 700px at 78% 45%, #22113F 0%, #110A1F 45%, #0B0B0C 80%)`, colour `#F3F3F5`.
- No app header, sidebar or bottom nav during onboarding.

**Top bar**
- Height 68px, `padding: 0 40px`, `border-bottom: 1px solid #1E1E22`, a flex row.
- **Left:** a 200px-wide slot holding the NXTU brand: a 26px mark and the word "NXTU" in Anton 24px, letter-spacing .05em. Brand box at x 40, y 21.
- **Centre:** the meter, 340px wide, centred (x 550 to 890):
  - The mini card glyph, 22 × 30px, radius 5, `#26262B` with an inset 1.5px `#414147` ring. It fills from the bottom with `linear-gradient(0deg, #6D24E5, #B997FF)` to the share of pieces done.
  - Then a 6px bar, radius 3, track `#26262B`, fill `linear-gradient(90deg, #6D24E5, #F5C542)`.
  - Under the bar, the label "Your card · n of 6": Space Mono 700, 10px, letter-spacing .08em, uppercase, `#AEAEB8`, 6px below the bar.
  - It's one `role="progressbar"` with `aria-valuemin=0`, `aria-valuemax=6` and `aria-valuenow=n`. Don't draw 6 separate segments any more.
- **Right:** a 200px-wide slot, right aligned.
  - Back: a small ghost key 34px tall, radius 10, `#26262B` with an inset 1.5px `#414147` ring, a chevron icon and the word "Back", 12.5px/800. Its right edge is at x 1400.
  - On Make your mark only, a "Later" text button sits to its left: 14px/700, `#AEAEB8`, 44px tall.
  - Before we start has no Back.

**Grid**
- `max-width: 1280px; margin: 0 auto; padding: 36px 56px 40px; display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 72px; align-items: start`.
- At 1440 wide: left column x 136, width 716. Right column x 924, width 380.

**Left column, top to bottom**
- **Kicker:** Space Mono 700, 10.5px, letter-spacing .09em, uppercase, `#CDB6FF`, at y 104. Text per step: "Notice", "Details", "Tags", "House", "Your X-Teamer card", "Your person here".
- **Title:** Anton 64px, line-height .95, uppercase, margin-top 10px, at y 134.
- **Lead:** Inter 500 17px/1.5, `#C9C9D1`, max-width 620px, margin-top 12px.
- **Content:** per step, below.
- **Footer row:** margin-top 28px, gap 14px.
  - The primary key: height 54px, padding 0 26px, radius 14, Inter 800 16px, `#6D24E5` with white text, `box-shadow: 0 3px 0 #3A1080`. It's NOT full width.
  - An optional note beside it: Inter 500 13px/1.45, `#91919D`.

**Right column, "Your card, so far"**
- Centred.
- **Kicker:** "Your card, so far", `#CDB6FF`, 18px above the card.
- **The X-Teamer card:** 300 × 440, rotated −3deg. Full spec in section 6. Its bounding box at 1440 is about x 953, y 130, 323 × 455.
- **Piece chips:** a 3-column grid, centred, gap 6px, margin-top 30px. Each chip:
  - Height 26px, radius 13, padding 0 9px, Inter 700 11.5px.
  - Done: `#2A1D47` background, `#E4D8FF` text, a 12px check.
  - Current: `#EDEDF0` background, `#101012` text.
  - Upcoming: `#1A1A1E` background, `#91919D` text, inset 1.5px `#2C2C31` ring.
  - Order: Notice, Details, Tags, House, Card, Wizard.
- **Caption:** Inter 500 13px/1.45, `#AEAEB8`, centred, max-width 320px, margin-top 12px. Text per step is in the boards.

**Shared tokens** (all in the boards' CSS)
- **Panels:** `#141416`, radius 20, `box-shadow: inset 0 0 0 1.5px #2C2C31`, padding 18px 20px.
- **Labels inside panels:** class `.k`, Space Mono 700 10.5px, `#AEAEB8`.
- **Visibility tags:**
  - "Everyone at X-Team": Space Mono 700 10px, `#B997FF`, with an eye icon.
  - "Only you and admins": `#7ADDAD`, with a lock icon.
- **Chips:** 34px tall, radius 17, padding 0 13px, Inter 700 13px.
  - Off: `#26262B` with `#F3F3F5` text and the count in `#91919D` weight 600.
  - On: `#EDEDF0` with `#101012` text and a check icon.
  - "+ Add": transparent, inset 1.5px `#414147`, `#AEAEB8`.
- **Switch:** 46 × 28, radius 14.
  - Off: `#414147` with the knob on the left.
  - On: `#6D24E5`.
  - Locked: `#2C2C31` with a `#91919D` knob on the right, and `disabled`.

## 5. Shared logic changes (phone and desktop)

These come from the boards and the Dec 8 decisions on the canvas. Phone shows the same.

1. **The six pieces.** The meter counts six pieces: Notice (`consent`), Details (`identity`, plus `private` for people from XTU), Tags (`tags`), House (`house`), Card (`card`) and Wizard.
   - Arrival is NOT a piece. Remove the "Step 1 of 6 done · Arrival" reward and go straight from "Step in" to Before we start.
   - The meter reads 0 of 6 on Before we start, 1 on Is this you?, 2 on Make your mark, 3 on Find your House, 4 on Your card and 5 on Your Wizard.
   - For people from XTU it has five pieces (they skip House), as in `FR-Onb-Cases`.
2. **The Wizard step is a step.** Move it before the final "All done" moment. It's piece 6.
   - The order is: Notice, Details, Tags, House, Card, Wizard, then the "You're in, Eugenia" moment (all done, Arrived achievement, +100 X-Coins), then Feed.
   - **Booking is optional** (Mario, Dec 11). The Wizard piece lights when they reach the Wizard step, not when they book.
   - Leaving the step finishes onboarding either way: by booking, or with "I'll book it later". Both lead to the "You're in" moment.
   - If they didn't book, "Book your call with Rafa" stays open in the Feed's first steps.
3. **Reward moment after each step.** Keep the current centred dialog (`ReleaseReward`), 450px wide, and its motion and reduced-motion rules. Change its content to match `FR-Onb-Progress`:
   - the eyebrow "Step n of 6 done";
   - what was just added (for example "Your card got its tags" and the tags themselves);
   - the mini card with the piece it lit up;
   - the meter;
   - Continue.

   It waits for Continue, as today.
4. **First steps on the Feed.** These replace the old list:
   1. "Make your mark"
   2. "Meet your Wizard"
   3. "Book your call with Rafa" (key: Book)
   4. "Join the New at X-Team call" (key: I'm in)
   5. "Say hi in the feed" (key: Write)

   Remove "Make your card", "Meet your House" and "Thank someone". Replace the word "buddy" everywhere with "Wizard".

## 6. The X-Teamer card (new component)

One component, used in the right column of every step, big on Your card, and mini in the Feed post.

**Card**
- 300 × 440 (big: 340 × 500), radius 24, `overflow: hidden`, `transform: rotate(-3deg)`.
- `background: linear-gradient(155deg, #7B3BF0 0%, #3A1080 42%, #0B0B0C 100%)`.
- `box-shadow: 0 30px 60px -24px rgba(109,36,229,.75), inset 0 0 0 1.5px rgba(255,255,255,.18)`.
- Inner padding 18px, flex column.

**Decor**
- A sheen stripe: 30% wide at left 38%, `linear-gradient(90deg, transparent, rgba(255,255,255,.2), transparent)`, `skewX(-18deg)`.
- The X mark watermark: 230px wide at right −50px, bottom −40px, opacity .09.

**Top row**
- Space Mono 700 10px, letter-spacing .14em, uppercase.
- "X-Teamer" on the left. "House Chronos" on the right, or "House · · ·" before the House piece.

**Middle**
- **Photo:** 104 × 104 (big: 124), radius 28, `box-shadow: 0 0 0 5px rgba(255,255,255,.16)`, margin-top 18px. Before Details, show an empty 104px rounded box with an inset 1.5px `rgba(255,255,255,.3)` ring and a person icon.
- **Name:** Anton 36px (big: 42px), line-height .95, uppercase, margin-top 14px. Before Details, show two grey bars (`rgba(255,255,255,.14)`): 170 × 30 and 140 × 16.
- **Role line:** Inter 600 13px, `rgba(255,255,255,.88)`, margin-top 6px. Example: "Product Designer · Montevideo".

**Cell grid**
- 2 columns, gap 8px, margin-top 14px.
- Each cell: radius 12, padding 8px 10px, min-height 46px, background `rgba(0,0,0,.3)`.
  - Label: Space Mono 700 9px, letter-spacing .12em, uppercase, `rgba(255,255,255,.78)`.
  - Value: Inter 700 12.5px.
- Cells:
  - Since: "Dec 2026"
  - Wizard: "Rafa"
  - Helps with: the first tag
  - Into: the first tag
- **Not filled yet:** transparent, inset 1.5px `rgba(255,255,255,.22)` ring, value in `rgba(255,255,255,.62)` weight 600. Placeholder text:
  - Since: "Your start"
  - Wizard: "Coming up"
  - Tags: "Your tags"
- **Just lit (the newest piece only):** `rgba(245,197,66,.2)` background, inset 1.5px `#F5C542` ring.
  - On Make your mark: Helps with and Into.
  - On Your Wizard: Wizard.

**Bottom row**
- margin-top auto, padding-top 10px, a 1px dashed `rgba(255,255,255,.35)` top border.
- Space Mono 700 10px, letter-spacing .1em, uppercase.
- "Keep moving forward" on the left. "Year 1 · Dec 2027" on the right at opacity .75.

**Dim variant (Before we start only)**
- `background: linear-gradient(155deg, #3A2A63 0%, #1D1430 45%, #0B0B0C 100%)`.
- `box-shadow: 0 30px 60px -30px rgba(109,36,229,.45), inset 0 0 0 1.5px rgba(255,255,255,.14)`.

**Colour (picked on Your card)**
- Violet is the default and is drawn as above.
- Gold: `#F5C542` to `#8A5A10`, as the phone board's `.xcard.gold`.
- Green `#3DD68C`, Coral `#FF7A6B` and Blue `#4FB3FF`: first stop = the colour, second stop = `color-mix(in srgb, <colour> 45%, #0B0B0C)`, third stop = `#0B0B0C`.
- Save the colour in the progress answers as `cardColour`.

**What each step shows on the card**

| Step | Photo, name, role, Since | Tags | House | Wizard |
| --- | --- | --- | --- | --- |
| Before we start | empty (dim card) | empty | `· · ·` | empty |
| Is this you? | filled | empty | `· · ·` | empty |
| Make your mark | filled | lit gold | `· · ·` | empty |
| Find your House | filled | filled | `· · ·` until they join | empty |
| Your card | filled, big | filled | Chronos | empty |
| Your Wizard | filled | filled | Chronos | lit gold, "Rafa" |

## 7. Each step

### Before we start (`FR-Onb-D-Notice`)

- **Title:** "Before we start".
- **Lead:** "What NXTU keeps about you, and how we reach you. One screen, then it's done."
- **Content:** two panels in a `grid-template-columns: 1fr 1fr; gap: 16px` grid, margin-top 22px.
  - **Left panel, "What NXTU keeps".** Three rows, each a 36px icon box (radius 10, `#1E1E22`), a 15px/700 title and a 12.5px/1.4 `#91919D` line. Rows have 12px padding and a 1px `#26262B` divider between them.
    - "Name, photo, role and city" / "From your X-Team account. Everyone at X-Team sees them."
    - "What you add" / "Tags, highlights and posts. You can hide or delete them."
    - "Private details" / "Address, phone and tax ID. Only you, admins, Wizards and the Vault team see them."
  - **Right panel, "How we reach you".** Under the label, the line "All off until you turn them on." (12.5px `#91919D`). Then four switch rows:
    - "Inbox" / "Replies, thanks and invites. Always on." (locked on)
    - "Slack DMs" / "Replies, mentions and thanks." (off)
    - "Weekly email" / "What you missed, once a week." (off)
    - "Google Calendar" / "Events you say I'm in to." (off)
- **Footer:** "Got it", then the note "Full privacy notice · Change it all in Settings. Choices are saved with the date." Only "Full privacy notice" is a link, `#B997FF`.
- **Saving:** keep the existing `slack`, `calendar` and `noticeAt`. Add `weeklyEmail`.
- **Card column:** the dim card. Pieces: Notice current. Caption: "Your card starts empty. Each step lights up a piece of it."

### Is this you? (`FR-Onb-D-Details`)

- **Title:** "Is this you?"
- **Lead:** "We filled in what we already know. Fix anything that's off."
- **Photo row** (margin-top 20px, gap 14px):
  - the 64px photo, radius 16;
  - the name "Eugenia Sosa" in Anton 28px with "Everyone at X-Team" under it;
  - on the right, a small ghost key "Change photo" that opens the existing photo picker.
- **Field cards:** a `1fr 1fr` grid, gap 12px, margin-top 16px. Each card: `#141416`, radius 16, inset 1.5px `#2C2C31`, padding 14px 16px, gap 6px.
  - Top row: a 16px icon on the left, "Edit" (13px/800, `#B997FF`) or "Fixed" (lock icon, 11.5px/600, `#91919D`) on the right.
  - Then the value (15px/700), the visibility tag, and the source (12px `#91919D`).
  - The four cards:
    - "Product Designer", Everyone at X-Team, "From the HR record", Edit
    - "Montevideo, Uruguay", Everyone at X-Team, "From the HR record", Edit
    - "X-Teamer since Dec 7, 2026", Everyone at X-Team, "From the HR record", Fixed
    - "eugenia.sosa@x-team.com", Only you and admins, "From your X-Team account", Fixed
  - Edit opens the existing details editor.
- **Missing box:** shown only when the time zone is missing. Margin-top 12px, `#141416`, radius 16, inset 2px `#6D24E5`.
  - "Missing: your time zone" (14px/700) on the left, "So people know when to ping you" (12.5px `#91919D`) on the right.
  - Below, two chips: the detected zone, for example "Montevideo (UTC−3)", on by default, and "Other", which opens a zone select.
- **Footer:** "That's me".
- **Card column:** photo, name, role and Since filled. Pieces: Notice done, Details current. Caption: "Your name, photo, role and city are on it now."
- **XTU and hired-candidate cases:** they aren't drawn for desktop. Use this same layout, with each `FR-Onb-Cases` phone screen's content (Keep and Edit per field, the private details card) in the left column. Flag anything that doesn't fit.

### Make your mark (`FR-Onb-D-Tags`)

- **Top bar:** shows "Later".
- **Title:** "Make your mark".
- **Lead:** "So the right people find you. Tags other X-Teamers use come first."
- **Three panels**, margin-top 22px, then 12px between them. Each starts with a label row: the label on the left, the visibility on the right, 10px under it.
  - **"You help with"** (Everyone at X-Team). Chips: selected tags first, then suggestions sorted by how many X-Teamers use them, then "+ Add". Demo: Product design (on), Accessibility (on), Figma 14, UX research 8, Design systems 6, Prototyping 5.
  - **"You're into"** (Everyone at X-Team). Demo: Drawing (on), Football 12, Coffee 9, Reading 7, Hiking 6.
  - **"Birthday"** with "Optional" on the right.
    - The label is a real `<label for>`.
    - One text input, 46px tall, 320px wide, radius 12, `#141416`, inset 1.5px `#414147`, Inter 500 15px. Placeholder: "Day and month, like 14 March".
    - Beside it: "Only for a birthday post. No year." (13px `#91919D`).
    - Store day and month only. Remove the date picker with the year.
- **"+ Add":** turns into an inline text input in the same chip row. Enter adds the chip, selected.
- **Footer:** "Find my House", then the note "12 people are into Drawing too." The number and tag come from the first selected Into tag and the demo counts.
  - The phone key says "Find my House" too (decided Dec 11). Today it says something else: change it on both, since the next step is the House picker.
- **Card column:** Helps with and Into lit gold. Pieces: Notice and Details done, Tags current. Caption: "Tags light up as you pick them."

### Find your House (`FR-Onb-D-House`)

- **Title:** "Find your House".
- **Lead:** "Your team for games, Arena seasons and XForest. Answer three quick questions, or just pick one."
- **Question card**, margin-top 20px. `#141416`, radius 20, inset 1.5px `#2C2C31`, padding 18px 20px.
  - Header row: "Question n of 3" (Space Mono, `#B997FF`) on the left. On the right, three 26 × 6 dots, radius 3: answered `#6D24E5`, current `#F3F3F5`, upcoming `#2C2C31`.
  - The question: Inter 700 18px/1.35, margin-top 8px.
  - Answers: a `1fr 1fr` grid, gap 10px, margin-top 12px. Each answer is min-height 56px, radius 14, `#26262B`, inset 1.5px `#414147`, Inter 700 14px/1.3, left aligned, padding 10px 14px. Picked: `#2A1D47` with an inset 2px `#B997FF` ring.
  - **Keep the app's real questions and answers** (the three from the earlier build). The board's question is only an example.
  - Answering moves to the next question in the same card. After question 3, the card stays on question 3 with its answer picked.
- **Houses row**, margin-top 18px: "The four Houses" label on the left, and "Leaning Chronos. Pick any." (13px/700, `#CDB6FF`) on the right once at least one answer is in.
- **House tiles:** `repeat(4, minmax(0,1fr))`, gap 12px, margin-top 14px. They're on screen from the start and can be picked at any time. Remove the separate pick screen and the `<select>`.
  - Each tile: radius 18, `#141416`, inset 1.5px `#2C2C31`, padding 30px 10px 14px, a flex column aligned to the top. Inside:
    - the crest, 64 × 64, `image-rendering: pixelated`;
    - the name in Anton 22px;
    - the motto in 12px/600 `#CDB6FF`;
    - "n X-Teamers" in 12px/600 `#91919D`;
    - the lean bar: 8px tall, radius 4, `#26262B` track, `#B997FF` fill, margin 10px 8px 0.
  - Mottos and counts, exactly:
    - Chronos: "Time is on our side", 58
    - Forge: "Built, not born", 61
    - Quantum: "Every outcome, at once", 55
    - Tachyon: "Where energy becomes light", 60
  - **Lean bar:** fill = answers pointing to that House ÷ 3. Empty before any answer.
  - **Suggested:** the House with the most answers gets a "Suggested" tag in the top-left corner: 20px tall, radius 5, `#3A2A63`, `#E4D8FF`, Space Mono 700 9px. It's selected by default.
  - **Selected tile:** `#2A1D47` with an inset 2px `#B997FF` ring, and a 24px `#B997FF` round tick in the top-right corner.
- **Footer:** "Join {selected House}", then the note "Want to switch later? An admin can do it, usually between seasons."
- **Card column:** "House · · ·" until they join. Pieces: Notice, Details and Tags done, House current. Caption: "Your House goes in the top corner once you join."

### Your card (`FR-Onb-D-Card`)

- **Background:** `radial-gradient(760px 640px at 70% 48%, #3A1A70 0%, #160C2A 50%, #0B0B0C 82%)`.
- **Grid:** `minmax(0,1fr) 440px`, `align-items: center`. Left column 656px wide, right column x 864, width 440.
- **Kicker:** "Your X-Teamer card".
- **Title:** "This is you." at **88px**.
- **Lead:** "Your card goes up in the feed as your hello. Everyone at X-Team sees it."
- **Panel**, max-width 560px, margin-top 22px:
  - "Card colour", then five 36 × 36 swatches, radius 11, gap 10px, margin-top 12px: Violet, Gold, Green, Coral, Blue. Each has an `aria-label` with its name. The picked one has `box-shadow: 0 0 0 2px #0B0B0C, 0 0 0 4px #F3F3F5`.
  - Under a 1px `#26262B` divider (margin-top 16px), the row "Also post it in #xhq" / "Links back to your post in NXTU. Off unless you turn it on." with a switch, off by default.
- **Footer:** "Share my card".
- **Right column:** the big card (340 × 500) with everything but Wizard. No "Your card, so far" kicker and no caption. Piece chips below: Notice, Details, Tags and House done, Card current, Wizard upcoming.
- **Live update:** the card's colour changes live when a swatch is picked.

### Your Wizard (`FR-Onb-D-Wizard`)

- **Kicker:** "Your person here".
- **Title:** "Meet Rafa, your Wizard".
- **Person row**, margin-top 18px, gap 14px:
  - Rafa's photo, 76 × 76, radius 20, `box-shadow: 0 0 0 3px #F5C542`;
  - "Rafa Alves" in Anton 28px;
  - under it, "Wizard · Porto Alegre · 06:45 there" (14px/500, `#AEAEB8`). The local time is live.
- **Quote:** Inter 500 17px/1.5, max-width 620px, margin-top 16px: "Questions about X-Team, a milestone to celebrate, or just a weird week: come to me first."
- **Two boxes**, grid `minmax(0,1.3fr) minmax(0,1fr)`, gap 12px, margin-top 18px:
  - **Voice hello.** Radius 20, padding 14px, `linear-gradient(135deg, #2A1D47 0%, #171719 70%)`, inset 1.5px `#4A3A73`.
    - A 56 × 56 gold play key (radius 16, `#F5C542`, `0 3px 0 #8A6A10`), labelled "Play Rafa's hello".
    - "A hello from Rafa, your Wizard" (14.5px/800).
    - The waveform: 3px bars, gap 2px, 22px tall. Played part `#F5C542`, the rest `rgba(255,255,255,.3)`.
    - "0:24 · recorded for you · Read it", where "Read it" is a link that shows the text version.
    - Use the real recording from `WizardGreeting`. If there's only text, show the box without the play key or waveform, with the text. If there's nothing, hide the box.
  - **"Rafa helps with".** `#111113`, radius 16, inset 1.5px `#2C2C31`, padding 14px 16px. Body: "Your first weeks, Unleash, events, who to ask about what."
- **Footer:**
  - "Book your call with Rafa" (primary, calendar icon).
  - "Message Rafa on Slack": a ghost key, 54px tall, `#26262B`, inset 1.5px `#414147`, Slack icon. It keeps today's "Simulated in the prototype" note.
  - "I'll book it later": a text button, 14px/700, `#AEAEB8`, 44px tall. It finishes onboarding without booking: "You're in" moment, then Feed. This replaces today's "Go to Feed".
- **Hint**, margin-top 12px, 13px `#91919D`: "The call goes into both Google Calendars, with a Meet link. No rush: it stays in your first steps."
- **Booking:** "Book your call with Rafa" opens the booking from `FR-Onb-Booking` (pick a time, then confirm) in a centred dialog, 560px wide, radius 24, `#171719`. Use the same focus trap as the other dialogs.
  - This dialog isn't drawn for desktop. Follow the phone board's content and order, including the jump to next week when the Wizard has no free time.
  - After booking: the "Call booked" reward, then "You're in, Eugenia", then Feed, with "Book your call with Rafa" ticked in the first steps.
  - The same dialog opens from the Book key in the Feed's first steps and from "Book a call" in the rail.
- **Card column:** the Wizard cell lit gold with "Rafa". Pieces: the first five done, Wizard current. Caption: "Rafa is on your card. Book the call now or from the Feed later."

### Arrival (`FR-Onb-Desktop`, already built)

- Keep it. Fix these to match the board:
  - Brand at x 56, y 24 (live: x 24).
  - Title 96px, line-height .9 (live: 88px).
  - Body 19px/1.55 `#D6D6DC`, max-width 560px (live: 14px).
  - Key margin-top 32px.
  - The Watchman 440px wide with a 420px purple glow behind it (live: 580px).
  - The page fills the viewport height with the content vertically centred (live: 570px tall).

## 8. First day in the Feed (`FR-Onb-D-Feed`)

**Exception:** keep the app's existing desktop shell:
- the header;
- the 232px sidebar at x 84;
- the 672px main column at x 340;
- the 320px rail at x 1036;
- the "What's on your mind?" write box at the top of the main column.

The board uses a narrower shell and leaves out the write box to save space. Only replace what's inside it.

**"Your first steps" card**
- Replaces the "Welcome, Eugenia." card, directly under the write box.
- Radius 22, `#171719`, `box-shadow: inset 0 0 0 2px #6D24E5`, padding 18px 20px.
- **Header row:** "Only you see this" (Space Mono, `#CDB6FF`) on the left, "2 of 5" in Anton 22px on the right.
- **Title:** "Your first steps" in Anton 34px, margin-top 8px.
- **Bar:** 6px tall, radius 3, `#2C2C31` track, `#F5C542` fill, margin 12px 0 6px.
- **Steps:** a 2-column grid with column gap 24px.
  - Each row: min-height 56px, padding 10px 0, a 1px `#26262B` top border.
  - Checkbox: 26px, radius 8. Done: `#6D24E5` with a white check. Open: inset 1.5px `#414147`.
  - Label: 14.5px/700. Done: `#91919D`, line-through, weight 600.
  - A small key on the right: Book (primary), I'm in (ghost), Write (ghost).
- **Remove:** "Open your welcome card", the buddy row and "Show less".

**New at X-Team post**
- Margin-top 14px. `#171719`, radius 20, inset 1.5px `#2C2C31`, padding 16px 18px.
- **Header row:** the "New at X-Team" tag (22px tall, `#2A1D47`, `#CDB6FF`, Space Mono 10px) on the left, "just now" on the right.
- **Body:** the mini card (150 × 220, radius 14, rotated −3deg, same gradient and colour as her card), then:
  - "Eugenia Sosa joined X-Team" (17px/800);
  - "Product Designer · Montevideo · House Chronos" (13px `#91919D`);
  - "Helps with product design and accessibility. Into drawing. Wizard: Rafa." (14.5px/1.5 `#D6D6DC`);
  - a "Say hi" light key (`#EDEDF0`, `#101012`, `0 3px 0 #8E8E96`, 34px), with "Be the first to welcome her" beside it.

**"Your Wizard" box in the rail**
- Above Up next, 12px gap. `#171719`, radius 20, inset 1.5px `#2C2C31`, padding 16px.
- "Your Wizard" label.
- Row: the 48px photo (radius 14, `0 0 0 2px #F5C542`), "Rafa Alves" (15px/800) and "Porto Alegre · 06:45 there" (12.5px `#91919D`).
- Two keys side by side, `flex: 1`, 34px: "Book a call" (primary, calendar icon) and "Message" (ghost, Slack icon).
- It shows while the first steps card shows.

## 9. How to check it

Run it at 1440 × 900 (Desktop, Dark, Preview role Newcomer, Reset demo first) and at 390 × 844 to confirm phone is unchanged.

**1. Side by side.** For each step, put the reference HTML next to the app and compare them. Then measure these boxes with `getBoundingClientRect()`, relative to the app area. All must be within ±4px.

The numbers below were measured from the reference files without the web fonts loaded. Everything set by the layout (x positions, widths, heights of keys and cards) is exact. A y position under a paragraph can move by a line if Inter wraps differently. In that case, match the reference file opened in your browser.

| Box | Notice | Details | Tags | House | Card | Wizard |
| --- | --- | --- | --- | --- | --- | --- |
| Top bar | 0,0,1440,68 | same | same | same | same | same |
| Meter | 550,19,340,30 | same | same | same | same | same |
| Back key | none | 1321,17,79,34 | same | same | same | same |
| Left column x, width | 136, 716 | 136, 716 | 136, 716 | 136, 716 | 136, 656 | 136, 716 |
| Kicker y | 108 | 108 | 108 | 108 | centred column | 108 |
| Title y, height | 134, 61 | 134, 61 | 134, 61 | 134, 61 | 88px font | 134, 61 |
| Primary key height | 54 | 54 | 54 | 54 | 54 | 54 |
| Right column x, width | 924, 380 | 924, 380 | 924, 380 | 924, 380 | 864, 440 | 924, 380 |
| Card unrotated size | 300 × 440 | 300 × 440 | 300 × 440 | 300 × 440 | 340 × 500 | 300 × 440 |
| First field or answer | panel 136,280,350 wide | field 136,332,352,131 | panel 136,254,716 wide | answer 156,356,333,56 | panel 560 wide | voice 136,374,398 wide |
| House tile | | | | 136,544,170 wide | | |

**2. Feed.** The first steps card is 672px wide in the main column, its steps are in two columns, and the Wizard box is 320px wide at the top of the rail.

**3. Accessibility.**
- axe-core (WCAG 2.1 AA) on every step at 1440 in Dark and Light: no violations.
- Tab through every step: focus is visible, the order follows the page, and the reward and booking dialogs trap focus and return it.

**4. Reduced motion.** With reduced motion on, the rewards only fade.

## 10. Report back

- Branch and commit hash.
- Before and after screenshots of each step at 1440 × 900, saved in `docs/verification/` (gitignored).
- The measurement table filled in with the app's numbers.
- Anything you couldn't match exactly, and why.

Don't deploy.

Not drawn, so follow this prompt for them:
- Card colours other than Violet and Gold (section 6).
- The booking dialog on desktop (section 7).
- The XTU and hired-candidate steps on desktop (section 7).
