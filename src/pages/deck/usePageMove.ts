import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { bezier, fanClip, fitInto, mix, mixRect, pageMoves, smoothBetween, type PageMove, type Rect } from './deckMotion';

/** A slow frame (a case study mounting) holds the motion back instead of making it skip ahead. */
const LONGEST_FRAME_MS = 34;
/** The wheel's radius in card widths, as --ring-r in deck.css. */
const RING_RADIUS = 1.6;

interface Options {
  stageRef: RefObject<HTMLElement>;
  move: PageMove;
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

const zoomOf = (stage: HTMLElement) => stage.getBoundingClientRect().width / stage.offsetWidth || 1;
/** Where the stage is in the browser window, in the same (zoomed) CSS px as everything inside it. */
function originOf(stage: HTMLElement) {
  const zoom = zoomOf(stage);
  const box = stage.getBoundingClientRect();
  return { x: box.left / zoom, y: box.top / zoom };
}
const cardFor = (stage: HTMLElement, path: string) => stage.querySelector<HTMLElement>(`.deck-card[data-project-path="${path}"]`);
/** The top card's place, whichever way the wheel is turned. */
function cardRect(stage: HTMLElement, path: string): Rect | null {
  const card = cardFor(stage, path);
  const ring = stage.querySelector<HTMLElement>('.deck-ring');
  if (!card || !ring) return null;
  const { x, y } = originOf(stage);
  return { x: x + ring.offsetLeft + card.offsetLeft, y: y + ring.offsetTop + card.offsetTop, w: card.offsetWidth, h: card.offsetHeight };
}
function pageRect(stage: HTMLElement, page: HTMLElement): Rect {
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
export function usePageMove({ stageRef, move, path, expanded, closing, startsOpen, instant, onProgress, onOpened, onClosed }: Options) {
  const progress = useRef(startsOpen ? 1 : 0);
  const goal = useRef(startsOpen ? 1 : 0);
  const frame = useRef(0);
  const rects = useRef<{ card: Rect | null; page: Rect | null; bar: { x: number; y: number } | null }>({ card: null, page: null, bar: null });
  const ghost = useRef<HTMLElement | null>(null);
  const latest = useRef({ move, onProgress, onOpened, onClosed });
  latest.current = { move, onProgress, onOpened, onClosed };

  /** A copy of the card's face. It fades into the page on the way out and back over it on the way home. */
  const takeGhost = (stage: HTMLElement, cardPath: string) => {
    ghost.current?.remove();
    ghost.current = null;
    const card = cardFor(stage, cardPath);
    const face = card?.querySelector<HTMLElement>('.deck-card-face');
    if (!card || !face) return;
    const copy = document.createElement('div');
    copy.className = `${card.className} deck-ghost`;
    copy.setAttribute('aria-hidden', 'true');
    copy.style.width = `${card.offsetWidth}px`;
    copy.style.height = `${card.offsetHeight}px`;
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
    }
  }, [stageRef]);

  const holdCards = (stage: HTMLElement) => {
    const ring = stage.querySelector<HTMLElement>('.deck-ring');
    const { card, bar: barAt } = rects.current;
    if (!ring || !card) return;
    const { x, y } = originOf(stage);
    const values = [card.w, card.h, card.x - x, card.y - y, card.w * RING_RADIUS].map(value => `${value}px`);
    [...values, ghost.current?.querySelector<HTMLElement>('h1,h2')?.style.fontSize ?? ''].forEach((value, i) => ring.style.setProperty(HELD[i], value));
    const bar = stage.querySelector<HTMLElement>('.deck-wheel');
    if (bar && barAt) { bar.style.left = `${barAt.x - x}px`; bar.style.top = `${barAt.y - y}px`; }
  };

