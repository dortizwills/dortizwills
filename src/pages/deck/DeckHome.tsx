import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { DeckBackdrop, prefersStillBackdrop } from './DeckBackdrop';
import { deckPalette, paletteVars } from './deckPalettes';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronRight, ChevronUp, Home, Mail, PanelLeftClose, PanelLeftOpen, Pause, Play, RotateCcw, User, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmbeddedContext } from '@/components/case-study/EmbeddedContext';
import {
  deckProjects, deckRouteFor, deckUrlFor, filterDeck, resolveDeckLink, stepDeck,
  type DeckFilter, type DeckRoute, type DeckPage, type DeckProject, type DeckView,
} from './deckModel';
import { caseStudyContent, pageContent } from './deckContent';
import { DeckWheel, type DeckWheelHandle } from './DeckWheel';
import { cardPose, wheelCopies, type DeckMotion } from './deckWheel';
import { useDeckWheel } from './useDeckWheel';
import { fanAngle, mix, PAGE_TURN } from './deckMotion';
import { useDeckIntro } from './useDeckIntro';
import { usePageMove } from './usePageMove';
import { moveMs, OptionsPanel, PageLinks, useMoveOption, type MoveOption } from './AboutOptions';
import './deck.css';
import './aboutOptions.css';

const filters: { id: DeckFilter; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'product', label: 'Product Design' },
  { id: 'personal', label: 'Personal / AI' }, { id: 'visual', label: 'Visual / Graphic' },
];
const projectPaths = deckProjects.map(project => project.path);

