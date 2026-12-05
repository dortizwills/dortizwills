import insuranceBanner from '@/assets/hivey-insurance-banner.png.asset.json';
import s01 from '@/assets/hivey-01-event-day-overview.png.asset.json';
import s02 from '@/assets/hivey-02-arrival-instructions.png.asset.json';
import s03 from '@/assets/hivey-03-booth-map.png.asset.json';
import s04 from '@/assets/hivey-04-role-based-event-access.png.asset.json';
import s05 from '@/assets/hivey-05-event-creation-layout-templates.png.asset.json';
import s06 from '@/assets/hivey-06-event-creation-categories-fees.png.asset.json';
import s07 from '@/assets/hivey-07-event-creation-compliance-docs.png.asset.json';
import combinedBusinessImpact from '@/assets/combined-business-impact.png.asset.json';
import InsuranceGrowthChart from '@/components/case-study/InsuranceGrowthChart';
import { CaseStudyShell, CaseStudySection, Decision, FinancialImpact, MediaBlock, MetricGrid, ProjectHero, ProjectNavigation, QuoteBlock, ScreenshotGallery } from '@/components/case-study/CaseStudyParts';

export const ENTERPRISE_PARTNERSHIP_PATH = '/product-designs/hivey/enterprise-partnership';

const EnterprisePartnership = () => (
  <CaseStudyShell>
    <ProjectHero
      eyebrow="Hivey · Product Strategy & Product Design"
      title="Enterprise Partnership: Checkout & Embedded Insurance"
      summary="An enterprise customer arrived with a long list of requests. I used them to rebuild Hivey's checkout as a reusable system and to build vendor insurance into event registration. Insurance adoption tripled from 20% to 60%, and the partnership added $12K in annual recurring revenue, a 22% increase."
      details={[
        { label: 'Role', value: 'Product Strategy · UX/UI Design · Interaction Design · Systems Thinking · Prototyping' },
        { label: 'Collaborators', value: 'Product · Engineering · Business Development · Insurance partner' },
      ]}
    />
    <MediaBlock src={insuranceBanner.url} alt="Hivey vendor liability insurance screen on a laptop beside a Hivey mug" />
    <MetricGrid metrics={[
      { value: '3×', label: 'Vendor insurance adoption', note: '20% to 60% within three weeks of launch' },
      { value: '+$12K', label: 'New annual recurring revenue', note: '22.3% over the $53.9K baseline' },
      { value: '$20K', label: 'Enterprise investment' },
      { value: '10%', label: 'Insurance revenue share secured', note: 'Versus 8% if the 40-day deadline was missed' },
    ]} />

    <CaseStudySection title="The Problem">
      <p>The enterprise customer arrived with a wishlist that had to be delivered within 60 days: series-level insurance requirements, flexible subscription passes, more granular inquiry controls, and additional payment capabilities. Hivey's payment architecture was already inconsistent, and building each request separately would have made it worse.</p>
      <p>Insurance was the sharpest edge. Vendors were expected to provide proof of insurance, and if they didn't, hosts carried the responsibility when an accident occurred. Organizers chased certificates through email and spreadsheets, manually checking whether each vendor had uploaded one, and only about 10% of vendors complied.</p>
      <p>Hivey's insurance partnership came with its own deadline: the first successfully billed policy had to happen within 40 days. Missing it would cut Hivey's revenue share from 10% to 8%.</p>
      <p>The question became: what can we build that solves this customer's problem and improves the platform for everyone?</p>
    </CaseStudySection>

    <CaseStudySection title="What I Did">
      <div className="space-y-10">
        <Decision number="01" title="Separated the requests into three groups" body="Partner-specific needs that closed the deal, conflicting priorities that had to be reordered so no other commitments slipped, and platform-level patterns worth reusing across Hivey." />
        <Decision number="02" title="Balanced speed with architecture" body="Every design had to answer three questions so we could secure the contract. Does it solve the partner's immediate request? Can Engineering ship it on the agreed timeline, or should we reduce scope? How does the pattern support future customers?" />
        <Decision number="03" title="Rebuilt checkout around reusable payment patterns" body="I established one consistent transaction experience across the app: restructured season passes, standardized booth fees and commission payments, and configurable fee processes built on Stripe Embedded Elements." />
        <Decision number="04" title="Standardized business data" body="I helped define a consistent business and address structure that works for independent makers, pop-up businesses, and cottage-food vendors. Licensing for pop-up vendors varies, so the system had to handle both business and personal addresses." />
      </div>
    </CaseStudySection>

    <ScreenshotGallery
      title="New event creation"
      intro="Decisions 03 and 04 in the product: hosts set up layouts, vendor categories and fees, and required documents in one consistent event-creation flow."
      shots={[
        { src: s05.url, alt: 'Create New Event step for choosing a layout and templates', caption: 'Layout and templates' },
        { src: s06.url, alt: 'Create New Event step for setting vendor categories and fees', caption: 'Vendor categories and fees' },
        { src: s07.url, alt: 'Create New Event step for required compliance documents', caption: 'Compliance documents' },
      ]}
    />

    <CaseStudySection title="Built-In Insurance">
      <div className="space-y-10">
        <Decision number="05" title="Removed the insurance landing page" body="Data showed the biggest drop-off happened before vendors ever saw a quote, because a skip button came first. Vendors chose to provide insurance later but never uploaded it before their event, so our first event reached only 20% adoption, barely better than before." />
        <Decision number="06" title="Tightened the compliance guardrails" body="Vendors can no longer skip. They either buy coverage through a quote or upload their existing proof of insurance. Once every vendor saw a quote, they began using the integrated coverage or actually uploading their own." />
      </div>
    </CaseStudySection>

    <ScreenshotGallery
      title="Vendor insurance integration"
      intro="Decisions 05 and 06 in the product: vendors see a quote alongside the upload option, and hosts choose which vendor categories must carry insurance and what coverage counts."
      shots={[
        { src: '/lovable-uploads/hivey/vendor-insurance-options.png', alt: 'Vendor Liability Insurance screen offering to upload an existing certificate or purchase a policy with a quote', caption: 'Vendor view: upload a certificate or buy a compliant policy' },
        { src: '/lovable-uploads/hivey/host-insurance-requirements.png', alt: 'Host settings for requiring certificate of insurance collection by vendor category and configuring coverage requirements', caption: 'Host view: require insurance by vendor category' },
      ]}
    />

    <ScreenshotGallery
      title="Day-of event management"
      intro="On event day, hosts manage booths from the Hivey mobile app: check-in progress, arrival instructions, a color-coded booth map, and role-based access for staff and volunteers."
      variant="mobile"
      shots={[
        { src: s01.url, alt: 'Hivey mobile event-day overview showing vendor check-in progress', caption: 'Event-day overview with check-in progress' },
        { src: s02.url, alt: 'Hivey mobile arrival instructions screen for vendors', caption: 'Arrival instructions' },
        { src: s03.url, alt: 'Hivey mobile booth map with color-coded booth markers', caption: 'Booth map with color-coded markers' },
        { src: s04.url, alt: 'Hivey mobile sign-in screen with role-based access request', caption: 'Role-based sign in and access request' },
      ]}
    />

    <CaseStudySection title="Results">
      <p>We secured the partnership: a $20K enterprise investment and $12K in new annual recurring revenue, a 22.3% increase over the $53.9K baseline.</p>
      <p>Insurance adoption rose from 20% to 60% within three weeks of launch. The flow launched with 5 active hosts and about 500 vendors, earning about $5 per completed insurance transaction, and it met the 40-day deadline that kept Hivey's 10% revenue share.</p>
      <QuoteBlock quote="“Honest to God, this is a game changer for me.”" />
    </CaseStudySection>

    <FinancialImpact label="Modeled and projected" paragraphs={[
      'Annual recurring revenue: modeled at $65.9K, assuming the $12K is fully incremental to the $53.9K baseline.',
      'Insurance revenue: Hivey has over 4,000 vendors. If 60% bought coverage for a weekly event, that is 2,400 policies, or about $12,000 in weekly insurance revenue at $5 per transaction.',
      'Revenue share: the 10% share instead of 8% is worth an additional $20,000 per year for every $1M of annual insurance volume.',
      'Capacity: 1,040 additional annual events, based on 20 more events per week, and 1,250 additional vendors on a base of 4,000 or more.',
    ]}>
      <InsuranceGrowthChart />
      <MediaBlock src={new URL(combinedBusinessImpact.url, 'https://dortiz-wills.lovable.app').href} alt="Bar chart comparing baseline and projected annual recurring revenue, events, vendors, and total partnership value" />
      <p>These are projections of capacity, not measured growth.</p>
    </FinancialImpact>

    <CaseStudySection title="Takeaway">
      <p>Enterprise design is systems design. A customer's requirements often expose a weakness in the product, and fixing the system serves that customer and every customer after.</p>
      <p>The insurance work showed the same thing at a smaller scale: removing a decision beat adding information. Vendors only did what was mandatory, so making compliance part of the flow turned a pain point into a product opportunity.</p>
    </CaseStudySection>
    <CaseStudySection title="What This Means for Your Team">
      <p>I turn one customer's demands into platform improvements, find the drop-off behind a business-critical requirement, and ship against hard external deadlines.</p>
    </CaseStudySection>
    <ProjectNavigation current={ENTERPRISE_PARTNERSHIP_PATH} />
  </CaseStudyShell>
);

export default EnterprisePartnership;
