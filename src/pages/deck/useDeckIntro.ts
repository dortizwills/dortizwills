import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { navEntranceMs, type NavEntrance } from './deckMotion';

/** wait: a closed stack while the first images load. fan: the cards open. nav: the left nav and the bar arrive. */
export type IntroPhase = 'wait' | 'fan' | 'nav' | 'done';
const FAN_MS = 1500;
/** The nav starts once the fan is this far open, so one movement hands over to the next. */
const NAV_AT = 0.72;
/** The fan opens after this long even if an image is still on its way. */
const LONGEST_WAIT_MS = 2500;
const LONGEST_FRAME_MS = 34;

/** index.html draws the small loading fan before any script arrives; this fades it away. */
const hideLoader = () => document.documentElement.setAttribute('data-booted', 'true');

interface Options {
  stageRef: RefObject<HTMLElement>;
  entrance: NavEntrance;
  /** False when a page is open from the start, or the visitor asked for less motion. */
  plays: boolean;
  /** How far the fan is open, 0 to 1. */
  onFan: (open: number) => void;
}

/** The homepage's loading sequence: closed stack, fan, then the nav. */
export function useDeckIntro({ stageRef, entrance, plays, onFan }: Options) {
  const [phase, setPhase] = useState<IntroPhase>(plays ? 'wait' : 'done');
  const [run, setRun] = useState(0);
  const latest = useRef({ entrance, onFan });
  latest.current = { entrance, onFan };
  const skip = useRef(!plays);

  useEffect(() => {
    if (skip.current) { hideLoader(); return; }
    let frame = 0;
    let timer = 0;
    let stopped = false;
    latest.current.onFan(0);
    const open = () => {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timer);
      hideLoader();
      setPhase('fan');
      let elapsed = 0;
      let last = 0;
      let navStarted = false;
      const tick = (now: number) => {
        elapsed += last ? Math.min(LONGEST_FRAME_MS, now - last) : 0;
        last = now;
        const at = Math.min(1, elapsed / FAN_MS);
        latest.current.onFan(at);
        if (!navStarted && at >= NAV_AT) {
          navStarted = true;
          setPhase('nav');
          timer = window.setTimeout(() => setPhase('done'), navEntranceMs[latest.current.entrance]);
        }
        if (at < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const images = Array.from(stageRef.current?.querySelectorAll<HTMLImageElement>('.deck-card img[loading=eager]') ?? []);
    timer = window.setTimeout(open, LONGEST_WAIT_MS);
    Promise.all([document.fonts?.ready, ...images.map(image => image.decode().catch(() => undefined))]).then(open);
    return () => { stopped = true; cancelAnimationFrame(frame); window.clearTimeout(timer); };
  }, [run, stageRef]);

  /** Opening a page during the sequence ends it at once, with everything in place. */
  const finish = useCallback(() => {
    if (skip.current) return;
    skip.current = true;
    setPhase('done');
    setRun(value => value + 1);
    latest.current.onFan(1);
  }, []);
  const replay = useCallback(() => {
    skip.current = false;
    setPhase('wait');
    setRun(value => value + 1);
  }, []);
  return { phase, finish, replay };
}
