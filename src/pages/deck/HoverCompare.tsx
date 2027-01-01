import type { HoverStyle } from './cardHover';

interface Option { id: HoverStyle | null; label: string; name: string }
const groups: { title: string; options: Option[] }[] = [
  { title: 'Your picks', options: [{ id: null, label: 'Now', name: 'Live site' }, { id: 'slip', label: '7', name: 'Slip past, as before' }] },
  { title: '7, less push', options: [{ id: 'less1', label: 'A1', name: 'About half the push' }, { id: 'less2', label: 'A2', name: 'A nudge' }, { id: 'less3', label: 'A3', name: 'Barely moves' }] },
  { title: '7, more push', options: [{ id: 'more1', label: 'B1', name: 'A good way over' }, { id: 'more2', label: 'B2', name: 'Most of the way' }, { id: 'more3', label: 'B3', name: 'All the way aside' }] },
  { title: '7, top stays', options: [{ id: 'stay1', label: 'C1', name: 'Edge lifts' }, { id: 'stay2', label: 'C2', name: 'Twists on the spot' }, { id: 'stay3', label: 'C3', name: 'Gives, then returns' }] },
  { title: 'New ideas', options: [
    { id: 'roll', label: 'D1', name: 'Roll the wheel' }, { id: 'fan', label: 'D2', name: 'Open the fan' }, { id: 'dock', label: 'D3', name: 'Dock' }, { id: 'carry', label: 'D4', name: 'Follow the pointer' }, { id: 'leap', label: 'D5', name: 'Leap' },
  ] },
  { title: '', options: [
    { id: 'flip', label: 'D6', name: 'Flip over' }, { id: 'swap', label: 'D7', name: 'Swap places' }, { id: 'calendar', label: 'D8', name: 'Calendar page' }, { id: 'drop', label: 'D9', name: 'Drop away' }, { id: 'dive', label: 'D10', name: 'Zoom in' },
  ] },
];
const all = groups.flatMap(group => group.options);

/** For comparing hover styles while one is being chosen: add ?compare, or ?compare=D2 to start on one. Remove once it is. */
const asked = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('compare');
export const comparing = asked !== null;
export const startingStyle: HoverStyle | null = comparing ? (all.find(option => option.label.toLowerCase() === asked.toLowerCase()) ?? { id: 'less1' as const }).id : null;

export function HoverCompare({ value, onChange }: { value: HoverStyle | null; onChange: (style: HoverStyle | null) => void }) {
  const chosen = all.find(option => option.id === value);
  return (
    <div className="deck-compare" role="group" aria-label="Card hover style">
      <p>{chosen?.label}: {chosen?.name}</p>
      {groups.map(({ title, options }) => <div key={options[0].label}>
        <span>{title}</span>
        {options.map(({ id, label, name }) => <button key={label} type="button" aria-pressed={id === value} aria-label={`${label}: ${name}`} title={name} onClick={() => onChange(id)}>{label}</button>)}
      </div>)}
    </div>
  );
}
