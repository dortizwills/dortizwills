import { RotateCcw } from 'lucide-react';
import type { NavEntrance, PageMove } from './deckMotion';

const navOptions: { id: NavEntrance; name: string; note: string }[] = [
  { id: 'unroll', name: 'A. Unroll', note: 'Slides in as the slim number bar, then widens' },
  { id: 'unfold', name: 'B. Unfold', note: 'Opens downward, projects dealt in one by one' },
  { id: 'swing', name: 'C. Swing', note: 'Swings upright from the left, the last blade of the fan' },
];
const pageOptions: { id: PageMove; name: string; note: string }[] = [
  { id: 'turn', name: '1. Turn and zoom', note: 'Rotates on the y-axis: card on one side, page on the other' },
  { id: 'card', name: '2. Back into the card', note: 'The page shrinks into its card as the fan reopens' },
  { id: 'fan', name: '3. Fan reveal', note: 'The page opens and folds away like a fan' },
  { id: 'iris', name: '4. Spotlight', note: 'A circle grows out of the card and closes back on it' },
  { id: 'depth', name: '5. Step back', note: 'The page fades back, the wheel comes forward' },
  { id: 'sheet', name: '6. Lower the page', note: 'The page slides down off the wheel' },
];

interface Props {
  entrance: NavEntrance; move: PageMove; busy: boolean;
  onEntrance: (entrance: NavEntrance) => void;
  onMove: (move: PageMove) => void;
  onReplay: () => void;
}

/** Review tool, shown only at /?compare: switches between the motion options and plays each one. Goes away once Danny picks. */
export function MotionCompare({ entrance, move, busy, onEntrance, onMove, onReplay }: Props) {
  return (
    <aside className="motion-compare" aria-label="Compare motion options">
      <button type="button" disabled={busy} onClick={onReplay}><strong><RotateCcw aria-hidden="true" /> Replay loading</strong></button>
      <p>Left nav loading in</p>
      {navOptions.map(({ id, name, note }) => <button key={id} type="button" disabled={busy} aria-pressed={entrance === id} onClick={() => onEntrance(id)}><strong>{name}</strong><small>{note}</small></button>)}
      <p>Inner page and back</p>
      {pageOptions.map(({ id, name, note }) => <button key={id} type="button" disabled={busy} aria-pressed={move === id} onClick={() => onMove(id)}><strong>{name}</strong><small>{note}</small></button>)}
    </aside>
  );
}
