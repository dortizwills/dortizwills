import { aiProjects, productProjects, visualProjects, type WorkProject } from '@/data/workProjects';

export type DeckCategory = 'product' | 'visual' | 'personal';
export type DeckFilter = DeckCategory | 'all';
export interface DeckProject extends WorkProject { category: DeckCategory }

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