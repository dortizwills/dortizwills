import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import marathonBanner from '@/assets/santa-cruz-race-banner.png.asset.json';
import { TrainingPlanStory } from './HalfMarathonGraphics';
import RacePhotoGallery from './RacePhotoGallery';
import TrainingAppFrame from './TrainingAppFrame';
import { CaseStudyShell, CaseStudySection, Decision, MediaBlock, MetricGrid, ProjectHero, ProjectNavigation } from '@/components/case-study/CaseStudyParts';

const HalfMarathonCaseStudy = () => (
  <CaseStudyShell>
    <ProjectHero
      eyebrow="Personal Project · AI Training Plan"
      title="Zero to Half Marathon with an AI Training Plan"
      summary="With no running experience, I used AI tools to design, build, and follow an 18-week training plan for the Santa Cruz Half Marathon. I finished the race under a 12-minute mile, then used the same system to build my next plan for a faster personal record."
      details={[
        { label: 'Role', value: 'Designer, builder & athlete' },
        { label: 'Tools', value: 'Claude, ChatGPT, Lovable, React' },
        { label: 'Timeline', value: '18 weeks of training' },
      ]}
    />
    <MediaBlock src={marathonBanner.url} alt="Santa Cruz Half Marathon summary showing an 11:09 per-mile pace, 200.1 training miles, and the 17-week training plan" />
    <div className="mt-16">
      <MetricGrid title="Metrics" metrics={[
        { value: '0.5\u00a0miles → 13.3\u00a0miles', label: 'Ran without stops in a single session' },
        { value: '0 → 3', label: 'Training plan adopters' },
        { value: '16:00 → 11:09', label: 'Pace per mile' },
      ]} />
    </div>
    <CaseStudySection title="The Problem">
      <p>Most beginner plans are generic PDFs. They don't adapt to a real course, a busy schedule, or the aches that show up when you've never run before, and they make it hard to see what to do today.</p>
    </CaseStudySection>
    <CaseStudySection title="What I Did">
      <div className="space-y-12">
        <div className="space-y-6">
          <Decision number="01" title="Turned the plan into a product" body="Before logging a single mile, I treated the race like a product launch with a fixed ship date. I identified what the project needed to succeed, set OKRs for myself, and built a product roadmap to reach them. The first release was a v1 training plan built from my basic knowledge of how a plan works: a baseline to learn from, not the finished product." />
          <TrainingAppFrame src="/ai-projects/half-marathon-v1" title="Version 1 of the half marathon training plan" caption="v1: the first plan, built from my own understanding of training." />
        </div>
        <div className="space-y-4">
          <Decision number="02" title="Used AI as a coach, not a template" body="The first stage of the roadmap was defining requirements. Rather than accept a generic plan, I gave AI a clear set of requirements so the plan we built together was accurate to my race date and could be upgraded throughout the process:" />
          <ul className="list-disc space-y-2 pl-5">
            <li><strong>Anchored to race day.</strong> Every week counts back from the Santa Cruz Half Marathon, structured into base building, building, peak, and taper phases.</li>
            <li><strong>True to the course.</strong> Elevation targets scale toward the route's ~420 ft of rolling coastal climbing.</li>
            <li><strong>Injury prevention built in.</strong> Knee and shin care, strength sessions, and stretches are scheduled alongside runs, which kept me healthy enough to reach the start line.</li>
            <li><strong>Built to be upgraded.</strong> Workouts, guidance, and features can change mid-plan without restarting it.</li>
          </ul>
        </div>
        <Decision number="03" title="Refined the roadmap as a live product" body="I ran the plan the way a team runs a live product, deliberately building the plan as we flew. Each training week worked like a release cycle: I tested the plan on myself and early adopters, gathered feedback, and shipped improvements such as check-offs and video guidance for every exercise, stretch, and recovery routine, all without disrupting the schedule. I chose tools by fit along the way: Claude for building the plan, and ChatGPT for supporting research." />
      </div>
    </CaseStudySection>
    <CaseStudySection title="The Final Product">
      <p>The finished app brings the roadmap together: week-by-week workouts, check-offs, course context, and a video panel for each exercise, so I always knew what to do today and how to do it.</p>
      <TrainingAppFrame src="/ai-projects/half-marathon-pr" title="The final interactive training app" fullScreenLink={false} />
      <Link to="/ai-projects/half-marathon-pr" className="inline-flex items-center gap-2 font-medium text-editorial-fg hover:text-editorial-accent">
        View the interactive training app <ArrowUpRight size={18} />
      </Link>
    </CaseStudySection>
    <CaseStudySection title="Results">
      <p>I went from zero running experience to completing the Santa Cruz Half Marathon under a 12-minute mile, following the plan's advice the whole way.</p>
      <RacePhotoGallery />
      <TrainingPlanStory />
    </CaseStudySection>
    <CaseStudySection title="What's Next">
      <p>This project changed how I think about product work. Treating a personal goal as a product, with OKRs, a roadmap, clear requirements, and releases shipped while it was in use, showed me that a goal that felt out of reach was achievable when it was broken into deliberate, testable steps.</p>
      <p>With the race done, the bigger goal is to improve on it and scale it. I've already archived the completed plan and started a new 17-week plan targeting a sub-10:00 mile, with both plans side by side so progress is easy to compare. Next, I want to bring more users onto the plans and invite more activities into the system, so others can train for the events they want to take part in.</p>
      <p>One audience stands out: friends who want to go from no running at all to a 5K, a 10K, or another style of race. They haven't adopted a plan and don't yet have a goal on the horizon, which makes them a new vertical of users where a guided, adaptable plan can make the biggest difference.</p>
    </CaseStudySection>
    <ProjectNavigation current="/ai-projects/half-marathon-case-study" />
  </CaseStudyShell>
);

export default HalfMarathonCaseStudy;
