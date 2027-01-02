# Project decisions

- Keep portfolio project listing content (including Hivey and AI personal projects) in the shared Work data module, so homepage, Work, and Product Design cards stay consistent with their case-study links.
- Store app imagery as files in public/media, referenced by small .asset.json pointer files in src/assets, so all media is served from this site with no external host.
- Use semantic CSS/Tailwind media-surface tokens for project artwork backgrounds, so white artwork areas can respect theming.
- Build Hivey case studies from the shared case-study parts, one page component per study, so styling stays consistent and an auth gate can wrap each page later.

- Hidden lab projects live under /lab/* and are not linked from navigation, so they stay unlisted.
- Keep ARKit scanning in a Capacitor iOS plugin and the viewer in shared Three.js code; browsers cannot access native spatial APIs.
- Distinguish native triangle meshes, sparse tracking points, and measured photo-assisted shells; never present estimated or synthetic geometry as a completed scan.
- Render uploaded room images as aspect-correct planes positioned by surface raycasts, not textured furniture boxes.
- Keep training history in separate browser-storage keys from active training and archive immutable workout/check-off snapshots, so reviewing prior plans never changes the active plan.
- Keep training-plan selection in one nullable plan ID and share tutorial cards/player across active and archived views, so only one plan expands and tutorial behavior stays consistent.
- Use Embla with its auto-scroll plugin for the race gallery, so continuous motion, seamless looping and manual snapping share one scroll engine.
- Apply global visual scaling with the root CSS scale token and native CSS zoom, so fixed-pixel and rem-based elements shrink together without breaking document flow.
- The deck (src/pages/deck) is the homepage at / (since 2026-12-11; /deck redirects there, the previous homepage lives unlinked at /classic). Keep it outside the standard site shell and derive its category-filtered, cyclic card order from shared Work data, so it never duplicates portfolio records.
- Show deck case studies, About and Contact inside the /deck window through a path-keyed registry of the existing page components, with internal links intercepted in place, so in-window content never duplicates the standalone pages or their routes.
- Deck projects, About and Contact have shareable URLs (their case-study paths, /about, /contact) that render the deck with that page open in the window; the address bar follows the window, so links shared on social land in the deck. Their standalone route entries stay for the registry test but are no longer reached.
- About and Contact opened from a project are a layer in front of it (DeckHome's `layer`), so the project stays mounted and Exit, the nav x, the title bar behind, Escape and an outside click all return to it as it was. Opened from the homepage they use the deck window and offer only Home.
- Deck colour comes only from src/pages/deck/deckPalettes.ts over black: card bars, captions, nav numbers and the WebGL background all read the same four swatches, and a test holds each to WCAG AA.
- Text is 12px to 44px as it appears on screen. The root zoom shrinks everything, so divide by --site-scale (Tailwind's fontSize scale and the --deck-type-* tokens already do).
- Endless background motion needs a pause control (WCAG 2.2.2) and starts paused for reduced-motion visitors.
- The homepage cards sit round one endless wheel (src/pages/deck/deckWheel.ts maths, useDeckWheel.ts driver, painted to the DOM each frame), so scroll, swipe, keys, a click in the nav and the bar under the top card all turn the same thing. Cards run behind the nav and off the page and never fly in from elsewhere; short filters repeat their cards so the wheel has no gap.
- Hovering a card beside the top one shows the wheel rolled round to it (wheelPeek.ts maths, useWheelPeek.ts driver) and leaving rolls it back; the wheel's position and the selected project only change on a click or scroll, which carry on from what is shown (DeckHome's settleOn). The pointer is matched against each card's unrolled place (.deck-card-spot), so cards moving under it never make it flicker.
- The homepage loads as a sequence (useDeckIntro.ts): a small fan in index.html while scripts load, the wheel opening like a fan, then the nav. Pages open and close through usePageMove.ts, which changes the layout once and then animates only transforms, clipping and opacity; never animate a page's width or height, because its text re-wraps on every frame.
- Open deck pages are glass over the moving background (src/pages/deck/deck-pages.css). Pages use only the editorial-* tokens (or .cs-type / .hds variables), which that file turns dark inside the window; never hard-code grays or white text backgrounds in a page. Transparent artwork with dark parts needs bg-editorial-media behind it. Because pages are see-through, nothing may show behind one while it moves: sheets push side by side, cards are gone by halfway through the turn, and a project fades out behind About or Contact.
