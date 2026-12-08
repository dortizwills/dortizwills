import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Trash2, Check, AlertCircle } from 'lucide-react';

const IMG = '/lovable-uploads/hivey-design-system';

const Tag = ({ tone, children }: { tone: 'dark' | 'accent'; children: string }) => (
  <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] ${tone === 'dark' ? 'bg-editorial-fg text-editorial-bg' : 'border border-editorial-line text-editorial-muted'}`}>{children}</span>
);

const frame = 'relative overflow-hidden rounded-lg border border-editorial-line bg-editorial-media';

const STEPS = [
  { id: 'details', label: 'Details', name: 'Event Details' },
  { id: 'compliance', label: 'Docs', name: 'Compliance Docs' },
  { id: 'categories', label: 'Fees', name: 'Categories & Fees' },
  { id: 'layout', label: 'Layout', name: 'Layout & Logistics' },
  { id: 'settings', label: 'Settings', name: 'Additional Settings' },
];

/** Original long-form event creation, scrollable, beside the five-step redesign. */
export const EventCreationCompare = () => {
  const scroller = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState({ top: 0, size: 0.25 });
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollHeight - el.clientHeight;
      const size = Math.max(0.12, el.clientHeight / Math.max(el.scrollHeight, 1));
      setProgress({ top: max > 0 ? el.scrollTop / max : 0, size });
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => { el.removeEventListener('scroll', update); ro.disconnect(); };
  }, []);

  useEffect(() => { STEPS.forEach((s) => { const i = new Image(); i.src = `${IMG}/new-step-${s.id}.webp`; }); }, []);

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <figure>
        <div className="mb-3 flex flex-wrap items-center gap-3"><Tag tone="dark">Before</Tag><span className="font-medium text-editorial-fg">One long form</span></div>
        <p className="mb-4 text-sm text-editorial-muted md:min-h-[2.75rem]">Every setting on one page, with a single Create Event button at the bottom and no way to save and return.</p>
        <div className={frame} style={{ aspectRatio: '1100 / 884' }}>
          <div ref={scroller} tabIndex={0} aria-label="Original Create New Event form, scrollable" className="absolute inset-0 overflow-y-auto overscroll-contain focus:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent">
            <img src={`${IMG}/before-create-longform.webp`} alt="Original Create New Event page with event information, booth and vendor planning, layout and additional settings stacked in one long form" className="block w-full" />
          </div>
          <div className="pointer-events-none absolute bottom-3 right-1.5 top-3 w-1 rounded bg-black/10" aria-hidden>
            <div className="w-full rounded bg-editorial-fg" style={{ height: `${progress.size * 100}%`, transform: `translateY(${(progress.top * (1 - progress.size)) / progress.size * 100}%)` }} />
          </div>
          <div className={`pointer-events-none absolute inset-x-0 bottom-0 flex h-24 items-end justify-center bg-gradient-to-t from-white/95 to-transparent pb-4 transition-opacity ${progress.top > 0.97 ? 'opacity-0' : 'opacity-100'}`}>
            <span className="inline-flex items-center gap-2 rounded-full bg-editorial-fg px-3 py-1.5 text-xs font-semibold text-editorial-bg"><ArrowDown size={14} />Scroll the whole form</span>
          </div>
        </div>
      </figure>
      <figure>
        <div className="mb-3 flex flex-wrap items-center gap-3"><Tag tone="accent">After</Tag><span className="font-medium text-editorial-fg">Five steps, save and return</span></div>
        <p className="mb-4 text-sm text-editorial-muted md:min-h-[2.75rem]">The same setup split into focused steps. Hosts can jump to any section, Save & Exit, and pick up later.</p>
        <div className={frame} style={{ aspectRatio: '1100 / 884' }}>
          <img src={`${IMG}/new-step-${STEPS[step].id}.webp`} alt={`Redesigned Create New Event, step ${step + 1} of 5: ${STEPS[step].name}`} className="block w-full" />
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Choose a step">
          {STEPS.map((s, i) => (
            <button key={s.id} type="button" aria-pressed={i === step} onClick={() => setStep(i)}
              className={`flex-none rounded-full border px-3 py-1.5 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent ${i === step ? 'border-editorial-fg bg-editorial-fg text-editorial-bg' : 'border-editorial-line text-editorial-fg hover:bg-editorial-soft'}`}>
              <span className="mr-1.5 opacity-60">{i + 1}</span>{s.label}
            </button>
          ))}
        </div>
      </figure>
    </div>
  );
};

/** Before / After toggle for the events dashboard. */
export const DashboardCompare = () => {
  const [after, setAfter] = useState(true);
  return (
    <div>
      <div className="mb-4 inline-flex rounded-full border border-editorial-line p-1" role="group" aria-label="Compare dashboards">
        {[{ v: false, l: 'Before' }, { v: true, l: 'After' }].map((o) => (
          <button key={o.l} type="button" aria-pressed={after === o.v} onClick={() => setAfter(o.v)}
            className={`rounded-full px-5 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent ${after === o.v ? 'bg-editorial-fg text-editorial-bg' : 'text-editorial-muted hover:text-editorial-fg'}`}>{o.l}</button>
        ))}
      </div>
      <div className={frame} style={{ aspectRatio: '1600 / 1309' }}>
        <img src={`${IMG}/dashboard-before.webp`} alt="Original Events Dashboard with a collapsed series row and full-width event cards listing booth and payment counts" loading="lazy" className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-300 ${after ? 'opacity-0' : 'opacity-100'}`} />
        <img src={`${IMG}/dashboard-after.webp`} alt="Redesigned Events Dashboard with a series expanded into side-by-side event cards showing banners, booth progress charts and fees collected" loading="lazy" className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-300 ${after ? 'opacity-100' : 'opacity-0'}`} />
      </div>
    </div>
  );
};

const card = 'rounded-lg border border-editorial-line bg-editorial-card p-5';
const label = 'text-xs font-semibold uppercase tracking-[0.16em] text-editorial-muted';

const neutrals = [
  ['Text primary', '#111827'], ['Text secondary', '#6B7280'], ['Disabled only', '#A6AAB3'], ['Field border', '#D1D5DB'],
  ['Divider', '#E5E7EB'], ['All hovers', '#F6FAFF'], ['Page', '#F9FAFB'], ['Surface', '#FFFFFF'],
];
const semantic = [
  { n: 'Positive', s: '#16A34A', t: '#DCFCE7', tc: '#0B6C2E', use: 'Paid, approved, active' },
  { n: 'Negative', s: '#F41C31', t: '#FEE2E2', tc: '#B3131F', use: 'Unpaid, error, delete' },
  { n: 'Brand orange', s: '#E34425', t: '#FEF0F0', tc: '#C73B1F', use: 'Confirm delete, overdue' },
  { n: 'Series pass', s: '#6B20A8', t: '#F9EDFF', tc: '#6B20A8', use: 'Pass tags and cards' },
];

export const ColorFoundations = () => (
  <div className="space-y-4">
    <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
      <div className={card}>
        <p className={label}>Action</p>
        <div className="mt-4 flex h-32 flex-col justify-between rounded-md p-4 text-white" style={{ background: '#0338E5' }}>
          <span className="text-xs opacity-90">Blue 700 · Primary</span><span className="text-xl font-semibold">#0338E5</span>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-2 text-xs font-semibold">
          {[['100', '#EDF2FF', '#0338E5'], ['200', '#DBEAFE', '#0338E5'], ['700', '#0338E5', '#fff'], ['800', '#0223B9', '#fff']].map(([n, b, c]) => (
            <div key={n} className="flex h-12 items-end rounded-md p-2" style={{ background: b, color: c }}>{n}</div>
          ))}
        </div>
      </div>
      <div className={card}>
        <p className={label}>Neutrals, one job each</p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {neutrals.map(([n, h]) => (
            <div key={n} className="overflow-hidden rounded-md border border-editorial-line bg-white">
              <div className="h-12" style={{ background: h }} />
              <div className="px-2.5 py-2 text-xs"><p className="font-semibold text-editorial-fg">{n}</p><p className="text-editorial-muted">{h}</p></div>
            </div>
          ))}
        </div>
      </div>
    </div>
    <div className={card}>
      <p className={label}>Semantic, a solid and its tint</p>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {semantic.map((c) => (
          <div key={c.n} className="overflow-hidden rounded-md border border-editorial-line bg-white">
            <div className="flex h-11 items-center px-3 text-sm font-semibold text-white" style={{ background: c.s }}>{c.n}</div>
            <div className="flex h-9 items-center px-3 text-xs font-medium" style={{ background: c.t, color: c.tc }}>{c.use}</div>
            <p className="px-3 py-2 text-xs text-editorial-muted">{c.s}</p>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const typeScale = [
  { n: 'H1', u: 'Page titles', s: 28, w: 700, x: 'Events Dashboard', r: '28 / 26 / 22 · Bold' },
  { n: 'H2', u: 'Cards and sections', s: 22, w: 700, x: 'Vendor Payments', r: '22 / 20 / 18 · Bold' },
  { n: 'H3', u: 'Drawers and modals', s: 18, w: 600, x: 'Set Late Fees', r: '18 / 17 / 16 · Semibold' },
  { n: 'H4', u: 'Subheads, steps', s: 15, w: 600, x: 'Booth Assignments', r: '15 / 15 / 14 · Semibold' },
  { n: 'Label', u: 'Forms, nav, stats', s: 13, w: 500, x: 'Coordinator Email', r: '13 · Medium' },
  { n: 'Body', u: 'Primary text', s: 14, w: 400, x: 'Applications close two weeks before the first market date.', r: '14 · Regular' },
  { n: 'Body small', u: 'All button labels', s: 13, w: 400, x: 'Sends an email invite to all approved vendors.', r: '13 · Regular' },
  { n: 'Caption', u: 'Dates, meta', s: 12, w: 400, x: 'Jun 18 · 5:00 – 8:00 PM', r: '12 · Regular' },
  { n: 'Overline', u: 'Fine print', s: 11, w: 400, x: 'Powered by Hivey', r: '11 · Regular' },
];

export const TypeScale = () => (
  <div className="overflow-hidden rounded-lg border border-editorial-line bg-white">
    {typeScale.map((t, i) => (
      <div key={t.n} className={`grid gap-1 px-5 py-4 sm:grid-cols-[9rem_minmax(0,1fr)_11rem] sm:items-center sm:gap-5 ${i ? 'border-t border-editorial-line' : ''}`}>
        <p className="text-sm font-semibold text-[#111827]">{t.n}<span className="block text-xs font-normal text-[#6B7280]">{t.u}</span></p>
        <p className="truncate text-[#111827]" style={{ fontFamily: 'Inter, sans-serif', fontSize: t.s, fontWeight: t.w }}>{t.x}</p>
        <p className="text-xs text-[#6B7280] sm:text-right">{t.r}</p>
      </div>
    ))}
  </div>
);

const btn = 'inline-flex h-[38px] items-center gap-1.5 rounded-md border px-4 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0338E5] focus-visible:ring-offset-2';

/** Live specimens rendered from the Hivey tokens. Hivey colors stay literal so the specimens read as Hivey's UI. */
export const ComponentSpecimens = () => {
  const [del, setDel] = useState<'start' | 'ask' | 'done'>('start');
  const [tab, setTab] = useState(2);
  const [on, setOn] = useState(true);
  const tabs = ['Overview', 'Assignments', 'Payments', 'Questions'];
  return (
    <div className="grid gap-4 lg:grid-cols-2" style={{ fontFamily: 'Inter, sans-serif' }}>
      <div className="rounded-lg border border-editorial-line bg-white p-5 text-[#111827]">
        <p className={label}>Buttons</p>
        <p className="mt-1 text-sm text-[#6B7280]">Six variants, one height, one label size. No more than three per block.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={`${btn} border-transparent bg-[#0338E5] text-white hover:bg-[#0223B9]`}>Publish Event</button>
          <button type="button" className={`${btn} border-[#0338E5] bg-white text-[#0338E5] hover:bg-[#F6FAFF]`}>Save &amp; Exit</button>
          <button type="button" className={`${btn} border-[#D1D5DB] bg-white hover:bg-[#F6FAFF]`}>Previous</button>
          <button type="button" className={`${btn} border-transparent bg-transparent px-2 text-[#0338E5] hover:underline`}>Copy Link</button>
          <button type="button" disabled className={`${btn} cursor-not-allowed border-[#E5E7EB] bg-[#F3F4F6] text-[#A6AAB3]`}>Continue</button>
        </div>
        <div className="mt-4 flex min-h-[76px] flex-wrap items-center gap-2 rounded-md border border-dashed border-[#E5E7EB] p-3">
          <p className="basis-full text-xs text-[#6B7280]">
            {del === 'start' && 'Destructive actions take two steps. Try it.'}
            {del === 'ask' && 'Step two: the solid brand orange confirms. Cancel is always offered.'}
            {del === 'done' && 'Deleted. In the product this closes the event.'}
          </p>
          {del === 'start' && <button type="button" onClick={() => setDel('ask')} className={`${btn} border-[#F41C31] bg-white text-[#F41C31] hover:bg-[#FEF0F0]`}><Trash2 size={14} />Delete Event</button>}
          {del === 'ask' && <>
            <button type="button" onClick={() => setDel('start')} className={`${btn} border-[#D1D5DB] bg-white hover:bg-[#F6FAFF]`}>Cancel</button>
            <button type="button" onClick={() => setDel('done')} className={`${btn} border-transparent bg-[#E34425] text-white hover:bg-[#C73B1F]`}><Trash2 size={14} />Confirm &amp; Delete</button>
          </>}
          {del === 'done' && <button type="button" onClick={() => setDel('start')} className={`${btn} border-transparent bg-transparent px-2 text-[#0338E5] hover:underline`}>Reset demo</button>}
        </div>
      </div>

      <div className="rounded-lg border border-editorial-line bg-white p-5 text-[#111827]">
        <p className={label}>Status badges and pass tags</p>
        <p className="mt-1 text-sm text-[#6B7280]">Solid when the state needs action. Neutral with a dot for everything else.</p>
        <div className="mt-4 flex flex-wrap gap-2 text-[12.5px] font-semibold">
          <span className="inline-flex items-center gap-1 rounded bg-[#16A34A] px-2 py-1 text-white"><Check size={12} strokeWidth={3} />Paid</span>
          <span className="inline-flex items-center gap-1 rounded bg-[#F41C31] px-2 py-1 text-white"><AlertCircle size={12} strokeWidth={2.6} />Unpaid</span>
          {[['Pending', '#E9A42D'], ['Waived', '#6B7280'], ['Refunded', '#60B6D8'], ['Closed', '#6B20A8']].map(([n, c]) => (
            <span key={n} className="inline-flex items-center gap-1.5 rounded bg-[#EEF3F7] px-2 py-1 font-medium"><span className="h-[7px] w-[7px] rounded-full" style={{ background: c }} />{n}</span>
          ))}
          <span className="rounded bg-[#6B20A8] px-1.5 py-1 text-[11px] text-white">S</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-[12.5px] font-semibold">
          {[['Full-Time', '#F9EDFF', '#6B20A8'], ['Part-Time', '#EAF6FA', '#035770'], ['Drop-In', '#FCF5FF', '#AA2E83'], ['Food Truck', '#FDF6EA', '#A87112']].map(([n, b, c]) => (
            <span key={n} className="rounded px-2 py-1" style={{ background: b, color: c }}>{n}</span>
          ))}
        </div>
        <label className="mt-6 flex cursor-pointer items-center gap-3 text-sm">
          <button type="button" role="switch" aria-checked={on} onClick={() => setOn(!on)}
            className={`relative h-[22px] w-10 flex-none rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DBEAFE] ${on ? 'bg-[#0338E5]' : 'bg-[#D1D5DB]'}`}>
            <span className={`absolute top-[3px] h-4 w-4 rounded-full bg-white transition-all ${on ? 'left-[21px]' : 'left-[3px]'}`} />
          </button>
          Require certificate of insurance
        </label>
      </div>

      <div className="rounded-lg border border-editorial-line bg-white p-5 text-[#111827]">
        <p className={label}>Form controls</p>
        <p className="mt-1 text-sm text-[#6B7280]">One field height, a blue focus ring and errors that say what to fix.</p>
        <label className="mt-4 block text-[13px] font-medium" htmlFor="hds-email">Coordinator Email</label>
        <input id="hds-email" placeholder="coordinator@example.com" className="mt-1.5 h-[42px] w-full rounded-md border border-[#D1D5DB] px-3 text-sm outline-none focus:border-[#0338E5] focus:shadow-[0_0_0_3px_#DBEAFE]" />
        <label className="mt-4 block text-[13px] font-medium" htmlFor="hds-fee">Booth Fee</label>
        <input id="hds-fee" defaultValue="$-20" aria-invalid="true" className="mt-1.5 h-[42px] w-full rounded-md border border-[#F41C31] px-3 text-sm outline-none" />
        <p className="mt-1.5 text-xs text-[#F41C31]">Enter an amount of $0 or more</p>
      </div>

      <div className="rounded-lg border border-editorial-line bg-white p-5 text-[#111827]">
        <p className={label}>Tabs and stat cards</p>
        <p className="mt-1 text-sm text-[#6B7280]">The selected tab takes the action color. Progress reads as a ratio.</p>
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-[#E5E7EB] p-1 sm:grid-cols-4" role="tablist">
          {tabs.map((t, i) => (
            <button key={t} type="button" role="tab" aria-selected={i === tab} onClick={() => setTab(i)}
              className={`h-9 rounded-md text-[13px] ${i === tab ? 'bg-[#0338E5] font-semibold text-white' : 'text-[#6B7280] hover:bg-[#F6FAFF]'}`}>{t}</button>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[#E5E7EB] p-3"><div className="flex items-center justify-between text-[13px] font-medium">Applications<span className="rounded bg-[#DBEAFE] px-1.5 text-[11.5px] font-semibold text-[#0338E5]">44</span></div><p className="mt-1.5 whitespace-nowrap text-xl font-bold">$4,500</p></div>
          <div className="rounded-lg border border-[#E5E7EB] p-3"><div className="flex items-center justify-between text-[13px] font-medium">Booth Fees<span className="rounded bg-[#DCFCE7] px-1.5 text-[11.5px] font-semibold text-[#0B6C2E]">44/86</span></div><p className="mt-1.5 whitespace-nowrap text-xl font-bold">$22,700</p><div className="mt-2 h-1.5 overflow-hidden rounded bg-[#E5E7EB]"><div className="h-full w-[51%] bg-[#16A34A]" /></div></div>
          <div className="rounded-lg border border-[#E5E7EB] p-3"><div className="flex items-center justify-between text-[13px] font-medium">Refunds<span className="rounded bg-[#FEE2E2] px-1.5 text-[11.5px] font-semibold text-[#B3131F]">1</span></div><p className="mt-1.5 whitespace-nowrap text-xl font-bold text-[#F41C31]">−$350</p></div>
        </div>
        <p className="mt-3 text-xs text-[#6B7280]">Sample values.</p>
      </div>
    </div>
  );
};
