import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icons } from './Icons';
import { useAuth } from '../AuthContext';
import { useFollowedCreators } from './feed/followedCreators';
import {
  DEFAULT_FEED_DISCIPLINE_SLUGS,
  JOINABLE_FEED_COHORT_IDS,
  JOINED_FEED_COHORT_IDS,
  getAllStreamFeedPlaceholderItems,
  getMiniFeedSequentialVideoPlaceholders,
  type FeedCohortId,
  type FeedPlaceholderItem,
} from '../constants/feedCohorts';
import { DATA_SCIENCE_DISCIPLINE_SLUG } from '../constants/feedPreviewVideos';
import { LiveEventTopBanner, SAMPLE_LIVE_EVENTS, type ProfilePromoChallenge } from './feed/LiveEventBlock';
import { DIRECTORY, type DirectoryEntry } from './CreatorsDirectory';
import { FollowButton } from './FollowButton';
import { FeedClipVideoPreview } from './feed/FeedClipVideoPreview';
import { isFeedElementFullyVisible } from './feed/feedViewport';
import { useFeedSavedClips } from './feed/feedSavedClips';
import { getMiniFeedClipSrc } from './MiniFeed';

/**
 * Look up the directory entry for this partner. Returns undefined for
 * partners that don't have a directory entry (e.g. legacy URLs); callers
 * should handle the missing case via fallback copy.
 */
function findDirectoryEntry(name: string): DirectoryEntry | undefined {
  return DIRECTORY.find((e) => e.name === name);
}

/**
 * Editorial bio for the hero. Prefers the hand-written `editorialBio` from
 * the DirectoryEntry; falls back to a smarter `kind`+topic template for
 * partners that haven't been hand-written yet.
 */
function getEditorialBio(name: string): string {
  const entry = findDirectoryEntry(name);
  if (entry?.editorialBio) return entry.editorialBio;
  if (entry) {
    const topic = entry.topics[0] ?? 'their craft';
    if (entry.kind === 'people') return `${name} teaches ${topic} on Coursera with a focus on ${entry.specializations[0] ?? topic}.`;
    return `${name} brings ${topic.toLowerCase()}-focused programs to Coursera — taught the way the industry actually works.`;
  }
  return `${name} contributes content across video, articles, and podcasts on Coursera.`;
}

function featuredCourseTitleForCreator(entry: DirectoryEntry): string {
  const s0 = entry.specializations[0];
  if (s0) return s0;
  const ri = entry.recentItem;
  if (ri) {
    const idx = ri.indexOf(' · ');
    if (idx > 0) return ri.slice(0, idx).trim();
  }
  return 'Featured course';
}

/**
 * LOHP-style horizontal promo row: left copy column + right portrait stack
 * (Coursera LOHP side-by-side promo — Figma LOHP-Redesign node 5239:46253).
 */
