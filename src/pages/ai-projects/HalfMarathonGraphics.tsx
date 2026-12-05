import { SANTA_CRUZ_SCHEDULE } from './SantaCruzPriorPlan';

type Week = { week: number; phase: string; phaseColor: string; dateRange: string; totalMiles: number };
const PHASE_COLORS: Record<string, string> = { 'Base Building': '#2dd4bf', Building: '#f97316', Peak: '#a855f7', Taper: '#22c55e' };
const schedule = (SANTA_CRUZ_SCHEDULE as Week[]).map((w) => ({ ...w, phaseColor: PHASE_COLORS[w.phase] ?? '#94a3b8' }));

export const BASELINE_WEEKLY_STEPS = 20000;
export const DAILY_STEPS = 3500;
export const STEPS_PER_MILE = 1880;
export const trainingWeekSteps = (miles: number) => DAILY_STEPS * 7 + miles * STEPS_PER_MILE;

const fmt = (n: number) => `${(n / 1000).toFixed(1)}K`;

export const TrainingPlanPreview = () => (
  <figure className="flex h-full w-full flex-col rounded-lg border border-editorial-line bg-editorial-card p-4 text-left">
    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-editorial-muted">Santa Cruz Half · {schedule.length}-week plan</p>
    <div className="mt-3 grid grid-cols-2 gap-1.5">
      {schedule.map((w) => (
        <div key={w.week} className="flex items-center gap-2 rounded bg-editorial-soft px-2 py-1 text-[11px]">
          <span className="w-5 font-semibold" style={{ color: w.phaseColor }}>{w.week}</span>
          <span className="flex-1 truncate text-editorial-fg">{w.phase}</span>
          <span className="h-1.5 rounded-full" style={{ width: `${w.totalMiles * 1.5}px`, background: w.phaseColor }} />
          <span className="w-12 text-right text-editorial-muted">{w.totalMiles.toFixed(1)} mi</span>
        </div>
      ))}
    </div>
    <figcaption className="mt-3 text-[11px] leading-normal text-editorial-muted">The week-by-week plan inside the training app.</figcaption>
  </figure>
);

export const StepGrowthChart = () => {
  const data = schedule.map((w) => ({ week: w.week, steps: trainingWeekSteps(w.totalMiles), color: w.phaseColor }));
  const max = Math.max(...data.map((d) => d.steps));
  const peak = data.reduce((a, b) => (b.steps > a.steps ? b : a));
  return (
    <figure className="flex h-full flex-col rounded-lg border border-editorial-line bg-editorial-card p-4">
      <p className="text-sm font-semibold leading-snug text-editorial-fg">Weekly steps: from about {fmt(BASELINE_WEEKLY_STEPS)} to {fmt(peak.steps)} at peak</p>
      <div className="mt-6 flex h-48 items-end gap-1.5" role="img" aria-label={`Weekly steps grew from about ${BASELINE_WEEKLY_STEPS} before training to ${Math.round(peak.steps)} in week ${peak.week}`}>
        <div className="flex h-full flex-1 flex-col items-center justify-end gap-1">
          <div className="w-full rounded-t bg-editorial-muted" style={{ height: `${(BASELINE_WEEKLY_STEPS / max) * 100}%` }} />
          <span className="text-[10px] text-editorial-muted">Before</span>
        </div>
        {data.map((d) => (
          <div key={d.week} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`Week ${d.week}: ${Math.round(d.steps).toLocaleString()} steps`}>
            <div className="w-full rounded-t" style={{ height: `${(d.steps / max) * 100}%`, background: d.color }} />
            <span className="text-[10px] text-editorial-muted">{d.week}</span>
          </div>
        ))}
      </div>
      <figcaption className="mt-4 text-xs leading-normal text-editorial-muted">Training weeks = {DAILY_STEPS.toLocaleString()} everyday steps × 7 + {STEPS_PER_MILE.toLocaleString()} steps per planned mile.</figcaption>
    </figure>
  );
};

export const TrainingPlanStory = () => (
  <div className="rounded-xl border border-editorial-line bg-editorial-soft p-4 md:p-5">
    <div className="mb-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-editorial-accent">The plan in practice</p>
      <h3 className="mt-2 text-xl font-medium leading-snug text-editorial-fg">Weekly mileage became everyday movement</h3>
      <p className="mt-2 text-sm leading-relaxed text-editorial-muted">The app guided each week's distance; the step chart shows how that training added to my normal routine.</p>
    </div>
    <div className="grid min-w-0 grid-cols-1 items-stretch gap-4">
      <TrainingPlanPreview />
      <StepGrowthChart />
    </div>
  </div>
);
