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
  <figure className="mx-auto w-full max-w-md overflow-hidden rounded-lg border border-editorial-line bg-[#0f172a] p-4 text-left text-white shadow-lg">
    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">Santa Cruz Half · {schedule.length}-week plan</p>
    <div className="mt-3 grid grid-cols-2 gap-1.5">
      {schedule.map((w) => (
        <div key={w.week} className="flex items-center gap-2 rounded bg-white/5 px-2 py-1 text-[11px]">
          <span className="w-5 font-semibold" style={{ color: w.phaseColor }}>{w.week}</span>
          <span className="flex-1 truncate text-white/80">{w.phase}</span>
          <span className="h-1.5 rounded-full" style={{ width: `${w.totalMiles * 1.5}px`, background: w.phaseColor }} />
          <span className="w-12 text-right text-white/70">{w.totalMiles.toFixed(1)} mi</span>
        </div>
      ))}
    </div>
    <figcaption className="mt-3 text-[11px] text-white/50">A preview of the training plan app I built for the race.</figcaption>
  </figure>
);

export const StepGrowthChart = () => {
  const data = schedule.map((w) => ({ week: w.week, steps: trainingWeekSteps(w.totalMiles), color: w.phaseColor }));
  const max = Math.max(...data.map((d) => d.steps));
  const peak = data.reduce((a, b) => (b.steps > a.steps ? b : a));
  return (
    <figure className="rounded-lg border border-editorial-line bg-editorial-media p-6">
      <p className="text-sm font-semibold text-editorial-fg">Weekly steps: from about {fmt(BASELINE_WEEKLY_STEPS)} to {fmt(peak.steps)} at peak</p>
      <div className="mt-6 flex h-48 items-end gap-1.5" role="img" aria-label={`Weekly steps grew from about ${BASELINE_WEEKLY_STEPS} before training to ${Math.round(peak.steps)} in week ${peak.week}`}>
        <div className="flex h-full flex-1 flex-col items-center justify-end gap-1">
          <div className="w-full rounded-t bg-slate-400" style={{ height: `${(BASELINE_WEEKLY_STEPS / max) * 100}%` }} />
          <span className="text-[10px] text-editorial-muted">Before</span>
        </div>
        {data.map((d) => (
          <div key={d.week} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`Week ${d.week}: ${Math.round(d.steps).toLocaleString()} steps`}>
            <div className="w-full rounded-t" style={{ height: `${(d.steps / max) * 100}%`, background: d.color }} />
            <span className="text-[10px] text-editorial-muted">{d.week}</span>
          </div>
        ))}
      </div>
      <figcaption className="mt-4 text-xs text-editorial-muted">Training weeks = {DAILY_STEPS.toLocaleString()} everyday steps × 7 + {STEPS_PER_MILE.toLocaleString()} steps per planned mile.</figcaption>
    </figure>
  );
};
