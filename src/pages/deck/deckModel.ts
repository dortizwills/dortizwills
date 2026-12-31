import { aiProjects, productProjects, visualProjects, type WorkProject } from '@/data/workProjects';

export type DeckCategory = 'product' | 'visual' | 'personal';
export type DeckFilter = DeckCategory | 'all';
export interface DeckProject extends WorkProject { category: DeckCategory }

/** What the expanded window shows. Kept apart from selectedPath so About/Contact never touch the project list. */
export type DeckView = 'deck' | 'project' | 'about' | 'contact';
export type DeckPage = 'about' | 'contact';

/** Product concepts that the deck files under personal projects (the Personal filter). */
const personalConcepts = ['/product-designs/camping-app', '/product-designs/gourmet-recipes'];

/** Danny's chosen order for the product and personal cards, 01 to 10. Visual design follows. */
const deckOrder = [
  '/product-designs/hivey/design-system',
  '/product-designs/hivey/enterprise-partnership',
  '/product-designs/hivey/self-service-onboarding',
  '/ai-projects/half-marathon-case-study',
  '/product-designs/quick-services',
  '/mobile-apps',
  '/product-designs/grammy-museum',
  '/product-designs/camping-app',
  '/product-designs/gourmet-recipes',
  '/product-designs/adhere-plus',
];

const productAndPersonal: DeckProject[] = [
  ...productProjects.map(project => ({ ...project, category: personalConcepts.includes(project.path) ? 'personal' as const : 'product' as const })),
  ...aiProjects.map(project => ({ ...project, category: 'personal' as const })),
];
const orderOf = (path: string) => { const i = deckOrder.indexOf(path); return i < 0 ? deckOrder.length : i; };

/** Deck order: the product and personal cards in deckOrder (any project not listed keeps its data order after them), then visual design. */
export const deckProjects: DeckProject[] = [
  ...productAndPersonal.map((project, index) => ({ project, index }))
    .sort((a, b) => orderOf(a.project.path) - orderOf(b.project.path) || a.index - b.index)
    .map(({ project }) => project),
  ...visualProjects.map(project => ({ ...project, category: 'visual' as const })),
];

export function filterDeck(projects: DeckProject[], filter: DeckFilter): DeckProject[] {
  return filter === 'all' ? projects : projects.filter(project => project.category === filter);
}

/**
 * Previous (-1) or next (1) project path in the canonical filtered sequence, wrapping at both ends.
 * An unknown current path starts from the first project; an empty list gives undefined.
 */
export function stepDeck<T extends { path: string }>(projects: T[], currentPath: string, delta: 1 | -1): string | undefined {
  if (projects.length === 0) return undefined;
  const index = projects.findIndex(project => project.path === currentPath);
  if (index < 0) return projects[0].path;
  return projects[(index + delta + projects.length) % projects.length].path;
}

/** Old standalone URLs that redirect to a current case study. */
const linkAliases: Record<string, string> = {
  '/product-designs/hivey/vendor-insurance': '/product-designs/hivey/enterprise-partnership',
  '/product-designs/hivey/enterprise-checkout': '/product-designs/hivey/enterprise-partnership',
  '/product-designs/mobile-apps': '/mobile-apps',
};

/** Listing pages map back to the deck with the matching filter. */
const listingFilters: Record<string, DeckFilter> = {
  '/': 'all', '/work': 'all', '/product-designs': 'product', '/graphic-designs': 'visual',
};

export type DeckLinkIntent =
  | { kind: 'project'; path: string }
  | { kind: 'page'; page: DeckPage }
  | { kind: 'deck'; filter: DeckFilter }
  | { kind: 'leave' };

/** Decide how an internal link clicked inside the expanded window is handled without leaving /deck. */
export function resolveDeckLink(pathname: string, projectPaths: string[]): DeckLinkIntent {
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const path = linkAliases[trimmed] ?? trimmed;
  if (projectPaths.includes(path)) return { kind: 'project', path };
  if (path === '/about' || path === '/contact') return { kind: 'page', page: path === '/about' ? 'about' : 'contact' };
  const filter = listingFilters[path];
  return filter ? { kind: 'deck', filter } : { kind: 'leave' };
}

/** What a deck URL opens: the deck itself, a project's case study, or the About/Contact page, each in the deck window. */
export type DeckRoute = { view: 'deck' } | { view: 'project'; path: string } | { view: DeckPage };

/**
 * The deck state a URL stands for, so a link to a case study (shared on LinkedIn, say) opens the deck with it in the window.
 * Undefined for URLs the deck does not own, which keep their standalone pages.
 */
export function deckRouteFor(pathname: string, projectPaths: string[]): DeckRoute | undefined {
  const trimmed = pathname.replace(/\/+$/, '');
  if (trimmed === '') return { view: 'deck' };
  const intent = resolveDeckLink(trimmed, projectPaths);
  if (intent.kind === 'project') return { view: 'project', path: intent.path };
  if (intent.kind === 'page') return { view: intent.page };
  return undefined;
}

/** The shareable URL for what the deck shows: / for the deck, the case-study path, or /about and /contact. */
export function deckUrlFor(route: DeckRoute): string {
  if (route.view === 'deck') return '/';
  if (route.view === 'project') return route.path;
  return `/${route.view}`;
}
