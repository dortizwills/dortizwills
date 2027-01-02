import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { bezier, fitInto, mix, mixRect, PAGE_TURN, smoothBetween, type Rect } from './deckMotion';

/** A slow frame (a case study mounting) holds the motion back instead of making it skip ahead. */
const LONGEST_FRAME_MS = 34;

/** A card taking the place of another as it opens. */
const SWAP_MS = 350;

interface Options {
  stageRef: RefObject<HTMLElement>;
  /** The wheel's radius in card widths. */
  radius: number;
  /** The card a page opens from and returns to. */
  path: string;
  expanded: boolean;
  closing: boolean;
  /** The page the site loaded on is already open, so it does not animate in. */
  startsOpen: boolean;
  instant: () => boolean;
  /** 0 is the deck, 1 is the open page: lets the fan close behind a page and open again under it. */
  onProgress: (progress: number) => void;
  onOpened: () => void;
  onClosed: () => void;
}

/** The open page's corners, as --deck-radius in deck.css. */
const PAGE_RADIUS = 12;

const zoomOf = (stage: HTMLElement) => stage.getBoundingClientRect().width / stage.offsetWidth || 1;
/** Where the stage is in the browser window, in the same (zoomed) CSS px as everything inside it. */
export function originOf(stage: HTMLElement) {
  const zoom = zoomOf(stage);
  const box = stage.getBoundingClientRect();
  return { x: box.left / zoom, y: box.top / zoom };
}
/** A short filter repeats its cards: the one hovering rolled to the front comes first. */
const cardFor = (stage: HTMLElement, path: string) => stage.querySelector<HTMLElement>(`.deck-card[data-project-path="${path}"][data-rolled-to=true]`) ?? stage.querySelector<HTMLElement>(`.deck-card[data-project-path="${path}"]`);
/** The top card's place, whichever way the wheel is turned. */
function cardRect(stage: HTMLElement, path: string): Rect | null {
  const card = cardFor(stage, path);
  const ring = stage.querySelector<HTMLElement>('.deck-ring');
  if (!card || !ring) return null;
  const { x, y } = originOf(stage);
  return { x: x + ring.offsetLeft + card.offsetLeft, y: y + ring.offsetTop + card.offsetTop, w: card.offsetWidth, h: card.offsetHeight };
}
/** Cards turned further than this, in degrees, are not in the main slot yet. */
const IN_SLOT_DEG = 12;
/** The top card as it looks right now, hover lift and all, so a page opens from exactly what was clicked. Null if it isn't at the top. */
function cardAsSeen(stage: HTMLElement, path: string): (Rect & { tilt: number }) | null {
  const card = cardFor(stage, path);
  const face = card?.querySelector<HTMLElement>('.deck-card-face');
  if (!card || !face || !(card.classList.contains('is-front') || card.dataset.rolledTo === 'true')) return null;
  const tilt = parseFloat(card.style.getPropertyValue('--deck-angle')) || 0;
  if (Math.abs(tilt) > IN_SLOT_DEG) return null;
  const zoom = zoomOf(stage);
  const box = face.getBoundingClientRect();
  const size = (parseFloat(card.style.getPropertyValue('--deck-scale')) || 1) * (parseFloat(getComputedStyle(face).scale) || 1);
  const [w, h] = [card.offsetWidth * size, card.offsetHeight * size];
  return { x: (box.left + box.width / 2) / zoom - w / 2, y: (box.top + box.height / 2) / zoom - h / 2, w, h, tilt };
}
export function pageRect(stage: HTMLElement, page: HTMLElement): Rect {
  const { x, y } = originOf(stage);
  return { x: x + page.offsetLeft, y: y + page.offsetTop, w: page.offsetWidth, h: page.offsetHeight };
}

/** Opening a page widens the stage, which would resize and re-wrap the cards behind it. This keeps them exactly as they were. */
const HELD = ['--card-w', '--card-h', '--card-left', '--card-top', '--ring-r', '--card-title'];
function freeCards(stage: HTMLElement) {
  const ring = stage.querySelector<HTMLElement>('.deck-ring');
  HELD.forEach(name => ring?.style.removeProperty(name));
  const bar = stage.querySelector<HTMLElement>('.deck-wheel');
  if (bar) { bar.style.left = ''; bar.style.top = ''; }
}

/**
 * Moves an open page to and from the deck. The layout changes once, up front, and only transforms and opacity change after
 * that, so nothing re-wraps along the way. It can turn round halfway: closing a page that is still opening starts from where it is.
 */
