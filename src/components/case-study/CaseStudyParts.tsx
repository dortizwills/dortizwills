import { ReactNode, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { useEmbedded } from './EmbeddedContext';
import './case-study.css';

export interface Metric { value: string; label: string; note?: string }

export const ProjectHero = ({ eyebrow, title, summary, details }: {
  eyebrow: string; title: string; summary: string; details: { label: string; value: string }[];
}) => (
  <header className="pb-16">
    <p className="cs-eyebrow">{eyebrow}</p>
    <h1>{title}</h1>
    <p className="cs-summary mt-6 max-w-3xl">{summary}</p>
    <dl className="mt-10 grid gap-6 border-t border-editorial-line pt-6 md:grid-cols-3">
      {details.map((d) => (
        <div key={d.label}>
          <dt className="cs-label">{d.label}</dt>
          <dd className="cs-value mt-1">{d.value}</dd>
        </div>
      ))}
    </dl>
  </header>
);

export const MetricGrid = ({ metrics, title }: { metrics: Metric[]; title?: string }) => {
  const wide = metrics.some((m) => m.value.length > 10);
  return (
  <section className="border-y border-editorial-line py-12" aria-label={title ?? 'Key metrics'}>
    {title && <h2 className="mb-8">{title}</h2>}
    <div className={metrics.length === 3 ? 'grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-3' : 'grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-4'}>
      {metrics.map((m) => (
        <div key={m.label}>
          <p className={`cs-metric ${wide ? 'text-3xl md:text-4xl' : 'text-4xl md:text-5xl'}`}>{m.value}</p>
          <p className="cs-metric-label mt-3">{m.label}</p>
          {m.note && <p className="cs-note mt-1">{m.note}</p>}
        </div>
      ))}
    </div>
  </section>
  );
};

export const CaseStudySection = ({ title, label, children }: { title: string; label?: string; children: ReactNode }) => (
  <section className="grid gap-6 py-16 md:grid-cols-[1fr_2fr] md:gap-12">
    <div className="flex flex-wrap items-center gap-3 self-start">
      <h2>{title}</h2>
      {label && (
        <span className="rounded-full border border-editorial-line px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-editorial-muted">{label}</span>
      )}
    </div>
    <div className="cs-body min-w-0 max-w-2xl space-y-5">{children}</div>
  </section>
);

export const MediaBlock = ({ src, alt, type = 'image' }: { src?: string; alt?: string; type?: 'image' | 'video' }) => {
  if (!src) return null;
  return (
    <div className="overflow-hidden rounded-lg bg-editorial-media">
      {type === 'video'
        ? <video src={src} className="w-full" autoPlay muted loop playsInline />
        : <img src={src} alt={alt ?? ''} className="w-full" loading="lazy" />}
    </div>
  );
};

export const BeforeAfter = ({ before, after }: { before?: string; after?: string }) => {
  if (!before || !after) return null;
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <MediaBlock src={before} alt="Before" />
      <MediaBlock src={after} alt="After" />
    </div>
  );
};

export const QuoteBlock = ({ quote }: { quote: string }) => (
  <blockquote className="border-l-2 border-editorial-accent pl-6 text-2xl font-medium leading-snug text-editorial-fg">{quote}</blockquote>
);

export const FinancialImpact = ({ label, paragraphs, children }: { label: string; paragraphs: string[]; children?: ReactNode }) => (
  <CaseStudySection title="Modeled Impact" label={label}>
    {paragraphs.map((p) => <p key={p}>{p}</p>)}
    {children}
  </CaseStudySection>
);

export const Decision = ({ number, title, body, media }: { number: string; title: string; body: string; media?: string }) => (
  <div className="space-y-3">
    <p className="cs-number text-sm font-semibold">{number}</p>
    <h3>{title}</h3>
    <p>{body}</p>
    <MediaBlock src={media} />
  </div>
);

const order = [
  { title: 'Hivey Design System', path: '/product-designs/hivey/design-system' },
  { title: 'Enterprise Partnership', path: '/product-designs/hivey/enterprise-partnership' },
  { title: 'Self-Service Onboarding', path: '/product-designs/hivey/self-service-onboarding' },
  { title: 'Zero to Half Marathon', path: '/ai-projects/half-marathon-case-study' },
];

