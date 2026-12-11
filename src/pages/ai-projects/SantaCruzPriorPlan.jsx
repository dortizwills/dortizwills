import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play, ExternalLink } from "lucide-react";
import { getVideo, StridesGuide, WeekStretchPlayer } from "./TrainingTutorials";
import { closestActivity, replayWeek } from "./trainingHistory";
const COLORS = { teal:"var(--journey-teal)", accent:"var(--journey-accent)", purple:"var(--journey-purple)", amber:"var(--journey-amber)", green:"var(--journey-success)" };
function buildSchedule() {
  const weeks = [];
  const start = new Date("2026-06-29");

  // Each day now has an elev object: { elevFt, note }
  const plans = [
    // ── WEEK 1 ─ Base Building
    { phase: "Base Building", days: [
      { label: "Mon", type: "run",   miles: 2,   elev: { ft: 40,  note: "Flat neighborhood loop — avoid hills this week" },
        workout: "Easy run — conversational pace", stretches: ["Hip flexor stretch 60s each","Standing calf raises 3×15","Seated hamstring stretch 60s"], recovery: "Ice shins 10 min post-run if tender" },
      { label: "Wed", type: "cross", miles: 0,   elev: { ft: 0,   note: "No elevation — flat cycling or pool" },
        workout: "30 min low-impact cycling or swimming", stretches: ["Figure-four glute stretch 60s each","Standing quad stretch 45s each","Ankle circles 10 each direction"], recovery: "Rest & hydrate well" },
      { label: "Sat", type: "long",  miles: 3,   elev: { ft: 60,  note: "Seek 1–2 gentle rollers — introduce bluff-style ups" },
        workout: "Long run — slow & steady, walk breaks OK", stretches: ["IT band stretch 60s each","Calf stretch on wall 60s each","Pigeon pose 90s each side"], recovery: "Foam roll legs, elevate feet 20 min" },
    ]},
    // ── WEEK 2
    { phase: "Base Building", days: [
      { label: "Mon", type: "run",   miles: 2,   elev: { ft: 40,  note: "Flat route — keep effort easy" },
        workout: "Easy run", stretches: ["Hip flexor stretch 60s each","Calf stretch on wall 60s each"], recovery: "Ice shins if needed" },
      { label: "Wed", type: "cross", miles: 0,   elev: { ft: 0,   note: "Flat — no elevation needed on cross days" },
        workout: "35 min cycling + glute bridges & bodyweight squats", stretches: ["Quad stretch 45s each","Ankle circles"], recovery: "Rest" },
      { label: "Sat", type: "long",  miles: 3.5, elev: { ft: 75,  note: "Add one ~40 ft hill — walk up it if needed" },
        workout: "Long run — keep heart rate low", stretches: ["Pigeon pose 90s each","IT band stretch","Standing calf raises 3×15"], recovery: "Foam roll quads & calves" },
    ]},
    // ── WEEK 3
    { phase: "Base Building", days: [
      { label: "Mon", type: "run",   miles: 2.5, elev: { ft: 50,  note: "Mostly flat with one small rise" },
        workout: "Easy run — focus on form, short stride", stretches: ["Hip flexor stretch 60s each","Seated hamstring stretch 60s"], recovery: "Ice shins 10 min" },
      { label: "Wed", type: "cross", miles: 0,   elev: { ft: 0,   note: "Flat — pool or stationary bike" },
        workout: "35 min swimming or cycling", stretches: ["Figure-four glute stretch 60s each","Quad stretch 45s each"], recovery: "Rest & sleep 8h" },
      { label: "Sat", type: "long",  miles: 4,   elev: { ft: 100, note: "2–3 rolling hills — practice running up without stopping" },
        workout: "Long run — walk 1 min every 8 min", stretches: ["Pigeon pose 90s each","IT band stretch","Calf stretch wall"], recovery: "Foam roll full legs + ice knees if needed" },
    ]},
    // ── WEEK 4
    { phase: "Base Building", days: [
      { label: "Mon", type: "run",   miles: 2.5, elev: { ft: 50,  note: "Flat loop" },
        workout: "Easy run", stretches: ["Hip flexor stretch 60s each","Standing calf raises 3×15"], recovery: "Ice shins if tender" },
      { label: "Wed", type: "cross", miles: 0,   elev: { ft: 0,   note: "Flat cross-training only" },
        workout: "40 min cycling + glute bridges 3×12", stretches: ["Figure-four glute stretch 60s each","Ankle circles"], recovery: "Rest" },
      { label: "Sat", type: "long",  miles: 4.5, elev: { ft: 120, note: "Coastal-style rollers — run downhills controlled, short stride" },
        workout: "Long run — negative split goal (2nd half faster)", stretches: ["Pigeon pose 90s","Standing hamstring 60s each","Calf stretch wall"], recovery: "Foam roll + elevate legs" },
    ]},
    // ── WEEK 5
    { phase: "Base Building", days: [
      { label: "Mon", type: "run",   miles: 3,   elev: { ft: 65,  note: "One gentle 30 ft rise, otherwise flat" },
        workout: "Easy run — 5 min walk warm-up first", stretches: ["Hip flexor stretch 60s each","Calf stretch on wall"], recovery: "Ice shins 10 min" },
      { label: "Wed", type: "cross", miles: 0,   elev: { ft: 0,   note: "Flat — recovery cross day" },
        workout: "40 min cycling + single-leg balance 3×30s each", stretches: ["Quad stretch 45s each","Figure-four glute stretch 60s each"], recovery: "Rest" },
      { label: "Sat", type: "long",  miles: 5,   elev: { ft: 155, note: "Find a bluff path or park with 3–4 rollers; mimic East Cliff Drive feel" },
        workout: "Long run — aerobic base pace", stretches: ["Pigeon pose 90s","IT band stretch 60s each","Hamstring stretch 60s"], recovery: "Foam roll quads, calves, IT band" },
    ]},
    // ── WEEK 6 — CUT BACK
    { phase: "Base Building", days: [
      { label: "Mon", type: "run",   miles: 2,   elev: { ft: 30,  note: "Flat recovery run — no hills" },
        workout: "Recovery easy run — very slow", stretches: ["Hip flexor stretch 60s each","Calf stretch on wall","Seated hamstring stretch"], recovery: "Extra rest week — no pushing" },
      { label: "Wed", type: "cross", miles: 0,   elev: { ft: 0,   note: "Flat — gentle swim or walk" },
        workout: "30 min gentle swimming or walk", stretches: ["Pigeon pose 90s","Calf stretch","Hip flexor stretch 60s each"], recovery: "Rest" },
      { label: "Sat", type: "long",  miles: 4,   elev: { ft: 80,  note: "Easy rolling route — back off effort this week" },
        workout: "Recovery long run — keep effort low", stretches: ["IT band stretch 60s","Calf stretch wall","Seated hamstring stretch"], recovery: "Foam roll, ice shins 10 min" },
    ]},
    // ── WEEK 7 — Building begins
    { phase: "Building", days: [
      { label: "Mon", type: "run",   miles: 3,   elev: { ft: 75,  note: "Include 1–2 short 20 ft climbs — run them easy" },
        workout: "Easy run + 4×20s strides at end", stretches: ["Hip flexor stretch 60s each","Calf stretch wall"], recovery: "Ice shins if needed" },
      { label: "Wed", type: "tempo", miles: 2.5, elev: { ft: 50,  note: "Flat tempo route — don't add hills to tempo efforts yet" },
        workout: "Tempo: 3×5 min comfortably hard, 2 min walk rest", stretches: ["Quad stretch 45s each","Seated hamstring stretch 60s"], recovery: "Protein within 30 min, rest" },
      { label: "Sat", type: "long",  miles: 6,   elev: { ft: 185, note: "Route with 4–5 rolling hills — practice bluff rhythm" },
        workout: "Long run — maintain 60–70% effort", stretches: ["Pigeon pose 90s","IT band stretch 60s each","Calf stretch on wall"], recovery: "Foam roll full legs + elevate" },
    ]},
    // ── WEEK 8
    { phase: "Building", days: [
      { label: "Mon", type: "run",   miles: 3.5, elev: { ft: 85,  note: "Gentle rolling loop — short controlled hills" },
        workout: "Easy run", stretches: ["Hip flexor stretch 60s each","Standing calf raises 3×15"], recovery: "Ice shins 10 min" },
      { label: "Wed", type: "tempo", miles: 3,   elev: { ft: 55,  note: "Keep tempo on flat ground — save hills for long runs" },
        workout: "Tempo: 2 mi at goal pace + warm/cool mile", stretches: ["Quad stretch 45s each","Hamstring stretch 60s each","Ankle circles"], recovery: "Rest, hydrate" },
      { label: "Sat", type: "long",  miles: 7,   elev: { ft: 220, note: "Coastal bluff route — aim for 5–6 undulations mirroring race course" },
        workout: "Long run — walk breaks every 10 min", stretches: ["Pigeon pose 90s","IT band stretch 60s each","Calf stretch wall"], recovery: "Foam roll + 10 min ice knees" },
    ]},
    // ── WEEK 9
    { phase: "Building", days: [
      { label: "Mon", type: "run",   miles: 3,   elev: { ft: 70,  note: "Easy rolling loop — focus on cadence on uphills" },
        workout: "Easy run — focus on cadence (~170 spm)", stretches: ["Hip flexor stretch 60s each","Calf stretch on wall"], recovery: "Ice shins if needed" },
      { label: "Wed", type: "tempo", miles: 3,   elev: { ft: 60,  note: "Flat tempo — or one ~20 ft hill repeat at the end for variety" },
        workout: "Tempo: 3×8 min hard, 2 min walk rest", stretches: ["Quad stretch 45s each","Figure-four glute stretch 60s each"], recovery: "Rest" },
      { label: "Sat", type: "long",  miles: 7.5, elev: { ft: 240, note: "Practice race nutrition on a rolling route — gel at mile 4" },
        workout: "Long run — practice race-day fueling (gel at mile 4)", stretches: ["Pigeon pose 90s","IT band stretch 60s","Hamstring stretch 60s"], recovery: "Foam roll + elevate 20 min" },
    ]},
    // ── WEEK 10
    { phase: "Building", days: [
      { label: "Mon", type: "run",   miles: 3.5, elev: { ft: 85,  note: "Rolling neighborhood route" },
        workout: "Easy run", stretches: ["Hip flexor stretch 60s each","Standing calf raises 3×15"], recovery: "Ice shins" },
      { label: "Wed", type: "tempo", miles: 3,   elev: { ft: 60,  note: "Flat sustained tempo — build your ability to hold pace on flat" },
        workout: "Tempo: 25 min continuous at half-marathon effort", stretches: ["Quad stretch 45s each","Seated hamstring stretch 60s"], recovery: "Rest, sleep 8h" },
      { label: "Sat", type: "long",  miles: 8,   elev: { ft: 260, note: "Test race shoes on rolling terrain — 6–7 bluff-style hills" },
        workout: "Long run — test race gear & shoes", stretches: ["Pigeon pose 90s","IT band stretch 60s each","Calf stretch wall"], recovery: "Foam roll + ice knees 15 min" },
    ]},
    // ── WEEK 11
    { phase: "Building", days: [
      { label: "Mon", type: "run",   miles: 4,   elev: { ft: 95,  note: "Include 2–3 short hills — run strides on flat at end" },
        workout: "Easy run + 4×30s strides", stretches: ["Hip flexor stretch 60s each","Calf stretch on wall"], recovery: "Ice shins if needed" },
      { label: "Wed", type: "tempo", miles: 3.5, elev: { ft: 70,  note: "Steady race-effort tempo — slightly rolling OK now" },
        workout: "Tempo: 30 min steady race effort", stretches: ["Quad stretch 45s each","Figure-four glute stretch 60s each"], recovery: "Rest" },
      { label: "Sat", type: "long",  miles: 9,   elev: { ft: 290, note: "Your best race-course simulation yet — rolling coastal bluffs" },
        workout: "Long run — focus on even pacing", stretches: ["Pigeon pose 90s","IT band stretch 60s each","Hamstring stretch 60s"], recovery: "Foam roll + 10 min ice shins" },
    ]},
    // ── WEEK 12 — CUT BACK
    { phase: "Building", days: [
      { label: "Mon", type: "run",   miles: 2.5, elev: { ft: 45,  note: "Flat recovery run — rest legs" },
        workout: "Recovery easy run", stretches: ["Hip flexor stretch 60s each","Calf stretch on wall","Seated hamstring stretch"], recovery: "Extra rest — cut back week" },
      { label: "Wed", type: "cross", miles: 0,   elev: { ft: 0,   note: "Flat cycling — active recovery only" },
        workout: "30 min gentle cycling", stretches: ["Pigeon pose 90s","Calf stretch","Hip flexor stretch"], recovery: "Rest" },
      { label: "Sat", type: "long",  miles: 6,   elev: { ft: 155, note: "Easy rolling route — no pushing on uphills" },
        workout: "Recovery long run — very easy effort", stretches: ["IT band stretch 60s each","Calf stretch wall","Seated hamstring stretch 60s"], recovery: "Foam roll + ice shins 15 min" },
    ]},
    // ── WEEK 13 — Peak
    { phase: "Peak", days: [
      { label: "Mon", type: "run",   miles: 4,   elev: { ft: 95,  note: "Rolling loop with 2–3 hills — run strides on flat" },
        workout: "Easy run + 5×30s strides", stretches: ["Hip flexor stretch 60s each","Calf stretch on wall"], recovery: "Ice shins if needed" },
      { label: "Wed", type: "tempo", miles: 4,   elev: { ft: 120, note: "Race simulation on rolling terrain — include 1–2 East Cliff-style hills" },
        workout: "Race simulation: 4 miles at goal pace", stretches: ["Quad stretch 45s each","Hamstring stretch 60s each","Figure-four glute stretch"], recovery: "Rest, protein, hydrate" },
      { label: "Sat", type: "long",  miles: 10,  elev: { ft: 330, note: "Best race-course replica — rolling coastal bluffs 8–9 undulations" },
        workout: "Long run — longest run so far", stretches: ["Pigeon pose 90s","IT band stretch 60s each","Calf stretch wall"], recovery: "Foam roll + elevate + ice knees 15 min" },
    ]},
    // ── WEEK 14
    { phase: "Peak", days: [
      { label: "Mon", type: "run",   miles: 4,   elev: { ft: 95,  note: "Rolling easy loop" },
        workout: "Easy run", stretches: ["Hip flexor stretch 60s each","Standing calf raises 3×15"], recovery: "Ice shins" },
      { label: "Wed", type: "tempo", miles: 4,   elev: { ft: 120, note: "Mental toughness tempo — attack the hills at race effort" },
        workout: "Tempo: 35 min race effort — mental toughness", stretches: ["Quad stretch 45s each","Hamstring stretch 60s"], recovery: "Rest, sleep 8h" },
      { label: "Sat", type: "long",  miles: 11,  elev: { ft: 360, note: "Peak run — closest to full race elevation. Rolling bluff route, ~360 ft gain" },
        workout: "Peak long run — completion over speed", stretches: ["Pigeon pose 90s","IT band stretch 60s each","Hamstring stretch 60s","Calf stretch wall"], recovery: "Foam roll + ice knees 20 min + elevation" },
    ]},
    // ── WEEK 15
    { phase: "Peak", days: [
      { label: "Mon", type: "run",   miles: 4,   elev: { ft: 95,  note: "Rolling loop — enjoy it, legs should feel strong" },
        workout: "Easy run + strides", stretches: ["Hip flexor stretch 60s each","Calf stretch on wall"], recovery: "Ice shins if needed" },
      { label: "Wed", type: "tempo", miles: 3.5, elev: { ft: 100, note: "Slightly easier than race effort — rolling terrain OK" },
        workout: "Tempo: 30 min — slightly easier than race pace", stretches: ["Quad stretch 45s each","Figure-four glute stretch 60s each"], recovery: "Rest" },
      { label: "Sat", type: "long",  miles: 10,  elev: { ft: 330, note: "Controlled long run — rolling bluffs, enjoy the distance" },
        workout: "Long run — controlled, enjoy the distance", stretches: ["Pigeon pose 90s","IT band stretch 60s each","Calf stretch wall"], recovery: "Foam roll + ice + elevate" },
    ]},
    // ── WEEK 16 — Taper
    { phase: "Taper", days: [
      { label: "Mon", type: "run",   miles: 3,   elev: { ft: 65,  note: "Mostly flat — let legs freshen up" },
        workout: "Easy run — fresh legs focus", stretches: ["Hip flexor stretch 60s each","Calf stretch on wall","Quad stretch 45s each"], recovery: "Ice shins, rest well" },
      { label: "Wed", type: "run",   miles: 2.5, elev: { ft: 50,  note: "Flat shakeout — don't stress the legs" },
        workout: "Short easy run — stay loose", stretches: ["Seated hamstring stretch 60s","Calf stretch on wall","Hip flexor stretch"], recovery: "Rest, hydrate, sleep 8h" },
      { label: "Sat", type: "long",  miles: 7,   elev: { ft: 200, note: "Rolling taper run — include a couple race-course hills to stay sharp" },
        workout: "Taper long run — easy pace, no heroics", stretches: ["Pigeon pose 90s","IT band stretch 60s each","Calf stretch wall"], recovery: "Foam roll + rest up" },
    ]},
    // ── WEEK 17 — Race Week
    { phase: "Taper", days: [
      { label: "Mon", type: "run",   miles: 2,   elev: { ft: 30,  note: "Flat — total rest mode" },
        workout: "Short easy shakeout run", stretches: ["Hip flexor stretch 60s each","Calf stretch on wall","Quad stretch 45s each"], recovery: "Full rest after" },
      { label: "Wed", type: "run",   miles: 2,   elev: { ft: 30,  note: "Flat 20 min jog — legs should feel bouncy" },
        workout: "Easy 20 min jog — feel good run", stretches: ["Seated hamstring stretch 60s","Pigeon pose 90s each","Hip flexor stretch"], recovery: "Rest, carb-load begins Thu" },
      { label: "Sat", type: "race",  miles: 13.1,elev: { ft: 420, note: "Race day! ~420 ft total gain — rolling bluffs, Capitola loop. Start conservative on climbs." },
        workout: "🏁 RACE DAY — Half Marathon! Oct 25, 2026", stretches: ["Pre-race: leg swings, hip circles, high knees — 5 min","Post-race: Pigeon pose, IT band, Calf stretch wall — 20 min cool-down"], recovery: "Celebrate! Ice, protein, rest for 1 week" },
    ]},
  ];

  const phaseColors = {
    "Base Building": COLORS.teal, "Building": COLORS.accent,
    "Peak": COLORS.purple, "Taper": COLORS.amber,
  };

  let weekNum = 0;
  for (const plan of plans) {
    weekNum++;
    const weekStart = new Date(start);
    weekStart.setDate(start.getDate() + (weekNum - 1) * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    const fmt = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const totalElev = plan.days.reduce((s, d) => s + (d.elev?.ft || 0), 0);
    weeks.push({
      week: weekNum, phase: plan.phase, phaseColor: phaseColors[plan.phase],
      dateRange: `${fmt(weekStart)} – ${fmt(weekEnd)}`,
      totalMiles: plan.days.reduce((s, d) => s + d.miles, 0),
      totalElev,
      days: plan.days,
    });
  }
  return weeks;
}

export const SANTA_CRUZ_SCHEDULE = buildSchedule();

const typeConfig = {
  run:   { label: "Easy Run",    color: COLORS.teal,   bg: COLORS.tealSoft   },
  cross: { label: "Cross-Train", color: COLORS.amber,  bg: COLORS.amberSoft  },
  tempo: { label: "Tempo",       color: COLORS.accent, bg: COLORS.accentSoft },
  long:  { label: "Long Run",    color: COLORS.purple, bg: COLORS.purpleSoft },
  race:  { label: "RACE DAY",    color: "#FFD700",     bg: "#FFD70020"        },
};


const PHASES = ["Base Building", "Building", "Peak", "Taper"];
const stretchName = text => text.replace(/\s+(\d+(?:×\d+)?\s*(?:s|sec|min)?\b.*|—.*)$/i, "").trim();
const stretchDose = text => text.slice(stretchName(text).length).replace(/^\s*[—-]?\s*/, "").trim();

/** Unique stretches in a week that have a playable video, in the order they appear. */
export function weekStretchVideos(week) {
  const seen = new Set();
  const list = [];
  for (const day of week.days) for (const text of day.stretches) {
    const video = getVideo(text, "stretch");
    if (!video.videoId || seen.has(video.videoId)) continue;
    seen.add(video.videoId);
    list.push({ ...video, exerciseName: stretchName(text), day: day.label });
  }
  return list;
}

export default function SantaCruzPriorPlan() {
  const total = SANTA_CRUZ_SCHEDULE.length;
  const nowWeek = replayWeek(new Date(), total);
  const [weekNum, setWeekNum] = useState(nowWeek);
  const [videoIndex, setVideoIndex] = useState(0);
  const [videoOpen, setVideoOpen] = useState(false);
  const [strides, setStrides] = useState(false);
  const week = SANTA_CRUZ_SCHEDULE[weekNum - 1];
  const stripRef = useRef(null);
  useEffect(() => {
    const strip = stripRef.current;
    const tile = strip?.querySelector(".is-selected");
    if (strip && tile) strip.scrollTo({ left: tile.offsetLeft - strip.clientWidth / 2 + tile.clientWidth / 2, behavior: "smooth" });
  }, [weekNum]);
  const videos = useMemo(() => weekStretchVideos(week), [week]);
  const focus = weekNum === nowWeek ? closestActivity(week.days.map(day => day.label), new Date()) : null;
  const focusLabel = { today: "Today", next: "Next activity", last: "Latest activity" };
  const selectWeek = n => { setWeekNum(Math.min(total, Math.max(1, n))); setVideoIndex(0); };
  const playStretch = text => {
    const id = getVideo(text, "stretch").videoId;
    const index = videos.findIndex(video => video.videoId === id);
    if (index >= 0) { setVideoIndex(index); setVideoOpen(true); }
  };

  return <div className="hm-santa-plan">
    {strides && <StridesGuide onClose={() => setStrides(false)} />}
    <nav className="hm-weekstrip" aria-label="Training weeks"><div className="hm-weekstrip-inner">
      <div className="hm-weekstrip-legend">{PHASES.map(phase => <span key={phase}><i style={{ background: phaseColors(phase) }} />{phase}</span>)}</div>
      <div className="hm-weekstrip-grid" ref={stripRef} style={{ "--weeks": total }}>
        {SANTA_CRUZ_SCHEDULE.map(w => {
          const selected = w.week === weekNum;
          return <button key={w.week} type="button" className={`hm-weektile${selected ? " is-selected" : ""}${w.week < nowWeek ? " is-done" : ""}`} aria-pressed={selected} aria-label={`Week ${w.week}, ${w.phase}, ${w.totalMiles} miles${w.week === nowWeek ? ", this week" : ""}`} onClick={() => selectWeek(w.week)} style={{ "--phase": w.phaseColor }}>
            <span className="hm-weektile-num">{w.week}</span>
            <span className="hm-weektile-mi">{w.totalMiles} mi</span>
            {w.week === nowWeek && <span className="hm-weektile-now">This week</span>}
          </button>;
        })}
      </div>
    </div></nav>

    <div className="hm-layout">
      <main className="hm-main">
        <header className="hm-weekhead" style={{ "--phase": week.phaseColor }}>
          <button type="button" className="hm-weeknav hm-weeknav-prev" aria-label="Previous week" disabled={weekNum === 1} onClick={() => selectWeek(weekNum - 1)}><ChevronLeft size={18} /></button>
          <div className="hm-weekhead-main">
            <div className="hm-weekhead-eyebrow">{week.phase}{weekNum === nowWeek ? " · This week" : ""}</div>
            <h2>Week {week.week} <span>of {total}</span></h2>
            <div className="hm-weekhead-meta"><span>{week.dateRange}</span><span>{week.totalMiles} mi</span><span>↑ {week.totalElev} ft</span><span>{week.days.length} workouts</span></div>
          </div>
          <button type="button" className="hm-weeknav hm-weeknav-next" aria-label="Next week" disabled={weekNum === total} onClick={() => selectWeek(weekNum + 1)}><ChevronRight size={18} /></button>
        </header>

        <div className="hm-daygrid">
          {week.days.map((day, i) => {
            const type = typeConfig[day.type];
            const focused = focus?.index === i;
            return <article className={`hm-daycard${focused ? " is-focus" : ""}`} key={`${week.week}-${i}`} style={{ "--type": type.color }} aria-current={focused && focus.kind === "today" ? "date" : undefined}>
              {focused && <div className="hm-daycard-flag">{focusLabel[focus.kind]}</div>}
              <div className="hm-daycard-top"><span className="hm-daycard-day">{day.label}</span><span className="hm-daycard-type">{type.label}</span><span className="hm-daycard-mi">{day.miles ? `${day.miles} mi` : "Cross"}</span></div>
              <p className="hm-daycard-workout">{day.workout}</p>
              {day.workout.toLowerCase().includes("strides") && <button type="button" className="hm-chip hm-chip-guide" onClick={() => setStrides(true)}>How to run strides</button>}
              {day.elev.ft > 0 && <p className="hm-daycard-elev">↑ {day.elev.ft} ft · {day.elev.note}</p>}
              <div className="hm-daycard-label">Stretches</div>
              <ul className="hm-chiplist">{day.stretches.map(text => {
                const video = getVideo(text, "stretch");
                const dose = stretchDose(text);
                return <li key={text}>{video.videoId
                  ? <button type="button" className="hm-chip" onClick={() => playStretch(text)}><Play size={11} />{stretchName(text)}{dose && <small>{dose}</small>}</button>
                  : <a className="hm-chip is-search" href={video.url} target="_blank" rel="noreferrer">{stretchName(text)}{dose && <small>{dose}</small>}<ExternalLink size={11} /></a>}</li>;
              })}</ul>
              <p className="hm-daycard-rec"><b>Recovery</b> {day.recovery}</p>
            </article>;
          })}
        </div>

        <div className="hm-info hm-santa-care"><strong>Knee & Shin Care — Daily Habits</strong><div className="hm-knee-grid">{[["Before every run", "5 min dynamic warm-up: leg swings, hip circles, high knees"], ["After every run", "Ice shins/knees 10–15 min if any tenderness"], ["Daily", "Calf raises 3×15 to build shin & knee resilience"], ["Red Flags", "Sharp pain = stop immediately. Dull ache OK, sharp never."]].map(([title, text]) => <div className="hm-knee-card" key={title}><strong>{title}</strong>{text}</div>)}</div></div>
      </main>
      <WeekStretchPlayer week={week.week} videos={videos} index={videoIndex} onIndex={setVideoIndex} open={videoOpen} onToggle={() => setVideoOpen(current => !current)} />
    </div>
  </div>;
}

function phaseColors(phase) {
  return SANTA_CRUZ_SCHEDULE.find(week => week.phase === phase)?.phaseColor;
}
