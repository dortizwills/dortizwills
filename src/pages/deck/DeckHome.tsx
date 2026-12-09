import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Home, Mail, PanelLeftClose, PanelLeftOpen, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { deckProjects, filterDeck, resolveDeckLink, rotateDeck, stepDeck, type DeckFilter, type DeckPage, type DeckView } from './deckModel';
import { caseStudyContent, pageContent } from './deckContent';
import './deck.css';

const filters: { id: DeckFilter; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'product', label: 'Product Design' },
  { id: 'visual', label: 'Visual / Graphic' }, { id: 'personal', label: 'Personal / AI' },
];
const projectPaths = deckProjects.map(project => project.path);

/** Plain left click without modifiers, so new-tab and download gestures keep their usual behavior. */
const isPlainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export default function DeckHome() {
  const [filter, setFilter] = useState<DeckFilter>('all');
  const [selectedPath, setSelectedPath] = useState(deckProjects[0]?.path ?? '');
  const [view, setView] = useState<DeckView>('deck');
  const [collapsed, setCollapsed] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const previousView = useRef<DeckView>('deck');
  const focusWindowNext = useRef(false);
  const expanded = view !== 'deck';
  const visibleProjects = useMemo(() => filterDeck(deckProjects, filter), [filter]);
  const orderedProjects = useMemo(() => rotateDeck(visibleProjects, selectedPath), [visibleProjects, selectedPath]);
  const active = orderedProjects[0];
  const page = view === 'about' || view === 'contact' ? pageContent[view] : undefined;
  const ProjectContent = view === 'project' && active ? caseStudyContent[active.path] : undefined;
  const contentKey = page ? view : active?.path;
  const windowTitle = page ? page.title : active?.title ?? '';
  const titleFor = (path: string | undefined) => deckProjects.find(project => project.path === path)?.title ?? '';
  const prevPath = active ? stepDeck(visibleProjects, active.path, -1) : undefined;
  const nextPath = active ? stepDeck(visibleProjects, active.path, 1) : undefined;

  const close = () => { setView('deck'); setCollapsed(false); };
  const open = (path: string) => { setSelectedPath(path); setView('project'); setCollapsed(true); };
  const openPage = (next: DeckPage) => { setView(next); setCollapsed(true); };
  const chooseFilter = (next: DeckFilter) => { setFilter(next); setSelectedPath(filterDeck(deckProjects, next)[0]?.path ?? ''); close(); };
  const step = (delta: 1 | -1) => {
    const path = delta === 1 ? nextPath : prevPath;
    if (path) { setSelectedPath(path); setView('project'); }
  };
  const onPageLink = (event: MouseEvent, next: DeckPage) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    openPage(next);
  };

  /** Keep internal links inside the window: deck projects, About and Contact open in place; listings return to the deck. */
  const onContentClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || !isPlainClick(event) || !(event.target instanceof Element)) return;
    const anchor = event.target.closest('a');
    if (!anchor || (anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return;
    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    const intent = resolveDeckLink(url.pathname, projectPaths);
    if (intent.kind === 'leave') return;
    event.preventDefault();
    focusWindowNext.current = true;
    if (intent.kind === 'project') {
      if (!visibleProjects.some(project => project.path === intent.path)) setFilter('all');
      setSelectedPath(intent.path); setView('project');
    } else if (intent.kind === 'page') {
      setView(intent.page);
    } else {
      chooseFilter(intent.filter);
    }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setView('deck'); setCollapsed(false); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Focus: into the window when it opens, back to the control that matches on close.
  useEffect(() => {
    const was = previousView.current;
    previousView.current = view;
    if (was === 'deck' && view !== 'deck') windowRef.current?.focus({ preventScroll: true });
    if (was !== 'deck' && view === 'deck') {
      const controls = Array.from(navRef.current?.querySelectorAll<HTMLElement>('[data-nav-path],[data-nav-view]') ?? []);
      const target = controls.find(control => (was === 'about' || was === 'contact') ? control.dataset.navView === was : control.dataset.navPath === selectedPath);
      target?.focus({ preventScroll: true });
    }
  }, [view, selectedPath]);

  // A new key remounts the scroll region, so every content switch starts at the top.
  useEffect(() => {
    if (!focusWindowNext.current) return;
    focusWindowNext.current = false;
    windowRef.current?.focus({ preventScroll: true });
  }, [contentKey, view]);

  return (
    <main className="portfolio-deck">
      <header className="deck-brand"><Link to="/">D. Ortiz-Wills</Link><span>Design · Strategy · Experiments</span></header>
      <div className={`deck-layout ${collapsed ? 'is-collapsed' : ''}`}>
        <aside className="deck-sidebar">
          <div className="deck-filters" role="group" aria-label="Filter projects">
            {filters.map(item => <Button key={item.id} variant="ghost" className="deck-filter" aria-pressed={filter === item.id} onClick={() => chooseFilter(item.id)}>{item.label}</Button>)}
          </div>
          <nav className="deck-nav" aria-label="Portfolio projects" ref={navRef}>
            <Button variant="ghost" className="deck-collapse" aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} title={collapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={() => setCollapsed(value => !value)}>
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}<span className="deck-collapse-label">Collapse navigation</span>
            </Button>
            <div className="deck-project-list">
              {visibleProjects.map((project, index) => <Button key={project.path} variant="ghost" className={`deck-nav-item deck-${project.category}`} data-nav-path={project.path} aria-label={project.title} aria-current={active?.path === project.path ? 'true' : undefined} title={collapsed ? `${project.title} — ${project.meta}` : undefined}
                onMouseEnter={() => { if (!expanded) setSelectedPath(project.path); }}
                onFocus={() => { if (!expanded) setSelectedPath(project.path); }} onClick={() => open(project.path)}>
                <span className="deck-badge" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="deck-nav-label"><strong>{project.title}</strong><small>{project.meta}</small></span>
              </Button>)}
            </div>
            <div className="deck-nav-footer">
              <Button asChild variant="ghost"><Link to="/about" title="About me" data-nav-view="about" aria-current={view === 'about' ? 'page' : undefined} onClick={event => onPageLink(event, 'about')}><User /><span className="deck-link-label">About me</span></Link></Button>
              <Button asChild variant="ghost"><Link to="/contact" title="Contact me" data-nav-view="contact" aria-current={view === 'contact' ? 'page' : undefined} onClick={event => onPageLink(event, 'contact')}><Mail /><span className="deck-link-label">Contact me</span></Link></Button>
            </div>
          </nav>
        </aside>
        <section className={`deck-stage ${expanded ? 'is-expanded' : ''}`} aria-label={expanded ? windowTitle : 'Project preview'} data-active-path={active?.path} data-expanded={expanded} data-view={view}>
          {orderedProjects.map((project, index) => {
            const isWindow = expanded && index === 0;
            return <article key={project.path} className={`deck-card deck-${project.category} ${index === 0 ? 'is-front' : ''} ${index > 4 ? 'is-hidden' : ''} ${isWindow && page ? 'is-page' : ''}`} style={{ '--deck-index': index } as CSSProperties} aria-hidden={index !== 0} data-project-path={project.path}>
              <div className="deck-card-header">
                <span className="deck-window-dots">{isWindow ? <Button variant="ghost" className="deck-exit" aria-label="Return to project deck" title="Return to project deck" onClick={close} /> : <i />}<i /><i /></span>
                <span className="deck-window-title">{isWindow && page ? page.title : project.meta}</span>
                {isWindow && <span className="deck-window-actions">
                  <Button asChild variant="ghost" className="deck-window-action is-icon"><Link to={page ? page.path : project.path} aria-label={`Open ${windowTitle} as a full page`} title="Open as full page"><ArrowUpRight /></Link></Button>
                  <Button variant="ghost" className="deck-window-action" aria-pressed={view === 'contact'} onClick={() => openPage('contact')}><Mail /><span>Contact me</span></Button>
                </span>}
              </div>
              {isWindow ? (
                <div key={contentKey} ref={windowRef} className="deck-window-scroll deck-embedded" tabIndex={-1} role="region" aria-label={windowTitle} onClickCapture={onContentClick}>
                  {page ? <page.Component /> : ProjectContent ? <ProjectContent /> : <div className="deck-window-fallback">
                    <img src={project.image} alt={project.title} decoding="async" />
                    <h1>{project.title}</h1><p>{project.description}</p>
                    <Link className="deck-case-link" to={project.path}>Open case study <ArrowUpRight size={14} /></Link>
                  </div>}
                </div>
              ) : (
                <div className="deck-card-body">
                  <div className="deck-art"><img src={project.image} alt={project.title} loading={index < 5 ? 'eager' : 'lazy'} decoding="async" /></div>
                  <div className="deck-card-caption">{index === 0 ? <h1>{project.title}</h1> : <h2>{project.title}</h2>}</div>
                </div>
              )}
              {!expanded && index === 0 && <Button variant="ghost" className="deck-open-preview" aria-label={`Expand ${project.title}`} onClick={() => open(project.path)} />}
            </article>;
          })}
          {expanded && <nav className="deck-pager" aria-label="Project pager">
            <div className="deck-pager-side is-prev">
              <Button variant="ghost" className="deck-pager-step" aria-label={`Previous project: ${titleFor(prevPath)}`} title={titleFor(prevPath)} onClick={() => step(-1)}><ArrowLeft className="deck-pager-arrow" /><span className="deck-pager-label" aria-hidden="true">Previous</span></Button>
            </div>
            <Button variant="ghost" className="deck-pager-home" aria-label="Home: return to project deck" title="Return to project deck" onClick={close}><Home /></Button>
            <div className="deck-pager-side is-next">
              <Button variant="ghost" className="deck-pager-step" aria-label={`Next project: ${titleFor(nextPath)}`} title={titleFor(nextPath)} onClick={() => step(1)}><span className="deck-pager-label" aria-hidden="true">Next</span><ArrowRight className="deck-pager-arrow" /></Button>
            </div>
          </nav>}
        </section>
      </div>
    </main>
  );
}
