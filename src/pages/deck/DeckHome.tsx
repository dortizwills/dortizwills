import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { DeckBackdrop, prefersStillBackdrop } from './DeckBackdrop';
import { deckPalette, paletteVars } from './deckPalettes';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowRight, Home, Mail, PanelLeftClose, PanelLeftOpen, Pause, Play, User, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmbeddedContext } from '@/components/case-study/EmbeddedContext';
import {
  deckProjects, deckRouteFor, deckUrlFor, filterDeck, resolveDeckLink, stepDeck,
  type DeckFilter, type DeckRoute, type DeckPage, type DeckProject, type DeckView,
} from './deckModel';
import { useFilterRow } from './useFilterRow';
import { useSeeMore } from './useSeeMore';
import { caseStudyContent, pageContent } from './deckContent';
import { DeckWheel, type DeckWheelHandle } from './DeckWheel';
import { cardPose, WHEEL, wheelCopies, type DeckMotion } from './deckWheel';
import { useDeckWheel } from './useDeckWheel';
import { useCardHover, type HoverPlace } from './useCardHover';
import type { HoverStyle } from './cardHover';
import { comparing, HoverCompare } from './HoverCompare';
import { fanAngle, mix, PAGE_TURN, type Rect } from './deckMotion';
import { useDeckIntro } from './useDeckIntro';
import { originOf, pageRect, usePageMove } from './usePageMove';
import './deck.css';

const filters: { id: DeckFilter; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'product', label: 'Product Design' },
  { id: 'personal', label: 'Personal / AI' }, { id: 'visual', label: 'Visual / Graphic' },
];
const projectPaths = deckProjects.map(project => project.path);

/** Timings in ms; deck.css uses the same values. */
const SLIDE_MS = 750;
/** About or Contact rising in front of a project, and lowering again. Going straight home, it only fades. */
const LAYER_MS = 750;
const LAYER_FADE_MS = 300;
/** A pause this long between wheel events starts a new gesture (trackpad momentum keeps one gesture going). */
const WHEEL_GAP_MS = 220;
/** Moving from the nav toward the cards: items crossed on the way wait this long before they take over the deck. */
const AIM_MS = 260;
/** A page taller than the window by more than this really scrolls, so up/down scrolling over the cards stays with it. */
const PAGE_SCROLL_PX = 60;
/** A touch counts as a swipe after moving this far sideways; this share of the cards' width then turns one card. */
const SWIPE_PX = 10;
const SWIPE_CARD = 0.6;
/** Space between the filter row and the nav, as in deck.css. */
const FILTERS_GAP_PX = 16;
/** Room the See more button takes over the bottom of the project list. */
const SEE_MORE_PX = 48;
/** How far the fan folds up behind an open page: 1 is not at all. */
const FAN_BEHIND_PAGE = 0.45;
/** Scrolling up this far past the top of an open case study (in a gesture that began at the top) returns to the deck. */
const CLOSE_OVERSCROLL_PX = 160;

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
const viewLabel = (card: DeckCard) => (card.page === 'about' ? 'Read more' : card.page === 'contact' ? 'Say hello' : 'View project');
const pageCards: DeckCard[] = (['about', 'contact'] as const).map(page => {
  const { title, path, meta, description, image } = pageContent[page];
  return { page, category: 'page', path, title, meta, description, image };
});

