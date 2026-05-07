import React, { useEffect, useRef, useState } from 'react';
import { useConcept } from '../../VersionContext';
import { Icons } from '../Icons';
import { MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX } from './feedMiniLayoutConstants';
import { useFeedSavedClips, useFeedBookmarkedClips } from './feedSavedClips';
import { useUserAskedQuestions } from './userAskedQuestions';
import { useFollowedCreators } from './followedCreators';
import type { FeedPlaceholderItem } from '../../constants/feedCohorts';

interface HeroPick {
  partner: string;
  title: string;
  blurb: string;
  curatorNote?: string;
  src: string;
  /** When set, this item was produced in response to a community Q&A request. */
  originatedFromQuestion?: string;
}

const HERO_PICKS: HeroPick[] = [
  {
    partner: 'Andrew Ng',
    title: "What's next for Generative AI",
    blurb: 'A 4-min crash on where the field is heading and what to learn next.',
    curatorNote: "Why we picked this: Andrew's framing is the clearest 5-minute primer we've seen this quarter.",
    src: MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[0]!,
  },
  {
    partner: 'University of London',
    title: 'How to read a research paper in 12 minutes',
    blurb: 'A practical breakdown of the abstract → conclusion path, with examples.',
    curatorNote: 'Why we picked this: foundational skill, surprisingly underrated.',
    src: MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[1] ?? MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[0]!,
  },
  {
    partner: 'Google',
    title: 'Career switch: from teacher to data analyst',
    blurb: "Mara's 6-month path, the projects that mattered, and the offer.",
    curatorNote: 'Why we picked this: real story, real timeline, real numbers.',
    src: MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[2] ?? MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[0]!,
    originatedFromQuestion: 'A career switch story from teacher → data analyst, with the projects that mattered',
  },
  {
    partner: 'IBM',
    title: 'GenAI for product managers',
    blurb: 'How to evaluate AI features, and how to talk to your engineers about them.',
    curatorNote: 'Why we picked this: tactical, not theoretical.',
    src: MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[0]!,
  },
];

const STORY_AVATARS = [
  { initial: 'A', name: 'Andrew Ng', tint: 'bg-[var(--cds-color-blue-700)]' },
  { initial: 'M', name: 'Maya Chen', tint: 'bg-[var(--cds-color-purple-950)]' },
  { initial: 'G', name: 'Google', tint: 'bg-[var(--cds-color-green-700)]' },
  { initial: 'I', name: 'IBM', tint: 'bg-[var(--cds-color-blue-800)]' },
  { initial: 'U', name: 'U of London', tint: 'bg-[var(--cds-color-yellow-700)]' },
  { initial: 'S', name: 'Stanford', tint: 'bg-[var(--cds-color-red-700)]' },
  { initial: 'M', name: 'Meta', tint: 'bg-[var(--cds-color-pink-700)]' },
];

interface FeedHeroProps {
  /** Optional: clicking a hero card routes to placeholder XDP. */
  onCourseClick?: (courseTitle: string, partnerName: string | null) => void;
}

/** Synthetic feed item for save/bookmark hooks — gives a stable id per hero pick. */
function heroAsFeedItem(pick: HeroPick): FeedPlaceholderItem {
  return {
    type: 'video',
    title: pick.title,
    subtitle: pick.partner,
    meta: 'Hero',
    clipCreatorName: pick.partner,
    clipDisciplineSlugs: [],
  };
}

interface HeroVideoControlsProps {
  pick: HeroPick;
  /** True when these controls render inside the expanded fullscreen modal — keep them visible. */
  alwaysVisible?: boolean;
  onExpand?: () => void;
}

