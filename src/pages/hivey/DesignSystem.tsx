import { useEffect, useRef } from 'react';
import { ProjectNavigation } from '@/components/case-study/CaseStudyParts';
import { designSystemMarkup } from './designSystemMarkup';
import './design-system.css';

export const DESIGN_SYSTEM_PATH = '/product-designs/hivey/design-system';
const IMG = '/lovable-uploads/hivey-design-system';

const STEPS: Record<string, string> = {
  details: 'Event Details', compliance: 'Compliance Docs', categories: 'Categories & Fees',
  layout: 'Layout & Logistics', settings: 'Additional Settings',
};

const TRASH = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>';
const DELETE_VIEWS: Record<string, string> = {
  start: `<small>Destructive actions take two steps. Try it.</small><button class="hb d" data-a="ask">${TRASH}Delete Event</button>`,
  ask: `<small>Step two: the solid brand orange confirms. Cancel is always offered.</small><button class="hb n" data-a="start">Cancel</button><button class="hb ds" data-a="done">${TRASH}Confirm &amp; Delete</button>`,
  done: '<small>Deleted. In the product this would close the event.</small><button class="hb t" data-a="start">Reset demo</button>',
};

/** Hivey design system case study. Its own layout and scoped styles, light theme, inside the site's content width. */
const DesignSystem = () => {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const off: (() => void)[] = [];
    const on = <K extends keyof HTMLElementEventMap>(t: Element | null, ev: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
      if (!t) return;
      t.addEventListener(ev, fn as EventListener, opts);
      off.push(() => t.removeEventListener(ev, fn as EventListener));
    };

    // Long form: scroll rail and hint
    const sc = el.querySelector<HTMLDivElement>('#longf .scroller');
    const bar = el.querySelector<HTMLElement>('#longf .rail i');
    const fade = el.querySelector<HTMLElement>('#longf .fade');
    if (sc && bar && fade) {
      const upd = () => {
        const max = sc.scrollHeight - sc.clientHeight;
        const r = max > 0 ? sc.scrollTop / max : 0;
        const h = Math.max(0.12, sc.clientHeight / Math.max(sc.scrollHeight, 1));
        bar.style.height = `${h * 100}%`;
        bar.style.transform = `translateY(${(r * (1 - h)) / h * 100}%)`;
        fade.style.opacity = r > 0.97 ? '0' : '1';
      };
      on(sc, 'scroll', upd, { passive: true });
      const ro = new ResizeObserver(upd); ro.observe(sc); off.push(() => ro.disconnect());
      on(sc.querySelector('img'), 'load', upd);
      upd();
    }

    // Five-step switcher
    const sb = el.querySelector('#stepbar');
    const si = el.querySelector<HTMLImageElement>('#stepimg');
    Object.keys(STEPS).forEach((k) => { const i = new Image(); i.src = `${IMG}/new-step-${k}.webp`; });
    on(sb, 'click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b || !sb || !si) return;
      sb.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const k = b.dataset.s ?? 'details';
      const n = Array.from(sb.children).indexOf(b) + 1;
      si.src = `${IMG}/new-step-${k}.webp`;
      si.alt = `Redesigned Create New Event, step ${n} of 5: ${STEPS[k]}`;
    });

    // Dashboard before/after slider
    const ba = el.querySelector<HTMLElement>('#dba');
    const rng = ba?.querySelector<HTMLInputElement>('input');
    on(rng ?? null, 'input', () => { if (ba && rng) ba.style.setProperty('--p', `${rng.value}%`); });

    // Two-step delete demo
    const del = el.querySelector<HTMLElement>('#del');
    on(del, 'click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b || !del) return;
      del.innerHTML = DELETE_VIEWS[b.dataset.a ?? 'start'];
      del.querySelector('button')?.focus();
    });

    // Tabs specimen
    const tabs = el.querySelector('#tabs');
    on(tabs, 'click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b || !tabs) return;
      tabs.querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    });

    return () => off.forEach((f) => f());
  }, []);

  return (
    <main className="mx-auto max-w-content px-4 pb-16 pt-16 md:px-8">
      <div ref={root} className="hds" dangerouslySetInnerHTML={{ __html: designSystemMarkup }} />
      <ProjectNavigation current={DESIGN_SYSTEM_PATH} />
    </main>
  );
};

export default DesignSystem;
