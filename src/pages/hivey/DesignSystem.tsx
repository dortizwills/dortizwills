import type { ReactNode } from 'react';
import { CaseStudyShell, CaseStudySection, Decision, MediaBlock, MetricGrid, ProjectHero, ProjectNavigation, ScreenshotGallery } from '@/components/case-study/CaseStudyParts';
import { ColorFoundations, ComponentSpecimens, DashboardCompare, EventCreationCompare, TypeScale } from '@/components/case-study/HiveyDesignSystemParts';

export const DESIGN_SYSTEM_PATH = '/product-designs/hivey/design-system';
const IMG = '/lovable-uploads/hivey-design-system';

const Wide = ({ children }: { children: ReactNode }) => <div className="pb-16">{children}</div>;

const DesignSystem = () => (
  <CaseStudyShell>
    <ProjectHero
      eyebrow="Hivey · Founding Product Designer"
      title="Hivey Design System & New Products"
      summary="As Hivey's founding designer, I redesigned the design system from the tokens up, turned it into a coded component library, and used it to rebuild the host app and design the products the business launched next, from a mobile check-in app to new revenue features."
      details={[
        { label: 'Role', value: 'Founding Product Designer · Design Systems · UX/UI Design · Prototyping' },
        { label: 'Scope', value: 'Design system · Host web app · Mobile check-in · Monetization features' },
        { label: 'Outputs', value: 'Figma variables · Token files · React components · Specs' },
      ]}
    />
    <MediaBlock src={`${IMG}/hivey-design-system-cover.webp`} alt="Redesigned Hivey events dashboard, a create event step, a design system card and the mobile check-in app" />
    <div className="mt-12" />
    <MetricGrid metrics={[
      { value: '21', label: 'Coded components', note: 'Buttons, forms, feedback, layout, navigation' },
      { value: '9', label: 'Type styles in one scale', note: 'Responsive across three breakpoints' },
      { value: '1', label: 'Action color', note: 'With one hover rule and one card shadow' },
    ]} />

    <CaseStudySection title="The Problem">
      <p>Hivey is a SaaS platform for market managers who run vendor events like farmers' markets, food-truck parks and artisan bazaars. As features shipped, each screen made its own small choices: the active nav used a different blue from buttons and links, buttons varied in weight and border, cards and inputs used several near-identical grays, and spacing had no shared scale.</p>
      <p>Every new revenue line, from insurance to season passes, lands inside the same manager workflow. Without one system, each new product made the app harder to read and slower to build.</p>
    </CaseStudySection>

    <CaseStudySection title="Event Creation" label="Before & After">
      <p>Creating an event was one long form. Hosts had to finish everything in one sitting. I split it into five focused steps that hosts can jump between, leave with Save & Exit, and come back to.</p>
    </CaseStudySection>
    <Wide><EventCreationCompare /></Wide>

    <CaseStudySection title="What I Did">
      <div className="space-y-10">
        <Decision number="01" title="Audited the live app" body="I catalogued every color, type style, border and spacing value in use and grouped them by the job they did." />
        <Decision number="02" title="Rebuilt the foundations as tokens" body="The palette, type scale and spacing became Figma variable collections with three responsive breakpoints, exported to CSS and JSON so design and code share one source of truth." />
        <Decision number="03" title="Wrote rules, not just styles" body="Each component documents when to use it: no more than three buttons per block, destructive actions always take two steps, and a disabled button always becomes the primary action once the user can proceed." />
        <Decision number="04" title="Shipped it as code" body="A React component library with typed props, a usage note per component and lint rules that flag raw hex colors, raw pixel values and off-system fonts. Each component also carries a plain-language prompt file, so AI design and coding tools generate on-system screens." />
      </div>
    </CaseStudySection>

    <CaseStudySection title="Color" label="Foundations">
      <p>Hivey Blue is the only color for actions, links, focus and selected states. The grayscale carries the interface, and semantic colors appear only when they mean something about money or status.</p>
    </CaseStudySection>
    <Wide><ColorFoundations /></Wide>

    <CaseStudySection title="Type" label="Foundations">
      <p>Inter carries everything in a nine-style scale. Headings step down at tablet and mobile, and every button label shares one size so actions read the same everywhere. Spacing runs on a 4px grid with a 4, 6, 8 and 16px radius ladder.</p>
    </CaseStudySection>
    <Wide><TypeScale /></Wide>

    <CaseStudySection title="Components">
      <p>Every specimen below is live and built from the tokens. Try the two-step delete.</p>
    </CaseStudySection>
    <Wide><ComponentSpecimens /></Wide>

    <CaseStudySection title="Events Dashboard" label="Before & After">
      <p>The original dashboard gave every event date its own full-width card, so a host running a weekly market scrolled past the same layout again and again.</p>
      <p>The redesign groups dates under their series and turns each event into a compact card, with booth progress and fees collected as ratios and small charts, status on the banner, and Change Status, Copy Link and Manage Event on every card.</p>
    </CaseStudySection>
    <Wide><DashboardCompare /></Wide>

    <CaseStudySection title="New Products" label="Built on the system">
      <p>With the system in place, new products could be explored in several directions quickly and still feel native, on the web and on a phone.</p>
      <div className="space-y-10 pt-4">
        <Decision number="Mobile" title="Event Check-in" body="Event-day check-in for the people standing at the market. Separate logins for owners, day-of managers and volunteers, each unlocked for the right window of time, with live progress across arrived, waiting, late and flagged vendors. The same flow is the groundwork for accepting SNAP benefits." />
      </div>
    </CaseStudySection>
    <ScreenshotGallery title="Event check-in" variant="mobile" embedded captions={false} shots={[
      { src: `${IMG}/checkin-signin.png`, alt: 'Check-in sign in screen with owner, day-of manager and volunteer roles and their access windows', caption: 'Role-based sign in' },
      { src: `${IMG}/checkin-overview.png`, alt: 'Check-in overview with arrived, waiting, late and flagged counts and a vendor list', caption: 'Live check-in progress' },
      { src: `${IMG}/checkin-arrival.png`, alt: 'Arrival instructions tab with load-in times and rules', caption: 'Arrival instructions' },
    ]} />
    <CaseStudySection title="Monetization & Growth">
      <div className="space-y-10">
        <Decision number="01" title="Event Series and Season Passes" body="Managers run a recurring market as one series and sell full-time or part-time passes, paid in full or monthly. I explored six ways to report pass payments, from a billing-cycle board that puts past-due vendors first to lighter options that fit the existing table." />
        <Decision number="02" title="Late Fees" body="A series-level policy with an escalation schedule. Managers choose a review queue or automatic fees, and can mark a final step as a final notice." />
        <Decision number="03" title="Vendor Insurance Coverage" body="A requirement model hosts set during event creation, with common or custom coverage, per-category requirements and an option for vendors to buy a compliant policy at checkout." />
        <Decision number="04" title="Self-Service Onboarding and Public Host Pages" body="A setup flow that comes before the dashboard, and a shareable page that lists everything a host runs so vendors can apply from one link." />
      </div>
    </CaseStudySection>
    <ScreenshotGallery title="Monetization and growth screens" embedded captions={false} cropAspect="1600 / 1100" shots={[
      { src: `${IMG}/seasonpass.webp`, alt: 'Season pass payments grouped by billing cycle with past-due vendors first', caption: 'Season passes' },
      { src: `${IMG}/latefees.webp`, alt: 'Set Late Fees modal with review queue or automatic options and an escalation schedule', caption: 'Late fees' },
      { src: `${IMG}/insurance.webp`, alt: 'Insurance requirements setup with common or custom requirements and vendor categories', caption: 'Insurance coverage' },
      { src: `${IMG}/onboarding.webp`, alt: 'Welcome to Hivey onboarding checklist with the payment processing step expanded', caption: 'Onboarding' },
    ]} />
    <p className="pb-4 text-sm text-editorial-muted">Screens use sample or anonymized data. Business names, people and locations are placeholders.</p>

    <CaseStudySection title="Results">
      <p>Design and engineering now work from one source of truth, from Figma variables through to code. New features start from finished components and documented rules, so exploration time goes into the product problem.</p>
      <p>Status, money and progress read the same way on every screen, which matters most to managers on event day, and the same tokens are ready for a future vendor-facing app.</p>
    </CaseStudySection>
    <CaseStudySection title="Takeaway">
      <p>Writing the rules mattered more than drawing the components. Once the system said when to use something, not just how it looks, it stopped being a style guide and became a tool for making product decisions faster.</p>
    </CaseStudySection>
    <CaseStudySection title="What This Means for Your Team">
      <p>I build design systems that ship as code and hold up as a product grows, then use them to take new products from exploration to launch.</p>
    </CaseStudySection>
    <ProjectNavigation current={DESIGN_SYSTEM_PATH} />
  </CaseStudyShell>
);

export default DesignSystem;