const HeroVideoControls: React.FC<HeroVideoControlsProps> = ({ pick, alwaysVisible, onExpand }) => {
  const liked = useFeedSavedClips();
  const bookmarks = useFeedBookmarkedClips();
  const item = heroAsFeedItem(pick);
  const id = liked.feedClipStableId(item, pick.src);
  const isLiked = liked.isSaved(id);
  const isBookmarked = bookmarks.isSaved(id);

  const baseBtn =
    'pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/35 bg-black/55 text-white shadow-sm backdrop-blur-[2px] transition-colors hover:bg-black/75 focus:outline-none focus-visible:ring-2 focus-visible:ring-white';

  return (
    <div
      className={`absolute top-3 right-3 z-10 flex items-center gap-2 transition-opacity duration-200 ${
        alwaysVisible ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className={baseBtn}
        aria-pressed={isLiked}
        aria-label={isLiked ? 'Unlike hero video' : 'Like hero video'}
        onClick={() => liked.toggleSave(item, pick.src)}
      >
        <Icons.Like
          className={`h-4 w-4 ${isLiked ? 'fill-white' : 'fill-none'}`}
          strokeWidth={2}
          aria-hidden
        />
      </button>
      <button
        type="button"
        className={baseBtn}
        aria-pressed={isBookmarked}
        aria-label={isBookmarked ? 'Remove hero from save-for-later' : 'Save hero for later'}
        onClick={() => bookmarks.toggleSave(item, pick.src)}
      >
        <Icons.Save
          className={`h-4 w-4 ${isBookmarked ? 'fill-white' : 'fill-none'}`}
          strokeWidth={2}
          aria-hidden
        />
      </button>
      {onExpand ? (
        <button
          type="button"
          className={baseBtn}
          aria-label="Expand hero video"
          onClick={onExpand}
        >
          <Icons.ChevronRight className="h-4 w-4 -rotate-45" aria-hidden />
        </button>
      ) : null}
    </div>
  );
};

const ExpandedHeroOverlay: React.FC<{ pick: HeroPick; onClose: () => void; onCourseClick?: FeedHeroProps['onCourseClick'] }> = ({
  pick,
  onClose,
  onCourseClick,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${pick.title} — expanded`}
      className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative w-[min(1200px,95vw)] aspect-video rounded-[var(--cds-border-radius-200)] overflow-hidden bg-black group"
        onClick={(e) => e.stopPropagation()}
      >
        <video
          src={pick.src}
          autoPlay
          loop
          playsInline
          muted
          controls
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/80 via-transparent to-black/20" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close expanded hero"
          className="absolute top-3 left-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/35 bg-black/55 text-white hover:bg-black/75 backdrop-blur-[2px]"
        >
          ✕
        </button>
        <HeroVideoControls pick={pick} alwaysVisible />
        <div className="absolute inset-x-0 bottom-0 p-6 text-white">
          <p className="cds-body-tertiary uppercase tracking-wide text-white/80 mb-1">{pick.partner}</p>
          <h2 className="cds-title-sm text-white mb-2 max-w-2xl">{pick.title}</h2>
          <p className="cds-body-primary text-white/90 max-w-2xl mb-4">{pick.blurb}</p>
          {onCourseClick ? (
            <button
              type="button"
              onClick={() => {
                onCourseClick(pick.title, pick.partner);
                onClose();
              }}
              className="cds-action-secondary text-[var(--cds-color-grey-975)] bg-white rounded-[var(--cds-border-radius-100)] px-4 py-2 hover:bg-[var(--cds-color-blue-25)]"
            >
              View course ▸
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};

/**
 * Computes the "why is this in front of you" badge for a hero pick.
 *  - "you asked"      → user submitted at least one Q AND this pick was originated from a Q&A request
 *  - "community asked"→ pick was originated from a Q&A request, user hasn't asked anything
 *  - "you follow"     → user follows the partner (highest priority if no Q origin)
 *  - null             → no badge
 */
const HeroOriginBadge: React.FC<{ pick: HeroPick }> = ({ pick }) => {
  const { hasAsked } = useUserAskedQuestions();
  const { isFollowed } = useFollowedCreators();
  const followsPartner = isFollowed(pick.partner);

  let label: string | null = null;
  if (pick.originatedFromQuestion && hasAsked) {
    label = '★ Made because you asked';
  } else if (pick.originatedFromQuestion) {
    label = '✦ Made because the community asked';
  } else if (followsPartner) {
    label = `✓ Because you follow ${pick.partner}`;
  }
  if (!label) return null;
  return (
    <span className="pointer-events-auto inline-flex items-center gap-1 px-2 py-1 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-white/95 text-[var(--cds-color-grey-975)] backdrop-blur-[2px] shadow-sm">
      {label}
    </span>
  );
};

const HeroBold: React.FC<FeedHeroProps & { onExpand: (pick: HeroPick) => void }> = ({ onCourseClick, onExpand }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const slides = HERO_PICKS;
  const pick = slides[activeIdx]!;
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    videoRef.current?.play().catch(() => {});
  }, [activeIdx]);
  const next = () => setActiveIdx((i) => (i + 1) % slides.length);
  const prev = () => setActiveIdx((i) => (i - 1 + slides.length) % slides.length);
  return (
    <div>
      <div className="relative block w-full overflow-hidden rounded-[var(--cds-border-radius-200)] aspect-[16/9] bg-black group">
        <video
          ref={videoRef}
          key={pick.src}
          src={pick.src}
          muted
          autoPlay
          loop
          playsInline
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none" />
        <button
          type="button"
          onClick={() => onCourseClick?.(pick.title, pick.partner)}
          aria-label={`View course: ${pick.title}`}
          className="absolute inset-0 z-[1] cursor-pointer bg-transparent border-0"
        />
        {/* Prev / next cycles for "scroll" through picks */}
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); prev(); }}
          aria-label="Previous featured pick"
          className="pointer-events-auto absolute left-3 top-1/2 -translate-y-1/2 z-[3] inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/35 bg-black/55 text-white hover:bg-black/75 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
        >
          ◂
        </button>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); next(); }}
          aria-label="Next featured pick"
          className="pointer-events-auto absolute right-3 top-1/2 -translate-y-1/2 z-[3] inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/35 bg-black/55 text-white hover:bg-black/75 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
        >
          ▸
        </button>
        <HeroVideoControls pick={pick} onExpand={() => onExpand(pick)} />
        {/* Origin badge sits top-left over the gradient */}
        <div className="absolute top-3 left-3 z-[3]">
          <HeroOriginBadge pick={pick} />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 md:p-6 text-white z-[2]">
          <p className="cds-body-tertiary uppercase tracking-wide text-white/80 mb-1">Featured · {pick.partner}</p>
          <h2 className="cds-title-xs md:cds-title-sm text-white mb-1 max-w-2xl">{pick.title}</h2>
          <p className="cds-body-secondary text-white/90 max-w-2xl">{pick.blurb}</p>
        </div>
      </div>
      <div className="flex justify-center gap-2 mt-3">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Show featured ${i + 1}`}
            aria-current={i === activeIdx}
            onClick={() => setActiveIdx(i)}
            className={`h-2 rounded-full transition-all ${
              i === activeIdx ? 'w-8 bg-[var(--cds-color-blue-700)]' : 'w-2 bg-[var(--cds-color-grey-200)]'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

const HeroCarousel: React.FC<FeedHeroProps & { onExpand: (pick: HeroPick) => void }> = ({ onCourseClick, onExpand }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const slides = HERO_PICKS.slice(0, 4);
  const activePick = slides[activeIdx]!;
  return (
    <div>
      <div className="relative overflow-hidden rounded-[var(--cds-border-radius-200)] aspect-[16/9] bg-black group">
        <div
          className="flex h-full transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeIdx * 100}%)` }}
        >
          {slides.map((pick) => (
            <div key={pick.title} className="relative flex-shrink-0 w-full h-full bg-black">
              <video
                src={pick.src}
                muted
                autoPlay
                loop
                playsInline
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 md:p-6 text-white">
                <p className="cds-body-tertiary uppercase tracking-wide text-white/80 mb-1">Featured · {pick.partner}</p>
                <h2 className="cds-title-xs md:cds-title-sm text-white mb-1 max-w-2xl">{pick.title}</h2>
                <p className="cds-body-secondary text-white/90 max-w-2xl">{pick.blurb}</p>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onCourseClick?.(activePick.title, activePick.partner)}
          aria-label={`View course: ${activePick.title}`}
          className="absolute inset-0 z-[1] cursor-pointer bg-transparent border-0"
        />
        <HeroVideoControls pick={activePick} onExpand={() => onExpand(activePick)} />
        <div className="absolute top-3 left-3 z-[3]">
          <HeroOriginBadge pick={activePick} />
        </div>
      </div>
      <div className="flex justify-center gap-2 mt-3">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Show hero ${i + 1}`}
            aria-current={i === activeIdx}
            onClick={() => setActiveIdx(i)}
            className={`h-2 rounded-full transition-all ${
              i === activeIdx ? 'w-8 bg-[var(--cds-color-blue-700)]' : 'w-2 bg-[var(--cds-color-grey-200)]'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

const HeroStories: React.FC<FeedHeroProps> = () => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const active = STORY_AVATARS[activeIdx]!;
  const activeSrc = MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[activeIdx % MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX.length]!;
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4">
        {/* Featured playing story */}
        <div className="relative rounded-[var(--cds-border-radius-200)] overflow-hidden bg-black aspect-[9/16] md:aspect-auto md:min-h-[400px] group">
          <video
            key={activeSrc}
            src={activeSrc}
            muted
            autoPlay
            loop
            playsInline
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label={`Expand ${active.name} story`}
            className="absolute inset-0 z-[1] cursor-pointer bg-transparent border-0"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 p-3 flex items-center gap-2 text-white z-[2]">
            <span className={`flex h-9 w-9 items-center justify-center rounded-full ${active.tint} cds-subtitle-sm border-2 border-white`}>
              {active.initial}
            </span>
            <span className="cds-subtitle-sm text-white">{active.name}</span>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 text-white z-[2]">
            <p className="cds-body-tertiary text-white/80 uppercase tracking-wide">Story</p>
            <p className="cds-subtitle-sm text-white line-clamp-2">Today on {active.name}: a quick take from the studio.</p>
          </div>
        </div>
        {/* Story circles row */}
        <div>
          <div className="flex gap-3 overflow-x-auto pb-3 -mx-1 px-1 custom-scrollbar md:flex-wrap md:overflow-visible">
            {STORY_AVATARS.map((s, i) => {
              const isActive = i === activeIdx;
              return (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  className="flex flex-col items-center gap-1.5 shrink-0 w-[72px]"
                  aria-pressed={isActive}
                >
                  <span
                    className={`relative h-16 w-16 rounded-full p-[3px] transition-all ${
                      isActive
                        ? 'bg-gradient-to-tr from-[var(--cds-color-pink-700)] via-[var(--cds-color-yellow-700)] to-[var(--cds-color-blue-700)]'
                        : 'bg-[var(--cds-color-grey-200)]'
                    }`}
                  >
                    <span className={`flex h-full w-full items-center justify-center rounded-full ${s.tint} text-white cds-subtitle-md border-2 border-[var(--cds-color-white)]`}>
                      {s.initial}
                    </span>
                  </span>
                  <span
                    className={`cds-body-tertiary truncate w-full text-center ${
                      isActive ? 'text-[var(--cds-color-grey-975)] cds-subtitle-sm' : 'text-[var(--cds-color-grey-900)]'
                    }`}
                  >
                    {s.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {expanded ? (
        <div
          role="dialog"
          aria-label={`${active.name} story`}
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center"
          onClick={() => setExpanded(false)}
        >
          <div className="relative w-[min(360px,90vw)] aspect-[9/16] rounded-[var(--cds-border-radius-200)] overflow-hidden bg-black">
            <video
              src={activeSrc}
              muted
              autoPlay
              loop
              playsInline
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-x-0 top-0 p-3 flex items-center gap-2 text-white">
              <span className={`flex h-9 w-9 items-center justify-center rounded-full ${active.tint} cds-subtitle-sm border-2 border-white`}>
                {active.initial}
              </span>
              <span className="cds-subtitle-sm text-white">{active.name}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded(false);
                }}
                className="ml-auto cds-body-secondary text-white/90 hover:text-white"
                aria-label="Close story"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};

const HeroEditorMosaic: React.FC<FeedHeroProps & { onExpand: (pick: HeroPick) => void }> = ({ onCourseClick, onExpand }) => {
  const featured = HERO_PICKS[0];
  const sides = HERO_PICKS.slice(1, 3);
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="md:col-span-2 relative aspect-video rounded-[var(--cds-border-radius-200)] overflow-hidden bg-black group">
        <video
          src={featured.src}
          muted
          autoPlay
          loop
          playsInline
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none" />
        <button
          type="button"
          onClick={() => onCourseClick?.(featured.title, featured.partner)}
          aria-label={`View course: ${featured.title}`}
          className="absolute inset-0 z-[1] cursor-pointer bg-transparent border-0"
        />
        <div className="absolute top-4 left-4 z-[2] flex flex-col items-start gap-1.5">
          <span className="pointer-events-none inline-flex items-center gap-1 px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-white text-[var(--cds-color-grey-975)]">
            Editor's pick
          </span>
          <HeroOriginBadge pick={featured} />
        </div>
        <HeroVideoControls pick={featured} onExpand={() => onExpand(featured)} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 text-white z-[2]">
          <p className="cds-body-tertiary uppercase tracking-wide text-white/80 mb-1">{featured.partner}</p>
          <h2 className="cds-title-xs md:cds-title-sm text-white mb-2">{featured.title}</h2>
          <p className="cds-body-secondary text-white/90 italic">{featured.curatorNote}</p>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        {sides.map((pick) => (
          <div key={pick.title} className="relative flex-1 min-h-[160px] rounded-[var(--cds-border-radius-200)] overflow-hidden bg-black group">
            <video
              src={pick.src}
              muted
              autoPlay
              loop
              playsInline
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none" />
            <button
              type="button"
              onClick={() => onCourseClick?.(pick.title, pick.partner)}
              aria-label={`View course: ${pick.title}`}
              className="absolute inset-0 z-[1] cursor-pointer bg-transparent border-0"
            />
            <HeroVideoControls pick={pick} onExpand={() => onExpand(pick)} />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 text-white z-[2]">
              <p className="cds-body-tertiary uppercase tracking-wide text-white/80 mb-0.5">{pick.partner}</p>
              <h3 className="cds-subtitle-sm text-white">{pick.title}</h3>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const FeedHero: React.FC<FeedHeroProps> = (props) => {
  const concept = useConcept('hero') ?? 'bold';
  const [expandedPick, setExpandedPick] = useState<HeroPick | null>(null);
  const onExpand = (pick: HeroPick) => setExpandedPick(pick);

  let body: React.ReactNode;
  if (concept === 'carousel') body = <HeroCarousel {...props} onExpand={onExpand} />;
  else if (concept === 'stories') body = <HeroStories {...props} />;
  else if (concept === 'editor') body = <HeroEditorMosaic {...props} onExpand={onExpand} />;
  else body = <HeroBold {...props} onExpand={onExpand} />;

  return (
    <>
      {body}
      {expandedPick ? (
        <ExpandedHeroOverlay
          pick={expandedPick}
          onClose={() => setExpandedPick(null)}
          onCourseClick={props.onCourseClick}
        />
      ) : null}
    </>
  );
};
