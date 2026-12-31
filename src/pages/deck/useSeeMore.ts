import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { bezier, mix } from './deckMotion';

/** Each press goes this many projects down. The half leaves one cut in two at the bottom, which says the list goes on. */
export const SEE_MORE_PROJECTS = 2.5;
const SCROLL_MS = 900;
const curve = bezier(0.45, 0, 0.25, 1);

/** Where the list scrolls to, given the middle of each project from the top of the list. */
export function seeMoreTop(middles: number[], top: number, height: number, total: number): number {
  const end = total - height;
  if (middles.length < 2) return end;
  const pitch = (middles[middles.length - 1] - middles[0]) / (middles.length - 1);
  const wanted = top + height + SEE_MORE_PROJECTS * pitch;
  if (wanted - height > end - pitch) return end;
  const middle = middles.reduce((best, at) => (Math.abs(at - wanted) < Math.abs(best - wanted) ? at : best));
  return Math.min(end, middle - height);
}

/** Scrolled this far, in px, the list counts as on its way down. */
const AT_TOP = 2;

/** The nav's "See more" button: `more` is true while the list is at its top with projects out of sight below, and `seeMore` eases down to them. */
export function useSeeMore(listRef: RefObject<HTMLElement>, listKey: string, instant: () => boolean) {
  const [more, setMore] = useState(false);
  const frame = useRef(0);
  const check = useCallback(() => {
    const list = listRef.current;
    if (list) setMore(list.scrollTop <= AT_TOP && list.clientHeight < list.scrollHeight - 4);
  }, [listRef]);
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const stop = () => { cancelAnimationFrame(frame.current); };
    const observer = new ResizeObserver(check);
    observer.observe(list);
    list.addEventListener('scroll', check, { passive: true });
    // Scrolling by hand takes over.
    list.addEventListener('wheel', stop, { passive: true });
    list.addEventListener('pointerdown', stop);
    return () => {
      stop();
      observer.disconnect();
      list.removeEventListener('scroll', check);
      list.removeEventListener('wheel', stop);
      list.removeEventListener('pointerdown', stop);
    };
  }, [listRef, check]);
  useEffect(check, [listKey, check]);

  const seeMore = () => {
    const list = listRef.current;
    if (!list) return;
    const items = Array.from(list.querySelectorAll<HTMLElement>('[data-nav-path]'));
    const from = list.scrollTop;
    const first = items[0]?.offsetTop ?? 0;
    const to = seeMoreTop(items.map(item => item.offsetTop - first + item.offsetHeight / 2), from, list.clientHeight, list.scrollHeight);
    cancelAnimationFrame(frame.current);
    if (instant()) { list.scrollTop = to; return; }
    let start = 0;
    const tick = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / SCROLL_MS);
      list.scrollTop = mix(from, to, curve(t));
      if (t < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };
  return { more, seeMore };
}
