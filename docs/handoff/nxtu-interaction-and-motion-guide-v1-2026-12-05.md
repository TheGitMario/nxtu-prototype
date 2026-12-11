# NXTU interaction and motion guide for QA

Version 1, December 5, 2026. Written for a QA pass (for example by ChatGPT). Read all of it before testing.

## 1. Read this first: where each rule comes from

NXTU has no single written motion spec. I built this guide from three sources, and every rule is tagged so the tester knows how hard it can fail something.

- **[Measured]** A real value read from the CSS of the March prototype (`style.css`). The look of the buttons (hard black shadow under a flat key) is the same look the new Home + Hub design uses, so these values carry over. A mismatch is a bug.
- **[Decided]** Behaviour Mario confirmed in the PRD, SPECS or the Home + Hub canvas notes. A mismatch is a bug.
- **[Proposed]** Not defined anywhere yet. I filled the gap so the tester has a target. Report a mismatch as "not yet approved", not as a bug.

Two things the tester must know:

1. The Home + Hub design boards are static drawings. I searched all 41 of them and found no transitions, animations or keyframes. The new design has no motion CSS yet.
2. No React app exists yet. The only runnable thing with real motion is the March prototype, and its **screens are outdated** (best answer, monthly thanks budgets, badges and the builder are all dropped). Test its motion and feel. Do not file bugs about features that were dropped.

## 2. The feel, in plain words

NXTU is tactile. Buttons look like physical keys with a hard shadow under them. When you press one, it travels down and the shadow disappears, like a real key. That one idea drives most of the rest.

Five rules for everything:

1. **Every tap answers.** Something visibly changes in under 100 ms. No dead taps. [Decided, from the Secret Santa playbook]
2. **Fast in, calm out.** Presses are quick (80 to 100 ms). Things that arrive (sheets, toasts, coin moments) take 200 to 600 ms and ease out. [Measured]
3. **Show the change before it saves.** Preview first, commit second. [Decided, playbook]
4. **Nothing moves for no reason.** Motion confirms a tap, shows where something came from, or marks a reward. No decoration on the feed.
5. **Motion can be turned off.** With "reduce motion" on, every animation and transition stops and things just appear. [Measured]

## 3. Timing table [Measured unless tagged]

| Moment | What moves | Time | Curve |
| --- | --- | --- | --- |
| Press a key button (`.key`) | Moves down 4px, shadow goes to 0 | 80 ms | linear (default) |
| Press an icon key (`.ik`, 40px, top bar) or Send | Moves down 3px, shadow goes to 0 | 80 ms | linear |
| Press a chip or filter | Scales to 96% | 80 ms | linear |
| Press a reaction | Scales to 92% | 100 ms | linear |
| Reaction turns on | Icon scales to 115%, springs past and settles | 200 ms | cubic-bezier(.3, 1.8, .5, 1) |
| Toggle switch | Knob slides 3px to 25px, track turns purple | 150 ms | linear |
| Dim layer behind a sheet | Fades from clear to 45% black | 200 ms | linear |
| Sheet opens (phone) | Slides up from 60% of its height | 250 ms | cubic-bezier(.2, .9, .3, 1) |
| Full screen opens (profile, thread panel) | Slides in 30px from the right while fading in | 220 ms | ease-out |
| Toast appears | Slides up | 250 ms | linear |
| Toast stays | Disappears by itself | 3,400 ms | none |
| Things rising into view (coin moment, reward) | Rise 16px and fade in | 600 ms | cubic-bezier(.2, 1.4, .4, 1) |
| Pop (new count, new badge, reward) | Scales from 60% to 100% with overshoot | 350 ms | cubic-bezier(.3, 1.8, .5, 1) |
| Big coin | Spins on its vertical axis, twice | 1,600 ms | cubic-bezier(.3, .8, .4, 1) |
| Progress bar | Width grows | 400 ms | linear |
| Space bars hide or return | Top bar, Space bar and bottom bar slide away or back, content padding follows | 280 ms | cubic-bezier(.3, .8, .3, 1) |
| "Bars off" handle appears | Slides down from 70px above | 280 ms | same as above |
| Typing dots | Three dots fade, each 200 ms behind the last | 1,000 ms loop | ease |
| "Live" blink | Dot fades to 25% and back | 1,200 ms loop | ease-in-out |

