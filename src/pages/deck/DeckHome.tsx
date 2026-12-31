import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { DeckBackdrop, prefersStillBackdrop } from './DeckBackdrop';
import { deckPalettes, paletteFromSearch, paletteVars } from './deckPalettes';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Home, Mail, PanelLeftClose, PanelLeftOpen, Pause, Play, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmbeddedContext } from '@/components/case-study/EmbeddedContext';
import {
  DECK_TIMING, deckProjects, deckRouteFor, deckUrlFor, filterDeck, planDeckMove, resolveDeckLink, restingPositions, rotateDeck, stepDeck,
  type CardPositions, type DeckFilter, type DeckRoute, type DeckPage, type DeckProject, type DeckView,
} from './deckModel';
import { caseStudyContent, pageContent } from './deckContent';
import './deck.css';

const filters: { id: DeckFilter; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'product', label: 'Product Design' },
  { id: 'personal', label: 'Personal / AI' }, { id: 'visual', label: 'Visual / Graphic' },
];
const projectPaths = deckProjects.map(project => project.path);

/** Timings in ms; deck.css uses the same values. */
const ZOOM_MS = 1100;
const SLIDE_MS = 750;
const HINT_MS = 900;
/** Sideways scroll over the cards: a soft scroll (this much travel) moves one card... */
const WHEEL_STEP_PX = 60;
/** ...and each further stretch of this much travel in the same gesture moves one more, so a strong scroll keeps going. */
const WHEEL_MORE_PX = 260;
/** A pause this long between wheel events starts a new gesture (trackpad momentum keeps one gesture going). */
const WHEEL_GAP_MS = 220;
/** Moving from the nav toward the cards: items crossed on the way wait this long before they take over the deck. */
const AIM_MS = 260;
/** A touch swipe this long moves one card; each further stretch of SWIPE_MORE_PX moves one more. */
const SWIPE_PX = 40;
const SWIPE_MORE_PX = 140;
/** Scrolling up this far past the top of an open case study (in a gesture that began at the top) returns to the deck. */
const CLOSE_OVERSCROLL_PX = 160;

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;
/** Plain left click without modifiers, so new-tab and download gestures keep their usual behavior. */
const isPlainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

const MOTION_KEY = 'deck-background-motion';
/** Storage can be blocked (private windows), in which case the choice lasts for the visit. */
const readMotionChoice = () => { try { const saved = localStorage.getItem(MOTION_KEY); return saved === null ? null : saved === 'on'; } catch { return null; } };
const saveMotionChoice = (on: boolean) => { try { localStorage.setItem(MOTION_KEY, on ? 'on' : 'off'); } catch { /* lasts for the visit */ } };

type WindowTarget = { view: Exclude<DeckView, 'deck'>; path: string };
type Sheet = WindowTarget & { id: number; motion: 'still' | 'leave' | 'enter' };
const targetKey = (target: WindowTarget) => (target.view === 'project' ? target.path : target.view);

/** A deck card: a project, or the About/Contact page card that joins the end of the deck. */
type DeckCard = (DeckProject & { page?: undefined }) | {
  page: DeckPage; category: 'page'; path: string; title: string; meta: string; description: string; image?: string;
};
const pageCards: DeckCard[] = (['about', 'contact'] as const).map(page => {
  const { title, path, meta, description, image } = pageContent[page];
  return { page, category: 'page', path, title, meta, description, image };
});

