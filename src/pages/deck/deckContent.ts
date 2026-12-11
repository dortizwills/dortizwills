import type { ComponentType } from 'react';
import About from '@/pages/About';
import Contact from '@/pages/Contact';
import QuickServices from '@/pages/QuickServices';
import CampingApp from '@/pages/CampingApp';
import GourmetRecipes from '@/pages/GourmetRecipes';
import MobileApps from '@/pages/MobileApps';
import AdherePlus from '@/pages/AdherePlus';
import GrammyMuseum from '@/pages/GrammyMuseum';
import EnterprisePartnership from '@/pages/hivey/EnterprisePartnership';
import SelfServiceOnboarding from '@/pages/hivey/SelfServiceOnboarding';
import HiveyDesignSystem from '@/pages/hivey/DesignSystem';
import HalfMarathonCaseStudy from '@/pages/ai-projects/HalfMarathonCaseStudy';
import DataDrivenEbooks from '@/pages/graphic-designs/DataDrivenEbooks';
import EmailMarketing from '@/pages/graphic-designs/EmailMarketing';
import EventDesigns from '@/pages/graphic-designs/EventDesigns';
import ProductIllustrations from '@/pages/graphic-designs/ProductIllustrations';
import SocialMedia from '@/pages/graphic-designs/SocialMedia';
import CaseStudies from '@/pages/graphic-designs/CaseStudies';
import type { DeckPage } from './deckModel';

/**
 * Case-study content shown inside the expanded deck window, keyed by the shared Work data path.
 * These are the same page components the standalone routes render (without the site navigation and footer),
 * so content is never duplicated and standalone URLs keep working.
 */
export const caseStudyContent: Record<string, ComponentType> = {
  '/product-designs/hivey/design-system': HiveyDesignSystem,
  '/product-designs/hivey/enterprise-partnership': EnterprisePartnership,
  '/product-designs/hivey/self-service-onboarding': SelfServiceOnboarding,
  '/product-designs/quick-services': QuickServices,
  '/product-designs/grammy-museum': GrammyMuseum,
  '/mobile-apps': MobileApps,
  '/product-designs/camping-app': CampingApp,
  '/product-designs/gourmet-recipes': GourmetRecipes,
  '/product-designs/adhere-plus': AdherePlus,
  '/graphic-designs/data-driven-ebooks': DataDrivenEbooks,
  '/graphic-designs/email-marketing': EmailMarketing,
  '/graphic-designs/product-illustrations': ProductIllustrations,
  '/graphic-designs/social-media': SocialMedia,
  '/graphic-designs/case-studies': CaseStudies,
  '/graphic-designs/event-designs': EventDesigns,
  '/ai-projects/half-marathon-case-study': HalfMarathonCaseStudy,
};

/** About and Contact open in the window; their cards also join the end of the deck when their links are hovered. */
export interface PageEntry {
  title: string;
  path: string;
  Component: ComponentType;
  /** Card face: a line under the header, a short description and, for About, the portrait the About page uses. */
  meta: string;
  description: string;
  image?: string;
}

export const pageContent: Record<DeckPage, PageEntry> = {
  about: {
    title: 'About me', path: '/about', Component: About, meta: 'About · Designer, collaborator',
    description: 'Who I am, how I work with teams, and what colleagues say about working together.',
    image: '/lovable-uploads/86e81dce-2aa1-4abc-84f0-62b609afe349.png',
  },
  contact: {
    title: 'Contact me', path: '/contact', Component: Contact, meta: 'Contact · Say hello',
    description: 'Get in touch about a role, a project or an idea you want to try.',
  },
};