/** Timings in ms; deck.css uses the same values. */
const SLIDE_MS = 750;
const HINT_MS = 900;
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
/** How far the fan folds up behind an open page: 1 is not at all. */
const FAN_BEHIND_PAGE = 0.45;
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
  const [hint, setHint] = useState<'none' | 'down' | 'up'>('none');
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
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
  const wheelGesture = useRef({ travel: 0, last: 0, atTop: false });
  /** A swipe ends with a click on the card under the finger; this swallows it. */
  const suppressClick = useRef(false);
  const pointerTrail = useRef<{ x: number; y: number; t: number }[]>([]);
  const aimTimer = useRef(0);
  const aimAction = useRef<(() => void) | null>(null);
  const expanded = view !== 'deck';
  /** Prototype: About/Contact as a layer over whatever is open, which stays exactly as it was underneath. */
  const [move, setMove] = useMoveOption();
  const [layer, setLayer] = useState<{ page: DeckPage; move: MoveOption; leaving: false | 'exit' | 'home' } | null>(null);
  const over = layer && !layer.leaving ? layer.page : undefined;
  const layerRef = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const leaveLayer = useCallback((how: 'exit' | 'home' = 'exit') => {
    setLayer(current => current && !current.leaving ? (reducedMotion() ? null : { ...current, leaving: how }) : current);
  }, []);
  useEffect(() => {
    if (!layer?.leaving) return;
    const timer = window.setTimeout(() => setLayer(null), layer.leaving === 'home' ? 300 : moveMs(layer.move));
    return () => window.clearTimeout(timer);
  }, [layer?.leaving, layer?.move]);
  /** Option 1 grows out of its button: how far away and how small the page starts. */
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const box = stage?.querySelector<HTMLElement>('.deck-layer.is-grow');
    const button = document.querySelector(`.deck-links-dock [data-nav-view=${over}]`)?.getBoundingClientRect();
    if (!stage || !box || !button) return;
    const at = stage.getBoundingClientRect();
    const zoom = at.width / stage.offsetWidth || 1;
    const scale = button.width / zoom / box.offsetWidth;
    box.style.setProperty('--grow-x', `${(button.left - at.left) / zoom - box.offsetLeft}px`);
    box.style.setProperty('--grow-y', `${(button.top - at.top) / zoom - box.offsetTop}px`);
    box.style.setProperty('--grow-scale', String(scale));
    box.style.setProperty('--grow-cut', `${Math.max(0, 100 - button.height / zoom / scale / box.offsetHeight * 100)}%`);
  }, [over]);
  useEffect(() => {
    if (over) { layerRef.current?.focus({ preventScroll: true }); return; }
    if (opener.current instanceof HTMLElement && opener.current.isConnected) opener.current.focus({ preventScroll: true });
    opener.current = null;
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
  const lastPaint = useRef<{ motion: DeckMotion; landed: boolean } | null>(null);
  /** How far the fan is open: 0 is a closed stack, 1 is the full wheel. */
  const fanOpen = useRef(1);
  const setFan = (open: number) => {
    fanOpen.current = open;
    if (lastPaint.current) paintDeck(lastPaint.current.motion, lastPaint.current.landed);
  };
  const paintDeck = (motion: DeckMotion, hasLanded: boolean) => {
    lastPaint.current = { motion, landed: hasLanded };
    const { wheel, cards, shown } = motion;
    const landed = hasLanded && fanOpen.current >= 1;
    wheelRef.current?.paint(wheel);
    const stage = stageRef.current;
    if (!stage) return;
    stage.style.setProperty('--deck-shown', shown.toFixed(3));
    // Landing starts the View project button's jiggle, and lets cards pop up on hover again.
    stage.dataset.landed = String(landed);
    stage.querySelectorAll<HTMLElement>('.deck-ring .deck-card').forEach((element, slot) => {
      const { angle, scale, layer, visible } = cardPose(slot, cards, places.length);
      element.style.setProperty('--deck-angle', `${fanAngle(angle, fanOpen.current).toFixed(3)}deg`);
      element.style.setProperty('--deck-scale', scale.toFixed(4));
      element.style.zIndex = String(layer);
      element.style.visibility = visible ? 'visible' : 'hidden';
    });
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
    stageRef, path: selectedPath, expanded, closing, startsOpen: initialRoute.view !== 'deck', instant: reducedMotion,
    onProgress: progress => setFan(mix(1, FAN_BEHIND_PAGE, progress)),
    onOpened: () => setOpening(false),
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
    list.scrollBy({ left: gap(at.left, at.right, box.left, box.right), top: gap(at.top, at.bottom, box.top, box.bottom) });
  };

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
  /** One step back: off About/Contact to what is under it, or from a page to the deck. */
  const exit = useCallback(() => { if (over) leaveLayer(); else close(); }, [over, leaveLayer, close]);
  const goHome = () => { leaveLayer(view === 'deck' ? 'exit' : 'home'); close(); };
  const open = (path: string) => { leaveLayer(); startOpening(path); setSelectedPath(path); setView('project'); setCollapsed(true); };
  const openPage = (next: DeckPage) => {
    if (over || (view === 'project' && !closing) || (view === 'deck' && (move === 'popup' || (move === 'grow' && window.innerWidth > 760)))) {
      if (!over) opener.current = document.activeElement;
      setLayer({ page: next, move: over && layer ? layer.move : move, leaving: false });
      return;
    }
    openInWindow(next);
  };
  const openInWindow = (next: DeckPage) => { startOpening(pageContent[next].path); if (!expanded) setSelectedPath(pageContent[next].path); setView(next); setCollapsed(true); };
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
    if (route.view === 'deck') { pushedFromDeck.current = false; leaveLayer(view === 'deck' ? 'exit' : 'home'); close(); return; }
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
    if (over && intent.kind === 'page') { openPage(intent.page); return; }
    if (intent.kind === 'project' && view === 'deck') { open(intent.path); return; }
    if (intent.kind === 'page' && view === 'project') { openPage(intent.page); return; }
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
  const isOutside = (target: EventTarget | null) => target instanceof Element && !target.closest('.deck-window,.deck-pager,.deck-sidebar,.deck-brand a,.deck-brand button,.deck-options,.deck-options-open,.deck-popup,.deck-peek,.deck-links-dock');
  const onRootPointerDown = (event: MouseEvent) => { pointerDownOutside.current = event.button === 0 && isOutside(event.target); };
  const onRootClick = (event: MouseEvent) => {
    if ((expanded || over) && pointerDownOutside.current && isOutside(event.target)) exit();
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
      const controls = Array.from(document.querySelectorAll<HTMLElement>('[data-nav-path],[data-nav-view]') ?? []);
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
      if (expanded || over) {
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
      if (event.pointerType === 'mouse' || expanded || over || swipe || (event.target instanceof Element && event.target.closest('.deck-wheel'))) return;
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
  const selectFromNav = (item: HTMLElement, path: string) => {
    window.clearTimeout(aimTimer.current);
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
  const currentPage = over ?? (view === 'about' || view === 'contact' ? view : undefined);
  const windowTitle = page ? page.title : selected?.title ?? '';
  const renderSheetContent = (sheet: Sheet) => {
    if (sheet.view !== 'project') { const Page = pageContent[sheet.view].Component; return <Page />; }
    const Content = caseStudyContent[sheet.path];
    return Content ? <Content /> : <p className="deck-window-fallback">{titleFor(sheet.path)}</p>;
  };

  /** Under a layer nothing can be reached by keyboard or screen reader. React 18 passes inert through as an attribute. */
  const covered = (when: boolean) => (when ? { inert: '' } : {}) as Record<string, string>;
  const inPopup = layer?.move === 'popup';
  /** What the page underneath does while a layer is over it, and as it leaves. */
  const under = !layer || closing ? '' : over ? `under-${layer.move}` : layer.leaving === 'exit' ? `back-${layer.move}` : '';
  const backTitle = titleFor(selectedPath);
  const leaveLabel = expanded ? `Back to ${backTitle}` : 'Return to project deck';
  /** Option 5: Home, then the project underneath if there is one, then this page. */
  const crumbs = (title: string, from?: string) => <nav className="deck-crumbs" aria-label="Breadcrumb">
    <Button variant="ghost" onClick={goHome}><Home />Home</Button><ChevronRight aria-hidden="true" />
    {from && <><Button variant="ghost" className="is-project" onClick={exit}><span>{from}</span></Button><ChevronRight aria-hidden="true" /></>}
    <strong aria-current="page">{title}</strong>
  </nav>;
  const LayerPage = layer && pageContent[layer.page].Component;
  const layerSheet = layer && LayerPage && <div className="deck-sheets"><div key={layer.page} ref={layerRef} className="deck-sheet deck-embedded" tabIndex={-1} role="region" aria-label={pageContent[layer.page].title} onClickCapture={onContentClick}><EmbeddedContext.Provider value><LayerPage /></EmbeddedContext.Provider></div></div>;
  const homeButton = <Button variant="ghost" className="deck-pager-home" aria-label="Home: return to project deck" title="Return to project deck" onClick={goHome}><Home /></Button>;

  return (
    <main className="portfolio-deck" style={{ ...paletteVars(deckPalette), '--deck-zoom-ms': `${PAGE_TURN.ms}ms`, '--deck-move': `cubic-bezier(${PAGE_TURN.curve.join(',')})` } as CSSProperties}
      data-intro={intro.phase} onMouseDown={onRootPointerDown} data-links="dock" onClick={onRootClick}>
      <DeckBackdrop palette={deckPalette} moving={moving} />
      <header className="deck-brand" {...covered(!!over && inPopup)}><Link to="/">D. Ortiz-Wills</Link><span>Collaborator • Idea Generator • Practical Designer</span>
        <Button variant="ghost" className="deck-motion" aria-label={moving ? 'Pause background motion' : 'Play background motion'} title={moving ? 'Pause background motion' : 'Play background motion'} onClick={toggleMotion}>{moving ? <Pause /> : <Play />}</Button>
      </header>
      <div className={`deck-layout ${collapsed ? 'is-collapsed' : ''} ${shifting ? 'is-shifting' : ''} ${expanded && !closing ? 'has-page' : ''}`} {...covered(!!over && inPopup)}>
        <aside className={`deck-sidebar hint-${hint}`}>
          <div className="deck-filters-fold">
          <div className="deck-filters" ref={filtersRef} role="group" aria-label="Filter projects">
            {filters.map(item => <Button key={item.id} variant="ghost" className="deck-filter" aria-pressed={filter === item.id} onClick={() => chooseFilter(item.id)}>{item.label}</Button>)}
          </div>
          </div>
          <nav className="deck-nav" aria-label="Portfolio projects" ref={navRef} onPointerMove={onNavPointerMove}>
            <Button variant="ghost" className="deck-collapse" aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} title={collapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={() => setCollapsed(value => !value)}>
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
          </nav>
          <PageLinks current={currentPage} closes={layer?.move === 'grow' && !!over} onOpen={onPageLink} onClose={exit} />
        </aside>
        <section ref={stageRef} className={`deck-stage ${expanded && !closing ? 'is-expanded' : ''} ${shifting ? 'is-shifting' : ''}`} aria-label={expanded ? windowTitle : 'Project preview'}
          data-active-path={front?.path} data-selected-path={selectedPath} data-expanded={expanded} data-view={view} data-layer={over && !inPopup ? layer?.move : undefined}>
          {/* Always in deck order; paintDeck places each card round the wheel. */}
          <div className="deck-ring" {...covered(!!over)}>
          {places.map(({ card, index, key }) => {
            const isFront = index === frontIndex;
            const behind = Math.min((index - frontIndex + deckCards.length) % deckCards.length, (frontIndex - index + deckCards.length) % deckCards.length);
            return <article key={key}
              className={`deck-card deck-${card.category} ${isFront ? 'is-front' : ''}`} aria-hidden={!isFront || expanded} data-project-path={card.path}
              onClick={!isFront && !expanded ? () => { if (!suppressClick.current) setSelectedPath(card.path); } : undefined}>
              <div className="deck-card-face">
                <div className="deck-card-header"><span className="deck-window-dots"><i /><i /><i /></span><span className="deck-window-title">{card.meta}</span></div>
                <div className="deck-card-body">
                  <div className={`deck-art ${card.page ? `deck-art-${card.page}` : ''}`}>
                    {card.page
                      ? <div className="deck-page-face">
                          {card.image ? <img src={card.image} alt="" loading="lazy" decoding="async" /> : <Mail aria-hidden="true" />}
                          <p>{card.description}</p>
                        </div>
                      : <img src={card.image} alt={card.title} loading={behind < 3 ? 'eager' : 'lazy'} decoding="async" draggable={false} />}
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
          {collapsed && !expanded && !over && front && <p className="deck-description" key={front.path}>{front.description}</p>}
          <DeckWheel ref={wheelRef} cards={deckCards} index={frontIndex} control={wheel} hidden={(expanded && !closing) || !!over} />
          {expanded && windowTarget && <article className={`deck-window ${page ? 'is-page' : `deck-${selected?.category ?? 'product'}`} ${closing ? 'is-closing' : ''} ${under}`} style={layer ? { '--layer-ms': `${moveMs(layer.move)}ms` } as CSSProperties : undefined} aria-label={windowTitle} {...covered(!!over)}>
            <div className="deck-card-header">
              <span className="deck-window-dots"><Button variant="ghost" className="deck-exit" aria-label="Return to project deck" title="Return to project deck" onClick={close} /><i /><i /></span>
              {page && move === 'crumbs' ? crumbs(page.title) : <span className="deck-window-title">{page ? page.title : selected?.meta}</span>}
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
          {layer && !inPopup && layerSheet && <article key="layer" style={{ '--layer-ms': `${moveMs(layer.move)}ms` } as CSSProperties} className={`deck-window is-page deck-layer is-${layer.move} ${layer.leaving ? `is-leaving is-leaving-${layer.leaving}` : ''}`} aria-label={pageContent[layer.page].title}>
            {layer.move === 'tabs' ? <div className="deck-card-header deck-tabs">
              <Button variant="ghost" className={`deck-tab deck-${selected?.category ?? 'product'}`} onClick={exit}><span>{backTitle}</span></Button>
              {(['about', 'contact'] as const).map(item => <Button key={item} variant="ghost" className="deck-tab" aria-current={layer.page === item ? 'page' : undefined} onClick={() => openPage(item)}><span>{pageContent[item].title}</span></Button>)}
              <Button variant="ghost" className="deck-tabs-close" aria-label={`Close: back to ${backTitle}`} onClick={exit}><X /></Button>
            </div> : <div className="deck-card-header">
              {layer.move === 'crumbs' ? crumbs(pageContent[layer.page].title, backTitle) : layer.move === 'fade'
                ? <><Button variant="ghost" className="deck-layer-exit is-back" aria-label={`Back to ${backTitle}`} onClick={exit}><ArrowLeft /><span>{backTitle}</span></Button><span className="deck-window-title">{pageContent[layer.page].title}</span></>
                : <><span className="deck-window-dots"><Button variant="ghost" className="deck-exit" aria-label={leaveLabel} title={leaveLabel} onClick={exit} /><i /><i /></span><span className="deck-window-title">{pageContent[layer.page].title}</span></>}
              {layer.move === 'grow' && expanded && <Button variant="ghost" className="deck-layer-exit is-close" aria-label={leaveLabel} onClick={exit}><X /><span>Close</span></Button>}
              {layer.move === 'shuffle' && <Button variant="ghost" className="deck-layer-exit" aria-label={`Put back, return to ${backTitle}`} onClick={exit}><RotateCcw /><span>Put back</span></Button>}
            </div>}
            {layerSheet}
            {layer.move === 'roll' && <Button variant="ghost" className="deck-roll-bar" aria-label={`Roll up, back to ${backTitle}`} onClick={exit}><ChevronUp />Roll up</Button>}
          </article>}
          {layer && (layer.move === 'stack' || layer.move === 'strip') && layer.leaving !== 'home' && <button type="button" className={`deck-peek is-${layer.move} deck-${selected?.category ?? 'product'} ${layer.leaving ? 'is-leaving' : ''}`} aria-label={`Back to ${backTitle}`} onClick={exit}><ArrowLeft /><span>Back to {backTitle}</span></button>}
          {layer?.move === 'curtain' && layer.leaving !== 'home' && <div key={`doors-${layer.leaving}`} className={`deck-doors deck-${selected?.category ?? 'product'}`} style={{ '--layer-ms': `${moveMs('curtain')}ms` } as CSSProperties} aria-hidden="true"><i /><i /></div>}
          {(expanded || (over && !inPopup)) && !(currentPage && (layer?.move ?? move) === 'crumbs') && <nav className={`deck-pager ${closing ? 'is-closing' : ''}`} aria-label={currentPage ? 'Page controls' : 'Project pager'}>
            <div className="deck-pager-side is-prev">
              {over && layer?.move === 'curtain' && <Button variant="ghost" className="deck-pager-step deck-pager-back" aria-label={leaveLabel} title={leaveLabel} onClick={exit}><X /><span>Exit</span></Button>}
              {!currentPage && <Button variant="ghost" className="deck-pager-step" aria-label={`Previous project: ${titleFor(prevPath)}`} title={titleFor(prevPath)} onClick={() => step(-1)}><ArrowLeft className="deck-pager-arrow" /><span className="deck-pager-label" aria-hidden="true">Previous</span></Button>}
            </div>
            {homeButton}
            <div className="deck-pager-side is-next">
              {!currentPage && <Button variant="ghost" className="deck-pager-step" aria-label={`Next project: ${titleFor(nextPath)}`} title={titleFor(nextPath)} onClick={() => step(1)}><span className="deck-pager-label" aria-hidden="true">Next</span><ArrowRight className="deck-pager-arrow" /></Button>}
            </div>
          </nav>}
        </section>
      </div>
      {layer && inPopup && <div className={`deck-popup deck-window is-page ${layer.leaving ? 'is-leaving' : ''}`} role="dialog" aria-modal="true" aria-label={pageContent[layer.page].title}>
        <div className="deck-card-header">
          <div className="deck-popup-tabs">{(['about', 'contact'] as const).map(item => <Button key={item} variant="ghost" aria-current={layer.page === item ? 'page' : undefined} onClick={() => openPage(item)}>{pageContent[item].title}</Button>)}</div>
          {expanded && <Button variant="ghost" className="deck-layer-exit" aria-label="Home: return to project deck" onClick={goHome}><Home /><span>Home</span></Button>}
          <Button variant="ghost" className="deck-layer-exit is-close" aria-label={expanded ? `Close: back to ${backTitle}` : 'Close'} onClick={exit}><X /><span>Close</span></Button>
        </div>
        {layerSheet}
      </div>}
      {layer && inPopup && <div className={`deck-scrim ${layer.leaving ? 'is-leaving' : ''}`} aria-hidden="true" />}
      <OptionsPanel move={move} onMove={next => { leaveLayer(); setMove(next); }} />
    </main>
  );
}
