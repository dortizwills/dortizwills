import { FC, useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Index from './pages/Index';
import About from './pages/About';
import Contact from './pages/Contact';
import Resume from './pages/Resume';
import ProductDesigns from './pages/ProductDesigns';
import MarketingDesigns from './pages/GraphicDesigns';
import NotFound from './pages/NotFound';
import QuickServices from './pages/QuickServices';
import CampingApp from './pages/CampingApp';
import GourmetRecipes from './pages/GourmetRecipes';
import MobileApps from './pages/MobileApps';
import TopNavigation from './components/TopNavigation';
import SiteFooter from './components/SiteFooter';
import Work from './pages/Work';
import DeckHome from './pages/deck/DeckHome';
import { deckProjects, deckRouteFor } from './pages/deck/deckModel';

const deckProjectPaths = deckProjects.map(project => project.path);

// Marketing Designs inner pages
import DataDrivenEbooks from './pages/graphic-designs/DataDrivenEbooks';
import EmailMarketing from './pages/graphic-designs/EmailMarketing';
import EventDesigns from './pages/graphic-designs/EventDesigns';
import ProductIllustrations from './pages/graphic-designs/ProductIllustrations';
import SocialMedia from './pages/graphic-designs/SocialMedia';
import CaseStudies from './pages/graphic-designs/CaseStudies';

// UX/UI Designs inner pages
import AdherePlus from './pages/AdherePlus';
import GrammyMuseum from './pages/GrammyMuseum';
import EnterprisePartnership from './pages/hivey/EnterprisePartnership';
import SelfServiceOnboarding from './pages/hivey/SelfServiceOnboarding';
import HiveyDesignSystem from './pages/hivey/DesignSystem';
import RoomScanner from './pages/lab/RoomScanner';
import HalfMarathonCaseStudy from './pages/ai-projects/HalfMarathonCaseStudy';
import HalfMarathonPRPlan from './pages/ai-projects/HalfMarathonPRPlan';
import HalfMarathonV1Plan from './pages/ai-projects/HalfMarathonV1Plan';

const AppContent: FC = () => {
  const location = useLocation();

  // Scroll to top when location changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

  const trainingPlanPages: Record<string, 'santa-cruz' | 'current' | 'list'> = {
    '/ai-projects/half-marathon-pr': 'santa-cruz',
    '/ai-projects/half-marathon': 'santa-cruz',
    '/ai-projects/spring-training': 'current',
    '/ai-projects/training-plans': 'list',
  };
  // The deck is the homepage. It renders outside the standard site shell; /deck is kept as an alias.
  // Deck projects, About and Contact open inside the deck window at their own URLs, so shared links land in the deck.
  const path = location.pathname.replace(/\/$/, '');
  if (path === '/deck') return <Navigate to="/" replace />;
  if (deckRouteFor(path, deckProjectPaths)) return <DeckHome />;
  const trainingPlan = trainingPlanPages[path];
  // The first version of the Santa Cruz plan, kept as-is for the case study preview.
  if (path === '/ai-projects/half-marathon-v1') return <HalfMarathonV1Plan />;
  if (trainingPlan) {
    return <HalfMarathonPRPlan plan={trainingPlan} />;
  }

  return (
    <>
      <TopNavigation />
      <div className="pt-6">
        <Routes>
          {/* The previous homepage, kept reachable but unlinked. */}
          <Route path="/classic" element={<Index />} />
          <Route path="/work" element={<Work />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/resume" element={<Resume />} />
          <Route path="/product-designs" element={<ProductDesigns />} />
          <Route path="/product-designs/quick-services" element={<QuickServices />} />
          <Route path="/product-designs/camping-app" element={<CampingApp />} />
          <Route path="/product-designs/gourmet-recipes" element={<GourmetRecipes />} />
          <Route path="/product-designs/adhere-plus" element={<AdherePlus />} />
          <Route path="/mobile-apps" element={<MobileApps />} />
          <Route path="/product-designs/mobile-apps" element={<MobileApps />} />
          <Route path="/product-designs/grammy-museum" element={<GrammyMuseum />} />
          <Route path="/product-designs/hivey/enterprise-partnership" element={<EnterprisePartnership />} />
          <Route path="/product-designs/hivey/vendor-insurance" element={<Navigate to="/product-designs/hivey/enterprise-partnership" replace />} />
          <Route path="/product-designs/hivey/enterprise-checkout" element={<Navigate to="/product-designs/hivey/enterprise-partnership" replace />} />
          <Route path="/product-designs/hivey/self-service-onboarding" element={<SelfServiceOnboarding />} />
          <Route path="/product-designs/hivey/design-system" element={<HiveyDesignSystem />} />
          <Route path="/ai-projects/half-marathon-case-study" element={<HalfMarathonCaseStudy />} />
          <Route path="/graphic-designs" element={<MarketingDesigns />} />
          <Route path="/graphic-designs/data-driven-ebooks" element={<DataDrivenEbooks />} />
          <Route path="/graphic-designs/email-marketing" element={<EmailMarketing />} />
          <Route path="/graphic-designs/product-illustrations" element={<ProductIllustrations />} />
          <Route path="/graphic-designs/social-media" element={<SocialMedia />} />
          <Route path="/graphic-designs/case-studies" element={<CaseStudies />} />
          <Route path="/graphic-designs/event-designs" element={<EventDesigns />} />
          <Route path="/lab/room-scanner" element={<RoomScanner />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <SiteFooter />
    </>
  );
};

export default AppContent;
