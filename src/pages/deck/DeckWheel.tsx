import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { Grab } from 'lucide-react';
import { cardAt, mod, TICK_REACH, TICKS } from './deckWheel';
import type { DeckWheelControl } from './useDeckWheel';

export interface WheelCard { path: string; title: string; category: string }
export interface DeckWheelHandle { paint: (position: number) => void }
interface Props { cards: WheelCard[]; index: number; control: DeckWheelControl; hidden: boolean }

/** CSS px along the bar from one project to the next. */
const PROJECT_PX = 140;
/** The circle stops here when it is pulled further, at the end of the bar. */
const HANDLE_REACH_PX = PROJECT_PX;
/** A press that moves less than this is a tap. */
const TAP_PX = 5;
const marks = Array.from({ length: TICK_REACH * 2 + 1 }, (_, i) => i - TICK_REACH);

/**
 * The bar and circle under the top card. The circle stays put while the bar runs beneath it; grab the circle and it
 * becomes a hand that pulls the bar, catching on four tick marks before it reaches the next project.
 */
export const DeckWheel = forwardRef<DeckWheelHandle, Props>(function DeckWheel({ cards, index, control, hidden }, ref) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const position = useRef(index);
  const press = useRef<{ id: number; x: number; from: number; moved: boolean; scale: number } | null>(null);

  const paint = (at: number) => {
    position.current = at;
    const el = track.current;
    if (!el || !cards.length) return;
    const centre = Math.round(at * TICKS);
    marks.forEach((mark, i) => {
      const node = el.children[i] as HTMLElement;
      const tick = centre + mark;
      node.style.transform = `translateX(${((tick / TICKS - at) * PROJECT_PX).toFixed(2)}px)`;
      const project = mod(tick, TICKS) === 0;
      node.className = project ? `is-project deck-${cards[cardAt(tick / TICKS, cards.length)].category}` : '';
    });
    // Held, the circle travels with the piece of bar it grabbed.
    const held = press.current;
    if (handle.current) {
      const shift = held?.moved ? Math.min(HANDLE_REACH_PX, Math.max(-HANDLE_REACH_PX, (held.from - at) * PROJECT_PX)) : 0;
      handle.current.style.translate = `${shift.toFixed(2)}px 0`;
    }
  };
  useImperativeHandle(ref, () => ({ paint }));
  // paint reads the cards of this render
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { paint(position.current); }, [cards]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || press.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // Pointer positions are in screen pixels and the page is zoomed, so convert to CSS px.
    const scale = event.currentTarget.getBoundingClientRect().width / event.currentTarget.offsetWidth || 1;
    press.current = { id: event.pointerId, x: event.clientX, from: Math.round(position.current), moved: false, scale };
    control.dragStart();
    if (root.current) root.current.dataset.held = 'true';
  };
  const onPointerMove = (event: PointerEvent) => {
    const held = press.current;
    if (!held || held.id !== event.pointerId) return;
    const dx = event.clientX - held.x;
    if (!held.moved && Math.abs(dx) < TAP_PX) return;
    held.moved = true;
    control.pullTo(-dx / held.scale / PROJECT_PX);
  };
  const onPointerUp = (event: PointerEvent) => {
    const held = press.current;
    if (!held || held.id !== event.pointerId) return;
    press.current = null;
    if (root.current) root.current.dataset.held = 'false';
    control.pullEnd();
    paint(position.current);
    if (held.moved || event.type === 'pointercancel') return;
    // A tap left or right of centre (either arrow, or that side of the bar) moves one project.
    const rect = root.current!.getBoundingClientRect();
    control.step(event.clientX < rect.left + rect.width / 2 ? -1 : 1);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3, Home: -index, End: cards.length - 1 - index,
    };
    if (!(event.key in moves) || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    if (moves[event.key]) control.step(moves[event.key]);
  };

  return (
    <div className={`deck-wheel deck-${cards[index]?.category}`} ref={root} data-hidden={hidden} aria-hidden={hidden || undefined}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
      <div className="deck-wheel-bar" aria-hidden="true"><div className="deck-wheel-track" ref={track}>{marks.map(mark => <i key={mark} />)}</div></div>
      <div className="deck-wheel-handle" ref={handle} role="slider" tabIndex={hidden ? -1 : 0} aria-label="Browse projects" aria-orientation="horizontal"
        aria-valuemin={1} aria-valuemax={cards.length} aria-valuenow={index + 1} aria-valuetext={cards[index]?.title} onKeyDown={onKeyDown}>
        <svg className="deck-wheel-arrows" viewBox="0 0 40 24" aria-hidden="true"><path d="M16 5v14L5 12zM24 5v14l11-7z" /></svg>
        <Grab className="deck-wheel-hand" aria-hidden="true" />
      </div>
    </div>
  );
});