## 4. Component by component

### 4.1 Buttons

| Button | Rest | Press | Release |
| --- | --- | --- | --- |
| Black key (`.key` is Measured; the canvas `.cta` and `.sm` are drawn the same, so Proposed) | Black, `0 3px 0 #000` shadow (4px on `.key`) | Drops by the shadow size, shadow 0 | Springs back up, same 80 ms |
| Purple key | Purple, `0 3px 0 #3A1080` | Same drop, purple shadow to 0 | Same |
| White key | White, `0 3px 0 #8E8E96` | Same drop | Same |
| Icon key and your photo | 40px square, 10px corners | Drops 3px | Same |
| Done state (`.sm.ok`) | Green text on pale green, no shadow | Does not move | Not pressable again |

Pass: the button drops the full shadow height on press and returns on release. The surrounding layout does not shift by even 1px. The press works with a mouse, a finger and the keyboard (Enter and Space), and the focus ring stays visible. Fail: a press with no movement, a layout jump, a delay over 100 ms, or the button staying stuck down after the finger slides off.

Disabled keys (for example Send until the form is complete) are grey, do not move, and ignore taps. A tap on a disabled Send explains what is missing instead of staying silent. [Decided: "Send grey until met"]

### 4.2 Reactions (high five, heart, check, any emoji)

1. Tap: the chip shrinks to 92% for 100 ms. [Measured]
2. On: the icon scales to 115% with a springy overshoot, takes its colour (heart red, check green, high five gold), and the count goes up by one at the same moment. [Measured, [Decided] for the three fixed reactions]
3. Tap again: it turns off, the icon returns to normal, the count goes down by one. No spring on the way back.
4. The count never flickers or jumps the layout. Numbers use equal-width digits.
5. Long-press on an emoji adds it to your favourites. [Decided]
6. Tapping the count opens the people list, with a tab per emoji. [Decided]
7. A fast double-tap must give one reaction on, then one off. It must never leave the count at the wrong number. [Proposed]

### 4.3 Sheets that slide up (composer, thread on phone, emoji picker, your menu, calendar, event, new group, challenge, say thanks too, confirm)

[Decided] A sheet opens over the current screen. Closing it returns to the same place, with the same scroll position.

[Measured] Opening: the dim layer fades in over 200 ms and the sheet slides up from 60% down over 250 ms. Corners are 22px on top. Max height is 92% of the screen. On desktop it becomes a centred 580px card instead of a bottom sheet.

Pass:
- The sheet starts moving on the same frame as the tap.
- It never overshoots the top edge.
- Tapping the dim layer or the close key closes it. The back button or Esc also closes it.
- Content behind the sheet does not scroll while it is open.
- The composer sheet hugs its content and grows when an add-on opens (Thank, Challenge, Poll). The growth is a smooth height change, not a jump. [Decided that it grows, [Proposed] that it eases]
- The keyboard opening pushes the sheet up. The text box stays visible.

Closing animation: the prototype has an opening animation only, so closing is instant today. [Proposed] Close by sliding down over 200 ms. Until then, an instant close is not a bug.

### 4.4 Screens that push in (thread panel on desktop, profile, search)

[Measured] Slides in 30px from the right while fading in, 220 ms, ease-out. On desktop it is a side panel up to 560px wide with a soft shadow on its left edge. [Decided]

Pass: the feed behind it keeps its scroll position. Closing returns exactly to where you were. Opening a thread from a post never reloads the feed.

