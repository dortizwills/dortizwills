import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import finishPhoto from "@/assets/santa-cruz-finish.png.asset.json";
import coursePdf from "@/assets/santa-cruz-course-map.pdf.asset.json";
import { SANTA_CRUZ_SCHEDULE } from "./SantaCruzPriorPlan";
import { assetUrl } from "@/lib/assetUrl";

/**
 * Compact summary of the plan on screen. The completed Santa Cruz plan leads; the private
 * plan is reachable through a quiet text switch so it carries less weight.
 */
export default function TrainingPlanCards({ selected, onSelect, currentMiles, currentPercent }) {
  const priorMiles = SANTA_CRUZ_SCHEDULE.reduce((sum, week) => sum + week.totalMiles, 0);
  const santa = selected === "santa-cruz";
  const stats = santa
    ? [["Weeks", SANTA_CRUZ_SCHEDULE.length], ["Miles trained", priorMiles.toFixed(1)], ["Race", "13.1 mi"], ["Finish pace", "< 12:00 / mi"], ["Course gain", "~420 ft"]]
    : [["Weeks", 17], ["Plan miles", `~${Math.round(currentMiles)}`], ["Goal pace", "10:40 / mi"], ["Done", `${currentPercent}%`]];
  return <section className={`hm-summary${santa ? "" : " is-private"}`} id="hm-plan-cards" aria-label="Training plan summary">
    {santa && <img className="hm-summary-photo" src={assetUrl(finishPhoto.url)} alt="Smiling runner at the finish of the Santa Cruz race" />}
    <div className="hm-summary-main">
      <div className="hm-summary-eyebrow">{santa ? <><Check size={12} /> Completed plan · Oct 25, 2026</> : "Private training plan · in progress"}</div>
      <h1>{santa ? "Santa Cruz Half Marathon" : "Next PR plan"}</h1>
      <p>{santa ? "Zero running experience to a finished half marathon under a 12-minute mile. Pick a week to see its runs, stretches and videos." : "The plan I am following now for a faster half marathon, at a 10:40 goal pace."}</p>
      <dl className="hm-summary-stats">{stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </div>
    <div className="hm-summary-side">
      {santa && <a className="hm-summary-link" href={assetUrl(coursePdf.url)} target="_blank" rel="noreferrer">Course map <ArrowUpRight size={13} /></a>}
      <button type="button" className="hm-summary-switch" onClick={() => onSelect(santa ? "current" : "santa-cruz")}>
        {santa ? <>Private plan (in progress) <ArrowRight size={13} /></> : <>Back to Santa Cruz plan <ArrowRight size={13} /></>}
      </button>
    </div>
  </section>;
}
