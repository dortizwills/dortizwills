// Markup for the Hivey design system case study, ported from the approved standalone page.
// Images live in public/lovable-uploads/hivey-design-system.
export const designSystemMarkup = `<header class="wrap hero">
  <div class="kicker">Hivey · Founding Product Designer</div>
  <h1>One system for a growing marketplace platform</h1>
  <p class="lede">I redesigned Hivey's design system from the tokens up, turned it into a coded component library, and used it to design and implement new products in the platform.</p>
  <div class="meta">
    <div><b>Role</b><span>Founding Product Designer</span></div>
    <div><b>Scope</b><span>Design system, host web app, new web and mobile products</span></div>
    <div><b>Platform</b><span>Responsive web and mobile, B2B SaaS</span></div>
    <div><b>Outputs</b><span>Figma variables, token files, React components, specs</span></div>
  </div>
  <div class="cmp">
    <div class="pane">
      <h3><span class="pill b">Before</span>One long form</h3>
      <p class="sub">Every setting for an event lived on a single page. Hosts had to finish in one sitting, with no way to save and come back.</p>
      <div class="steps-bar facts"><span>1 page</span><span>4 sections</span><span>No save and return</span></div>
      <div class="frame" id="longf">
        <div class="scroller" tabindex="0" aria-label="Original Create New Event form, scrollable"><img src="/lovable-uploads/hivey-design-system/before-create-longform.webp" alt="Original Create New Event page: event information, booth and vendor planning, layout and additional settings stacked in one long form"></div>
        <div class="rail"><i></i></div>
        <div class="fade"><span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>Scroll the whole form</span></div>
      </div>
    </div>
    <div class="pane">
      <h3><span class="pill a">After</span>Five steps, save and return</h3>
      <p class="sub">The same setup split into five focused steps. Hosts can jump to any section, Save &amp; Exit, and pick up where they left off.</p>
      <div class="steps-bar" id="stepbar" role="group" aria-label="Choose a step">
        <button aria-pressed="true" data-s="details"><span class="n">1</span>Details</button>
        <button aria-pressed="false" data-s="compliance"><span class="n">2</span>Docs</button>
        <button aria-pressed="false" data-s="categories"><span class="n">3</span>Fees</button>
        <button aria-pressed="false" data-s="layout"><span class="n">4</span>Layout</button>
        <button aria-pressed="false" data-s="settings"><span class="n">5</span>Settings</button>
      </div>
      <div class="frame"><img id="stepimg" src="/lovable-uploads/hivey-design-system/new-step-details.webp" alt="Redesigned Create New Event, step 1 of 5: Event Details"></div>
    </div>
  </div>
</header>
<section><div class="wrap">
  <div class="kicker">Context</div>
  <h2>Hivey runs the busywork of a market</h2>
  <p style="margin-top:20px">Hivey is a SaaS platform for market managers who run vendor events like farmers' markets, food-truck parks and artisan bazaars. It handles applications, booth assignment, fee and commission collection, compliance documents and recurring event series. The business earns through small percentages on fees and purchases, insurance policies and annual memberships.</p>
  <p>That model matters for design. Every new revenue line, from insurance to season passes, lands inside the same manager workflow, so the interface has to absorb new products without losing clarity.</p>
</div></section>


<section><div class="wrap">
  <div class="kicker">The problem</div>
  <h2>The product had drifted screen by screen</h2>
  <p style="margin-top:20px">As features shipped, each screen made its own small choices. An audit of the live app found the same issues everywhere, and they were slowing down every new feature because there was no agreed answer to basic questions.</p>
  <div class="issues">
    <div class="issue"><h3>Inconsistent action color</h3><p>The active nav state used a different blue from buttons and links.</p></div>
    <div class="issue"><h3>No button system</h3><p>Primary, secondary and destructive buttons varied in weight, border and hover.</p></div>
    <div class="issue"><h3>Mixed borders</h3><p>Cards, dividers and inputs used several near-identical grays.</p></div>
    <div class="issue"><h3>Loose type</h3><p>Sizes and weights varied for the same role across screens.</p></div>
    <div class="issue"><h3>Uneven spacing</h3><p>Gaps between fields, cards and sections had no shared scale.</p></div>
    <div class="issue"><h3>Missing hover states</h3><p>Some controls had no hover feedback and others each used their own.</p></div>
  </div>
</div></section>


<section><div class="wrap">
  <div class="kicker">Approach</div>
  <h2>Audit, tokenize, write the rules, then ship it as code</h2>
  <div class="steps">
    <div><h3>Audit</h3><p>Catalogued every color, type style, border and spacing value in use and grouped them by job.</p></div>
    <div><h3>Tokenize</h3><p>Rebuilt the palette and responsive scales as Figma variable collections, exported to CSS and JSON.</p></div>
    <div><h3>Write the rules</h3><p>Documented when to use each component, not just how it looks, so decisions stopped being reopened.</p></div>
    <div><h3>Ship as code</h3><p>Built a React component library and lint rules so new screens start on-system by default.</p></div>
  </div>
</div></section>


<section><div class="wrap">
  <div class="kicker">Foundations · Color</div>
  <div class="sec-head">
    <h2>One action color. Everything else earns its place.</h2>
    <p>Hivey Blue is the only color for actions, links, focus and selected states. The grayscale carries the interface, and semantic colors appear only when they mean something about money or status.</p>
  </div>
  <div class="pal">
    <div class="panel">
      <h3>Action</h3><p>Buttons, links, focus rings, active nav and tabs.</p>
      <div class="hero-sw"><span>Blue 700 · Primary</span><b>#0338E5</b></div>
      <div class="ramp">
        <div class="chip" style="background:#EDF2FF;color:#0338E5">100</div>
        <div class="chip" style="background:#DBEAFE;color:#0338E5">200</div>
        <div class="chip" style="background:#0338E5;color:#fff">700</div>
        <div class="chip" style="background:#0223B9;color:#fff">800 hover</div>
      </div>
    </div>
    <div class="panel">
      <h3>Neutrals</h3><p>Text, borders and surfaces. Each gray has one job.</p>
      <div class="sw-row">
        <div class="sw"><i style="background:#111827"></i><div><b>Text primary</b><code>#111827</code></div></div>
        <div class="sw"><i style="background:#6B7280"></i><div><b>Text secondary</b><code>#6B7280</code></div></div>
        <div class="sw"><i style="background:#A6AAB3"></i><div><b>Disabled only</b><code>#A6AAB3</code></div></div>
        <div class="sw"><i style="background:#D1D5DB"></i><div><b>Field border</b><code>#D1D5DB</code></div></div>
        <div class="sw"><i style="background:#E5E7EB"></i><div><b>Divider</b><code>#E5E7EB</code></div></div>
        <div class="sw"><i style="background:#F6FAFF"></i><div><b>All hovers</b><code>#F6FAFF</code></div></div>
        <div class="sw"><i style="background:#F9FAFB"></i><div><b>Page</b><code>#F9FAFB</code></div></div>
        <div class="sw"><i style="background:#FFFFFF"></i><div><b>Surface</b><code>#FFFFFF</code></div></div>
      </div>
    </div>
  </div>
  <div class="panel" style="margin-top:16px">
    <h3>Semantic and pass tags</h3><p>A solid for the state that needs attention, a tint for its background.</p>
    <div class="sem">
      <div class="pair2"><div class="s" style="background:#16A34A">Positive</div><div class="t" style="background:#DCFCE7;color:#0B6C2E">Paid, approved, active</div><p>#16A34A</p></div>
      <div class="pair2"><div class="s" style="background:#F41C31">Negative</div><div class="t" style="background:#FEE2E2;color:#B3131F">Unpaid, error, delete</div><p>#F41C31</p></div>
      <div class="pair2"><div class="s" style="background:#E34425">Brand orange</div><div class="t" style="background:#FEF0F0;color:#C73B1F">Confirm delete, overdue</div><p>#E34425</p></div>
      <div class="pair2"><div class="s" style="background:#6B20A8">Series pass</div><div class="t" style="background:#F9EDFF;color:#6B20A8">Pass tags and cards</div><p>#6B20A8</p></div>
    </div>
  </div>
</div></section>

<section><div class="wrap">
  <div class="kicker">Foundations · Type, space and surface</div>
  <div class="sec-head">
    <h2>Nine type styles, one family, three breakpoints</h2>
    <p>Inter carries everything. Headings step down at tablet and mobile, and every button label shares one size so actions read the same everywhere.</p>
  </div>
  <div class="found">
  <div class="typ">
    <div class="tr"><div class="nm">H1<small>Page titles</small></div><div class="sp" style="font-size:28px;font-weight:700">Events Dashboard</div><div class="rs">28 / 26 / 22 · Bold</div></div>
    <div class="tr"><div class="nm">H2<small>Card and section</small></div><div class="sp" style="font-size:22px;font-weight:700">Vendor Payments</div><div class="rs">22 / 20 / 18 · Bold</div></div>
    <div class="tr"><div class="nm">H3<small>Drawers and modals</small></div><div class="sp" style="font-size:18px;font-weight:600">Set Late Fees</div><div class="rs">18 / 17 / 16 · Semibold</div></div>
    <div class="tr"><div class="nm">H4<small>Subheads, steps</small></div><div class="sp" style="font-size:15px;font-weight:600">Booth Assignments</div><div class="rs">15 / 15 / 14 · Semibold</div></div>
    <div class="tr"><div class="nm">Label<small>Forms, nav, stats</small></div><div class="sp" style="font-size:13px;font-weight:500">Coordinator Email</div><div class="rs">13 · Medium</div></div>
    <div class="tr"><div class="nm">Body<small>Primary text</small></div><div class="sp" style="font-size:14px">Applications close two weeks before the first market date.</div><div class="rs">14 · Regular</div></div>
    <div class="tr"><div class="nm">Body small<small>All button labels</small></div><div class="sp" style="font-size:13px">Sends an email invite to all approved vendors.</div><div class="rs">13 · Regular</div></div>
    <div class="tr"><div class="nm">Caption<small>Dates, meta</small></div><div class="sp" style="font-size:12px;color:#6B7280">Jun 18 · 5:00 – 8:00 PM</div><div class="rs">12 · Regular</div></div>
    <div class="tr"><div class="nm">Overline<small>Fine print</small></div><div class="sp" style="font-size:11px;color:#6B7280">Powered by Hivey</div><div class="rs">11 · Regular</div></div>
  </div>
  <div class="scale">
    <div class="panel"><h3>4px spacing grid</h3><p>Gaps, padding and gutters all come from one scale.</p><div class="bars"><i style="height:12%"></i><i style="height:22%"></i><i style="height:32%"></i><i style="height:45%"></i><i style="height:58%"></i><i style="height:72%"></i><i style="height:86%"></i><i style="height:100%"></i></div></div>
    <div class="panel"><h3>Radius ladder</h3><p>Chips, controls, cards, modals.</p><div class="rad"><div><i style="border-radius:4px"></i><span>4</span></div><div><i style="border-radius:6px"></i><span>6</span></div><div><i style="border-radius:8px"></i><span>8</span></div><div><i style="border-radius:16px"></i><span>16</span></div></div></div>
    <div class="panel"><h3>One shadow</h3><p>Every card uses it, and it deepens on hover.</p><div class="shd">Hover me</div></div>
  </div>
  </div>
</div></section>


<section><div class="wrap">
  <div class="kicker">Components</div>
  <div class="sec-head">
    <h2>Components that carry their rules with them</h2>
    <p>Every piece below is live and built from the tokens. Each one exists in Figma and in code, with a usage note that says when to use it, not just how it looks.</p>
  </div>
  <div class="cgrid">
    <div class="panel">
      <h3>Buttons</h3><p>Six variants, a 38px height and one label size. No more than three per block.</p>
      <div class="row">
        <button class="hb p">Publish Event</button><button class="hb s">Save &amp; Exit</button><button class="hb n">Previous</button><button class="hb t">Copy Link</button><button class="hb p" disabled>Continue</button>
      </div>
      <div class="demo" id="del">
        <small>Destructive actions take two steps. Try it.</small>
        <button class="hb d" data-a="ask"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>Delete Event</button>
      </div>
    </div>
    <div class="panel">
      <h3>Status badges</h3><p>Solid when the state needs action. Neutral with a dot for everything else.</p>
      <div class="row">
        <span class="bd ok"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5 9-10"/></svg>Paid</span>
        <span class="bd no"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>Unpaid</span>
        <span class="bd nt"><span class="dot" style="background:#E9A42D"></span>Pending</span>
        <span class="bd nt"><span class="dot" style="background:#6B7280"></span>Waived</span>
        <span class="bd nt"><span class="dot" style="background:#60B6D8"></span>Refunded</span>
        <span class="bd nt"><span class="dot" style="background:#6B20A8"></span>Closed</span>
        <span class="bd ser">S</span>
      </div>
      <h3 style="margin-top:22px">Pass tags</h3>
      <div class="row" style="margin-top:8px">
        <span class="tg" style="background:#F9EDFF;color:#6B20A8">Full-Time</span>
        <span class="tg" style="background:#EAF6FA;color:#035770">Part-Time</span>
        <span class="tg" style="background:#FCF5FF;color:#AA2E83">Drop-In</span>
        <span class="tg" style="background:#FDF6EA;color:#A87112">Food Truck</span>
      </div>
    </div>
    <div class="panel">
      <h3>Form controls</h3><p>One field height, a blue focus ring and errors that say what to fix.</p>
      <div class="fld"><label for="f1">Coordinator Email</label><input id="f1" placeholder="coordinator@example.com"></div>
      <div class="fld err"><label for="f2">Booth Fee</label><input id="f2" value="$-20" aria-invalid="true"><small>Enter an amount of $0 or more</small></div>
      <label class="sw2"><input type="checkbox" checked> Require certificate of insurance</label>
    </div>
    <div class="panel">
      <h3>Tabs</h3><p>The selected tab takes the action color. Everything else hovers to the same pale blue.</p>
      <div class="tabs" role="tablist" id="tabs">
        <button role="tab" aria-selected="false">Overview</button><button role="tab" aria-selected="false">Assignments</button><button role="tab" aria-selected="true">Payments</button><button role="tab" aria-selected="false">Questions</button>
      </div>
      <h3 style="margin-top:22px">Stat cards</h3>
      <div class="stats">
        <div class="st"><div class="h">Application Fees <span class="rt" style="background:#DBEAFE;color:#0338E5">44</span></div><div class="v">$4,500</div></div>
        <div class="st"><div class="h">Booth Fees <span class="rt" style="background:#DCFCE7;color:#0B6C2E">44/86</span></div><div class="v">$22,700</div><div class="pg"><i style="width:51%"></i></div></div>
        <div class="st"><div class="h">Refunds <span class="rt" style="background:#FEE2E2;color:#B3131F">1</span></div><div class="v" style="color:#F41C31">−$350</div></div>
      </div>
    </div>
  </div>
  <p class="note" style="margin-top:12px">Figures in the stat cards are sample values.</p>
</div></section>

<section><div class="wrap">
  <div class="kicker">Rules</div>
  <h2>Rules that answer the question before it's asked</h2>
  <p style="margin-top:20px">The most useful part of the system is the guidance. Each rule removes a decision a designer or engineer would otherwise make differently next time.</p>
  <div class="rules">
    <div class="rule"><h3>Three buttons per block</h3><p>A fourth action moves into an overflow menu, a modal or a drawer.</p></div>
    <div class="rule"><h3>Two-step delete</h3><p>A red outline button reveals the solid Confirm and Delete, so destruction is never one click.</p></div>
    <div class="rule"><h3>Disabled becomes primary</h3><p>A disabled button always turns into the primary action once the user can proceed.</p></div>
    <div class="rule"><h3>One hover color</h3><p>Every white control hovers to the same pale blue, with one exception for danger outlines.</p></div>
    <div class="rule"><h3>Two badge families</h3><p>Solid badges for states that need action, like paid and unpaid. Neutral badges with a colored dot for everything else.</p></div>
    <div class="rule"><h3>Ratios, not raw counts</h3><p>Progress reads as filled over total, like 44/86 booths, so status is legible at a glance.</p></div>
  </div>
</div></section>

<section><div class="wrap">
  <div class="kicker">From Figma to code</div>
  <h2>A component library that keeps people, and AI tools, on-system</h2>
  <p style="margin-top:20px">Tokens are exported from Figma into CSS and JSON, and every component exists in code with typed props and a short usage note. Lint rules flag raw hex colors, raw pixel values and off-system fonts, so drift gets caught in review instead of in production.</p>
  <p>Each component also carries a plain-language prompt file. That lets AI design and coding tools generate new Hivey screens that already follow the rules, supporting iteration on the products implemented below.</p>
  <div class="stat">
    <div><b>21</b><span>coded components across buttons, forms, feedback, layout and navigation</span></div>
    <div><b>9</b><span>type styles in one scale, responsive across three breakpoints</span></div>
    <div><b>1</b><span>action color, one hover rule and one card shadow</span></div>
  </div>
</div></section>


<section><div class="wrap">
  <div class="kicker">The redesigned app</div>
  <h2>A dashboard built for scanning, not scrolling</h2>
  <p style="margin-top:20px">The original dashboard gave every event date its own full-width card, so a host running a weekly market scrolled past the same layout again and again. The redesign groups dates under their series and turns each event into a compact card a host can read at a glance.</p>
  <div class="ba" id="dba" style="--p:50%">
    <img src="/lovable-uploads/hivey-design-system/dashboard-after.webp" alt="Redesigned Events Dashboard with a series expanded into side-by-side event cards showing banners, booth progress charts and fees collected" loading="lazy">
    <img class="top" src="/lovable-uploads/hivey-design-system/dashboard-before.webp" alt="Original Events Dashboard with a collapsed series row and full-width event cards listing booth and payment counts" loading="lazy">
    <span class="lbl lb">Before</span><span class="lbl la">After</span>
    <input type="range" min="0" max="100" value="50" aria-label="Drag to compare the original and redesigned Events Dashboard">
    <div class="handle"><div class="knob"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg></div></div>
  </div>
  <div class="bacap"><span>Before: one event per row. After: dates grouped under their series as compact cards.</span><span>Drag to compare</span></div>
  <div class="wins">
    <div class="win"><h3>Grouped by series</h3><p>Recurring dates sit together under their series, with the schedule and status on one header row.</p></div>
    <div class="win"><h3>Charts over lists</h3><p>Booth progress and fees collected read as ratios with a small bar chart and donut, instead of long rows of counts.</p></div>
    <div class="win"><h3>Status and actions on the card</h3><p>Each card shows its status on the banner and carries Change Status, Copy Link and Manage Event.</p></div>
  </div>
  <figure style="margin-top:56px"><img class="shot" src="/lovable-uploads/hivey-design-system/event.webp" alt="Manage Event overview with dates, location, booths and payments summary cards" loading="lazy"><figcaption>Manage Event. Four summary cards answer the questions a manager has on event day.</figcaption></figure>
  <p class="note" style="margin-top:12px">Screens use sample or anonymized data. Business names and locations are placeholders.</p>
</div></section>


<section><div class="wrap">
  <div class="kicker">Implemented products</div>
  <h2>One foundation, four products implemented in Hivey</h2>
  <p style="margin-top:20px">I designed these products as part of the design system update and brought them into Hivey. From event-day operations to host setup and vendor discovery, each uses the shared components and rules in the actual product—not just as an exploration.</p>

  <article class="implemented-product implemented-checkin" aria-labelledby="implemented-checkin">
    <div class="product-copy">
      <span class="product-status">Implemented · Event operations</span>
      <h3 id="implemented-checkin">Event Check-in</h3>
      <p>Event-day check-in for the people actually standing at the market. Separate logins for owners, day-of managers and volunteers, each unlocked for the right window of time. The same flow is the groundwork for accepting SNAP benefits.</p>
      <ul>
        <li>Role-based sign in with access windows: owners always, day-of managers 72 hours before, volunteers 2 hours before and after.</li>
        <li>Live progress across arrived, waiting, late and flagged vendors.</li>
        <li>Arrival instructions, load-in times and rules in one tab vendors can follow.</li>
      </ul>
    </div>
    <div class="phones">
      <div class="phone"><img src="/lovable-uploads/hivey-design-system/checkin-signin.png" alt="Check-in sign in screen with owner, day-of manager and volunteer roles" loading="lazy"></div>
      <div class="phone"><img src="/lovable-uploads/hivey-design-system/checkin-overview.png" alt="Check-in overview with arrived, waiting, late and flagged counts and a vendor list" loading="lazy"></div>
      <div class="phone"><img src="/lovable-uploads/hivey-design-system/checkin-arrival.png" alt="Arrival instructions tab with load-in times and rules" loading="lazy"></div>
    </div>
  </article>

  <article class="implemented-product implemented-insurance" aria-labelledby="implemented-insurance">
    <div class="product-copy"><span class="product-status">Implemented · Vendor compliance</span><h3 id="implemented-insurance">Vendor Insurance Coverage</h3><p>I integrated coverage requirements into event creation and policy purchasing into vendor checkout, using the updated system to connect host requirements with vendor compliance.</p><ul><li>Common or custom coverage requirements.</li><li>Requirements tailored to vendor categories.</li><li>A compliant policy available at checkout.</li></ul></div>
    <figure><img class="shot" src="/lovable-uploads/hivey-design-system/insurance.webp" alt="Insurance requirements setup with common or custom requirements and vendor categories" loading="lazy"><figcaption>Coverage requirements built into the host's event setup.</figcaption></figure>
  </article>
  <article class="implemented-product implemented-onboarding" aria-labelledby="implemented-onboarding">
    <div class="product-copy"><span class="product-status">Implemented · Host activation</span><h3 id="implemented-onboarding">Self-service Account Onboarding</h3><p>I implemented a guided setup flow before the dashboard, bringing the steps a host needs to launch into one consistent experience.</p><ul><li>Payment processing and account setup.</li><li>Vendor and booth types, required documents and applications.</li><li>Shared components and navigation patterns that stay consistent as steps change.</li></ul></div>
    <figure><img class="shot" src="/lovable-uploads/hivey-design-system/onboarding.webp" alt="Welcome to Hivey onboarding checklist with payment processing step expanded" loading="lazy"><figcaption>A guided checklist connects account setup to the host dashboard.</figcaption></figure>
  </article>
  <article class="implemented-product implemented-host" aria-labelledby="implemented-host">
    <div class="product-copy"><span class="product-status">Implemented · Vendor discovery</span><h3 id="implemented-host">Public Host Page</h3><p>I implemented a shareable page that brings a host's events together, extending the design system beyond the dashboard into the vendor-facing experience.</p><ul><li>Recurring markets and one-day events in one place.</li><li>Visible application status for each event.</li><li>One link for vendors to find and apply to a host's events.</li></ul></div>
    <figure><img class="shot" src="/lovable-uploads/hivey-design-system/host-page.webp" alt="Public host page listing recurring markets and one-day events with confirmed application status" loading="lazy"><figcaption>A public destination for discovering a host's markets and events.</figcaption></figure>
  </article>
  <p class="note">Screens use sample data. Business names, people and locations are placeholders.</p>
</div></section>
<section><div class="wrap">
  <div class="kicker">Further explorations</div>
  <h2>Additional directions built on the system</h2>
  <p style="margin-top:20px">Alongside the implemented products, I explored additional ways to support recurring markets and payment management.</p>
  <div class="prod" style="margin-top:36px">
    <div><span class="tagline">Monetization</span><h3>Event Series and Season Passes</h3><p>Managers can run a recurring market as one series and sell full-time or part-time season passes, paid in full or as a monthly subscription. I explored six ways to report pass payments, from a billing-cycle board that puts past-due vendors first to lighter options that fit the existing table.</p></div>
    <figure><img class="shot" src="/lovable-uploads/hivey-design-system/seasonpass.webp" alt="Season pass payments grouped by billing cycle with past-due vendors first" loading="lazy"></figure>
  </div>
  <div class="prod">
    <div><span class="tagline">Monetization</span><h3>Late Fees</h3><p>A series-level late fee policy with an escalation schedule. Managers choose whether fees go to a review queue or apply automatically, and can mark a final step as a final notice.</p></div>
    <figure><img class="shot" src="/lovable-uploads/hivey-design-system/latefees.webp" alt="Set Late Fees modal with review queue or automatic options and a stepped escalation schedule" loading="lazy"></figure>
  </div>
  <p class="note">Screens use sample data. Business names, people and locations are placeholders.</p>
</div></section>
<section><div class="wrap">
  <div class="kicker">What changed</div>
  <h2>A shared language instead of screen-by-screen choices</h2>
  <ul style="margin-top:20px;padding-left:18px">
    <li style="max-width:68ch;margin-bottom:10px">Design and engineering work from one source of truth, from Figma variables through to code.</li>
    <li style="max-width:68ch;margin-bottom:10px">New features start from finished components and documented rules, so exploration time goes into the product problem.</li>
    <li style="max-width:68ch;margin-bottom:10px">Status, money and progress read the same way on every screen, which matters most to managers on event day.</li>
    <li style="max-width:68ch">The system is ready for a future vendor-facing app to reuse the same tokens and primitives.</li>
  </ul>
  <h3 style="margin-top:44px">Reflection</h3>
  <p style="margin-top:10px">Writing the rules mattered more than drawing the components. Once the system said when to use something, not just how it looks, it stopped being a style guide and became a tool for making product decisions faster.</p>
</div></section>`;
