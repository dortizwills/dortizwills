import { useEffect, type RefObject } from 'react';

/** How much of the next tag stays in sight beside the chosen one, so it's clear the row goes on. */
const PEEK = 44;

/** The filter tags stay on one row that scrolls sideways when it is too narrow. This marks which ends have tags out of
 *  sight (data-more), lets a mouse wheel move the row, and brings the chosen tag fully into view. */
export function useFilterRow(rowRef: RefObject<HTMLDivElement>, chosen: string) {
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const mark = () => {
      const left = row.scrollLeft > 1;
      const right = row.scrollLeft < row.scrollWidth - row.clientWidth - 1;
      if (left || right) row.dataset.more = left && right ? 'both' : left ? 'left' : 'right';
      else delete row.dataset.more;
    };
    // A plain mouse wheel has no sideways motion. At either end the page scrolls as usual.
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const before = row.scrollLeft;
      row.scrollLeft += event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1);
      if (row.scrollLeft !== before) event.preventDefault();
    };
    const observer = new ResizeObserver(mark);
    observer.observe(row);
    // The tags widen when the web font arrives, which leaves the row's own size alone.
    Array.from(row.children).forEach(tag => observer.observe(tag));
    row.addEventListener('scroll', mark, { passive: true });
    row.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      observer.disconnect();
      row.removeEventListener('scroll', mark);
      row.removeEventListener('wheel', onWheel);
    };
  }, [rowRef]);

  useEffect(() => {
    const row = rowRef.current;
    const tag = row?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (!row || !tag) return;
    const start = tag.offsetLeft - row.offsetLeft - PEEK;
    const end = start + tag.offsetWidth + 2 * PEEK;
    const left = start < row.scrollLeft ? start : end > row.scrollLeft + row.clientWidth ? end - row.clientWidth : row.scrollLeft;
    if (left === row.scrollLeft) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollTo({ left, behavior: still ? 'auto' : 'smooth' });
  }, [rowRef, chosen]);
}
