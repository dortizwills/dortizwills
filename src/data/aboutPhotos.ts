import portrait from '@/assets/about-pile-portrait.webp.asset.json';
import firstMarathon from '@/assets/about-pile-first-marathon.webp.asset.json';
import charcoalChuckwagon from '@/assets/about-pile-charcoal-chuckwagon.webp.asset.json';
import lakeJump from '@/assets/about-pile-lake-jump.mp4.asset.json';
import lakeJumpPoster from '@/assets/about-pile-lake-jump-poster.webp.asset.json';
import portraitPainting from '@/assets/about-pile-portrait-painting.webp.asset.json';
import yosemiteHike from '@/assets/about-pile-yosemite-hike.webp.asset.json';
import harvestDrawing from '@/assets/about-pile-harvest-drawing.webp.asset.json';
import cycling from '@/assets/about-pile-cycling.webp.asset.json';
import surfing from '@/assets/about-pile-surfing.webp.asset.json';
import familyYosemite from '@/assets/about-pile-family-yosemite.webp.asset.json';

export interface PilePhoto {
  id: string;
  /** Short line written on the card itself. */
  caption: string;
  /** Friendlier sentence shown under the pile while this card is on top. */
  description: string;
  src: string;
  alt: string;
  /** Width / height of the image, so each card keeps its photo's shape. */
  aspect: number;
  /** A looping clip; src is then its poster frame. */
  video?: string;
}

/** The first entry (the portrait) starts on top of the pile; the rest are shuffled beneath it. */
export const aboutPhotos: PilePhoto[] = [
  {
    id: 'portrait',
    caption: "Hi, I'm Daniel!",
    description: "Yup, that's me. Slide this photo aside to flip through a few of my favorite things outside of work.",
    src: portrait.url,
    alt: 'Portrait of Daniel smiling in a navy blazer in front of green ivy',
    aspect: 1000 / 1500,
  },
  {
    id: 'first-marathon',
    caption: 'My first half-marathon',
    description: 'The home stretch of my first half-marathon. Every late-night training run was worth that race-day success.',
    src: firstMarathon.url,
    alt: 'Daniel smiling as he runs past cheering spectators near the end of a half-marathon',
    aspect: 1022 / 681,
  },
  {
    id: 'charcoal-chuckwagon',
    caption: 'Lunch break, in charcoal',
    description: 'A charcoal drawing of ranch hands taking lunch off the tailgate of an old truck. I love how much story fits into one quiet moment.',
    src: charcoalChuckwagon.url,
    alt: 'Black and white charcoal drawing of a cowboy eating while sitting cross-legged in the back of an old truck',
    aspect: 1400 / 1041,
  },
  {
    id: 'lake-jump',
    caption: 'Take the leap!',
    description: 'Halfway through a backpacking trip, a granite rock and an ice-cold alpine lake left only one reasonable option.',
    src: lakeJumpPoster.url,
    video: lakeJump.url,
    alt: 'Short clip of Daniel leaping off a tall granite rock into a mountain lake',
    aspect: 540 / 960,
  },
  {
    id: 'portrait-painting',
    caption: 'Portrait study',
    description: 'A painted portrait study. I had a lot of fun mimicking Girl with a Pearl Earring with my favorite model.',
    src: portraitPainting.url,
    alt: 'Painted profile portrait of a woman with braided blonde hair against a black background',
    aspect: 1139 / 1400,
  },
  {
    id: 'yosemite-hike',
    caption: '22 miles of Yosemite',
    description: 'Staying strong at the end of a 22-mile day in Yosemite, with sunset hitting Half Dome behind me.',
    src: yosemiteHike.url,
    alt: 'Daniel in hiking gear on a forest trail with Half Dome glowing at sunset behind him',
    aspect: 1050 / 1400,
  },
  {
    id: 'harvest-drawing',
    caption: 'Harvest, in colored pencil',
    description: 'A colored pencil piece of a harvest figure framed like an old portrait, wheat in one hand and an apple in the other.',
    src: harvestDrawing.url,
    alt: 'Colored pencil drawing of a woman holding wheat and an apple inside a painted wooden frame',
    aspect: 1,
  },
  {
    id: 'surfing',
    caption: 'Catching one',
    description: 'Riding the closest waves I can find. This one was small, but it absolutely counts.',
    src: surfing.url,
    alt: 'Daniel in a wetsuit riding a small wave on a longboard',
    aspect: 933 / 1400,
  },
  {
    id: 'cycling',
    caption: '100K and still smiling',
    description: 'Somewhere along the Sonoma Backroads Challenge: 100 kilometers of hills, coastline and backroads on two wheels. That peace sign was fully earned.',
    src: cycling.url,
    alt: 'Daniel riding a road bike along a Sonoma coastal road during the Sonoma Backroads Challenge, smiling and flashing a peace sign, with a bay and hills behind him',
    aspect: 1400 / 930,
  },
  {
    id: 'family-yosemite',
    caption: 'My favorite crew',
    description: 'My wife, our daughter and me in Yosemite Valley, and not one of us could keep a straight face.',
    src: familyYosemite.url,
    alt: 'Selfie of Daniel, his wife and their young daughter laughing with Yosemite Valley and a waterfall behind them',
    aspect: 1400 / 1050,
  },
];