  const pose = (p: number) => {
    const stage = stageRef.current;
    const page = stage?.querySelector<HTMLElement>('.deck-window');
    const ring = stage?.querySelector<HTMLElement>('.deck-ring');
    const { card, page: full } = rects.current;
    if (!stage || !page || !ring || !full) return;
    const origin = originOf(stage);
    const kind = card ? latest.current.move : 'depth';
    stage.dataset.turning = String(kind === 'turn');
    page.style.visibility = '';
    page.style.willChange = 'transform, opacity, clip-path';
    Object.assign(page.style, { left: `${full.x - origin.x}px`, top: `${full.y - origin.y}px`, width: `${full.w}px`, height: `${full.h}px` });
    // The fan folds up behind the moves that belong to it, and stays open behind the rest.
    latest.current.onProgress(kind === 'card' || kind === 'turn' || kind === 'fan' ? p : 0);
    if ((kind === 'card' || kind === 'turn') && card) {
      const rect = mixRect(card, full, p);
      const radius = mix(10, 8, p);
      /** Two sides of one card, turning about the upright line through its middle: the card's face, then the page. */
      const turn = (element: HTMLElement, { w, h }: Rect, scale: number, degrees: number) => {
        element.style.backfaceVisibility = 'hidden';
        element.style.transform = `translate(${w / 2}px,${h / 2}px) perspective(${full.w * 1.6}px) rotateY(${degrees}deg) translate(${-w / 2}px,${-h / 2}px) scale(${scale})`;
      };
      const draw = (element: HTMLElement, width: number, height: number) => {
        const { scale, right, bottom } = fitInto(rect, width, height);
        element.style.transformOrigin = '0 0';
        element.style.transform = `scale(${scale})`;
        if (kind === 'turn') turn(element, rect, scale, element === page ? p * 180 - 180 : p * 180);
        // A card turning over keeps its shadow; everything else is trimmed to the shape it moves through.
        const spare = kind === 'turn' && element !== page ? -90 : 0;
        element.style.clipPath = `inset(${spare}px ${right > 0.5 ? right : spare}px ${bottom > 0.5 ? bottom : spare}px ${spare}px round ${radius / scale}px)`;
      };
      page.style.left = `${rect.x - origin.x}px`;
      page.style.top = `${rect.y - origin.y}px`;
      draw(page, full.w, full.h);
      const copy = ghost.current;
      if (copy) {
        if (!copy.isConnected) stage.append(copy);
        copy.style.left = page.style.left;
        copy.style.top = page.style.top;
        draw(copy, card.w, card.h);
        copy.style.opacity = kind === 'turn' ? '1' : String(1 - smoothBetween(0.08, 0.6, p));
      }
      ring.style.opacity = String(1 - smoothBetween(0.1, 0.9, p));
    } else if (kind === 'fan') {
      page.style.clipPath = fanClip(p, full.w, full.h);
      page.style.opacity = String(Math.min(1, p * 25));
      ring.style.opacity = String(1 - smoothBetween(0.35, 0.95, p));
    } else if (kind === 'iris' && card) {
      const x = card.x + card.w / 2 - full.x;
      const y = card.y + card.h / 2 - full.y;
      const reach = Math.hypot(Math.max(x, full.w - x), Math.max(y, full.h - y));
      page.style.clipPath = `circle(${(p * reach).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
      page.style.transformOrigin = `${x}px ${y}px`;
      page.style.transform = `scale(${mix(0.9, 1, p)})`;
      ring.style.opacity = String(1 - smoothBetween(0.45, 1, p));
      ring.style.transform = `scale(${mix(1, 1.04, p)})`;
    } else if (kind === 'sheet') {
      const drop = window.innerHeight / zoomOf(stage) - full.y + 40;
      page.style.transform = `translateY(${(1 - p) * drop}px)`;
      ring.style.opacity = String(1 - smoothBetween(0.3, 1, p));
      ring.style.transform = `scale(${mix(1, 0.93, p)})`;
    } else {
      page.style.opacity = String(smoothBetween(0.05, 0.75, p));
      page.style.transform = `scale(${mix(0.94, 1, p)})`;
      ring.style.opacity = String(1 - smoothBetween(0.35, 0.95, p));
      ring.style.transform = `scale(${mix(1, 1.07, p)})`;
    }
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
    if (ring) { ring.style.opacity = ''; ring.style.transform = ''; }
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
      else { rects.current.card = cardRect(stage, path); takeGhost(stage, path); }
    } else if (target === 0) {
      rects.current.card = cardRect(stage, path) ?? rects.current.card;
    }
    if (target === 1) holdCards(stage); else freeCards(stage);
    const { ms, curve } = pageMoves[latest.current.move];
    const ease = bezier(...curve);
    const from = progress.current;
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
