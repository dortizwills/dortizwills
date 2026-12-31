/** Prototype only: ten ways to open and leave About and Contact, and a panel to switch between them. */
import { useEffect, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { Mail, SlidersHorizontal, User, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { pageContent } from './deckContent';
import type { DeckPage } from './deckModel';

/** `ms` is how long the page takes to open or close; aboutOptions.css reads it as --layer-ms. */
export const MOVES = [
  { id: 'grow', ms: 750, name: 'Grow from the button', leave: 'Click the same button again' },
  { id: 'stack', ms: 750, name: 'Step back', leave: 'Click the project peeking out on top' },
  { id: 'strip', ms: 750, name: 'Side strip', leave: 'Click the project strip on the left' },
  { id: 'tabs', ms: 260, name: 'Tabs', leave: 'Click the project tab, or the x' },
  { id: 'crumbs', ms: 420, name: 'Trail', leave: 'Click any step in the title bar' },
  { id: 'fade', ms: 480, name: 'Soft fade', leave: 'Click the project name in the title bar' },
  { id: 'popup', ms: 480, name: 'Pop-up', leave: 'Close, or click outside' },
  { id: 'shuffle', ms: 1100, name: 'Shuffle', leave: 'Click Put back, or outside' },
  { id: 'curtain', ms: 1200, name: 'Curtain', leave: 'Click Exit' },
  { id: 'roll', ms: 750, name: 'Roll down', leave: 'Click Roll up at the bottom' },
] as const;
export type MoveOption = (typeof MOVES)[number]['id'];
export const moveMs = (move: MoveOption) => MOVES.find(option => option.id === move)?.ms ?? 700;

export function useMoveOption() {
  const [move, setMove] = useState<MoveOption>(() => {
    let saved: string | null = new URLSearchParams(window.location.search).get('open');
    try { saved = saved ?? sessionStorage.getItem('option-open'); } catch { /* lasts for the visit */ }
    return MOVES.find((option, index) => option.id === saved || String(index + 1) === saved)?.id ?? 'grow';
  });
  useEffect(() => { try { sessionStorage.setItem('option-open', move); } catch { /* lasts for the visit */ } }, [move]);
  return [move, setMove] as const;
}

export function OptionsPanel({ move, onMove }: { move: MoveOption; onMove: (move: MoveOption) => void }) {
  const [shown, setShown] = useState(() => window.innerWidth > 760);
  const number = MOVES.findIndex(option => option.id === move) + 1;
  if (!shown) return <Button variant="ghost" className="deck-options-open" onClick={() => setShown(true)}><SlidersHorizontal />Option {number}</Button>;
  return <section className="deck-options" aria-label="Compare options">
    <Button variant="ghost" className="deck-options-hide" aria-label="Hide options" onClick={() => setShown(false)}><X /></Button>
    <h2>Pick one, then open About or Contact</h2>
    {MOVES.map((option, index) => <Button key={option.id} variant="ghost" data-move={option.id} aria-pressed={move === option.id} onClick={() => { onMove(option.id); if (window.innerWidth <= 760) setShown(false); }}><b>{index + 1}</b>{option.name}</Button>)}
    <p>To go back: {MOVES[number - 1].leave.toLowerCase()}.</p>
  </section>;
}

const pages: DeckPage[] = ['about', 'contact'];
/** The live About and Contact panel. With `closes`, the open page's button turns into its close button. */
export function PageLinks({ current, closes, onOpen, onClose }: { current?: DeckPage; closes: boolean; onOpen: (event: MouseEvent, page: DeckPage) => void; onClose: () => void }) {
  return <nav className="deck-links-dock" aria-label="About and contact">
    {pages.map(page => {
      const close = closes && current === page;
      const label = close ? `Close ${pageContent[page].title}` : pageContent[page].title;
      return <Button key={page} asChild variant="ghost"><Link to={`/${page}`} data-nav-view={page} data-closes={close} title={label} aria-label={label} aria-current={current === page ? 'page' : undefined}
        onClick={event => { if (close) { event.preventDefault(); onClose(); } else onOpen(event, page); }}>
        <i className="deck-badge deck-page" aria-hidden="true">{close ? <X /> : page === 'about' ? <User /> : <Mail />}</i><span className="deck-link-label">{close ? 'Close' : pageContent[page].title}</span>
      </Link></Button>;
    })}
  </nav>;
}