const MeetCreatorsCarousel: React.FC<{
  creators: DirectoryEntry[];
  partnerLabel: string;
  onViewCourse: (courseTitle: string) => void;
  onOpenCreator?: (name: string) => void;
}> = ({ creators, partnerLabel, onViewCourse, onOpenCreator }) => {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeDot, setActiveDot] = useState(0);

  const creatorsKey = useMemo(() => creators.map((c) => c.name).join('\0'), [creators]);

  const updateActiveFromScroll = useCallback(() => {
    const root = scrollerRef.current;
    if (!root || creators.length === 0) return;
    const center = root.scrollLeft + root.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    [...root.children].forEach((ch, i) => {
      const el = ch as HTMLElement;
      const mid = el.offsetLeft + el.offsetWidth / 2;
      const d = Math.abs(center - mid);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    setActiveDot(best);
  }, [creators.length]);

  const scrollToCreatorIndex = useCallback((i: number) => {
    const root = scrollerRef.current;
    if (!root) return;
    const el = root.children[i] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
  }, []);

  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;
    updateActiveFromScroll();
    root.addEventListener('scroll', updateActiveFromScroll, { passive: true });
    window.addEventListener('resize', updateActiveFromScroll);
    return () => {
      root.removeEventListener('scroll', updateActiveFromScroll);
      window.removeEventListener('resize', updateActiveFromScroll);
    };
  }, [updateActiveFromScroll]);

  useEffect(() => {
    setActiveDot(0);
    scrollerRef.current?.scrollTo({ left: 0 });
  }, [creatorsKey]);

  if (creators.length === 0) return null;

  const pageCount = creators.length;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div
        ref={scrollerRef}
        className="flex min-w-0 gap-4 overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] snap-x snap-mandatory [&::-webkit-scrollbar]:hidden"
      >
        {creators.map((entry) => {
          const courseTitle = featuredCourseTitleForCreator(entry);
          const intro = entry.editorialBio ?? getEditorialBio(entry.name);
          return (
            <article
              key={entry.name}
              className="flex min-h-[188px] w-[min(100%,640px)] shrink-0 snap-start overflow-hidden rounded-[16px] border border-[var(--cds-color-grey-100)] shadow-[var(--cds-elevation-level1)] sm:min-w-[560px]"
            >
              <div
                className="flex min-w-0 flex-[1.15] flex-col justify-between gap-4 p-5 text-white"
                style={{
                  background: 'linear-gradient(145deg, #0056d2 0%, #0f172a 92%)',
                }}
              >
                <div className="min-w-0">
                  {onOpenCreator ? (
                    <button
                      type="button"
                      onClick={() => onOpenCreator(entry.name)}
                      className="w-full text-left cds-subtitle-lg text-white hover:underline"
                    >
                      {entry.name}
                    </button>
                  ) : (
                    <p className="cds-subtitle-lg text-white">{entry.name}</p>
                  )}
                  <p className="mt-1 line-clamp-3 cds-body-secondary text-white/90">{intro}</p>
                  <p className="mt-3 cds-body-tertiary text-white/70">
                    Teaches on Coursera with {partnerLabel}
                  </p>
                </div>
                <div>
                  <p className="mb-2 line-clamp-2 cds-subtitle-sm text-white/95">{courseTitle}</p>
                  <button
                    type="button"
                    onClick={() => onViewCourse(courseTitle)}
                    className="inline-flex items-center gap-2 rounded-[var(--cds-border-radius-100)] border border-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] px-3 py-2 cds-subtitle-sm text-[var(--cds-color-blue-700)] shadow-sm transition-colors hover:bg-[var(--cds-color-blue-25)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cds-color-blue-700)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                  >
                    View course
                    <Icons.ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
                  </button>
                </div>
              </div>
              <div className="relative hidden w-[min(38%,220px)] shrink-0 overflow-hidden sm:block">
                <div className="absolute -right-4 top-6 h-28 w-28 rotate-12 rounded-3xl bg-sky-400/25" aria-hidden />
                <div className="absolute bottom-6 right-8 h-24 w-24 -rotate-6 rounded-3xl bg-blue-500/20" aria-hidden />
                <div className="absolute inset-0 flex items-center justify-center pr-2">
                  <Avatar name={entry.name} size="lg" photoUrl={MEET_CREATOR_CAROUSEL_PORTRAIT[entry.name]} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {pageCount > 1 ? (
        <div className="flex h-5 w-full min-w-0 shrink-0 items-center justify-start">
          <div
            className="flex max-w-[120px] shrink-0 items-center gap-2"
            role="navigation"
            aria-label="Creators"
          >
            {creators.map((_, p) => (
              <button
                key={p}
                type="button"
                aria-current={p === activeDot ? 'page' : undefined}
                aria-label={`Creator ${p + 1} of ${pageCount}`}
                onClick={() => {
                  setActiveDot(p);
                  scrollToCreatorIndex(p);
                }}
                className={
                  p === activeDot
                    ? 'h-2 min-h-2 min-w-4 flex-1 rounded-full bg-[var(--cds-color-grey-975)] transition-colors'
                    : 'size-2 shrink-0 rounded-full bg-[var(--cds-color-grey-200)] transition-colors hover:bg-[var(--cds-color-grey-300)]'
                }
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
};

/**
 * Return 3 creators recommended for this profile, weighted by topic + group
 * overlap with the active partner. Eliminates the "every profile shows the
 * same 3 creators" problem of the previous SHARED_RECOMMENDED_CREATORS list.
 */
function getRecommendedFor(name: string): DirectoryEntry[] {
  const self = findDirectoryEntry(name);
  if (!self) return DIRECTORY.slice(0, 3);
  const scored = DIRECTORY
    .filter((e) => e.name !== name)
    .map((e) => {
      const topicOverlap = e.topics.filter((t) => self.topics.includes(t)).length;
      const groupOverlap = e.groups.filter((g) => self.groups.includes(g)).length;
      const specOverlap = e.specializations.filter((s) => self.specializations.includes(s)).length * 2;
      // Tiny boost for orgs when self is a person (and vice versa) — mix the surface.
      const kindBoost = e.kind !== self.kind ? 1 : 0;
      return { entry: e, score: topicOverlap + groupOverlap + specOverlap + kindBoost };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
  // Fall back to the highest-follower entries if nothing overlapped.
  if (scored.length === 0) {
    return [...DIRECTORY]
      .filter((e) => e.name !== name)
      .sort((a, b) => b.followerCount - a.followerCount)
      .slice(0, 3);
  }
  return scored.slice(0, 3).map(({ entry }) => entry);
}

/** Deterministic count in (2M, 3M) from partner name so it does not flicker on re-render. */
function stableHeroAudienceCount(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i += 1) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Integers strictly between 2_000_000 and 3_000_000.
  return 2_000_001 + ((h >>> 0) % 999_999);
}

export interface CreatorProfileProps {
  partnerName: string;
  onBack: () => void;
  onCourseClick?: (title: string) => void;
  /** When set, the user is logged out and follow / cohort actions should route to sign-in. */
  onRequireSignIn?: (prompt: string) => void;
  /** When set, "Recommended creators" entries route to that creator's profile. */
  onNavigateToCreator?: (name: string) => void;
}

/** Fixed brand palette so each partner has a recognizable color treatment. */
const PARTNER_THEMES: Record<string, { bg: string; accent: string }> = {
  Google: { bg: 'bg-[var(--cds-color-blue-700)]', accent: 'text-[var(--cds-color-blue-700)]' },
  IBM: { bg: 'bg-[var(--cds-color-blue-800)]', accent: 'text-[var(--cds-color-blue-800)]' },
  Microsoft: { bg: 'bg-[var(--cds-color-green-700)]', accent: 'text-[var(--cds-color-green-700)]' },
  Stanford: { bg: 'bg-[var(--cds-color-red-700)]', accent: 'text-[var(--cds-color-red-700)]' },
  Meta: { bg: 'bg-[var(--cds-color-pink-700)]', accent: 'text-[var(--cds-color-pink-700)]' },
  'University of London': { bg: 'bg-[var(--cds-color-yellow-700)]', accent: 'text-[var(--cds-color-yellow-700)]' },
  'University of Michigan': { bg: 'bg-[var(--cds-color-yellow-700)]', accent: 'text-[var(--cds-color-yellow-700)]' },
  'Andrew Ng': { bg: 'bg-[var(--cds-color-purple-950)]', accent: 'text-[var(--cds-color-purple-950)]' },
};

interface SampleProduct {
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  length: string;
  /** Marketing kind that drives the chip + thumbnail glyph. */
  kind: 'Course' | 'Specialization' | 'Professional Certificate' | 'Guided Project';
  rating: number; // out of 5
  reviews: string; // human-formatted
  learners: string; // human-formatted
  /** Thumbnail gradient hex pair. */
  gradient: [string, string];
  /** Material symbol for the thumbnail glyph. */
  glyph: string;
}

const SAMPLE_COURSES: SampleProduct[] = [
  {
    title: 'Foundations: Data, Data, Everywhere',
    level: 'Beginner',
    length: '4 weeks',
    kind: 'Course',
    rating: 4.8,
    reviews: '142K',
    learners: '2.1M',
    gradient: ['#0056d2', '#5b6cff'],
    glyph: 'monitoring',
  },
  {
    title: 'Generative AI for Data Scientists',
    level: 'Intermediate',
    length: '6 months',
    kind: 'Professional Certificate',
    rating: 4.7,
    reviews: '38K',
    learners: '624K',
    gradient: ['#5b3cff', '#a855f7'],
    glyph: 'auto_awesome',
  },
  {
    title: 'Python for Data Analysis',
    level: 'Beginner',
    length: '8 weeks',
    kind: 'Specialization',
    rating: 4.9,
    reviews: '92K',
    learners: '1.4M',
    gradient: ['#0e7490', '#22d3ee'],
    glyph: 'code',
  },
  {
    title: 'Advanced SQL for Analytics',
    level: 'Intermediate',
    length: '5 weeks',
    kind: 'Course',
    rating: 4.6,
    reviews: '21K',
    learners: '380K',
    gradient: ['#15803d', '#65a30d'],
    glyph: 'database',
  },
];

/** Listed offerings on Coursera; directory `contentCount`, else sample grid size. */
function getPlatformProgramCount(name: string): number {
  return findDirectoryEntry(name)?.contentCount ?? SAMPLE_COURSES.length;
}

// (Testimonial / buildTestimonials removed — old testimonials had Andrew Ng
// quoting himself on his own profile.)

const REAL_CREATOR_LOGOS: Record<string, string> = {
  Google: '/google-logo-9822%201.svg',
  'University of California, Davis': '/course2/UC-Davis-Emblem.png',
  'UC Davis': '/course2/UC-Davis-Emblem.png',
};

const IBM_8BAR_LOGO_SRC = '/ibm-8bar.svg';

/** Optional Unsplash portrait for MeetCreatorsCarousel large tile (right column). */
const MEET_CREATOR_CAROUSEL_PORTRAIT: Partial<Record<string, string>> = {
  'Maya Chen':
    'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=256&h=256&q=80',
};

const IBMLogoHero: React.FC = () => (
  <img
    src={IBM_8BAR_LOGO_SRC}
    alt=""
    role="presentation"
    className="mb-2 block h-[24pt] w-auto max-w-full object-contain object-left"
  />
);

const Avatar: React.FC<{ name: string; size?: 'lg' | 'md' | 'sm'; photoUrl?: string }> = ({
  name,
  size = 'lg',
  photoUrl,
}) => {
  const theme = PARTNER_THEMES[name] ?? { bg: 'bg-[var(--cds-color-blue-700)]', accent: '' };
  const sizeCls =
    size === 'lg'
      ? 'h-24 w-24 cds-title-md'
      : size === 'md'
      ? 'h-12 w-12 cds-subtitle-md'
      : 'h-9 w-9 cds-subtitle-sm';
  const realLogo = REAL_CREATOR_LOGOS[name];
  if (realLogo) {
    return (
      <span className={`flex shrink-0 items-center justify-center rounded-full bg-white border-2 border-white shadow-sm p-2 ${sizeCls}`}>
        <img src={realLogo} alt={`${name} logo`} className="h-full w-full object-contain" />
      </span>
    );
  }
  if (photoUrl) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white shadow-sm ring-1 ring-black/5 ${sizeCls}`}
      >
        <img src={photoUrl} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
      </span>
    );
  }
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full text-[var(--cds-color-white)] ${theme.bg} ${sizeCls}`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
};

/** Re-label a feed video card so the profile partner reads as the publisher (e.g. IBM’s feed). */
function videoPlaceholderAttributedToPartner(item: FeedPlaceholderItem, partner: string): FeedPlaceholderItem {
  if (item.type !== 'video') return item;
  const prev = item.clipCreatorName;
  const subtitle =
    prev && item.subtitle.includes(prev) ? item.subtitle.split(prev).join(partner) : item.subtitle;
  return { ...item, clipCreatorName: partner, subtitle };
}

const FormatBadge: React.FC<{ type: FeedPlaceholderItem['type'] }> = ({ type }) => {
  const map = {
    video: { label: 'Video', cls: 'bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-800)]' },
    article: { label: 'Article', cls: 'bg-[var(--cds-color-green-100)] text-[var(--cds-color-green-700)]' },
    podcast: { label: 'Podcast', cls: 'bg-[var(--cds-color-yellow-50)] text-[var(--cds-color-yellow-700)]' },
  } as const;
  const m = map[type];
  return (
    <span className={`px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] ${m.cls}`}>
      {m.label}
    </span>
  );
};

const ContentCard: React.FC<{ item: FeedPlaceholderItem; onClick?: () => void }> = ({ item, onClick }) => {
  // Stable simulated reaction count + thumbnail tint per item.
  const h = useMemo(() => {
    let n = 2166136261;
    for (let i = 0; i < item.title.length; i += 1) {
      n ^= item.title.charCodeAt(i);
      n = Math.imul(n, 16777619);
    }
    return n >>> 0;
  }, [item.title]);
  const reactions = 18 + (h & 0x1ff);
  const tints = [
    'from-[var(--cds-color-blue-700)] to-[var(--cds-color-purple-950)]',
    'from-[var(--cds-color-pink-700)] to-[var(--cds-color-yellow-700)]',
    'from-[var(--cds-color-green-700)] to-[var(--cds-color-blue-700)]',
    'from-[var(--cds-color-purple-950)] to-[var(--cds-color-pink-700)]',
    'from-[var(--cds-color-yellow-700)] to-[var(--cds-color-red-700)]',
  ];
  const tint = tints[h % tints.length];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className="text-left rounded-[var(--cds-border-radius-200)] overflow-hidden border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] hover:border-[var(--cds-color-blue-700)] hover:shadow-[var(--cds-elevation-level1)] transition-all disabled:cursor-default flex flex-col"
    >
      {/* Faux media — gradient banner that mimics a thumbnail or audio waveform */}
      <div className={`relative aspect-video bg-gradient-to-br ${tint}`}>
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            backgroundImage:
              item.type === 'podcast'
                ? 'repeating-linear-gradient(90deg, rgba(255,255,255,0.6) 0 2px, transparent 2px 6px)'
                : 'radial-gradient(circle at 30% 50%, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: item.type === 'podcast' ? '8px 100%' : '14px 14px',
          }}
        />
        <div className="absolute top-2 left-2">
          <FormatBadge type={item.type} />
        </div>
        {item.type === 'video' || item.type === 'podcast' ? (
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[var(--cds-color-grey-975)] shadow-sm">
              ▶
            </span>
          </span>
        ) : null}
        <span className="absolute bottom-2 right-2 cds-body-tertiary text-white bg-black/45 backdrop-blur-[2px] px-2 py-0.5 rounded-[var(--cds-border-radius-50)]">
          {item.meta}
        </span>
      </div>
      <div className="p-3 flex-1 flex flex-col gap-1">
        {/* Social context tags — cohort, trending, hashtags */}
        {(item.socialContextTags ?? []).length > 0 ? (
          <div className="flex flex-wrap gap-1 mb-1">
            {(item.socialContextTags ?? []).slice(0, 2).map((tag) => {
              const isTrending = tag.startsWith('trending in');
              const isHashtag = tag.startsWith('#');
              return (
                <span
                  key={tag}
                  className={`inline-flex items-center rounded-[var(--cds-border-radius-400)] px-2 py-0.5 cds-body-tertiary ${
                    isTrending
                      ? 'bg-[var(--cds-color-green-25,var(--cds-color-grey-50))] text-[var(--cds-color-green-700)]'
                      : isHashtag
                      ? 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)]'
                      : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)]'
                  }`}
                >
                  {isTrending && (
                    <span className="material-symbols-rounded mr-0.5" style={{ fontSize: '11px' }}>trending_up</span>
                  )}
                  {tag}
                </span>
              );
            })}
          </div>
        ) : null}
        <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] line-clamp-2">{item.title}</p>
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] line-clamp-2">{item.subtitle}</p>
        <div className="flex items-center justify-between gap-2 cds-body-tertiary text-[var(--cds-color-grey-600)] mt-auto pt-2">
          <span className="inline-flex items-center gap-1">
            <span aria-hidden>🙂</span>
            <span className="tabular-nums">{reactions}</span>
            <span>reactions</span>
          </span>
          {item.clipCreatorName ? (
            <span className="truncate cds-body-tertiary text-[var(--cds-color-grey-700)]">
              {item.clipCreatorName}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
};

/** Same portrait tile + horizontal scroller pattern as Home MiniFeed. */
const PROFILE_FEED_TILE_CLASS =
  'flex h-[400px] w-[185px] shrink-0 flex-col overflow-hidden rounded-[16px] border border-[var(--cds-color-neutral-disabled-weak)] bg-[var(--cds-color-white)] text-left transition-colors hover:border-[var(--cds-color-grey-200)]';

const ProfileFeedVideoRail: React.FC<{
  items: FeedPlaceholderItem[];
  onCreatorClick?: (name: string) => void;
}> = ({ items, onCreatorClick }) => {
  const { isSaved, toggleSave, feedClipStableId } = useFeedSavedClips();
  const railRef = useRef<HTMLDivElement | null>(null);
  const [sectionFullyOnScreen, setSectionFullyOnScreen] = useState(false);
  const [hoveredVideoIndex, setHoveredVideoIndex] = useState<number | null>(null);
  const [clipUnmuted, setClipUnmuted] = useState(false);

  const firstVideoIndex = useMemo(() => items.findIndex((it) => it.type === 'video'), [items]);

  const dataScienceLensActive = useMemo(
    () => DEFAULT_FEED_DISCIPLINE_SLUGS.includes(DATA_SCIENCE_DISCIPLINE_SLUG),
    []
  );

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;

    const update = () => {
      setSectionFullyOnScreen(isFeedElementFullyVisible(el));
    };

    const obs = new IntersectionObserver(update, {
      root: null,
      threshold: Array.from({ length: 21 }, (_, i) => i / 20),
    });
    obs.observe(el);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('scroll', update, { passive: true });
      vv.addEventListener('resize', update);
    }
    update();

    return () => {
      obs.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      if (vv) {
        vv.removeEventListener('scroll', update);
        vv.removeEventListener('resize', update);
      }
    };
  }, []);

  return (
    <div
      ref={railRef}
      className="flex min-h-0 min-w-0 gap-4 overflow-x-auto overflow-y-clip [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-nowrap sm:overflow-x-clip [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item, i) => {
        if (item.type !== 'video') return null;
        const clipSrc = getMiniFeedClipSrc(i, dataScienceLensActive);
        const isActiveVideoSegment =
          hoveredVideoIndex !== null ? hoveredVideoIndex === i : firstVideoIndex === i;
        const clipId = feedClipStableId(item, clipSrc);
        const saved = isSaved(clipId);
        const videoFrameClass =
          'relative h-full w-full min-h-0 overflow-hidden bg-[var(--cds-color-white)] group';

        return (
          <div key={`${item.title}-${i}`} className={`${PROFILE_FEED_TILE_CLASS} cursor-default`}>
            <div
              className={videoFrameClass}
              onMouseEnter={() => {
                if (sectionFullyOnScreen) setHoveredVideoIndex(i);
              }}
              onMouseLeave={() => {
                setHoveredVideoIndex((h) => (h === i ? null : h));
                setClipUnmuted(false);
              }}
            >
              <FeedClipVideoPreview
                sectionActive={sectionFullyOnScreen}
                isActiveSegment={isActiveVideoSegment}
                segmentNonce={0}
                userUnmuted={clipUnmuted}
                onToggleMute={() => setClipUnmuted((m) => !m)}
                src={clipSrc}
                reelInfoItem={item}
                reelInfoShowCaption={false}
                reelInfoShowHashtagTags={false}
                saveControl={{
                  saved,
                  onToggle: () => toggleSave(item, clipSrc),
                }}
                onCreatorClick={onCreatorClick}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const HeroVideoPreviewCard: React.FC<{
  partnerName: string;
  brandHex: string;
  onOpenPreview: () => void;
}> = ({ partnerName, brandHex, onOpenPreview }) => (
  <button
    type="button"
    onClick={onOpenPreview}
    className="group relative w-full overflow-hidden rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-grey-900)] shadow-[var(--cds-elevation-level2)] aspect-video text-left transition-shadow hover:shadow-[var(--cds-elevation-level3)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cds-color-blue-700)] focus-visible:ring-offset-2"
    aria-label={`Watch preview video for ${partnerName}`}
  >
    <div
      className="absolute inset-0 opacity-90 transition-opacity group-hover:opacity-100"
      style={{
        background: `linear-gradient(135deg, ${brandHex} 0%, #0f172a 55%, #020617 100%)`,
      }}
      aria-hidden
    />
    <div
      className="absolute inset-0 pointer-events-none opacity-30"
      style={{
        backgroundImage:
          'radial-gradient(circle at 22% 32%, rgba(255,255,255,0.4) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
      aria-hidden
    />
    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" aria-hidden />
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-white">
      <span
        className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-[var(--cds-color-grey-975)] shadow-lg ring-2 ring-white/50 transition-transform group-hover:scale-105 md:h-16 md:w-16"
        aria-hidden
      >
        <span className="material-symbols-rounded translate-x-0.5" style={{ fontSize: 42 }}>
          play_arrow
        </span>
      </span>
      <span className="cds-body-secondary font-medium tracking-wide text-white drop-shadow-md">Watch preview</span>
    </div>
  </button>
);

// (RecommendedCreator / RecommendedChallenge / SHARED_RECOMMENDED_CREATORS /
//  SHARED_RECOMMENDED_CHALLENGES / RecommendedByCreator removed — the
//  active profile uses getRecommendedFor(name) now.)


export const CreatorProfile: React.FC<CreatorProfileProps> = ({
  partnerName,
  onBack,
  onCourseClick,
  onRequireSignIn,
  onNavigateToCreator,
}) => {
  const theme = PARTNER_THEMES[partnerName] ?? { bg: 'bg-[var(--cds-color-blue-700)]', accent: 'text-[var(--cds-color-blue-700)]' };
  const { isLoggedIn } = useAuth();
  const { isFollowed, toggleFollow } = useFollowedCreators();
  const [showCohortPrompt, setShowCohortPrompt] = useState(false);
  const [videoPreviewOpen, setVideoPreviewOpen] = useState(false);
  const [cohortJoined, setCohortJoined] = useState<Record<string, boolean>>({});
  const [enrolledCourses, setEnrolledCourses] = useState<Set<string>>(new Set());
  const toggleCourseEnrolled = (title: string) =>
    setEnrolledCourses((prev) => {
      const next = new Set(prev);
      next.has(title) ? next.delete(title) : next.add(title);
      return next;
    });

  const allStreamItems = useMemo(() => {
    const cohortIds = Array.from(
      new Set<FeedCohortId>([...JOINED_FEED_COHORT_IDS, ...JOINABLE_FEED_COHORT_IDS])
    );
    return getAllStreamFeedPlaceholderItems(cohortIds);
  }, []);

  const createdByItems = useMemo(() => {
    const matches = allStreamItems.filter(
      (it) => it.clipCreatorName && it.clipCreatorName === partnerName
    );
    if (matches.length > 0) return matches.slice(0, 8);
    // Fallback: if no items match, give them the first few items as a stand-in.
    return allStreamItems.slice(0, 6);
  }, [allStreamItems, partnerName]);

  /** IBM profile: same first four video placeholders as Home MiniFeed, attributed to IBM. */
  const profileFeedItems = useMemo(() => {
    if (partnerName !== 'IBM') return createdByItems;
    return getMiniFeedSequentialVideoPlaceholders()
      .slice(0, 4)
      .map((it) => videoPlaceholderAttributedToPartner(it, partnerName));
  }, [partnerName, createdByItems]);

  const highlightedItems = useMemo(() => {
    return allStreamItems.filter((it) => it.clipCreatorName !== partnerName).slice(0, 8);
  }, [allStreamItems, partnerName]);

  const hostedLiveEvents = useMemo(
    () => SAMPLE_LIVE_EVENTS.filter((e) => e.host === partnerName),
    [partnerName]
  );

  const profileChallenges = useMemo<ProfilePromoChallenge[]>(
    () => [
      {
        id: 'sql-streak',
        name: '7-day SQL streak',
        desc: 'Run one SQL query a day for a week.',
        joiners: '2,418',
        kind: 'Hosted',
        thumbnailUrl:
          'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=120&h=120&q=80',
      },
      {
        id: 'portfolio-14',
        name: 'Build a portfolio in 14 days',
        desc: 'Ship a public data project — guided checkpoints daily.',
        joiners: '1,072',
        kind: 'Hosted',
        thumbnailUrl:
          'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=120&h=120&q=80',
      },
      {
        id: 'ai-pms-may',
        name: 'AI for PMs (May cohort)',
        desc: 'Reading + discussion thread, peer review at week 2.',
        joiners: '634',
        kind: 'Hosted',
        thumbnailUrl:
          'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=120&h=120&q=80',
      },
    ],
    []
  );

  const meetCreators = useMemo(() => {
    const primary = getRecommendedFor(partnerName);
    const seen = new Set<string>([partnerName]);
    const out: DirectoryEntry[] = [];
    for (const e of primary) {
      if (seen.has(e.name)) continue;
      seen.add(e.name);
      out.push(e);
    }
    const filler = [...DIRECTORY]
      .filter((e) => !seen.has(e.name))
      .sort((a, b) => b.followerCount - a.followerCount);
    for (const e of filler) {
      seen.add(e.name);
      out.push(e);
      if (out.length >= 6) break;
    }
    let list = out.slice(0, 6).filter((e) => e.name !== 'Andrew Ng');
    const maya = DIRECTORY.find((d) => d.name === 'Maya Chen');
    if (maya && !list.some((e) => e.name === 'Maya Chen')) {
      list = [maya, ...list];
    }
    if (list.length < 6) {
      const seen2 = new Set([partnerName, ...list.map((e) => e.name), 'Andrew Ng']);
      for (const e of [...DIRECTORY].sort((a, b) => b.followerCount - a.followerCount)) {
        if (seen2.has(e.name)) continue;
        seen2.add(e.name);
        list.push(e);
        if (list.length >= 6) break;
      }
    }
    return list.slice(0, 6);
  }, [partnerName]);

  // visibleItems retained for potential future use (currently shows createdByItems only)
  // const visibleItems = createdByItems;
  const isFollowing = isFollowed(partnerName);
  const heroAudienceCount = useMemo(() => stableHeroAudienceCount(partnerName), [partnerName]);
  const platformProgramCount = useMemo(() => getPlatformProgramCount(partnerName), [partnerName]);
  const cohortName = `#${partnerName.replace(/\s+/g, '')}-learners`;
  const coderCommunityTag = `#${partnerName.replace(/\s+/g, '')}-Coders`;
  const careerCohortTag = partnerName === 'IBM' ? '#watsongroup' : '#CareerSwitchers';

  // Multiple cohorts for this creator
  const creatorCohorts = [
    {
      id: 'main',
      name: cohortName,
      members: '12,418',
      focus: 'Latest content & updates',
      description: `Follow ${partnerName} for the big picture: new programs, feed drops, and challenge windows. It is the fastest way to hear what is shipping next without digging through the catalog.`,
    },
    {
      id: 'aipowered',
      name: coderCommunityTag,
      members: '8,204',
      focus: 'AI & ML exploration',
      description:
        'For builders who want to go beyond lectures—share experiments, compare approaches, and debug models with peers who are learning in public.',
    },
    {
      id: 'career',
      name: careerCohortTag,
      members: '5,671',
      focus: 'Career switching paths',
      description:
        partnerName === 'IBM'
          ? 'Oriented toward cloud, data, and AI career moves with IBM’s stack in mind. Swap study plans, interview stories, and how you are turning projects into proof for recruiters.'
          : 'A peer group for career changers mapping coursework to real roles. Trade portfolio feedback, interview prep, and honest notes on what actually moved the needle.',
    },
  ];

  const requireAuth = (prompt: string, fn: () => void) => {
    if (!isLoggedIn && onRequireSignIn) {
      onRequireSignIn(prompt);
      return;
    }
    fn();
  };

  const editorialBio = getEditorialBio(partnerName);
  const brandHex = useMemo(() => findDirectoryEntry(partnerName)?.brand ?? '#0056d2', [partnerName]);

  useEffect(() => {
    if (!videoPreviewOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVideoPreviewOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [videoPreviewOpen]);

  return (
    <>
    <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--cds-color-white)]">
      {hostedLiveEvents.length > 0 || profileChallenges.length > 0 ? (
        <LiveEventTopBanner
          events={hostedLiveEvents}
          challenges={profileChallenges}
          partnerName={partnerName}
          onSaveSeat={(event) => {
            requireAuth(`Sign in to save your seat for ${event.title}.`, () => {});
          }}
          onJoinChallenge={(c) => {
            requireAuth(`Sign in to join the ${c.name} challenge.`, () => {});
          }}
        />
      ) : null}
      {/* Hero — light grey wash top → white; brand color stays on the accent stripe + logo + Follow. */}
      <section className="relative border-b border-[var(--cds-color-grey-100)] bg-gradient-to-b from-[var(--cds-color-grey-50)] to-[var(--cds-color-white)]">
        {/* Brand-colored top accent stripe — 6px tall, full bleed. */}
        <div
          className="absolute top-0 left-0 right-0 h-1.5"
          style={{ backgroundColor: findDirectoryEntry(partnerName)?.brand ?? '#0056d2' }}
          aria-hidden
        />
        <div className="relative max-w-[1200px] mx-auto px-4 md:px-8 pt-8 pb-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 cds-body-secondary text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-blue-700)] mb-6"
          >
            <Icons.ChevronLeft className="w-4 h-4" />
            Back
          </button>
          <div className="mb-2 flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between lg:gap-10">
            <div className="flex min-w-0 flex-1 flex-col gap-6 md:flex-row md:items-start">
              {partnerName !== 'IBM' ? <Avatar name={partnerName} size="lg" /> : null}
              <div className="min-w-0 flex-1">
                {partnerName === 'IBM' ? <IBMLogoHero /> : null}
                {partnerName === 'IBM' ? (
                  <h1 className="sr-only">{partnerName}</h1>
                ) : (
                  <h1 className="cds-title-lg text-[var(--cds-color-grey-975)] mb-2">{partnerName}</h1>
                )}
                <p className="cds-body-tertiary uppercase tracking-wide text-[var(--cds-color-grey-600)] mb-2">
                  {findDirectoryEntry(partnerName)?.kind === 'people' ? 'Creator' : partnerName}
                </p>
                <p className="cds-body-secondary text-[var(--cds-color-grey-700)] max-w-2xl mb-4 font-normal leading-relaxed">
                  {editorialBio}
                </p>
                {/* Follow + audience / catalog stats — stacked so the control
                    does not run into long numeric copy on narrow viewports. */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                  <div className="shrink-0">
                    <FollowButton
                      isFollowed={isFollowing}
                      onClick={() => requireAuth(`Sign in to follow ${partnerName}.`, () => {
                        if (!isFollowing) {
                          toggleFollow(partnerName);
                          setShowCohortPrompt(true);
                        } else {
                          toggleFollow(partnerName);
                        }
                      })}
                      size="lg"
                      ariaLabel={`${isFollowing ? 'Unfollow' : 'Follow'} ${partnerName}`}
                    />
                  </div>
                  <div className="flex min-w-0 flex-col gap-1 border-t border-[var(--cds-color-grey-100)] pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                    <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                      <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)] tabular-nums">
                        {heroAudienceCount.toLocaleString()}
                      </span>{' '}
                      followers
                    </p>
                    <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                      <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)] tabular-nums">
                        {platformProgramCount.toLocaleString()}
                      </span>{' '}
                      courses and programs on Coursera
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="mx-auto w-full max-w-md shrink-0 lg:mx-0 lg:mt-0 lg:w-[min(100%,380px)]">
              <HeroVideoPreviewCard
                partnerName={partnerName}
                brandHex={brandHex}
                onOpenPreview={() => setVideoPreviewOpen(true)}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-10">
        {meetCreators.length > 0 ? (
          <section className="mb-10" aria-labelledby="meet-creators-heading">
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <h2 id="meet-creators-heading" className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">
                Meet the creators
              </h2>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
                Instructors and partners behind learning paths with {partnerName}
              </p>
            </div>
            <MeetCreatorsCarousel
              creators={meetCreators}
              partnerLabel={partnerName}
              onViewCourse={(title) => onCourseClick?.(title)}
              onOpenCreator={onNavigateToCreator}
            />
          </section>
        ) : null}

        {/* Courses catalog — above challenges */}
        <section className="mb-10">
          <div className="flex items-end justify-between gap-3 mb-4">
            <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">Courses by {partnerName}</h2>
            <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{platformProgramCount} programs</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {SAMPLE_COURSES.map((course) => {
              const enrolled = enrolledCourses.has(course.title);
              return (
                <div key={course.title} className="flex flex-col rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] overflow-hidden hover:border-[var(--cds-color-grey-200)] hover:shadow-[var(--cds-elevation-level1)] transition-all">
                  <button type="button" onClick={() => onCourseClick?.(course.title)} className="flex-1 text-left">
                    <div className="relative h-28 flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${course.gradient[0]} 0%, ${course.gradient[1]} 100%)` }}>
                      <div className="absolute inset-0 opacity-25 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 25% 30%, rgba(255,255,255,0.4) 1.5px, transparent 1.5px), radial-gradient(circle at 75% 70%, rgba(255,255,255,0.3) 1.5px, transparent 1.5px)', backgroundSize: '28px 28px, 20px 20px' }} aria-hidden />
                      <span className="material-symbols-rounded text-white relative" style={{ fontSize: '40px' }} aria-hidden>{course.glyph}</span>
                      <span className="absolute top-2 left-2 inline-flex items-center px-2 py-0.5 rounded-[var(--cds-border-radius-50)] bg-white text-[var(--cds-color-grey-975)] cds-body-tertiary">{course.kind}</span>
                    </div>
                    <div className="px-4 pt-4 pb-0">
                      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] line-clamp-2 mb-1">{course.title}</p>
                      <p className="cds-body-tertiary text-[var(--cds-color-grey-700)] mb-2 truncate">{partnerName}</p>
                      <div className="flex items-center gap-1 cds-body-tertiary text-[var(--cds-color-grey-900)] mb-1">
                        <span className="material-symbols-rounded text-[var(--cds-color-yellow-700)]" style={{ fontSize: '14px' }} aria-hidden>star</span>
                        <span className="cds-subtitle-sm">{course.rating.toFixed(1)}</span>
                        <span className="text-[var(--cds-color-grey-600)]">({course.reviews} reviews)</span>
                      </div>
                      <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{course.level} · {course.length} · {course.learners} learners</p>
                    </div>
                  </button>
                  <div className="p-[12pt]">
                    <button type="button" onClick={() => requireAuth(`Sign in to enroll in ${course.title}.`, () => toggleCourseEnrolled(course.title))} aria-pressed={enrolled} className={`w-full inline-flex items-center justify-center gap-1.5 rounded-[var(--cds-border-radius-100)] px-3 py-2 cds-action-secondary transition-colors ${enrolled ? 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] border border-[var(--cds-color-grey-200)]' : 'bg-[var(--cds-color-blue-700)] text-white hover:bg-[var(--cds-color-blue-800)]'}`}>
                      <span className="material-symbols-rounded" style={{ fontSize: '15px' }}>{enrolled ? 'check_circle' : 'school'}</span>
                      {enrolled ? 'Enrolled' : 'Enroll'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Challenges — after courses grid. Action-oriented with a join CTA. */}
        <section className="mb-10">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-3">Challenges</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {profileChallenges.map((c) => (
              <article
                key={c.id}
                className="relative rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 flex flex-col gap-2"
              >
                {c.thumbnailUrl ? (
                  <div className="pointer-events-none absolute top-3 right-3" aria-hidden>
                    <img
                      src={c.thumbnailUrl}
                      alt=""
                      className="h-11 w-11 rounded-[var(--cds-border-radius-100)] object-cover ring-2 ring-[var(--cds-color-white)] shadow-sm"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                ) : null}
                <div className={`flex min-w-0 flex-col gap-2 ${c.thumbnailUrl ? 'pr-16' : ''}`}>
                  <span className="self-start px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-800)]">
                    Hosted by {partnerName}
                  </span>
                  <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{c.name}</p>
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{c.desc}</p>
                </div>
                <div className="mt-auto flex w-full min-w-0 items-center justify-between gap-2">
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-700)] min-w-0">
                    <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{c.joiners}</span> in this challenge
                  </p>
                  <button
                    type="button"
                    onClick={() => requireAuth(`Sign in to join the ${c.name} challenge.`, () => {})}
                    className="cds-action-secondary shrink-0 text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-3 py-1.5 hover:bg-[var(--cds-color-blue-25)]"
                  >
                    Join challenge
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>


        {/* Item 2B reorder: partner feed follows courses + challenges. */}
        <section className="mb-10">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-2">{`${partnerName}'s feed`}</h2>
          <p className="cds-body-secondary text-[var(--cds-color-grey-700)] mb-4">
            Original videos, articles, and podcast episodes from {partnerName}.
          </p>
          {profileFeedItems.length === 0 ? (
            <div className="rounded-[var(--cds-border-radius-200)] border border-dashed border-[var(--cds-color-grey-200)] p-8 text-center">
              <p className="cds-body-primary text-[var(--cds-color-grey-700)]">No original content yet.</p>
            </div>
          ) : profileFeedItems.every((it) => it.type === 'video') ? (
            <div className="rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] p-4 sm:p-5 text-left">
              <ProfileFeedVideoRail items={profileFeedItems} onCreatorClick={onNavigateToCreator} />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {profileFeedItems.map((item, i) => (
                <ContentCard key={`${item.title}-${i}`} item={item} />
              ))}
            </div>
          )}
        </section>

        {/* Cohorts — demoted from "first thing you see" to after content has
            established context. Item 2B reorder. */}
        <section className="mb-10">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-3">Cohorts</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {creatorCohorts.map((cohort) => (
              <div
                key={cohort.id}
                className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 flex flex-col gap-2"
              >
                <p className={`cds-subtitle-sm ${theme.accent}`}>{cohort.name}</p>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] leading-relaxed">{cohort.description}</p>
                <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                  <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{cohort.members}</span> members · {cohort.focus}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    requireAuth(`Sign in to join ${cohort.name}.`, () =>
                      setCohortJoined((prev) => ({ ...prev, [cohort.id]: !prev[cohort.id] }))
                    )
                  }
                  className={`cds-action-secondary rounded-[var(--cds-border-radius-100)] px-3 py-1.5 self-start transition-colors ${
                    cohortJoined[cohort.id]
                      ? 'text-[var(--cds-color-grey-700)] bg-[var(--cds-color-grey-50)] border border-[var(--cds-color-grey-100)]'
                      : 'text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)]'
                  }`}
                >
                  {cohortJoined[cohort.id] ? 'Joined ✓' : 'Join cohort'}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Similar creators — Items 2D + 2E consolidated.
            Replaces the previous "Recommended creators" (always-same-3) and
            "Also viewed" (duplicate). Now per-creator via getRecommendedFor,
            weighted by topic + group + specialization overlap. */}
        {onNavigateToCreator && (
          <section className="mb-10">
            <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-1">Similar creators</h2>
            <p className="cds-body-secondary text-[var(--cds-color-grey-700)] mb-4">
              Other creators learners following {partnerName} also follow.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {getRecommendedFor(partnerName).map((e) => {
                const sim = isFollowed(e.name);
                const initials = e.kind === 'orgs' ? (e.logoLabel ?? e.name).slice(0, 2) : e.name.slice(0, 2);
                return (
                  <div key={e.name} className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 flex items-center gap-3 hover:border-[var(--cds-color-grey-200)] hover:shadow-[var(--cds-elevation-level1)] transition-all">
                    <button type="button" onClick={() => onNavigateToCreator(e.name)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--cds-border-radius-100)] text-white cds-subtitle-sm"
                        style={{ backgroundColor: e.brand }}
                      >
                        {initials.toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] truncate">{e.name}</p>
                        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] line-clamp-1">{e.blurb}</p>
                      </div>
                    </button>
                    <FollowButton
                      isFollowed={sim}
                      onClick={() => requireAuth(`Sign in to follow ${e.name}.`, () => toggleFollow(e.name))}
                      size="sm"
                      className="shrink-0"
                      ariaLabel={`${sim ? 'Unfollow' : 'Follow'} ${e.name}`}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        )}

      </div>
    </div>
    {/* Hero video preview — expanded dialog (prototype; no streaming asset). */}
    {videoPreviewOpen && (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="video-preview-title"
        onClick={() => setVideoPreviewOpen(false)}
      >
        <div
          className="w-full max-w-lg overflow-hidden rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] shadow-[var(--cds-elevation-level3)]"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="relative aspect-video"
            style={{
              background: `linear-gradient(135deg, ${brandHex} 0%, #0f172a 55%, #020617 100%)`,
            }}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-white">
              <span className="material-symbols-rounded opacity-90" style={{ fontSize: 56 }} aria-hidden>
                play_circle
              </span>
              <p id="video-preview-title" className="cds-subtitle-md px-4 text-center">
                Watch preview · {partnerName}
              </p>
              <p className="cds-body-tertiary max-w-sm text-center text-white/85">
                In a full build, the course or partner trailer would play here. Close to return to the profile.
              </p>
            </div>
          </div>
          <div className="flex justify-end border-t border-[var(--cds-color-grey-100)] p-4">
            <button
              type="button"
              onClick={() => setVideoPreviewOpen(false)}
              className="cds-action-secondary rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-blue-700)] px-4 py-2 text-white hover:bg-[var(--cds-color-blue-800)]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    )}
    {/* Follow → cohort prompt modal */}
    {showCohortPrompt && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--cds-color-utility-overlay,rgba(0,0,0,0.5))]" role="dialog" aria-modal="true" aria-label="Join cohort">
        <div className="bg-[var(--cds-color-white)] rounded-[var(--cds-border-radius-200)] shadow-[var(--cds-elevation-level3)] p-6 max-w-sm w-full mx-4">
          <div className="flex items-center gap-3 mb-3">
            {partnerName === 'IBM' ? (
              <img
                src={IBM_8BAR_LOGO_SRC}
                alt=""
                role="presentation"
                className="h-10 w-auto max-w-[120px] shrink-0 object-contain object-left"
              />
            ) : (
              <Avatar name={partnerName} size="md" />
            )}
            <div>
              <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">You're now following {partnerName}!</p>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">Want to join their learner cohort?</p>
            </div>
          </div>
          <p className="cds-body-secondary text-[var(--cds-color-grey-700)] mb-5">
            Connect with <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">12,418 members</span> in {cohortName} — ask questions, share progress, and stay motivated together.
          </p>
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setShowCohortPrompt(false)} className="cds-action-secondary px-4 py-2 rounded-[var(--cds-border-radius-100)] text-[var(--cds-color-grey-700)] bg-[var(--cds-color-grey-50)] border border-[var(--cds-color-grey-100)] hover:bg-[var(--cds-color-grey-100)]">
              Maybe later
            </button>
            <button type="button" onClick={() => { setCohortJoined((prev) => ({ ...prev, main: true })); setShowCohortPrompt(false); }} className="cds-action-secondary px-4 py-2 rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-blue-700)] text-white hover:bg-[var(--cds-color-blue-800)]">
              Join cohort
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
};