export default function DeckHome() {
  const location = useLocation();
  const navigate = useNavigate();
  /** The URL the page loaded at decides what opens first: a shared case-study link opens that case study in the window. */
  const [initialRoute] = useState<DeckRoute>(() => deckRouteFor(location.pathname, projectPaths) ?? { view: 'deck' });
  /** ?palette=... previews a palette and shows the switcher; visitors never see it. */
  const [palette, setPalette] = useState(() => paletteFromSearch(location.search));
  const [choosingPalette] = useState(() => new URLSearchParams(location.search).has('palette'));
  /** WCAG 2.2.2: background motion that keeps going needs a way to stop it. The choice is remembered. */
  const [moving, setMoving] = useState(() => readMotionChoice() ?? !prefersStillBackdrop());
  const toggleMotion = () => { saveMotionChoice(!moving); setMoving(!moving); };
  const [filter, setFilter] = useState<DeckFilter>('all');
  const [selectedPath, setSelectedPath] = useState(initialRoute.view === 'project' ? initialRoute.path : deckProjects[0]?.path ?? '');
  const [displayedPath, setDisplayedPath] = useState(selectedPath);
  const [view, setView] = useState<DeckView>(initialRoute.view);
  const [closing, setClosing] = useState(false);
  const [collapsed, setCollapsed] = useState(initialRoute.view !== 'deck');
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [hint, setHint] = useState<'none' | 'down' | 'up'>('none');
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const previousView = useRef<DeckView>('deck');
  const focusSheetNext = useRef(false);
  const slideDirection = useRef<1 | -1 | null>(null);
  const sheetId = useRef(0);
  const pointerDownOutside = useRef(false);
  const hintArmed = useRef({ down: true, up: false });
  const hintChangedAt = useRef(0);
  const listBaseHeight = useRef(0);
  const stageRef = useRef<HTMLElement>(null);
  const wheelGesture = useRef({ travel: 0, steps: 0, last: 0, atTop: false });
  const wheelPath = useRef('');
  /** A swipe ends with a click on the card under the finger; this swallows it. */
  const suppressClick = useRef(false);
  const pointerTrail = useRef<{ x: number; y: number; t: number }[]>([]);
  const aimTimer = useRef(0);
  const aimAction = useRef<(() => void) | null>(null);
  const expanded = view !== 'deck';

  const visibleProjects = useMemo(() => filterDeck(deckProjects, filter), [filter]);
  // The deck shows displayedPath, which walks one card at a time toward selectedPath.
  const deckCards = useMemo<DeckCard[]>(() => [...visibleProjects, ...pageCards], [visibleProjects]);
  const orderedProjects = useMemo(() => rotateDeck(deckCards, displayedPath), [deckCards, displayedPath]);
  const front = orderedProjects[0];
  /** The project the window and pager use. With a page card in front it falls back to the first project. */
  const selected = visibleProjects.find(project => project.path === selectedPath) ?? visibleProjects[0];
  const titleFor = (path: string | undefined) => deckProjects.find(project => project.path === path)?.title ?? '';
  const prevPath = selected ? stepDeck(visibleProjects, selected.path, -1) : undefined;
  const nextPath = selected ? stepDeck(visibleProjects, selected.path, 1) : undefined;

  // ---- Card moves: every new selection starts its move at once, from wherever the cards are.
  const busyUntil = useRef(0);
  const planId = useRef(0);
  /** The collapsed-nav description waits for the current card move to finish, then 700ms more. */
  const [descriptionDelay, setDescriptionDelay] = useState(700);
  const moveDirection = useRef<1 | -1>(1);
  /** Set by sideways scroll, which wraps around the deck: past the last card it keeps moving forward, never restacks. */
  const forcedDirection = useRef<1 | -1 | null>(null);
  useEffect(() => {
    if (displayedPath === selectedPath) return;
    const advance = () => {
      const from = deckCards.findIndex(card => card.path === displayedPath);
      const to = deckCards.findIndex(card => card.path === selectedPath);
      moveDirection.current = forcedDirection.current ?? (to < from ? -1 : 1);
      forcedDirection.current = null;
      setDisplayedPath(selectedPath);
    };
    advance();
  }, [displayedPath, selectedPath, deckCards]);

  const orderKey = orderedProjects.map(project => project.path).join('|');
  const [positions, setPositions] = useState<CardPositions>(() => restingPositions(orderedProjects.map(project => project.path)));
  const previousOrder = useRef(orderKey);
  const motionTimers = useRef<number[]>([]);
  useLayoutEffect(() => {
    const before = previousOrder.current.split('|');
    const after = orderKey.split('|');
    previousOrder.current = orderKey;
    motionTimers.current.forEach(timer => window.clearTimeout(timer));
    motionTimers.current = [];
    const id = ++planId.current;
    if (reducedMotion() || expanded) {
      setPositions(restingPositions(after)); busyUntil.current = 0; setDescriptionDelay(700);
      return;
    }
    const plan = planDeckMove(before, after, moveDirection.current, DECK_TIMING);
    busyUntil.current = Date.now() + plan.duration;
    setDescriptionDelay(plan.duration + 700);
    // A card already sliding off the bottom keeps going and is parked out of sight later, rather than drifting
    // back up behind the stack when a new hover interrupts its move.
    const start = { ...plan.start };
    const parked: CardPositions = {};
    Object.entries(plan.start).forEach(([path, target]) => {
      const now = positions[path];
      if (now?.shift === 'bottom' && target.shift === 'none' && target.index > 4) {
        start[path] = now;
        parked[path] = { ...target, delay: 0, duration: 0 };
      }
    });
    setPositions(start);
    const { next } = plan;
    const settle = plan.settle || Object.keys(parked).length ? { ...plan.settle, ...parked } : undefined;
    // A newer move cancels this one's follow-up steps.
    if (next) requestAnimationFrame(() => requestAnimationFrame(() => { if (planId.current === id) setPositions(current => ({ ...current, ...next })); }));
    if (settle) motionTimers.current.push(window.setTimeout(() => setPositions(current => ({ ...current, ...settle })), plan.duration));
    // expanded is read for the current move only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderKey]);
  useEffect(() => () => motionTimers.current.forEach(timer => window.clearTimeout(timer)), []);

  // ---- Window sheets: next slides the current page away, previous slides the earlier page back on top.
  const windowTarget: WindowTarget | undefined = view === 'deck' ? undefined : { view, path: selectedPath };
  const windowKey = windowTarget ? targetKey(windowTarget) : '';
  useEffect(() => {
    if (!windowTarget) return;
    setSheets(current => {
      const settled = current.find(sheet => sheet.motion === 'enter') ?? current.find(sheet => sheet.motion !== 'leave');
      const id = ++sheetId.current;
      if (!settled || reducedMotion()) return [{ ...windowTarget, id, motion: 'still' }];
      if (targetKey(settled) === windowKey) return current;
      const order = (target: WindowTarget) => target.view === 'project' ? visibleProjects.findIndex(project => project.path === target.path) : visibleProjects.length + (target.view === 'about' ? 0 : 1);
      const direction = slideDirection.current ?? (order(windowTarget) >= order(settled) ? 1 : -1);
      slideDirection.current = null;
      const base = { ...settled, motion: 'still' as const };
      return direction === 1
        ? [{ ...windowTarget, id, motion: 'still' }, { ...base, motion: 'leave' }]
        : [base, { ...windowTarget, id, motion: 'enter' }];
    });
    // windowTarget is derived from windowKey and view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [windowKey]);
  useEffect(() => {
    if (sheets.length < 2) return;
    const timer = window.setTimeout(() => setSheets(current => {
      const kept = current.find(sheet => sheet.motion === 'enter') ?? current.find(sheet => sheet.motion !== 'leave');
      return kept ? [{ ...kept, motion: 'still' }] : current;
    }), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [sheets]);
  const finalSheet = sheets.find(sheet => sheet.motion === 'enter') ?? sheets.find(sheet => sheet.motion !== 'leave');

  // ---- Actions
  const close = useCallback(() => {
    if (view === 'deck' || closing) return;
    setCollapsed(false);
    if (reducedMotion()) { setView('deck'); setSheets([]); return; }
    setClosing(true);
  }, [view, closing]);
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => { setView('deck'); setSheets([]); setClosing(false); }, ZOOM_MS);
    return () => window.clearTimeout(timer);
  }, [closing]);
  const open = (path: string) => { setSelectedPath(path); setView('project'); setCollapsed(true); };
  const openPage = (next: DeckPage) => { setView(next); setCollapsed(true); };
  /** A card opens its project, or its page for the About/Contact cards. */
  const openCard = (card: DeckCard) => { if (card.page) openPage(card.page); else open(card.path); };
  /** Hovering or focusing About/Contact brings its card to the front of the deck. */
  const previewPage = (page: DeckPage) => { if (!expanded) setSelectedPath(pageContent[page].path); };
  const chooseFilter = (next: DeckFilter) => {
    const first = filterDeck(deckProjects, next)[0]?.path ?? '';
    setFilter(next); setSelectedPath(first); setDisplayedPath(first); close();
  };
  const step = (delta: 1 | -1) => {
    const path = delta === 1 ? nextPath : prevPath;
    if (!path) return;
    slideDirection.current = delta;
    setSelectedPath(path); setView('project');
  };
  // ---- Shareable URLs: the address bar follows what the window shows, and back/forward or a pasted link move the deck.
  const stateUrl = deckUrlFor(view === 'deck' || closing ? { view: 'deck' } : view === 'project' ? { view: 'project', path: selectedPath } : { view });
  const syncedUrl = useRef(stateUrl);
  /** True while the open window's history entry was pushed on top of the deck's, so closing can go back to it. */
  const pushedFromDeck = useRef(false);
  useEffect(() => {
    if (stateUrl === syncedUrl.current) return;
    const from = syncedUrl.current;
    syncedUrl.current = stateUrl;
    if (from === '/' && stateUrl !== '/') { pushedFromDeck.current = true; navigate(stateUrl); return; }
    if (stateUrl === '/' && pushedFromDeck.current && window.history.state?.idx > 0) { pushedFromDeck.current = false; navigate(-1); return; }
    navigate(stateUrl, { replace: true });
  }, [stateUrl, navigate]);
  useEffect(() => {
    const route = deckRouteFor(location.pathname, projectPaths);
    if (!route) return;
    const url = deckUrlFor(route);
    if (url === syncedUrl.current) return;
    const from = syncedUrl.current;
    syncedUrl.current = url;
    if (route.view === 'deck') { pushedFromDeck.current = false; close(); return; }
    // Forward from the deck lands on the entry above it, so closing can step back again.
    if (from === '/') pushedFromDeck.current = true;
    focusSheetNext.current = true;
    setCollapsed(true);
    if (route.view === 'project') {
      if (!visibleProjects.some(project => project.path === route.path)) setFilter('all');
      setSelectedPath(route.path); setView('project');
    } else {
      setView(route.view);
    }
    // Only a URL change moves the deck here; state changes move the URL in the effect above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);
  const windowName = view === 'project' ? titleFor(selectedPath) : view === 'deck' ? '' : pageContent[view].title;
  useEffect(() => {
    const previous = document.title;
    if (windowName) document.title = `${windowName} · Daniel Ortiz-Wills`;
    return () => { document.title = previous; };
  }, [windowName]);

  const onPageLink = (event: MouseEvent, next: DeckPage) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    openPage(next);
  };

  /** Keep internal links inside the window: deck projects, About and Contact open in place; listings return to the deck. */
  const onContentClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || !isPlainClick(event) || !(event.target instanceof Element)) return;
    const anchor = event.target.closest('a');
    if (!anchor || (anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return;
    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    const intent = resolveDeckLink(url.pathname, projectPaths);
    if (intent.kind === 'leave') return;
    event.preventDefault();
    focusSheetNext.current = true;
    if (intent.kind === 'project') {
      if (!visibleProjects.some(project => project.path === intent.path)) setFilter('all');
      setSelectedPath(intent.path); setView('project');
    } else if (intent.kind === 'page') {
      setView(intent.page);
    } else {
      chooseFilter(intent.filter);
    }
  };

  /** Clicking anywhere outside the window, pager and navigation closes the window. */
  const isOutside = (target: EventTarget | null) => target instanceof Element && !target.closest('.deck-window,.deck-pager,.deck-sidebar,.deck-brand a,.deck-brand button,.deck-palettes');
  const onRootPointerDown = (event: MouseEvent) => { pointerDownOutside.current = event.button === 0 && isOutside(event.target); };
  const onRootClick = (event: MouseEvent) => {
    if (expanded && pointerDownOutside.current && isOutside(event.target)) close();
    pointerDownOutside.current = false;
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  // ---- Focus: into the window when it opens, back to the matching control after it closes.
  useEffect(() => {
    const was = previousView.current;
    previousView.current = view;
    if (was === 'deck' && view !== 'deck') focusSheetNext.current = true;
    if (was !== 'deck' && view === 'deck') {
      const controls = Array.from(navRef.current?.querySelectorAll<HTMLElement>('[data-nav-path],[data-nav-view]') ?? []);
      const target = controls.find(control => (was === 'about' || was === 'contact') ? control.dataset.navView === was : control.dataset.navPath === selectedPath);
      target?.focus({ preventScroll: true });
    }
  }, [view, selectedPath]);
  useEffect(() => {
    if (!focusSheetNext.current) return;
    focusSheetNext.current = false;
    sheetRef.current?.focus({ preventScroll: true });
  }, [finalSheet?.id]);

  useEffect(() => { wheelPath.current = selectedPath; }, [selectedPath]);
  /** Step the deck by count cards in one direction, wrapping around (sideways scroll and touch swipes). */
  const stepCards = (delta: 1 | -1, count: number) => {
    let path = wheelPath.current;
    for (let i = 0; i < count; i++) path = stepDeck(deckCards, path, delta) ?? path;
    if (!path || path === wheelPath.current) return;
    wheelPath.current = path;
    forcedDirection.current = delta;
    setSelectedPath(path);
    listRef.current?.querySelector<HTMLElement>(`[data-nav-path="${path}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  // ---- Sideways scroll over the cards steps through the deck: one card for a soft scroll, more as it keeps going.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (event: WheelEvent) => {
      const gesture = wheelGesture.current;
      const now = performance.now();
      const vertical = Math.abs(event.deltaY) > Math.abs(event.deltaX);
      if (expanded) {
        // Past the top of a case study: keep scrolling up and the window returns to the deck.
        const sheet = sheetRef.current;
        if (!vertical || !sheet || closing) return;
        if (now - gesture.last > WHEEL_GAP_MS) { gesture.travel = 0; gesture.atTop = sheet.scrollTop <= 0; }
        gesture.last = now;
        if (event.deltaY > 0 || !gesture.atTop || sheet.scrollTop > 0) { gesture.travel = 0; gesture.atTop = gesture.atTop && sheet.scrollTop <= 0 && event.deltaY <= 0; return; }
        gesture.travel -= event.deltaY;
        if (gesture.travel >= CLOSE_OVERSCROLL_PX) { gesture.travel = 0; gesture.atTop = false; close(); }
        return;
      }
      // Vertical scroll over the deck is left to the page; cards open only by click or tap.
      if (vertical) return;
      event.preventDefault();
      // A pause, or a change of direction, starts a new gesture.
      if (now - gesture.last > WHEEL_GAP_MS || Math.sign(event.deltaX) !== Math.sign(gesture.travel || event.deltaX)) { gesture.travel = 0; gesture.steps = 0; }
      gesture.last = now;
      gesture.travel += event.deltaX;
      const distance = Math.abs(gesture.travel);
      const due = distance < WHEEL_STEP_PX ? 0 : 1 + Math.floor((distance - WHEEL_STEP_PX) / WHEEL_MORE_PX);
      if (due <= gesture.steps) return;
      const delta = gesture.travel > 0 ? 1 : -1;
      gesture.steps += 1;
      stepCards(delta, 1);
    };
    // Touch: swipe left for the next card, right for the previous; a longer swipe moves more cards.
    let swipe: { id: number; x: number; y: number } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' || expanded) return;
      swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!swipe || swipe.id !== event.pointerId) return;
      const dx = event.clientX - swipe.x;
      const dy = event.clientY - swipe.y;
      swipe = null;
      if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      suppressClick.current = true;
      window.setTimeout(() => { suppressClick.current = false; }, 400);
      stepCards(dx < 0 ? 1 : -1, 1 + Math.floor((Math.abs(dx) - SWIPE_PX) / SWIPE_MORE_PX));
    };
    const onPointerCancel = () => { swipe = null; };
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerCancel);
    return () => {
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointercancel', onPointerCancel);
    };
  // close and stepCards read current state; the listener is rebuilt whenever that state changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded, closing, deckCards, front]);

  // ---- Pointer aim: crossing other projects on the way from the nav to the cards does not change the deck.
  const onNavPointerMove = (event: ReactPointerEvent) => {
    const trail = pointerTrail.current;
    trail.push({ x: event.clientX, y: event.clientY, t: event.timeStamp });
    while (trail.length > 1 && event.timeStamp - trail[0].t > 100) trail.shift();
    // A pending hover waits while the pointer keeps heading for the cards, and applies as soon as it stops or turns.
    const action = aimAction.current;
    if (!action) return;
    window.clearTimeout(aimTimer.current);
    if (headingToCards()) aimTimer.current = window.setTimeout(runAim, AIM_MS);
    else runAim();
  };
  const runAim = () => {
    const action = aimAction.current;
    aimAction.current = null;
    action?.();
  };
  /** True while the pointer is heading right, into the cone from where it was toward the left edge of the cards. */
  const headingToCards = () => {
    const stage = stageRef.current?.getBoundingClientRect();
    const trail = pointerTrail.current;
    if (!stage || trail.length < 2) return false;
    const from = trail[0];
    const to = trail[trail.length - 1];
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    if (dx < 3 || stage.left <= from.x) return false;
    const slope = dy / dx;
    return slope >= (stage.top - from.y) / (stage.left - from.x) && slope <= (stage.bottom - from.y) / (stage.left - from.x);
  };
  const selectFromNav = (item: HTMLElement, path: string) => {
    window.clearTimeout(aimTimer.current);
    forcedDirection.current = null;
    onItemHover(item);
    if (!expanded) setSelectedPath(path);
  };
  /** Run a hover action now, or, while the pointer is on its way to the cards, only if it rests here a moment. */
  const whenAimed = (action: () => void) => {
    window.clearTimeout(aimTimer.current);
    aimAction.current = null;
    if (!expanded && headingToCards()) { aimAction.current = action; aimTimer.current = window.setTimeout(runAim, AIM_MS); }
    else action();
  };
  const cancelAim = () => { window.clearTimeout(aimTimer.current); aimAction.current = null; };
  useEffect(() => () => window.clearTimeout(aimTimer.current), []);


  // ---- Navigation scroll hint: grow the list to reveal more projects below (or above, once at the bottom).
  const setHintState = (next: 'none' | 'down' | 'up') => {
    setHint(current => { if (current !== next) hintChangedAt.current = Date.now(); return next; });
  };
  const onItemHover = (item: HTMLElement) => {
    const list = listRef.current;
    if (!list || !canHover() || list.scrollHeight <= list.clientHeight + 1 || getComputedStyle(list).display === 'flex') { setHintState('none'); return; }
    const items = Array.from(list.querySelectorAll<HTMLElement>('[data-nav-path]'));
    if (hint === 'none' || !listBaseHeight.current) listBaseHeight.current = list.clientHeight;
    const baseHeight = listBaseHeight.current;
    const baseTop = hint === 'up' ? list.scrollHeight - baseHeight : list.scrollTop;
    const visible = items.map((el, index) => ({ index, top: el.offsetTop - list.offsetTop, bottom: el.offsetTop - list.offsetTop + el.offsetHeight }))
      .filter(entry => entry.top >= baseTop - 1 && entry.bottom <= baseTop + baseHeight + 1).map(entry => entry.index);
    const index = items.indexOf(item);
    if (!visible.length || index < 0) return;
    if (hintArmed.current.down && index >= visible[visible.length - 1] - 2) setHintState('down');
    else if (hintArmed.current.up && index <= visible[0] + 2) setHintState('up');
    else setHintState('none');
  };
  const onListScroll = () => {
    const list = listRef.current;
    if (!list || Date.now() - hintChangedAt.current < HINT_MS + 100) return;
    setHintState('none');
    hintArmed.current = { down: list.scrollTop <= 1, up: list.scrollTop + list.clientHeight >= list.scrollHeight - 1 };
  };

  const page = windowTarget && windowTarget.view !== 'project' ? pageContent[windowTarget.view] : undefined;
  const windowTitle = page ? page.title : selected?.title ?? '';
  const renderSheetContent = (sheet: Sheet) => {
    if (sheet.view !== 'project') { const Page = pageContent[sheet.view].Component; return <Page />; }
    const Content = caseStudyContent[sheet.path];
    return Content ? <Content /> : <p className="deck-window-fallback">{titleFor(sheet.path)}</p>;
  };

  return (
    <main className="portfolio-deck" style={paletteVars(palette) as CSSProperties} onMouseDown={onRootPointerDown} onClick={onRootClick}>
      <DeckBackdrop palette={palette} moving={moving} />
      <header className="deck-brand"><Link to="/">D. Ortiz-Wills</Link><span>Collaborator • Idea Generator • Practical Designer</span>
        <Button variant="ghost" className="deck-motion" aria-label={moving ? 'Pause background motion' : 'Play background motion'} title={moving ? 'Pause background motion' : 'Play background motion'} onClick={toggleMotion}>{moving ? <Pause /> : <Play />}</Button>
      </header>
      {choosingPalette && <div className="deck-palettes" role="group" aria-label="Preview a palette">
        {deckPalettes.map(item => <button key={item.id} type="button" aria-pressed={item.id === palette.id} onClick={() => setPalette(item)}>
          <span className="deck-palette-dots" aria-hidden="true">{Object.entries(item.swatches).map(([slot, { fill }]) => <i key={slot} style={{ background: fill }} />)}</span>{item.name}
        </button>)}
      </div>}
      <div className={`deck-layout ${collapsed ? 'is-collapsed' : ''}`}>
        <aside className={`deck-sidebar hint-${hint}`}>
          <div className="deck-filters" role="group" aria-label="Filter projects">
            {filters.map(item => <Button key={item.id} variant="ghost" className="deck-filter" aria-pressed={filter === item.id} onClick={() => chooseFilter(item.id)}>{item.label}</Button>)}
          </div>
          <nav className="deck-nav" aria-label="Portfolio projects" ref={navRef} onPointerMove={onNavPointerMove}>
            <Button variant="ghost" className="deck-collapse" aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} title={collapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={() => { setDescriptionDelay(Math.max(0, busyUntil.current - Date.now()) + 700); setCollapsed(value => !value); }}>
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}<span className="deck-collapse-label">Collapse navigation</span>
            </Button>
            <div className="deck-list-wrap">
            <div className="deck-project-list" ref={listRef} onScroll={onListScroll} onMouseLeave={() => setHintState('none')}>
              {visibleProjects.map((project, index) => <Button key={project.path} variant="ghost" className={`deck-nav-item deck-${project.category}`} data-nav-path={project.path} aria-label={project.title} aria-current={selectedPath === project.path ? 'true' : undefined} title={collapsed ? `${project.title} — ${project.meta}` : undefined}
                onMouseEnter={event => { const item = event.currentTarget; whenAimed(() => selectFromNav(item, project.path)); }}
                onMouseLeave={cancelAim}
                onFocus={() => { if (!expanded) setSelectedPath(project.path); }}
                onClick={() => { if (expanded) slideDirection.current = null; open(project.path); }}>
                <span className="deck-badge" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="deck-nav-label"><strong>{project.title}</strong><small>{project.meta}</small></span>
              </Button>)}
            </div>
            </div>
            <div className="deck-nav-footer">
              <Button asChild variant="ghost"><Link to="/about" title="About me" data-nav-view="about" aria-current={view === 'about' ? 'page' : undefined} onMouseEnter={() => whenAimed(() => previewPage('about'))} onMouseLeave={cancelAim} onFocus={() => previewPage('about')} onClick={event => onPageLink(event, 'about')}><User /><span className="deck-link-label">About me</span></Link></Button>
              <Button asChild variant="ghost"><Link to="/contact" title="Contact me" data-nav-view="contact" aria-current={view === 'contact' ? 'page' : undefined} onMouseEnter={() => whenAimed(() => previewPage('contact'))} onMouseLeave={cancelAim} onFocus={() => previewPage('contact')} onClick={event => onPageLink(event, 'contact')}><Mail /><span className="deck-link-label">Contact me</span></Link></Button>
            </div>
          </nav>
        </aside>
        <section ref={stageRef} className={`deck-stage ${expanded && !closing ? 'is-expanded' : ''}`} aria-label={expanded ? windowTitle : 'Project preview'}
          data-active-path={front?.path} data-selected-path={selectedPath} data-expanded={expanded} data-view={view}>
          {/* Rendered in canonical order: reordering DOM nodes would cancel their CSS transitions. */}
          {deckCards.map(project => {
            const order = orderedProjects.indexOf(project);
            const position = positions[project.path] ?? { index: order, shift: 'none', delay: 0, duration: 0 };
            const isFront = order === 0;
            return <article key={project.path}
              className={`deck-card deck-${project.category} ${isFront ? 'is-front' : ''} ${position.index > 4 ? 'is-hidden' : ''} ${position.shift !== 'none' ? `is-shift-${position.shift}` : ''} ${position.duration === 0 ? 'is-instant' : ''}`}
              style={{ '--deck-index': position.index, '--deck-delay': `${position.delay}ms`, '--deck-duration': `${position.duration}ms` } as CSSProperties} aria-hidden={!isFront || expanded} data-project-path={project.path}
              onClick={!isFront && !expanded ? () => { if (!suppressClick.current) setSelectedPath(project.path); } : undefined}>
              <div className="deck-card-header"><span className="deck-window-dots"><i /><i /><i /></span><span className="deck-window-title">{project.meta}</span></div>
              <div className="deck-card-body">
                <div className={`deck-art ${project.page ? `deck-art-${project.page}` : ''}`}>
                  {project.page
                    ? <div className="deck-page-face">
                        {project.image ? <img src={project.image} alt="" loading="lazy" decoding="async" /> : <Mail aria-hidden="true" />}
                        <p>{project.description}</p>
                      </div>
                    : <img src={project.image} alt={project.title} loading={order < 5 ? 'eager' : 'lazy'} decoding="async" />}
                </div>
                <div className="deck-card-caption">{isFront ? <h1>{project.title}</h1> : <h2>{project.title}</h2>}</div>
              </div>
              {!expanded && isFront && <Button variant="ghost" className="deck-open-preview" aria-label={`Expand ${project.title}`} onClick={() => { if (!suppressClick.current) openCard(project); }} />}
            </article>;
          })}
          {collapsed && !expanded && front && <p className="deck-description" key={front.path} aria-live="polite" style={{ animationDelay: `${descriptionDelay}ms` }}>{front.description}</p>}
          {expanded && windowTarget && <article className={`deck-window ${page ? 'is-page' : `deck-${selected?.category ?? 'product'}`} ${closing ? 'is-closing' : ''}`} aria-label={windowTitle}>
            <div className="deck-card-header">
              <span className="deck-window-dots"><Button variant="ghost" className="deck-exit" aria-label="Return to project deck" title="Return to project deck" onClick={close} /><i /><i /></span>
              <span className="deck-window-title">{page ? page.title : selected?.meta}</span>
              <span className="deck-window-actions">
                <Button variant="ghost" className="deck-window-action" aria-pressed={view === 'contact'} onClick={() => openPage('contact')}><Mail /><span>Contact me</span></Button>
              </span>
            </div>
            <div className="deck-sheets">
              {sheets.map(sheet => {
                const isFinal = sheet.id === finalSheet?.id;
                const label = sheet.view === 'project' ? titleFor(sheet.path) : pageContent[sheet.view].title;
                return <div key={sheet.id} ref={isFinal ? sheetRef : undefined} className={`deck-sheet deck-embedded is-${sheet.motion}`} tabIndex={-1} role="region" aria-label={label}
                  aria-hidden={!isFinal} onClickCapture={onContentClick}>
                  <EmbeddedContext.Provider value>{renderSheetContent(sheet)}</EmbeddedContext.Provider>
                </div>;
              })}
            </div>
          </article>}
          {expanded && <nav className={`deck-pager ${closing ? 'is-closing' : ''}`} aria-label="Project pager">
            <div className="deck-pager-side is-prev">
              <Button variant="ghost" className="deck-pager-step" aria-label={`Previous project: ${titleFor(prevPath)}`} title={titleFor(prevPath)} onClick={() => step(-1)}><ArrowLeft className="deck-pager-arrow" /><span className="deck-pager-label" aria-hidden="true">Previous</span></Button>
            </div>
            <Button variant="ghost" className="deck-pager-home" aria-label="Home: return to project deck" title="Return to project deck" onClick={close}><Home /></Button>
            <div className="deck-pager-side is-next">
              <Button variant="ghost" className="deck-pager-step" aria-label={`Next project: ${titleFor(nextPath)}`} title={titleFor(nextPath)} onClick={() => step(1)}><span className="deck-pager-label" aria-hidden="true">Next</span><ArrowRight className="deck-pager-arrow" /></Button>
            </div>
          </nav>}
        </section>
      </div>
    </main>
  );
}