export default function DeckHome() {
  const location = useLocation();
  const navigate = useNavigate();
  /** The URL the page loaded at decides what opens first: a shared case-study link opens that case study in the window. */
  const [initialRoute] = useState<DeckRoute>(() => deckRouteFor(location.pathname, projectPaths) ?? { view: 'deck' });
  /** WCAG 2.2.2: background motion that keeps going needs a way to stop it. The choice is remembered. */
  const [moving, setMoving] = useState(() => readMotionChoice() ?? !prefersStillBackdrop());
  const toggleMotion = () => { saveMotionChoice(!moving); setMoving(!moving); };
  const [filter, setFilter] = useState<DeckFilter>('all');
  const [selectedPath, setSelectedPath] = useState(initialRoute.view === 'project' ? initialRoute.path : deckProjects[0]?.path ?? '');
  const [view, setView] = useState<DeckView>(initialRoute.view);
  const [closing, setClosing] = useState(false);
  /** A page is on its way open. While it opens or closes the layout has already changed, and only the page itself moves. */
  const [opening, setOpening] = useState(false);
  const shifting = opening || closing;
  const [collapsed, setCollapsed] = useState(initialRoute.view !== 'deck');
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const previousView = useRef<DeckView>('deck');
  const focusSheetNext = useRef(false);
  const slideDirection = useRef<1 | -1 | null>(null);
  const sheetId = useRef(0);
  const pointerDownOutside = useRef(false);
  const stageRef = useRef<HTMLElement>(null);
  const wheelGesture = useRef({ travel: 0, last: 0, atTop: false });
  /** A swipe ends with a click on the card under the finger; this swallows it. */
  const suppressClick = useRef(false);
  const pointerTrail = useRef<{ x: number; y: number; t: number }[]>([]);
  const aimTimer = useRef(0);
  const aimAction = useRef<(() => void) | null>(null);
  const expanded = view !== 'deck';
  /**
   * About or Contact opened from a project: a layer in front of it. The project stays mounted underneath, so leaving the layer
   * shows it exactly as it was, scroll position included. Opened from the deck, the pages use the window itself (`view`).
   */
  const [layer, setLayer] = useState<{ page: DeckPage; leaving: false | 'exit' | 'home' } | null>(null);
  const over = layer && !layer.leaving ? layer.page : undefined;
  const layerRef = useRef<HTMLDivElement>(null);
  const layerOpener = useRef<Element | null>(null);
  const leaveLayer = useCallback((how: 'exit' | 'home' = 'exit') => {
    setLayer(current => (!current || current.leaving ? current : reducedMotion() ? null : { ...current, leaving: how }));
  }, []);
  const leaving = layer?.leaving;
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setLayer(null), leaving === 'home' ? LAYER_FADE_MS : LAYER_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);
  const wasOver = useRef(false);
  useEffect(() => {
    if (over) layerRef.current?.focus({ preventScroll: true });
    else if (wasOver.current) {
      const opener = layerOpener.current;
      const back = opener instanceof HTMLElement && opener.isConnected && opener !== document.body ? opener : sheetRef.current;
      back?.focus({ preventScroll: true });
    }
    wasOver.current = !!over;
  }, [over]);

  const visibleProjects = useMemo(() => filterDeck(deckProjects, filter), [filter]);
  const deckCards = useMemo<DeckCard[]>(() => [...visibleProjects, ...pageCards], [visibleProjects]);
  const deckKey = deckCards.map(card => card.path).join('|');
  const frontIndex = Math.max(0, deckCards.findIndex(card => card.path === selectedPath));
  const front = deckCards[frontIndex];
  /** The project the window and pager use. With a page card in front it falls back to the first project. */
  const selected = visibleProjects.find(project => project.path === selectedPath) ?? visibleProjects[0];
  const titleFor = (path: string | undefined) => deckProjects.find(project => project.path === path)?.title ?? '';
  const prevPath = selected ? stepDeck(visibleProjects, selected.path, -1) : undefined;
  const nextPath = selected ? stepDeck(visibleProjects, selected.path, 1) : undefined;

  // ---- Card moves: the wheel and the cards share one position, painted straight to the DOM on each frame.
  const wheelRef = useRef<DeckWheelHandle>(null);
  /** The wheel's places in order. A short filter goes round more than once, so the wheel is always full. */
  const places = useMemo(() => Array.from({ length: wheelCopies(deckCards.length) }, (_, copy) => deckCards.map((card, index) => ({ card, index, key: `${card.path}#${copy}` }))).flat(), [deckCards]);
  const [hoverStyle, setHoverStyle] = useState<HoverStyle | null>(comparing ? 'slide' : null);
  const paintHover = useCardHover({ stageRef, style: hoverStyle, reduced: reducedMotion });
  const lastPaint = useRef<{ motion: DeckMotion; landed: boolean } | null>(null);
  /** How far the fan is open: 0 is a closed stack, 1 is the full wheel. */
  const fanOpen = useRef(1);
  const setFan = (open: number) => {
    fanOpen.current = open;
    if (lastPaint.current) paintDeck(lastPaint.current.motion, lastPaint.current.landed);
  };
  const paintDeck = (motion: DeckMotion, hasLanded: boolean) => {
    lastPaint.current = { motion, landed: hasLanded };
    const { wheel, cards, shown, grown } = motion;
    const landed = hasLanded && fanOpen.current >= 1;
    wheelRef.current?.paint(wheel);
    const stage = stageRef.current;
    if (!stage) return;
    stage.style.setProperty('--deck-shown', shown.toFixed(3));
    // Landing starts the View project button's jiggle, and lets cards pop up on hover again.
    stage.dataset.landed = String(landed);
    const hoverPlaces: HoverPlace[] = [];
    stage.querySelectorAll<HTMLElement>('.deck-ring .deck-card').forEach((element, slot) => {
      const { offset, angle, scale, size, layer, visible } = cardPose(slot, cards, places.length, grown);
      element.style.setProperty('--deck-angle', `${fanAngle(angle, fanOpen.current).toFixed(3)}deg`);
      element.style.setProperty('--deck-scale', scale.toFixed(4));
      element.style.setProperty('--deck-grown', size.toFixed(3));
      element.style.visibility = visible ? 'visible' : 'hidden';
      hoverPlaces.push({ offset, layer });
    });
    // Sets the stacking order too, which a hovered card changes.
    paintHover(hoverPlaces, landed);
  };
  const wheel = useDeckWheel({
    deckKey, count: deckCards.length, index: frontIndex, instant: () => expanded || reducedMotion(), paint: paintDeck,
    onIndex: index => {
      const { path } = deckCards[index];
      setSelectedPath(path);
      revealInList(path);
    },
  });
  // ---- Loading: the wheel opens like a fan, then the nav arrives.
  const intro = useDeckIntro({ stageRef, plays: initialRoute.view === 'deck' && !reducedMotion(), onFan: setFan });
  const measurePage = usePageMove({
    stageRef, radius: WHEEL.radius, path: selectedPath, expanded, closing, startsOpen: initialRoute.view !== 'deck', instant: reducedMotion,
    onProgress: progress => setFan(mix(1, FAN_BEHIND_PAGE, progress)),
    onOpened: () => { setOpening(false); revealInList(selectedPath); },
    onClosed: () => { setView('deck'); setSheets([]); setClosing(false); setOpening(false); },
  });
  /** Every way of opening a page from the deck starts here, while the deck is still on screen to measure. */
  const startOpening = (cardPath: string) => {
    if (closing) setClosing(false);
    if (expanded) return;
    intro.finish();
    measurePage(cardPath);
    setOpening(!reducedMotion());
  };

  /** Scroll the nav list (only the list, never the page) so the card the wheel is on stays in view. */
  const revealInList = (path: string) => {
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>(`[data-nav-path="${path}"]`);
    if (!list || !item) return;
    const box = list.getBoundingClientRect();
    const at = item.getBoundingClientRect();
    const scale = box.width / list.offsetWidth || 1;
    const gap = (from: number, to: number, low: number, high: number) => (from < low ? from - low : to > high ? to - high : 0) / scale;
    list.scrollBy({ left: gap(at.left, at.right, box.left, box.right), top: gap(at.top, at.bottom, box.top, box.bottom - (more ? SEE_MORE_PX * scale : 0)) });
  };

  useFilterRow(filtersRef, filter);
  const { more, seeMore } = useSeeMore(listRef, filter, reducedMotion);

  // ---- The open window lines up with the top of the nav, which sits below the filter row whenever that shows.
  useEffect(() => {
    const row = filtersRef.current;
    if (!row) return;
    const observer = new ResizeObserver(() => {
      // Its natural height, which stays the same while the row folds away.
      const height = row.offsetParent ? row.scrollHeight + FILTERS_GAP_PX : 0;
      stageRef.current?.style.setProperty('--filters-h', `${height}px`);
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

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
    // About and Contact return to their own card, like every other page.
    const cardPath = view === 'project' ? selectedPath : pageContent[view].path;
    measurePage(cardPath);
    setSelectedPath(cardPath);
    setCollapsed(false);
    if (reducedMotion()) { setView('deck'); setSheets([]); return; }
    setOpening(false);
    setClosing(true);
  }, [view, closing, selectedPath, measurePage]);
  /** One step back: from About/Contact to the project behind it, or from the window to the deck. */
  const exit = useCallback(() => { if (over) leaveLayer(); else close(); }, [over, leaveLayer, close]);
  const goHome = () => { leaveLayer('home'); close(); };
  // The stage changes shape as the project starts back to its card, so the page fading out in front holds the place it had.
  const layerPlace = useRef<Rect | null>(null);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const front = stage?.querySelector<HTMLElement>('.deck-layer');
    if (!stage || !front) return;
    const { x, y } = originOf(stage);
    const held = layerPlace.current;
    if (leaving !== 'home') { layerPlace.current = pageRect(stage, front); return; }
    if (held) Object.assign(front.style, { left: `${held.x - x}px`, top: `${held.y - y}px`, width: `${held.w}px`, height: `${held.h}px` });
  }, [leaving, over]);
  const open = (path: string) => { leaveLayer(); startOpening(path); setSelectedPath(path); setView('project'); setCollapsed(true); };
  const openPage = (next: DeckPage) => {
    if (over || (view === 'project' && !closing)) {
      if (!over) layerOpener.current = document.activeElement;
      setLayer({ page: next, leaving: false });
      return;
    }
    startOpening(pageContent[next].path);
    if (!expanded) setSelectedPath(pageContent[next].path);
    setView(next); setCollapsed(true);
  };
  /** A card opens its project, or its page for the About/Contact cards. */
  const openCard = (card: DeckCard) => { if (card.page) openPage(card.page); else open(card.path); };
  /** Hovering or focusing About/Contact brings its card to the front of the deck. */
  const previewPage = (page: DeckPage) => { if (!expanded) setSelectedPath(pageContent[page].path); };
  const chooseFilter = (next: DeckFilter) => {
    const first = filterDeck(deckProjects, next)[0]?.path ?? '';
    setFilter(next); leaveLayer('home'); close(); setSelectedPath(first);
  };
  const step = (delta: 1 | -1) => {
    const path = delta === 1 ? nextPath : prevPath;
    if (!path) return;
    slideDirection.current = delta;
    setSelectedPath(path); setView('project');
  };
  // ---- Shareable URLs: the address bar follows what the window shows, and back/forward or a pasted link move the deck.
  const stateUrl = deckUrlFor(over ? { view: over } : view === 'deck' || closing ? { view: 'deck' } : view === 'project' ? { view: 'project', path: selectedPath } : { view });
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
    if (route.view === 'deck') { pushedFromDeck.current = false; leaveLayer('home'); close(); return; }
    leaveLayer();
    // Forward from the deck lands on the entry above it, so closing can step back again.
    if (from === '/') pushedFromDeck.current = true;
    focusSheetNext.current = true;
    startOpening(route.view === 'project' ? route.path : pageContent[route.view].path);
    setCollapsed(true);
    if (route.view === 'project') {
      if (!visibleProjects.some(project => project.path === route.path)) setFilter('all');
      setSelectedPath(route.path); setView('project');
    } else {
      if (!expanded) setSelectedPath(pageContent[route.view].path);
      setView(route.view);
    }
    // Only a URL change moves the deck here; state changes move the URL in the effect above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);
  const windowName = over ? pageContent[over].title : view === 'project' ? titleFor(selectedPath) : view === 'deck' ? '' : pageContent[view].title;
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
    if (intent.kind === 'page' && (over || view === 'project')) { openPage(intent.page); return; }
    leaveLayer();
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
  const isOutside = (target: EventTarget | null) => target instanceof Element && !target.closest('.deck-window,.deck-pager,.deck-sidebar,.deck-brand a,.deck-brand button');
  const onRootPointerDown = (event: MouseEvent) => { pointerDownOutside.current = event.button === 0 && isOutside(event.target); };
  const onRootClick = (event: MouseEvent) => {
    if (expanded && pointerDownOutside.current && isOutside(event.target)) exit();
    pointerDownOutside.current = false;
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') exit(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exit]);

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

  // ---- Scrolling or swiping over the cards turns the wheel; past the top of an open page it returns to the deck.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (event: WheelEvent) => {
      const gesture = wheelGesture.current;
      const now = performance.now();
      const vertical = Math.abs(event.deltaY) > Math.abs(event.deltaX);
      if (expanded) {
        // Past the top of a case study: keep scrolling up and the window returns to the deck.
        const sheet = over ? layerRef.current : sheetRef.current;
        if (!vertical || !sheet || closing) return;
        if (now - gesture.last > WHEEL_GAP_MS) { gesture.travel = 0; gesture.atTop = sheet.scrollTop <= 0; }
        gesture.last = now;
        if (event.deltaY > 0 || !gesture.atTop || sheet.scrollTop > 0) { gesture.travel = 0; gesture.atTop = gesture.atTop && sheet.scrollTop <= 0 && event.deltaY <= 0; return; }
        gesture.travel -= event.deltaY;
        if (gesture.travel >= CLOSE_OVERSCROLL_PX) { gesture.travel = 0; gesture.atTop = false; exit(); }
        return;
      }
      // Leave pinch zoom to the browser, and up/down scrolling too where the page itself scrolls (phones, small windows).
      const page = document.documentElement;
      const onWheelBand = event.target instanceof Element && !!event.target.closest('.deck-wheel');
      if (event.ctrlKey || (vertical && !onWheelBand && page.scrollHeight > page.clientHeight + PAGE_SCROLL_PX)) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 34 : event.deltaMode === 2 ? 180 : 1;
      wheel.scroll((vertical ? event.deltaY : event.deltaX) * unit);
    };
    // Touch: the cards follow the finger, left for the next card and right for the previous.
    let swipe: { id: number; x: number; y: number; width: number; on: boolean } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' || expanded || swipe || (event.target instanceof Element && event.target.closest('.deck-wheel'))) return;
      swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, width: stage.getBoundingClientRect().width * SWIPE_CARD, on: false };
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!swipe || swipe.id !== event.pointerId) return;
      const dx = event.clientX - swipe.x;
      if (!swipe.on) {
        if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(event.clientY - swipe.y)) return;
        swipe.on = true;
        wheel.dragStart();
      }
      wheel.dragTo(-dx / swipe.width);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!swipe || swipe.id !== event.pointerId) return;
      const { on } = swipe;
      swipe = null;
      if (!on) return;
      suppressClick.current = true;
      window.setTimeout(() => { suppressClick.current = false; }, 400);
      wheel.dragEnd();
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerUp);
    return () => {
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointercancel', onPointerUp);
    };
  }, [expanded, closing, over, exit, wheel]);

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
  const selectFromNav = (path: string) => {
    window.clearTimeout(aimTimer.current);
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


  const page = windowTarget && windowTarget.view !== 'project' ? pageContent[windowTarget.view] : undefined;
  /** About or Contact, wherever it is open. Its button in the nav becomes its close button. */
  const currentPage = over ?? (view === 'about' || view === 'contact' ? view : undefined);
  const backTitle = titleFor(selectedPath);
  const exitLabel = over ? `Exit: back to ${backTitle}` : 'Return to project deck';
  const LayerPage = layer && pageContent[layer.page].Component;
  /** Nothing behind the layer can be reached by keyboard or screen reader. React 18 passes inert through as an attribute. */
  const behindLayer = (over ? { inert: '' } : {}) as Record<string, string>;
  const windowTitle = page ? page.title : selected?.title ?? '';
  const renderSheetContent = (sheet: Sheet) => {
    if (sheet.view !== 'project') { const Page = pageContent[sheet.view].Component; return <Page />; }
    const Content = caseStudyContent[sheet.path];
    return Content ? <Content /> : <p className="deck-window-fallback">{titleFor(sheet.path)}</p>;
  };

  return (
    <main className="portfolio-deck" style={{ ...paletteVars(deckPalette), '--deck-zoom-ms': `${PAGE_TURN.ms}ms`, '--ring-k': WHEEL.radius, '--others': WHEEL.others, '--deck-move': `cubic-bezier(${PAGE_TURN.curve.join(',')})` } as CSSProperties}
      data-intro={intro.phase} onMouseDown={onRootPointerDown} onClick={onRootClick}>
      <DeckBackdrop palette={deckPalette} moving={moving} />
      <header className="deck-brand"><Link to="/">Danny Ortiz-Wills</Link><span>Collaborator • Idea Generator • Practical Designer</span>
        <Button variant="ghost" className="deck-motion" aria-label={moving ? 'Pause background motion' : 'Play background motion'} title={moving ? 'Pause background motion' : 'Play background motion'} onClick={toggleMotion}><Pause data-shown={moving} /><Play data-shown={!moving} /></Button>
      </header>
      <div className={`deck-layout ${collapsed ? 'is-collapsed' : ''} ${shifting ? 'is-shifting' : ''} ${expanded && !closing ? 'has-page' : ''}`}>
        <aside className="deck-sidebar" ref={navRef} onPointerMove={onNavPointerMove}>
          <div className="deck-filters-fold">
          <div className="deck-filters" ref={filtersRef} role="group" aria-label="Filter projects">
            {filters.map(item => <Button key={item.id} variant="ghost" className="deck-filter" aria-pressed={filter === item.id} onClick={() => chooseFilter(item.id)}>{item.label}</Button>)}
          </div>
          </div>
          <nav className="deck-nav" aria-label="Portfolio projects">
            <Button variant="ghost" className="deck-collapse" aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} title={collapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={() => setCollapsed(value => !value)}>
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}<span className="deck-collapse-label">Collapse navigation</span>
            </Button>
            <div className="deck-list-wrap">
            <div className="deck-project-list" ref={listRef}>
              {visibleProjects.map((project, index) => <Button key={project.path} variant="ghost" className={`deck-nav-item deck-${project.category}`} data-nav-path={project.path} aria-label={project.title} aria-current={selectedPath === project.path ? 'true' : undefined} title={collapsed ? `${project.title} — ${project.meta}` : undefined}
                onMouseEnter={() => whenAimed(() => selectFromNav(project.path))}
                onMouseLeave={cancelAim}
                onFocus={() => { if (!expanded) setSelectedPath(project.path); }}
                onClick={() => { if (expanded) slideDirection.current = null; open(project.path); }}>
                <span className="deck-badge" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="deck-nav-label"><strong>{project.title}</strong><small>{project.meta}</small></span>
              </Button>)}
            </div>
            <Button variant="ghost" className="deck-see-more" data-shown={more} aria-label="See more projects" title={collapsed ? 'See more projects' : undefined} tabIndex={more ? undefined : -1} onClick={seeMore}><ArrowDown aria-hidden="true" /><span>See more</span></Button>
            </div>
          </nav>
          {/* Apart from the projects, in a panel of its own. */}
          <nav className="deck-pages-nav" aria-label="About and contact">
            {(['about', 'contact'] as const).map(item => {
              const closes = currentPage === item && !closing;
              const label = closes ? `Close ${pageContent[item].title}` : pageContent[item].title;
              return <Button key={item} asChild variant="ghost"><Link to={`/${item}`} title={label} aria-label={label} data-nav-view={item} data-closes={closes} aria-current={closes ? 'page' : undefined}
                onMouseEnter={() => whenAimed(() => previewPage(item))} onMouseLeave={cancelAim} onFocus={() => previewPage(item)}
                onClick={event => { if (closes && isPlainClick(event)) { event.preventDefault(); exit(); } else onPageLink(event, item); }}>
                <span className="deck-badge deck-page" aria-hidden="true">{closes ? <X /> : item === 'about' ? <User /> : <Mail />}</span><span className="deck-link-label">{closes ? 'Close' : pageContent[item].title}</span>
              </Link></Button>;
            })}
          </nav>
        </aside>
        <section ref={stageRef} data-hover-style={hoverStyle ?? undefined} className={`deck-stage ${expanded && !closing ? 'is-expanded' : ''} ${shifting ? 'is-shifting' : ''}`} aria-label={expanded ? windowTitle : 'Project preview'}
          data-active-path={front?.path} data-selected-path={selectedPath} data-expanded={expanded} data-view={view}>
          {/* Always in deck order; paintDeck places each card round the wheel. */}
          <div className="deck-ring">
          {places.map(({ card, index, key }) => {
            const isFront = index === frontIndex;
            const behind = Math.min((index - frontIndex + deckCards.length) % deckCards.length, (frontIndex - index + deckCards.length) % deckCards.length);
            return <article key={key}
              className={`deck-card deck-${card.category} ${isFront ? 'is-front' : ''}`} aria-hidden={!isFront || expanded} data-project-path={card.path}
              onClick={!isFront && !expanded ? () => { if (!suppressClick.current) setSelectedPath(card.path); } : undefined}>
              {hoverStyle && <div className="deck-card-spot" aria-hidden="true" />}
              <div className="deck-card-face">
                <div className="deck-card-header"><span className="deck-window-dots"><i /><i /><i /></span><span className="deck-window-title">{card.meta}</span></div>
                <div className="deck-card-body">
                  <div className={`deck-art ${card.page ? `deck-art-${card.page}` : ''}`}>
                    {card.page
                      ? <div className="deck-page-face">
                          {card.image ? <img src={card.image} alt="" loading="lazy" decoding="async" /> : <Mail aria-hidden="true" />}
                          <p>{card.description}</p>
                        </div>
                      : <img src={card.image} alt={card.title} loading={behind <= 3 ? 'eager' : 'lazy'} decoding="async" draggable={false} />}
                  </div>
                  <div className="deck-card-caption">
                    {isFront ? <h1>{card.title}</h1> : <h2>{card.title}</h2>}
                    {isFront && <Button variant="ghost" className="deck-view" tabIndex={expanded ? -1 : undefined} aria-label={`${viewLabel(card)}: ${card.title}`} onClick={() => { if (!suppressClick.current) openCard(card); }}>{viewLabel(card)}<ArrowRight aria-hidden="true" /></Button>}
                  </div>
                </div>
                {/* The whole card opens too; the View button is the one keyboards and screen readers use. */}
                {!expanded && isFront && <div className="deck-open-preview" aria-hidden="true" onClick={() => { if (!suppressClick.current) openCard(card); }} />}
              </div>
            </article>;
          })}
          </div>
          {collapsed && !expanded && front && <p className="deck-description" key={front.path}>{front.description}</p>}
          <DeckWheel ref={wheelRef} cards={deckCards} index={frontIndex} control={wheel} hidden={expanded && !closing} />
          {expanded && windowTarget && <article className={`deck-window ${page ? 'is-page' : `deck-${selected?.category ?? 'product'}`} ${closing ? 'is-closing' : ''} ${layer && !closing ? 'has-layer' : ''} ${over ? 'is-behind' : ''}`} aria-label={windowTitle} {...behindLayer}>
            <div className="deck-card-header">
              <span className="deck-window-dots"><Button variant="ghost" className="deck-exit" aria-label="Return to project deck" title="Return to project deck" onClick={close} /><i /><i /></span>
              <span className="deck-window-title">{page ? page.title : selected?.meta}</span>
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
          {/* The project steps back and its title bar shows above the page in front: that bar leads back to it. */}
          {layer && LayerPage && <article className={`deck-window is-page deck-layer ${layer.leaving ? `is-leaving-${layer.leaving}` : ''}`} aria-label={pageContent[layer.page].title}>
            <div className="deck-card-header">
              <span className="deck-window-dots"><Button variant="ghost" className="deck-exit" aria-label={exitLabel} title={exitLabel} onClick={exit} /><i /><i /></span>
              <span className="deck-window-title">{pageContent[layer.page].title}</span>
            </div>
            <div className="deck-sheets">
              <div key={layer.page} ref={layerRef} className="deck-sheet deck-embedded" tabIndex={-1} role="region" aria-label={pageContent[layer.page].title} onClickCapture={onContentClick}>
                <EmbeddedContext.Provider value><LayerPage /></EmbeddedContext.Provider>
              </div>
            </div>
          </article>}
          {layer && layer.leaving !== 'home' && <Button variant="ghost" className={`deck-peek deck-${selected?.category ?? 'product'} ${layer.leaving ? 'is-leaving' : ''}`} aria-label={`Back to ${backTitle}`} onClick={exit}><ArrowLeft /><span>Back to {backTitle}</span></Button>}
          {expanded && <nav className={`deck-pager ${closing ? 'is-closing' : ''}`} aria-label={currentPage ? 'Page controls' : 'Project pager'}>
            <div className="deck-pager-side is-prev">
              {over && <Button variant="ghost" className="deck-pager-step deck-pager-exit" aria-label={exitLabel} title={exitLabel} onClick={exit}><X /><span className="deck-pager-label" aria-hidden="true">Exit</span></Button>}
              {!currentPage && <Button variant="ghost" className="deck-pager-step" aria-label={`Previous project: ${titleFor(prevPath)}`} title={titleFor(prevPath)} onClick={() => step(-1)}><ArrowLeft className="deck-pager-arrow" /><span className="deck-pager-label" aria-hidden="true">Previous</span></Button>}
            </div>
            <Button variant="ghost" className="deck-pager-home" aria-label="Home: return to project deck" title="Return to project deck" onClick={goHome}><Home /></Button>
            <div className="deck-pager-side is-next">
              {!currentPage && <Button variant="ghost" className="deck-pager-step" aria-label={`Next project: ${titleFor(nextPath)}`} title={titleFor(nextPath)} onClick={() => step(1)}><span className="deck-pager-label" aria-hidden="true">Next</span><ArrowRight className="deck-pager-arrow" /></Button>}
            </div>
          </nav>}
        </section>
      </div>
      {comparing && !expanded && <HoverCompare value={hoverStyle} onChange={setHoverStyle} />}
    </main>
  );
}
