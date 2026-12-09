import { aiProjects, productProjects, visualProjects, type WorkProject } from '@/data/workProjects';

export type DeckCategory = 'product' | 'visual' | 'personal';
export type DeckFilter = DeckCategory | 'all';
export interface DeckProject extends WorkProject { category: DeckCategory }

/** What the expanded window shows. Kept apart from selectedPath so About/Contact never touch the project list. */
export type DeckView = 'deck' | 'project' | 'about' | 'contact';
export type DeckPage = 'about' | 'contact';

export const deckProjects: DeckProject[] = [
  ...productProjects.map(project => ({ ...project, category: 'product' as const })),
  ...visualProjects.map(project => ({ ...project, category: 'visual' as const })),
  ...aiProjects.map(project => ({ ...project, category: 'personal' as const })),
];

export function filterDeck(projects: DeckProject[], filter: DeckFilter): DeckProject[] {
  return filter === 'all' ? projects : projects.filter(project => project.category === filter);
}

/** Rotate the canonical filtered list, never sort or mutate portfolio data. */
export function rotateDeck<T extends { path: string }>(projects: T[], selectedPath: string): T[] {
  const index = projects.findIndex(project => project.path === selectedPath);
  return index < 1 ? [...projects] : [...projects.slice(index), ...projects.slice(0, index)];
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

/**
 * One step from `from` toward `to` along the canonical list (down the list when `to` is later, up when earlier),
 * so a large hover jump plays as consecutive single rotations. Unknown paths jump straight to `to`.
 */
export function walkDeck<T extends { path: string }>(projects: T[], from: string, to: string): string {
  const start = projects.findIndex(project => project.path === from);
  const end = projects.findIndex(project => project.path === to);
  if (start < 0 || end < 0 || start === end) return to;
  return projects[start + (end > start ? 1 : -1)].path;
}

/** Off-stage slot to the left of the front card, used for cards entering or leaving across the wrap. */
export const DECK_LEFT_SLOT = -3;

export interface CardMotion {
  /** Positions to render now. `instant` positions skip the transition. */
  start: Record<string, { index: number; instant: boolean }>;
  /** Paths to move with a transition to their real index on the next frame (they start in the left slot). */
  enter: string[];
  /** Paths that slide out to the left and jump, unseen, to their real index once the transition ends. */
  leave: string[];
}

/**
 * Plan how cards move between two cyclic orders of the same projects. A card that wraps from the back of the
 * stack to the front enters from the left instead of travelling across the whole deck; a card that wraps from
 * the front to the back leaves to the left. Every other card moves directly. A changed project set snaps.
 */
export function planCardMotion(previous: string[], next: string[]): CardMotion {
  const start: CardMotion['start'] = {};
  const enter: string[] = [];
  const leave: string[] = [];
  const sameSet = previous.length === next.length && next.every(path => previous.includes(path));
  next.forEach((path, index) => {
    const before = previous.indexOf(path);
    if (!sameSet || before < 0) { start[path] = { index, instant: true }; return; }
    const half = next.length / 2;
    if (next.length > 2 && before - index > half) { start[path] = { index: DECK_LEFT_SLOT, instant: true }; enter.push(path); return; }
    if (next.length > 2 && index - before > half) { start[path] = { index: DECK_LEFT_SLOT, instant: false }; leave.push(path); return; }
    start[path] = { index, instant: false };
  });
  return { start, enter, leave };
}
