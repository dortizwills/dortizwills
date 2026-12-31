import type { HoverStyle } from './cardHover';

/** For comparing hover styles while one is being chosen: add ?compare to the address. Remove once it is. */
export const comparing = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('compare');

const options: { id: HoverStyle | null; label: string; name: string }[] = [
  { id: null, label: 'Now', name: 'Live site' }, { id: 'slide', label: 'A', name: 'Slide aside' }, { id: 'lean', label: 'B', name: 'Lean away' },
  { id: 'step', label: 'C', name: 'Step back' }, { id: 'shuffle', label: 'D', name: 'Shuffle' },
];

export function HoverCompare({ value, onChange }: { value: HoverStyle | null; onChange: (style: HoverStyle | null) => void }) {
  return (
    <div className="deck-compare" role="group" aria-label="Card hover style">
      <span>{options.find(option => option.id === value)?.name}</span>
      {options.map(option => <button key={option.label} type="button" aria-pressed={option.id === value} aria-label={option.name} title={option.name} onClick={() => onChange(option.id)}>{option.label}</button>)}
    </div>
  );
}
