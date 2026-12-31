/** Prototype only: three places for the About and Contact links, three ways to open and leave the pages, and a panel to switch between them. */
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Mail, SlidersHorizontal, User, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { pageContent } from './deckContent';
import type { DeckPage } from './deckModel';

const LINKS = [
  { id: 'nav', key: '–', name: 'In the project nav (now)' },
  { id: 'top', key: 'A', name: 'Top bar' },
  { id: 'dock', key: 'B', name: 'Own panel' },
  { id: 'me', key: 'C', name: 'Portrait menu' },
] as const;
const MOVES = [
  { id: 'drawer', key: '1', name: 'Slide over' },
  { id: 'back', key: '2', name: 'Back to project' },
  { id: 'flip', key: '3', name: 'Turn over' },
] as const;
export type LinksOption = (typeof LINKS)[number]['id'];
export type MoveOption = (typeof MOVES)[number]['id'];

function useOption<T extends string>(name: string, options: readonly { id: T }[], fallback: T) {
  const [value, setValue] = useState<T>(() => {
    let saved: string | null = new URLSearchParams(window.location.search).get(name);
    try { saved = saved ?? sessionStorage.getItem(`option-${name}`); } catch { /* lasts for the visit */ }
    return options.find(option => option.id === saved)?.id ?? fallback;
  });
  useEffect(() => { try { sessionStorage.setItem(`option-${name}`, value); } catch { /* lasts for the visit */ } }, [name, value]);
  return [value, setValue] as const;
}
export const useAboutOptions = () => {
  const [links, setLinks] = useOption<LinksOption>('links', LINKS, 'top');
  const [move, setMove] = useOption<MoveOption>('open', MOVES, 'drawer');
  return { links, setLinks, move, setMove };
};

export function OptionsPanel({ links, setLinks, move, setMove }: ReturnType<typeof useAboutOptions>) {
  const [shown, setShown] = useState(() => window.innerWidth > 760);
  if (!shown) return <Button variant="ghost" className="deck-options-open" onClick={() => setShown(true)}><SlidersHorizontal />Options</Button>;
  return <section className="deck-options" aria-label="Compare options">
    <Button variant="ghost" className="deck-options-hide" aria-label="Hide options" onClick={() => setShown(false)}><X /></Button>
    <h2>Where the links live</h2>
    {LINKS.map(option => <Button key={option.id} variant="ghost" aria-pressed={links === option.id} onClick={() => setLinks(option.id)}><b>{option.key}</b>{option.name}</Button>)}
    <h2>How the pages open and close</h2>
    {MOVES.map(option => <Button key={option.id} variant="ghost" aria-pressed={move === option.id} onClick={() => setMove(option.id)}><b>{option.key}</b>{option.name}</Button>)}
  </section>;
}

interface LinkProps { current?: DeckPage; onOpen: (event: MouseEvent, page: DeckPage) => void }
const pages: DeckPage[] = ['about', 'contact'];

/** A and B: a pair of links, in the top bar or in a panel of their own. */
export function PageLinks({ current, onOpen, className }: LinkProps & { className: string }) {
  return <nav className={className} aria-label="About and contact">
    {pages.map(page => <Button key={page} asChild variant="ghost"><Link to={`/${page}`} data-nav-view={page} title={pageContent[page].title} aria-current={current === page ? 'page' : undefined} onClick={event => onOpen(event, page)}>
      <i className="deck-badge deck-page" aria-hidden="true">{page === 'about' ? <User /> : <Mail />}</i><span className="deck-link-label">{pageContent[page].title}</span>
    </Link></Button>)}
  </nav>;
}

/** C: a portrait that opens a small card with both links. */
export function PortraitMenu({ current, onOpen }: LinkProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => { if (event.target instanceof Node && !ref.current?.contains(event.target)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopImmediatePropagation(); setOpen(false); ref.current?.querySelector('button')?.focus(); } };
    window.addEventListener('pointerdown', away);
    window.addEventListener('keydown', escape, true);
    return () => { window.removeEventListener('pointerdown', away); window.removeEventListener('keydown', escape, true); };
  }, [open]);
  return <div className="deck-me" ref={ref}>
    <Button variant="ghost" className="deck-me-button" aria-expanded={open} data-nav-view="about" data-current={!!current} onClick={() => setOpen(value => !value)}><img src={pageContent.about.image} alt="" />Meet Daniel<ChevronDown /></Button>
    {open && <div className="deck-me-card">
      <img src={pageContent.about.image} alt="" />
      <PageLinks className="deck-me-links" current={current} onOpen={(event, page) => { onOpen(event, page); setOpen(false); }} />
    </div>}
  </div>;
}