### 4.5 Bottom bar and top bar

[Decided] Bottom bar: Home, Hub, Inbox. Top bar: your photo, NXTU, items, calendar, search, and + on Home only.

- Tapping a tab moves the active state at once (icon and label go black, others stay grey). No slide between tabs. [Proposed]
- Tapping the tab you are already on scrolls that screen to the top. A second tap refreshes. [Proposed]
- The Inbox unread dot is a purple badge with a white ring. It pops in (350 ms) when a new item arrives and goes away when the item is seen. [Measured pop, [Proposed] trigger]
- The + key exists only on Home. It must not flash in or out when switching tabs. [Decided]

### 4.6 Feed

- Newest first. A new post arrives at the top without pushing what you are reading. If you are scrolled down, show a "New posts" key instead of moving the list. [Proposed]
- Type filters (All, Challenges, Polls, Thanks, Groups): tapping one switches the list at once with a 120 ms fade. The chip stays pressed in the selected colour. [Proposed]
- Post types look different at rest: Plain (grey outline), Thanks (gold outline, cream fill), Challenge (black outline with a hard 4px shadow), Poll (purple outline), Locked (striped). [Measured]
- Locked posts: tapping shows what is needed. Holding enough of the item unlocks it with a pop. Nothing is spent. [Decided, D11]
- Poll: tapping an option selects it at once and results show without reloading. Votes are never listed by name. [Decided]
- Scroll position is kept when you leave and come back. [Measured: the prototype stores it per screen]

### 4.7 The banner (admin banner, up to 3)

[Decided] Up to 3 banners, the ⋮ edits in place, and it doubles as pinning. The page indicator is a row of 7px dots, and the active one stretches to 18px. [Measured]

- Tapping a dot moves to that banner. [Proposed] Swiping sideways moves between banners. [Proposed] Neither swipe nor auto-advance is decided. If auto-advance is added, it must stop for people who reduce motion.
- The banner never shifts the feed below it while changing slides.

### 4.8 Coin moments and rewards

[Measured] When coins move: a toast ("+50 to Nadia"), the big coin spins twice (1.6 s), the number pops (350 ms), and the balance updates once the spin ends.

Pass: the balance is never wrong in between. Tapping twice quickly does not send twice. A reward moment plays once, not again when you re-open the screen (see section 6).

### 4.9 Toasts

[Measured] Dark pill, slides up 250 ms, leaves on its own after 3.4 seconds. A new toast replaces the old one and restarts the timer. On desktop it sits bottom-right at 380px wide. On phone it sits 16px from the sides, above the bottom bar.

Pass: it never covers the bottom bar or the keyboard. It uses plain words ("Posted." "Write something first.").

### 4.10 Toggles and switches

[Measured] 50 by 28px. Knob slides over 150 ms and the track turns purple. Used for "Every event in my Google Calendar" (mocked). [Decided] The toggle changes at once. It does not wait for a server.

### 4.11 Spaces (The Vault and XForest)

[Decided] Two modes:

- **Bars on:** top bar, a slim Space bar (‹, name, Bars off) and the bottom bar. The Vault uses this.
- **Bars off:** full screen with one small X. XForest uses this.

[Measured] Tapping "Bars off": top bar and bottom bar slide away together over 280 ms, the Space grows to fill, and a small handle slides in from above. Tapping the X reverses it and shows a toast. [Decided that the toast exists; the wording is not written yet]

Pass:
- There is always one tap back to Home. The small X is always visible and reachable, including while the Space is loading.
- Bars slide as one piece. No bar lags behind the others.
- The Space content does not reload when bars hide or return.
- A Space that spends coins first shows NXTU's own confirm sheet ("Spend 600 X-Coins at the Vault?"). A Space never takes coins without it. [Decided, proposal in SPECS]

### 4.12 Challenge, thanks and the newcomer card

