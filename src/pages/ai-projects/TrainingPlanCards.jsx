import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronDown, LayoutList, Maximize2, Minimize2, X } from "lucide-react";

export const PLAN_PATHS = { "santa-cruz": "/ai-projects/half-marathon-pr", current: "/ai-projects/spring-training", list: "/ai-projects/training-plans" };
export const PLANS = [
  { id: "santa-cruz", name: "Santa Cruz Half Marathon", status: "Completed · Oct 2026" },
  { id: "current", name: "Spring Training", status: "Next plan · in progress" },
];
import finishPhoto from "@/assets/santa-cruz-finish.png.asset.json";
import courseMap from "@/assets/santa-cruz-course-map.png.asset.json";
import { SANTA_CRUZ_SCHEDULE } from "./SantaCruzPriorPlan";
import { assetUrl } from "@/lib/assetUrl";

/**
 * Compact summary of the plan on screen. The completed Santa Cruz plan leads; Spring Training
 * (the next plan) sits in a separate block that links to its own page and to the All plans page. On phones
 * only the title and status show; the description and stats sit in a details drawer.
 */
export default function TrainingPlanCards({ selected, onSelect, currentMiles, currentPercent }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [mapFull, setMapFull] = useState(false);
  const mapRef = useRef(null);
  const priorMiles = SANTA_CRUZ_SCHEDULE.reduce((sum, week) => sum + week.totalMiles, 0);
  const santa = selected === "santa-cruz";
  const stats = santa
    ? [["Weeks", SANTA_CRUZ_SCHEDULE.length], ["Miles trained", priorMiles.toFixed(1)], ["Race", "13.1 mi"], ["Finish pace", "< 12:00 / mi"]]
    : [["Weeks", 17], ["Plan miles", `~${Math.round(currentMiles)}`], ["Goal pace", "10:40 / mi"], ["Done", `${currentPercent}%`]];

  useEffect(() => {
    if (!mapOpen) return;
    const close = event => { if (event.key === "Escape" && !document.fullscreenElement) closeMap(); };
    const sync = () => { if (!document.fullscreenElement) setMapFull(false); };
    window.addEventListener("keydown", close);
    document.addEventListener("fullscreenchange", sync);
    return () => { window.removeEventListener("keydown", close); document.removeEventListener("fullscreenchange", sync); };
  }, [mapOpen]);

  const nextPlan = PLANS.find(plan => plan.id !== selected);
  const mapThumb = extra => <button type="button" className={`hm-map-thumb ${extra}`} onClick={() => setMapOpen(true)} aria-label="Quick view of the race course map">
    <img src={assetUrl(courseMap.url)} alt="" />
    <span>Course map <Maximize2 size={11} /></span>
  </button>;

  function closeMap() {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    setMapFull(false); setMapOpen(false);
  }
  function toggleMapFull() {
    if (mapFull) {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      setMapFull(false);
      return;
    }
    setMapFull(true);
    // Use the browser's full screen where it exists (not on iPhone); the layout fills the window either way.
    mapRef.current?.requestFullscreen?.().catch(() => {});
  }

  return <section className={`hm-summary${santa ? "" : " is-private"}`} id="hm-plan-cards" aria-label="Training plan summary">
    {santa && <img className="hm-summary-photo" src={assetUrl(finishPhoto.url)} alt="Smiling runner at the finish of the Santa Cruz race" />}
    <div className="hm-summary-main">
      <div className="hm-summary-eyebrow">{santa ? <><span className="hm-summary-done"><Check size={12} strokeWidth={3} /> Completed</span><span className="hm-summary-date">Oct 25, 2026</span></> : "Next plan · in progress"}</div>
      <h1>{santa ? "Santa Cruz Half Marathon" : "Spring Training"}</h1>
      <button type="button" className="hm-summary-more" aria-expanded={detailsOpen} aria-controls="hm-summary-details" onClick={() => setDetailsOpen(open => !open)}>
        {detailsOpen ? "Hide details" : "Plan details"} <ChevronDown size={14} className={detailsOpen ? "hm-rotate" : ""} />
      </button>
      <div className={`hm-summary-details${detailsOpen ? " is-open" : ""}`} id="hm-summary-details">
        <p>{santa ? "Zero running experience to a finished half marathon under a 12-minute mile. Pick a week to see its runs, stretches and videos." : "The plan I am following now for a faster half marathon, at a 10:40 goal pace."}</p>
        <dl className="hm-summary-stats">{stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}{santa && <div className="hm-summary-stat-map"><dt>Course · ~420 ft gain</dt><dd>{mapThumb("is-inline")}</dd></div>}</dl>
      </div>
    </div>
    <div className="hm-summary-side">
      {santa && mapThumb("is-mobile")}
      <div className="hm-other-plans">
        <Link className="hm-other-plans-toggle" to={PLAN_PATHS.list}><LayoutList size={13} /> All plans</Link>
        <button type="button" className="hm-other-plans-next" onClick={() => onSelect(nextPlan.id)}>
          <span className="hm-other-plans-tag">{nextPlan.id === "current" ? "Next plan" : "Completed"}</span>
          <span className="hm-other-plans-name">{nextPlan.name} <ArrowRight size={13} /></span>
        </button>
      </div>
    </div>
    {mapOpen && <div className={`hm-map-backdrop${mapFull ? " is-full" : ""}`} role="presentation" onClick={closeMap}>
      <figure ref={mapRef} className="hm-map-view" role="dialog" aria-modal="true" aria-label="Santa Cruz Half Marathon course map" onClick={event => event.stopPropagation()}>
        <div className="hm-map-view-head">
          <figcaption>Santa Cruz Half Marathon course</figcaption>
          <button type="button" className="hm-map-close" aria-label="Close course map" autoFocus onClick={closeMap}><X size={16} /></button>
        </div>
        <img src={assetUrl(courseMap.url)} alt="Santa Cruz Half Marathon course map: Lighthouse Field, East Cliff Drive, Pleasure Point, Capitola and back" />
        <div className="hm-map-view-foot">
          <span>Rolling coastal bluffs · ~420 ft total gain</span>
          <button type="button" className="hm-map-full" onClick={toggleMapFull}>{mapFull ? <><Minimize2 size={13} /> Exit full screen</> : <><Maximize2 size={13} /> View full screen</>}</button>
        </div>
      </figure>
    </div>}
  </section>;
}

