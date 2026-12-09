import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, PanelLeftClose, PanelLeftOpen, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { deckProjects, filterDeck, rotateDeck, type DeckFilter } from './deckModel';
import './deck.css';

const filters: { id: DeckFilter; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'product', label: 'Product Design' },
  { id: 'visual', label: 'Visual / Graphic' }, { id: 'personal', label: 'Personal / AI' },
];

export default function DeckHome() {
  const [filter, setFilter] = useState<DeckFilter>('all');
  const [selectedPath, setSelectedPath] = useState(deckProjects[0]?.path ?? '');
  const [expanded, setExpanded] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const visibleProjects = useMemo(() => filterDeck(deckProjects, filter), [filter]);
  const orderedProjects = useMemo(() => rotateDeck(visibleProjects, selectedPath), [visibleProjects, selectedPath]);
  const active = orderedProjects[0];

  const close = () => { setExpanded(false); setCollapsed(false); };
  const open = (path: string) => { setSelectedPath(path); setExpanded(true); setCollapsed(true); };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setExpanded(false); setCollapsed(false); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <main className="portfolio-deck">
      <header className="deck-brand"><Link to="/">D. Ortiz-Wills</Link><span>Design · Strategy · Experiments</span></header>
      <div className={`deck-layout ${collapsed ? 'is-collapsed' : ''}`}>
        <aside className="deck-sidebar">
          <div className="deck-filters" role="group" aria-label="Filter projects">
            {filters.map(item => <Button key={item.id} variant="ghost" className="deck-filter" aria-pressed={filter === item.id} onClick={() => {
              setFilter(item.id); setSelectedPath(filterDeck(deckProjects, item.id)[0]?.path ?? ''); close();
            }}>{item.label}</Button>)}
          </div>
          <nav className="deck-nav" aria-label="Portfolio projects">
            <Button variant="ghost" className="deck-collapse" aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} title={collapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={() => setCollapsed(value => !value)}>
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}<span className="deck-collapse-label">Collapse navigation</span>
            </Button>
            <div className="deck-project-list">
              {visibleProjects.map((project, index) => <Button key={project.path} variant="ghost" className={`deck-nav-item deck-${project.category}`} aria-label={project.title} aria-current={active?.path === project.path ? 'true' : undefined} title={collapsed ? `${project.title} — ${project.meta}` : undefined}
                onMouseEnter={() => { if (!expanded) setSelectedPath(project.path); }}
                onFocus={() => { if (!expanded) setSelectedPath(project.path); }} onClick={() => open(project.path)}>
                <span className="deck-badge" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="deck-nav-label"><strong>{project.title}</strong><small>{project.meta}</small></span>
              </Button>)}
            </div>
            <div className="deck-nav-footer">
              <Button asChild variant="ghost"><Link to="/about" title="About me"><User /><span className="deck-link-label">About me</span></Link></Button>
              <Button asChild variant="ghost"><Link to="/contact" title="Contact me"><Mail /><span className="deck-link-label">Contact me</span></Link></Button>
            </div>
          </nav>
        </aside>
        <section className={`deck-stage ${expanded ? 'is-expanded' : ''}`} aria-label="Project preview" data-active-path={active?.path} data-expanded={expanded}>
          {orderedProjects.map((project, index) => <article key={project.path} className={`deck-card deck-${project.category} ${index === 0 ? 'is-front' : ''} ${index > 4 ? 'is-hidden' : ''}`} style={{ '--deck-index': index } as CSSProperties} aria-hidden={index !== 0} data-project-path={project.path}>
            <div className="deck-card-header">
              <span className="deck-window-dots">{expanded && index === 0 ? <Button variant="ghost" className="deck-exit" aria-label="Return to project deck" title="Return to project deck" onClick={close} /> : <i />}<i /><i /></span>
              <span>{project.meta}</span>
            </div>
            <div className="deck-card-body">
              <div className="deck-art"><img src={project.image} alt={project.title} loading={index < 5 ? 'eager' : 'lazy'} /></div>
              <div className="deck-card-caption">
                {index === 0 ? <h1>{project.title}</h1> : <h2>{project.title}</h2>}
                {expanded && index === 0 && <><p>{project.description}</p><Link className="deck-case-link" to={project.path}>Open case study <ArrowUpRight size={14} /></Link></>}
              </div>
            </div>
            {!expanded && index === 0 && <Button variant="ghost" className="deck-open-preview" aria-label={`Expand ${project.title}`} onClick={() => open(project.path)} />}
          </article>)}
        </section>
      </div>
    </main>
  );
}