export function usePageMove({ stageRef, radius, path, expanded, closing, startsOpen, instant, onProgress, onOpened, onClosed }: Options) {
  const progress = useRef(startsOpen ? 1 : 0);
  const goal = useRef(startsOpen ? 1 : 0);
  const frame = useRef(0);
  const rects = useRef<{ card: Rect | null; page: Rect | null; bar: { x: number; y: number } | null }>({ card: null, page: null, bar: null });
  const ghost = useRef<HTMLElement | null>(null);
  /** How the card looked when it was opened, and how much of that still counts: 1 while opening, down to 0 as it goes back to its place. */
  const seen = useRef<ReturnType<typeof cardAsSeen>>(null);
  const lift = useRef(0);
  /** Another card is on top (About opened from the nav, say), so the card fades in over it. */
  const overAnother = useRef(false);
  const latest = useRef({ radius, onProgress, onOpened, onClosed });
  latest.current = { radius, onProgress, onOpened, onClosed };

  /** A copy of the card's face: the other side of the page as it turns over. */
  const takeGhost = (stage: HTMLElement, cardPath: string) => {
    ghost.current?.remove();
    ghost.current = null;
    const card = cardFor(stage, cardPath);
    const face = card?.querySelector<HTMLElement>('.deck-card-face');
    if (!card || !face) return;
    const copy = document.createElement('div');
    copy.className = `${card.className} deck-ghost`;
    copy.setAttribute('aria-hidden', 'true');
    copy.dataset.rolledTo = card.dataset.rolledTo ?? 'false';
    copy.style.width = `${card.offsetWidth}px`;
    copy.style.height = `${card.offsetHeight}px`;
    copy.style.setProperty('--deck-grown', card.style.getPropertyValue('--deck-grown') || '1');
    copy.append(face.cloneNode(true));
    // The caption is sized from the stage, which is about to change width.
    const title = face.querySelector('h1,h2');
    const copied = copy.querySelector<HTMLElement>('h1,h2');
    if (title && copied) copied.style.fontSize = getComputedStyle(title).fontSize;
    copy.querySelectorAll('button').forEach(button => { button.tabIndex = -1; });
    ghost.current = copy;
  };

  /** Call just before the state change that opens a page or closes one, while the old layout is still on screen. */
  const measure = useCallback((cardPath: string) => {
    const stage = stageRef.current;
    if (!stage || frame.current) return;
    const page = stage.querySelector<HTMLElement>('.deck-window');
    if (page) rects.current.page = pageRect(stage, page);
    else {
      rects.current.card = cardRect(stage, cardPath);
      const bar = stage.querySelector<HTMLElement>('.deck-wheel');
      const { x, y } = originOf(stage);
      rects.current.bar = bar && { x: x + bar.offsetLeft, y: y + bar.offsetTop };
      takeGhost(stage, cardPath);
      seen.current = cardAsSeen(stage, cardPath);
      lift.current = seen.current ? 1 : 0;
      overAnother.current = !seen.current;
    }
  }, [stageRef]);

  const holdCards = (stage: HTMLElement) => {
    const ring = stage.querySelector<HTMLElement>('.deck-ring');
    const { card, bar: barAt } = rects.current;
    if (!ring || !card) return;
    const { x, y } = originOf(stage);
    const values = [card.w, card.h, card.x - x, card.y - y, card.w * latest.current.radius].map(value => `${value}px`);
    [...values, ghost.current?.querySelector<HTMLElement>('h1,h2')?.style.fontSize ?? ''].forEach((value, i) => ring.style.setProperty(HELD[i], value));
    const bar = stage.querySelector<HTMLElement>('.deck-wheel');
    if (bar && barAt) { bar.style.left = `${barAt.x - x}px`; bar.style.top = `${barAt.y - y}px`; }
  };

  const pose = (p: number) => {
    const stage = stageRef.current;
    const page = stage?.querySelector<HTMLElement>('.deck-window');
    const ring = stage?.querySelector<HTMLElement>('.deck-ring');
    const { card, page: full } = rects.current;
    if (!stage || !page || !ring || !full || !card) return;
    const origin = originOf(stage);
    const start = seen.current ? mixRect(card, seen.current, lift.current) : card;
    const tilt = (seen.current?.tilt ?? 0) * lift.current * (1 - p);
    const rect = mixRect(start, full, p);
    const radius = mix(10, PAGE_RADIUS, p);
    const [left, top] = [`${rect.x - origin.x}px`, `${rect.y - origin.y}px`];
    /** Two sides of one card, turning about the upright line through its middle: the card's face, then the page. */
    const draw = (element: HTMLElement, width: number, height: number, degrees: number) => {
      const { scale, right, bottom } = fitInto(rect, width, height);
      // The card keeps its shadow; the page is trimmed to the shape it moves through.
      const spare = element === page ? 0 : -150;
      Object.assign(element.style, {
        left, top, width: `${width}px`, height: `${height}px`, transformOrigin: '0 0', backfaceVisibility: 'hidden', willChange: 'transform',
        transform: `translate(${rect.w / 2}px,${rect.h / 2}px) rotate(${tilt}deg) perspective(${full.w * 1.6}px) rotateY(${degrees}deg) translate(${-rect.w / 2}px,${-rect.h / 2}px) scale(${scale})`,
        clipPath: `inset(${spare}px ${right > 0.5 ? right : spare}px ${bottom > 0.5 ? bottom : spare}px ${spare}px round ${radius / scale}px)`,
      });
    };
    stage.dataset.turning = 'true';
    page.style.visibility = '';
    draw(page, full.w, full.h, p * 180 - 180);
    if (ghost.current) {
      if (!ghost.current.isConnected) {
        stage.append(ghost.current);
        if (overAnother.current) ghost.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: SWAP_MS, easing: 'ease-in-out' });
        overAnother.current = false;
      }
      draw(ghost.current, card.w, card.h, p * 180);
    }
    // Gone by halfway, when the page's side comes round: it is glass, and the cards would show through its text.
    ring.style.opacity = String(1 - smoothBetween(0.05, 0.5, p));
    // The fan folds up behind the page and opens again under it.
    latest.current.onProgress(p);
  };

  const settle = useCallback((open: boolean) => {
    const stage = stageRef.current;
    ghost.current?.remove();
    ghost.current = null;
    if (stage) delete stage.dataset.turning;
    const page = stage?.querySelector<HTMLElement>('.deck-window');
    // A closed page stays hidden until React takes it away, or it would flash back at full size for a frame.
    if (open) page?.removeAttribute('style'); else if (page) page.style.visibility = 'hidden';
    const ring = stage?.querySelector<HTMLElement>('.deck-ring');
    if (stage) freeCards(stage);
    if (ring) ring.style.opacity = '';
    latest.current.onProgress(open ? 1 : 0);
    if (open) latest.current.onOpened(); else latest.current.onClosed();
  }, [stageRef]);

  const target = expanded && !closing ? 1 : 0;
  useLayoutEffect(() => {
    if (goal.current === target) return;
    goal.current = target;
    const stage = stageRef.current;
    const page = stage?.querySelector<HTMLElement>('.deck-window');
    cancelAnimationFrame(frame.current);
    if (!stage || !page || instant()) { frame.current = 0; progress.current = target; settle(target === 1); return; }
    // The new layout is in place: measure the end that was not on screen before.
    if (!frame.current) {
      if (target === 1) rects.current.page = pageRect(stage, page);
      else { rects.current.card = cardRect(stage, path); takeGhost(stage, path); lift.current = 0; }
    } else if (target === 0) {
      // Let the cards go first, or this would measure where they were held for the wider stage.
      freeCards(stage);
      rects.current.card = cardRect(stage, path) ?? rects.current.card;
    }
    if (target === 1) holdCards(stage); else freeCards(stage);
    const { ms, curve } = PAGE_TURN;
    const ease = bezier(...curve);
    const from = progress.current;
    const lifted = lift.current;
    // Turning round partway takes less time, but never so little that it snaps.
    const length = ms * Math.max(0.5, Math.abs(target - from));
    let elapsed = 0;
    let last = 0;
    pose(from);
    const tick = (now: number) => {
      // The first two frames only wait: a case study mounts in them when a page opens.
      elapsed += last ? Math.min(LONGEST_FRAME_MS, now - last) : 0;
      last = now;
      progress.current = mix(from, target, ease(Math.min(1, elapsed / length)));
      // Closing again partway, the card settles back to its own size and place on the way.
      if (target === 0 && from > 0) lift.current = lifted * progress.current / from;
      if (elapsed >= length) { progress.current = target; frame.current = 0; settle(target === 1); return; }
      pose(progress.current);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(() => { frame.current = requestAnimationFrame(tick); });
    // Only a change of direction starts a move; the rest is read when it does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  useEffect(() => () => { cancelAnimationFrame(frame.current); ghost.current?.remove(); }, []);

  return measure;
}
