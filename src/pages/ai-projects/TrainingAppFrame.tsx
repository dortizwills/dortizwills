import { ExternalLink } from 'lucide-react';

/** A live, scrollable preview of a training plan page served by this site. The page inside applies the site scale itself, so the frame undoes ours or its text would shrink twice. */
const TrainingAppFrame = ({ src, title, caption, fullScreenLink = true }: { src: string; title: string; caption?: string; fullScreenLink?: boolean }) => (
  <figure className="space-y-3">
    <div className="overflow-hidden rounded-lg border border-editorial-line bg-editorial-media">
      <iframe
        src={src}
        title={title}
        loading="lazy"
        className="block h-[448px] w-full border-0 [zoom:calc(1/var(--site-scale,1))] md:h-[576px]"
      />
    </div>
    {(caption || fullScreenLink) && <figcaption className="flex flex-wrap items-center justify-between gap-3 text-sm text-editorial-muted">
      {caption && <span>{caption}</span>}
      {fullScreenLink && <a href={src} target="_blank" rel="noopener noreferrer"
        className="inline-flex items-center gap-2 font-semibold text-editorial-accent hover:underline">
        Open full screen <ExternalLink size={14} aria-hidden />
      </a>}
    </figcaption>}
  </figure>
);

export default TrainingAppFrame;
