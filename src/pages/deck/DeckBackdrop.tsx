import { useEffect, useRef } from 'react';

/** How far the light moves toward the cursor each frame (0–1). Lower is smoother and lazier. */
const FOLLOW = 0.08;

type SaveDataNavigator = Navigator & { connection?: { saveData?: boolean } };

/** The live lighting runs only with a fine pointer, full motion and a device that is not in a power or data saving mode. */
function canAnimateLight() {
  if (typeof window === 'undefined') return false;
  const navigatorInfo = navigator as SaveDataNavigator;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    && (navigator.hardwareConcurrency ?? 8) > 2
    && navigatorInfo.connection?.saveData !== true;
}

/**
 * Background lighting for the deck: a glow from the bottom left that always shows, plus, where the device allows it,
 * colours that shift and a soft light that follows the cursor. Everything that moves is transform or opacity on its own
 * layer, so the browser composites it without repainting or re-laying out the page, and pointer input is read once per
 * frame at most. The layers never take pointer events.
 */
export function DeckBackdrop() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || !canAnimateLight()) return;
    const cursor = root.querySelector<HTMLElement>('.deck-light-cursor');
    const cool = root.querySelector<HTMLElement>('.deck-light-cool');
    const violet = root.querySelector<HTMLElement>('.deck-light-violet');
    if (!cursor || !cool || !violet) return;
    root.dataset.live = 'true';
    const target = { x: 0.15, y: 0.85 };
    const current = { ...target };
    let frame = 0;
    const tick = () => {
      current.x += (target.x - current.x) * FOLLOW;
      current.y += (target.y - current.y) * FOLLOW;
      cursor.style.transform = `translate3d(${((current.x - 0.5) * 100).toFixed(2)}%, ${((current.y - 0.5) * 100).toFixed(2)}%, 0)`;
      // Toward the right the light cools to teal; toward the top it turns violet. The warm base glow always stays.
      cool.style.opacity = (0.45 + current.x * 0.55).toFixed(3);
      violet.style.opacity = (0.4 + (1 - current.y) * 0.6).toFixed(3);
      const settled = Math.abs(target.x - current.x) < 0.001 && Math.abs(target.y - current.y) < 0.001;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      target.x = event.clientX / window.innerWidth;
      target.y = event.clientY / window.innerHeight;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
      delete root.dataset.live;
    };
  }, []);

  return <div className="deck-backdrop" ref={ref} aria-hidden="true">
    <div className="deck-light deck-light-base" />
    <div className="deck-light deck-light-cool" />
    <div className="deck-light deck-light-violet" />
    <div className="deck-light deck-light-cursor" />
  </div>;
}