/** The All plans page: every training plan, each linking to its own page. */
export function TrainingPlanList({ currentMiles, currentPercent }) {
  const priorMiles = SANTA_CRUZ_SCHEDULE.reduce((sum, week) => sum + week.totalMiles, 0);
  const cards = [
    { id: "santa-cruz", tag: "Completed", photo: finishPhoto.url, name: "Santa Cruz Half Marathon", line: "Zero running experience to a finished half marathon under a 12-minute mile.", stats: [["Weeks", SANTA_CRUZ_SCHEDULE.length], ["Miles", priorMiles.toFixed(1)], ["Finish pace", "< 12:00 / mi"]], done: 100 },
    { id: "current", tag: "Next plan · in progress", name: "Spring Training", line: "The plan I am following now, at a 10:40 goal pace.", stats: [["Weeks", 17], ["Miles", `~${Math.round(currentMiles)}`], ["Done", `${currentPercent}%`]], done: currentPercent },
  ];
  return <main className="hm-plan-list">
    <header><div className="hm-plan-list-eyebrow">Training</div><h1>All plans</h1></header>
    <ul>{cards.map(card => <li key={card.id}><Link to={PLAN_PATHS[card.id]} className={`hm-plan-list-card is-${card.id}`}>
      {card.photo ? <img src={assetUrl(card.photo)} alt="" /> : <div className="hm-plan-list-mark" aria-hidden="true">13.1</div>}
      <div className="hm-plan-list-body">
        <span className="hm-plan-list-tag">{card.id === "santa-cruz" && <Check size={11} strokeWidth={3} />}{card.tag}</span>
        <h2>{card.name}</h2>
        <p>{card.line}</p>
        <dl>{card.stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <progress value={card.done} max="100" aria-label={`${card.name} completion`} />
      </div>
      <span className="hm-plan-list-go">Open plan <ArrowRight size={14} /></span>
    </Link></li>)}</ul>
  </main>;
}
