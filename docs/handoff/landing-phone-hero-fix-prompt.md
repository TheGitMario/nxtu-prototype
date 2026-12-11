# Prompt: fix the landing page phone hero and nav (Dec 8, 2026)

Paste everything below the line into ChatGPT (with repo access).

---

You're working in the NXTU prototype repo (React, TypeScript, Vite). Fix the landing page on phone widths. Only touch these files:

- `src/components/landing/LandingPage.tsx`
- `src/components/landing/landing.css`
- `src/components/landing/useLandingMotion.ts`

Desktop (768px and wider) must look and behave exactly as it does now. Don't change other screens, tests for other screens, routes or data.

Source of truth: `docs/handoff/landing-build-spec.md` (sections "Responsive layout", "Motion" and "Asset manifest") and the reference page `docs/handoff/landing-reference/index.html`. Open the reference page at 375px and 390px wide and match it. Image focal points are in `public/landing/manifest.json` (`focal_phone`).

## 1. Phone hero: replace the floating cards with one photo strip (like okaydev.co on mobile)

Today the four tilted photos hang off the screen edges, two sit above the headline and two sit below the fold over the word band. Replace that on phone (`@container landing (max-width: 767px)`) with:

- Hero padding: 88px top (24px under the nav), 64px bottom. No `min-height: 716px`.
- Text first, unchanged order: eyebrow, headline, body, Sign in button, open roles link.
- Then a photo strip 28px under the link, inside the 18px side margins:
  - CSS grid, `grid-template-columns: 1fr 3.84fr 1fr`, `gap: 6px`.
  - Left column: X-Summit Brazil (`hero-xsummit-2022-brazil.jpg`) over Trivia Dungeon (`hero-trivia-dungeon.jpg`).
  - Middle: XTV (`hero-xtv-community-updates.jpg`), spanning both rows.
  - Right column: The Idol (`hero-the-idol.jpg`) over Mérida (`hero-xoutpost-merida.jpg`).
  - Squares are `aspect-ratio: 1/1`; the middle tile fills both rows. At 375px wide: squares 56px, middle 215×121.
  - `border-radius: 8px`, `object-fit: cover`, `object-position: var(--focal-phone)`, shadow `0 14px 24px -14px rgba(20,0,60,.8)`.
  - No rotation, no white ring, no captions, no depth or parallax, nothing cut off by the screen edge.
- Hide the desktop floating cards (`.hero-stage`) and the XX badge on phone. Hide the strip on desktop. Use `LandingImage` for the strip images so the WebP/AVIF sources still work. Avoid screen readers hearing the same photo twice: only one set is ever displayed.
- Phone entrance: each strip tile fades up 16px, 500ms, `--lp-ease`, starting at 940ms; order middle, left top, right top, left bottom, right bottom, 60ms apart. With `prefers-reduced-motion: reduce`, show them at once.
- Result: at 375×812 the whole hero and the word band fit on the first screen.

## 2. Nav bar when scrolling

Keep the current hide-on-scroll-down / show-on-scroll-up idea, but:

- Only hide once the page is past the hero (`scrollY > hero.offsetHeight - 80`). Inside the hero the nav stays put.
- Ignore tiny moves: only toggle when the scroll delta is more than 4px.
- `data-past` (past the hero) adds the 1px ring. Scrolling back above the hero removes the ring and returns the nav to full size. At `scrollY === 0` it is always shown, full size, no ring.
- Phone only, while `data-past`: the nav comes back slim, like okaydev: `top: 8px`, `height: 44px`, logo 16px tall, Sign in button 34px tall, 12.5px text. Animate `top` and `height` with the existing 300ms ease.
- Keyboard focus inside the nav still shows it.

## 3. Bugs and copy

- The X-mark separators in the word band render about 1px wide. The `<picture>` from `LandingImage` is shrinking inside the flex span. Give it `flex: none; display: block; width: 22px; height: 22px` (16px on phone) and make the inner `img` fill it.
- Remove the extra line "X-Team, the world's most loved community for engineers." (`.hero-positioning`). It isn't in the approved copy.
- The hero link text must be "Not an X-Teamer yet? See open roles" (spec, section Actions), not "Open Roles ↗". Leave door 2 and the footer as the spec says.

## 4. Check before you finish

- `npm test` and `npm run build` pass.
- In Chrome at 375×812, 390×844 and 1440×900, light and dark: phone hero matches the reference page, no horizontal scroll, desktop unchanged.
- Scroll down past the hero: nav hides. Scroll up: slim nav with ring (phone). Back to the top: full nav, no ring.
- Reduced motion: everything visible, no movement except the 80ms press.
- List every file you changed and anything you couldn't match.
