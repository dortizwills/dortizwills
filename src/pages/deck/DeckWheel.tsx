import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Mail, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cardAt, slotAtPoint, stepDegrees, WHEEL_REACH, wheelSlot } from './deckWheel';
import type { DeckWheelControl } from './useDeckWheel';

export interface WheelCard { path: string; title: string; category: string; page?: 'about' | 'contact' }
export interface DeckWheelHandle { paint: (position: number) => void }
interface Props { cards: WheelCard[]; index: number; control: DeckWheelControl; hidden: boolean }

const slots = Array.from({ length: WHEEL_REACH * 2 + 1 }, (_, i) => i - WHEEL_REACH);
/** A press that moves less than this is a tap. */
const TAP_PX = 5;

/** The scroll wheel under the cards. Scroll it, drag it, tap a number on it, or use the arrow keys. */
export const DeckWheel = forwardRef<DeckWheelHandle, Props>(function DeckWheel({ cards, index, control, hidden }, ref) {
  const face = useRef<HTMLDivElement>(null);
  const position = useRef(index);
  const degrees = useRef(stepDegrees(0));
  const press = useRef<{ id: number; x: number; moved: boolean } | null>(null);

  /** The face holds a fixed set of slots; each frame they are placed round the wheel and given the card they show. */
  const paint = (at: number) => {
    position.current = at;
    const el = face.current;
    if (!el || !cards.length) return;
    const centre = Math.round(at);
    const radius = el.offsetWidth / 2;
    degrees.current = stepDegrees(radius);
    el.style.setProperty('--slot-w', `${(wheelSlot(1, degrees.current).x * radius).toFixed(1)}px`);
    slots.forEach((slot, i) => {
      const node = el.children[i] as HTMLElement;
      const offset = centre + slot - at;
      const { x, squeeze } = wheelSlot(offset, degrees.current);
      const card = cards[cardAt(centre + slot, cards.length)];
      node.style.transform = `translateX(${(x * radius).toFixed(2)}px) scaleX(${squeeze.toFixed(3)})`;
      node.style.opacity = String(Math.min(1, squeeze * 1.15).toFixed(3));
      node.style.setProperty('--near', Math.max(0, 1 - Math.abs(offset)).toFixed(3));
      if (node.dataset.path === card.path) return;
      node.dataset.path = card.path;
      node.className = `deck-wheel-slot deck-${card.category} ${card.page ? `is-${card.page}` : ''}`;
      node.querySelector('b')!.textContent = card.page ? '' : String(cards.indexOf(card) + 1).padStart(2, '0');
    });
  };
  useImperativeHandle(ref, () => ({ paint }));
  useLayoutEffect(() => {
    paint(position.current);
    const el = face.current;
    if (!el) return;
    const resize = new ResizeObserver(() => paint(position.current));
    resize.observe(el);
    return () => resize.disconnect();
    // paint reads the cards of this render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards]);

  /** Pointer positions are in screen pixels, so measure the wheel in them too (the page is zoomed). */
  const radiusOnScreen = () => (face.current?.getBoundingClientRect().width ?? 1) / 2;
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || press.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    press.current = { id: event.pointerId, x: event.clientX, moved: false };
    control.dragStart();
  };
  const onPointerMove = (event: PointerEvent) => {
    const held = press.current;
    if (!held || held.id !== event.pointerId) return;
    const dx = event.clientX - held.x;
    if (!held.moved && Math.abs(dx) < TAP_PX) return;
    held.moved = true;
    control.dragTo(-dx / (radiusOnScreen() * wheelSlot(1, degrees.current).x));
  };
  const onPointerUp = (event: PointerEvent) => {
    const held = press.current;
    if (!held || held.id !== event.pointerId) return;
    press.current = null;
    control.dragEnd();
    if (held.moved || event.type === 'pointercancel') return;
    const rect = face.current!.getBoundingClientRect();
    const tapped = Math.round(slotAtPoint((event.clientX - rect.left - rect.width / 2) / (rect.width / 2), degrees.current));
    if (tapped) control.step(tapped);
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
    <div className="deck-wheel" data-hidden={hidden} aria-hidden={hidden || undefined}>
      <Button variant="ghost" className="deck-wheel-step" aria-label="Previous card" title="Previous card" tabIndex={hidden ? -1 : 0} onClick={() => control.step(-1)}><ChevronLeft /></Button>
      <div className="deck-wheel-band" role="slider" tabIndex={hidden ? -1 : 0} aria-label="Browse cards" aria-orientation="horizontal"
        aria-valuemin={1} aria-valuemax={cards.length} aria-valuenow={index + 1} aria-valuetext={cards[index]?.title}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onKeyDown={onKeyDown}>
        <div className="deck-wheel-face" ref={face} aria-hidden="true">
          {slots.map(slot => <div key={slot} className="deck-wheel-slot"><i /><span><b /><User /><Mail /></span><i /><i /></div>)}
        </div>
      </div>
      <Button variant="ghost" className="deck-wheel-step" aria-label="Next card" title="Next card" tabIndex={hidden ? -1 : 0} onClick={() => control.step(1)}><ChevronRight /></Button>
    </div>
  );
});
