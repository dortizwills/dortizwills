import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronDown, Download, Maximize2, X } from "lucide-react";
import finishPhoto from "@/assets/santa-cruz-finish.png.asset.json";
import courseMap from "@/assets/santa-cruz-course-map.png.asset.json";
import coursePdf from "@/assets/santa-cruz-course-map.pdf.asset.json";
import { SANTA_CRUZ_SCHEDULE } from "./SantaCruzPriorPlan";
import { assetUrl } from "@/lib/assetUrl";

/**
 * Compact summary of the plan on screen. The completed Santa Cruz plan leads; the private
 * plan is reachable through a quiet text switch so it carries less weight. On phones only the
 * title and status show; the description and stats sit in a details drawer.
 */
export default function TrainingPlanCards({ selected, onSelect, currentMiles, currentPercent }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const priorMiles = SANTA_CRUZ_SCHEDULE.reduce((sum, week) => sum + week.totalMiles, 0);
  const santa = selected === "santa-cruz";
  const stats = santa
    ? [["Weeks", SANTA_CRUZ_SCHEDULE.length], ["Miles trained", priorMiles.toFixed(1)], ["Race", "13.1 mi"], ["Finish pace", "< 12:00 / mi"], ["Course gain", "~420 ft"]]
    : [["Weeks", 17], ["Plan miles", `~${Math.round(currentMiles)}`], ["Goal pace", "10:40 / mi"], ["Done", `${currentPercent}%`]];

  useEffect(() => {
    if (!mapOpen) return;
    const close = event => { if (event.key === "Escape") setMapOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [mapOpen]);

  return <section className={`hm-summary${santa ? "" : " is-private"}`} id="hm-plan-cards" aria-label="Training plan summary">
    {santa && <img className="hm-summary-photo" src={assetUrl(finishPhoto.url)} alt="Smiling runner at the finish of the Santa Cruz race" />}
    <div className="hm-summary-main">
      <div className="hm-summary-eyebrow">{santa ? <><span className="hm-summary-done"><Check size={12} strokeWidth={3} /> Completed</span><span className="hm-summary-date">Oct 25, 2026</span></> : "Private training plan · in progress"}</div>
      <h1>{santa ? "Santa Cruz Half Marathon" : "Next PR plan"}</h1>
      <button type="button" className="hm-summary-more" aria-expanded={detailsOpen} aria-controls="hm-summary-details" onClick={() => setDetailsOpen(open => !open)}>
        {detailsOpen ? "Hide details" : "Plan details"} <ChevronDown size={14} className={detailsOpen ? "hm-rotate" : ""} />
      </button>
      <div className={`hm-summary-details${detailsOpen ? " is-open" : ""}`} id="hm-summary-details">
        <p>{santa ? "Zero running experience to a finished half marathon under a 12-minute mile. Pick a week to see its runs, stretches and videos." : "The plan I am following now for a faster half marathon, at a 10:40 goal pace."}</p>
        <dl className="hm-summary-stats">{stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </div>
    </div>
    <div className="hm-summary-side">
      {santa && <button type="button" className="hm-map-thumb" onClick={() => setMapOpen(true)} aria-label="Quick view of the race course map">
        <img src={assetUrl(courseMap.url)} alt="" />
        <span>Course map <Maximize2 size={11} /></span>
      </button>}
      <button type="button" className="hm-summary-switch" onClick={() => onSelect(santa ? "current" : "santa-cruz")}>
        {santa ? <>Private plan (in progress) <ArrowRight size={13} /></> : <>Back to Santa Cruz plan <ArrowRight size={13} /></>}
      </button>
    </div>
    {mapOpen && <div className="hm-map-backdrop" role="presentation" onClick={() => setMapOpen(false)}>
      <figure className="hm-map-view" role="dialog" aria-modal="true" aria-label="Santa Cruz Half Marathon course map" onClick={event => event.stopPropagation()}>
        <div className="hm-map-view-head">
          <figcaption>Santa Cruz Half Marathon course</figcaption>
          <button type="button" className="hm-map-close" aria-label="Close course map" autoFocus onClick={() => setMapOpen(false)}><X size={16} /></button>
        </div>
        <img src={assetUrl(courseMap.url)} alt="Santa Cruz Half Marathon course map: Lighthouse Field, East Cliff Drive, Pleasure Point, Capitola and back" />
        <div className="hm-map-view-foot">
          <span>Rolling coastal bluffs · ~420 ft total gain</span>
          <a href={assetUrl(coursePdf.url)} download="santa-cruz-course-map.pdf" target="_blank" rel="noreferrer"><Download size={13} /> Download PDF</a>
        </div>
      </figure>
    </div>}
  </section>;
}