- Take the challenge: Send stays grey until the fields are met. A right or wrong answer shows at once, then the coin moment if there is a reward. [Decided]
- Say thanks too: shows the original line, then yours. Optional coins come out of your own balance. [Decided]
- Newcomer card: each of the five steps ticks itself when the newcomer does it, with a pop (350 ms) on the tick. The full card collapses to the one-line strip after day one. The collapse eases over 250 ms. [Decided that it ticks and collapses, [Proposed] the motion]

### 4.13 Live room (only if tested)

Typing dots appear for others typing. A new message slides up 16px and fades in. The chat sticks to the bottom only if you were already at the bottom. A "71 new" key appears if you scrolled up. When the host opens a poll, chat folds into a drawer and your half-written message is kept. [Decided, from the Nov 27 board]

## 5. Gestures

Not defined anywhere, so treat this as proposed.

| Gesture | Expected | Status |
| --- | --- | --- |
| Tap | Instant visible response, 80 to 100 ms | Measured |
| Long-press an emoji | Adds it to favourites | Decided |
| Swipe sheet down | Closes it | Proposed |
| Swipe between banners | Next or previous banner | Proposed |
| Swipe between tabs | Does nothing | Proposed |
| Pull to refresh | Not in the prototype | Not defined |
| Swipe on a row | Does nothing | Not defined |
| Haptics and sounds | None | Not defined (sound is opt-in in Spaces only) |

## 6. Reduced motion and re-rendering

1. With the system setting "reduce motion", every animation and transition stops. The prototype enforces this with one rule: `@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important } }`. [Measured]
2. Things still change state without motion. A pressed button still shows its pressed look, instantly.
3. **Re-render rule.** When the screen redraws but you are still on the same screen (for example a count changes), entrance animations must not replay. The prototype marks this with a `still` class that switches off the rise, pop and big-coin animations. Failing this shows up as the whole screen "flashing" or rewards replaying when a bot reacts. [Measured]

## 7. How to test (for the tester)

For every component in section 4, run these steps and record pass or fail:

1. **Press.** Press and hold. Is the pressed look correct? Release. Does it return?
2. **Speed.** Does the first visible change happen within 100 ms? In Playwright, check the computed `transition-duration` and `transform` on `:active`.
3. **Layout.** Does anything else on the screen move? Take a screenshot before, during and after, and compare.
4. **Repeat.** Tap five times fast. Is the end state correct and the counter right?
5. **Slide.** Open and close the sheet or panel. Is the scroll position the same as before?
6. **Reduced motion.** Run again with `reducedMotion: 'reduce'`. Are all animations gone and every state still visible?
7. **Phone and desktop.** Repeat at 390 by 844 and at 1440 by 900.
8. **Keyboard.** Tab to it, press Enter and Space, check the focus ring.

Report each problem like this:

```
Component:
Where I tested (phone or desktop, which prototype):
What I did:
What I expected (with the source tag from this guide):
What happened:
Severity: Bug (Measured or Decided) / Not yet approved (Proposed)
```

## 8. Not defined yet (please do not fail these)

- Closing animations for sheets and panels.
- Page transitions between Home, Hub and Inbox.
- Loading skeletons and empty-state motion.
- Swipe gestures and pull to refresh.
- Haptics and sound outside Spaces.
- Motion for the Home + Hub design itself. The boards are static, so these values come from the March prototype.
- The Vault and XForest demo screens are sketches. Their inner motion belongs to each Space, not to NXTU.

## 9. Sources

- March prototype `style.css` and `core.js` (outdated screens, current motion language): https://claude.ai/artifact/PowB2cXqs9JFWQXuTxmfrT
- PRD.md and SPECS.md, version 0.3, in the `nxtu-prototype` folder.
- Home + Hub design canvas: https://claude.ai/artifact/1o5cmzSX582gxZVZycUkc9
- "NXTU liveliness playbook" in the XTU project.
