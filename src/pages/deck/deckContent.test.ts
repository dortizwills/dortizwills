import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { caseStudyContent, pageContent } from './deckContent';
import { deckProjects } from './deckModel';

describe('deck case-study registry', () => {
  it('has in-window content for every deck project and nothing else', () => {
    expect(Object.keys(caseStudyContent).sort()).toEqual(deckProjects.map(project => project.path).sort());
  });
  it('only uses paths that still have a standalone route', () => {
    const routes = readFileSync('src/AppContent.tsx', 'utf8');
    for (const path of [...Object.keys(caseStudyContent), pageContent.about.path, pageContent.contact.path]) {
      expect(routes).toContain(`path="${path}"`);
    }
  });
});