export const ProjectNavigation = ({ current }: { current: string }) => {
  const embedded = useEmbedded();
  const i = order.findIndex((o) => o.path === current);
  const prev = order[(i - 1 + order.length) % order.length];
  const next = order[(i + 1) % order.length];
  if (embedded) return null;
  return (
    <nav className="mt-8 grid gap-6 border-t border-editorial-line pt-10 md:grid-cols-3" aria-label="Project navigation">
      <Link to={prev.path} className="group">
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-editorial-muted"><ArrowLeft size={14} /> Previous Project</span>
        <span className="mt-2 block text-lg font-medium text-editorial-fg group-hover:text-editorial-accent">{prev.title}</span>
      </Link>
      <Link to="/work" className="text-editorial-fg hover:text-editorial-accent md:text-center md:self-center font-medium">Back to Product Design</Link>
      <Link to={next.path} className="group md:text-right">
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-editorial-muted md:justify-end">Next Project <ArrowRight size={14} /></span>
        <span className="mt-2 block text-lg font-medium text-editorial-fg group-hover:text-editorial-accent">{next.title}</span>
      </Link>
    </nav>
  );
};

export const CaseStudyShell = ({ children }: { children: ReactNode }) => (
  <main className="cs-type mx-auto max-w-content px-4 pb-16 pt-16 md:px-8">{children}</main>
);

export interface GalleryShot { src: string; alt: string; caption: string }

/** Captioned screenshot sequence. */
export const ScreenshotGallery = ({ title, intro, shots, variant = 'desktop', cropAspect, embedded, captions = true }: {
  title: string; intro?: string; shots: GalleryShot[]; variant?: 'mobile' | 'desktop';
  /** Show numbered captions under each image. */
  captions?: boolean;
  /** Crop every image from the bottom to this width/height ratio so they share one height. */
  cropAspect?: string;
  /** Render without its own section heading/border, e.g. inside another section. */
  embedded?: boolean;
}) => {
  const list = (
    <ol className={variant === 'mobile'
      ? 'grid grid-cols-2 gap-6 md:grid-cols-4'
      : 'grid gap-8 md:grid-cols-2'}>
      {shots.map((s, i) => (
        <li key={s.src}>
          <figure>
            <div className="overflow-hidden rounded-lg border border-editorial-line bg-editorial-media">
              <img src={s.src} alt={s.alt} loading="lazy"
                className={cropAspect ? 'w-full object-cover object-top' : 'w-full'}
                style={cropAspect ? { aspectRatio: cropAspect } : undefined} />
            </div>
            {captions && (
              <figcaption className="mt-3 text-sm text-editorial-muted">
                <span className="mr-2 font-semibold text-editorial-accent">{String(i + 1).padStart(2, '0')}</span>{s.caption}
              </figcaption>
            )}
          </figure>
        </li>
      ))}
    </ol>
  );
  if (embedded) return <div className={captions ? 'mt-10' : 'pb-16'} aria-label={title}>{list}</div>;
  return (
    <section className="border-t border-editorial-line py-16" aria-label={title}>
      <div className="mb-10 max-w-3xl">
        <h2>{title}</h2>
        {intro && <p className="mt-4 text-lg leading-relaxed text-editorial-muted">{intro}</p>}
      </div>
      {list}
    </section>
  );
};

/** A clickable prototype served from /public, shown at its design size and scaled to fit.
 *  Narrow screens get a poster that opens the prototype full screen instead. */
export const PrototypeEmbed = ({ src, title, intro, poster, posterAlt, width = 1280, height = 860 }: {
  src: string; title: string; intro?: string; poster?: string; posterAlt?: string;
  /** The prototype's design viewport, in CSS pixels. */
  width?: number; height?: number;
}) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const [boxWidth, setBoxWidth] = useState(0);
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBoxWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = boxWidth ? Math.min(1, boxWidth / width) : 0;
  const compact = boxWidth > 0 && boxWidth < 600;
  return (
    <div className="mt-12" aria-label={title}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <h3 className="text-xl font-semibold text-editorial-fg">{title}</h3>
          {intro && <p className="mt-2 text-editorial-muted">{intro}</p>}
        </div>
        <a href={src} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-semibold text-editorial-accent hover:underline">
          Open full screen <ExternalLink size={14} aria-hidden />
        </a>
      </div>
      <div ref={frameRef} className="overflow-hidden rounded-lg border border-editorial-line bg-editorial-media"
        style={compact ? undefined : { height: scale ? height * scale : undefined, aspectRatio: scale ? undefined : `${width} / ${height}` }}>
        {compact ? (
          <a href={src} target="_blank" rel="noopener noreferrer" className="group relative block">
            {poster && <img src={poster} alt={posterAlt ?? ''} loading="lazy" className="w-full" />}
            <span className="absolute inset-0 flex items-center justify-center bg-black/30">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-black shadow">
                Try the prototype <ExternalLink size={14} aria-hidden />
              </span>
            </span>
          </a>
        ) : scale > 0 && (
          <iframe src={src} title={title} loading="lazy"
            style={{ width, height, transform: `scale(${scale})`, transformOrigin: '0 0', border: 0, display: 'block' }} />
        )}
      </div>
    </div>
  );
};
