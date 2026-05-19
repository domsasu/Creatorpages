import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, animate, motion, useReducedMotion } from 'framer-motion';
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
import {
  DATA_SCIENCE_DISCIPLINE_SLUG,
  getHeroCourseVideos,
  getOrgHeroPreviewVideoSrc,
  getProfileHeroPreviewVideoSrc,
  type HeroCourseVideo,
} from '../constants/feedPreviewVideos';
import {
  LiveEventBlock,
  LiveEventTopBanner,
  SAMPLE_LIVE_EVENTS,
  formatChallengeStartLabel,
  type ProfilePromoChallenge,
} from './feed/LiveEventBlock';
import { AskEndOfFeedCard } from './feed/AskEndOfFeedCard';
import { DIRECTORY, type DirectoryEntry } from './CreatorsDirectory';
import { FollowButton } from './FollowButton';
import { FeedClipVideoPreview } from './feed/FeedClipVideoPreview';
import { HeroVideoPlayerModal } from './HeroVideoPlayerModal';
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


const CoursesCatalogCarousel: React.FC<{
  courses: SampleProduct[];
  partnerName: string;
  enrolledCourses: Set<string>;
  onCourseClick?: (title: string) => void;
  onEnroll: (title: string) => void;
}> = ({ courses, partnerName, enrolledCourses, onCourseClick, onEnroll }) => {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeDot, setActiveDot] = useState(0);
  const coursesKey = useMemo(() => courses.map((c) => c.title).join('\0'), [courses]);

  const updateActiveFromScroll = useCallback(() => {
    const root = scrollerRef.current;
    if (!root || courses.length === 0) return;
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
  }, [courses.length]);

  const scrollToCourseIndex = useCallback((i: number) => {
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
  }, [coursesKey]);

  if (courses.length === 0) return null;

  const pageCount = courses.length;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div
        ref={scrollerRef}
        className="grid min-w-0 grid-flow-col auto-cols-[100%] gap-4 overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] snap-x snap-mandatory md:auto-cols-[calc((100%-1rem)/2)] lg:auto-cols-[calc((100%-3*1rem)/4)] [&::-webkit-scrollbar]:hidden"
      >
        {courses.map((course) => {
          const enrolled = enrolledCourses.has(course.title);
          return (
            <div
              key={course.title}
              className="flex min-w-0 snap-start flex-col overflow-hidden rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] transition-all hover:border-[var(--cds-color-grey-200)] hover:shadow-[var(--cds-elevation-level1)]"
            >
              <button type="button" onClick={() => onCourseClick?.(course.title)} className="flex-1 text-left">
                <div className="relative h-28 overflow-hidden">
                  <img
                    src={course.coverImage}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent"
                    aria-hidden
                  />
                  <span className="absolute top-2 left-2 inline-flex items-center rounded-[var(--cds-border-radius-50)] bg-white/95 px-2 py-0.5 cds-body-tertiary text-[var(--cds-color-grey-975)] shadow-sm">
                    {course.kind}
                  </span>
                </div>
                <div className="px-4 pt-4 pb-0">
                  <p className="cds-subtitle-sm mb-1 line-clamp-2 text-[var(--cds-color-grey-975)]">{course.title}</p>
                  <p className="cds-body-tertiary mb-2 truncate text-[var(--cds-color-grey-700)]">{partnerName}</p>
                  <div className="mb-1 flex items-center gap-1 cds-body-tertiary text-[var(--cds-color-grey-900)]">
                    <span className="material-symbols-rounded text-[var(--cds-color-yellow-700)]" style={{ fontSize: '14px' }} aria-hidden>
                      star
                    </span>
                    <span className="cds-subtitle-sm">{course.rating.toFixed(1)}</span>
                    <span className="text-[var(--cds-color-grey-600)]">({course.reviews} reviews)</span>
                  </div>
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
                    {course.level} · {course.length} · {course.learners} learners
                  </p>
                </div>
              </button>
              <div className="p-[12pt]">
                <button
                  type="button"
                  onClick={() => onEnroll(course.title)}
                  aria-pressed={enrolled}
                  className={`cds-action-secondary inline-flex w-full items-center justify-center gap-1.5 rounded-[var(--cds-border-radius-100)] px-3 py-2 transition-colors ${
                    enrolled
                      ? 'border border-[var(--cds-color-grey-200)] bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)]'
                      : 'bg-[var(--cds-color-blue-700)] text-white hover:bg-[var(--cds-color-blue-800)]'
                  }`}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: '15px' }}>
                    {enrolled ? 'check_circle' : 'school'}
                  </span>
                  {enrolled ? 'Enrolled' : 'Enroll'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {pageCount > 1 ? (
        <div className="flex h-5 w-full min-w-0 shrink-0 items-center justify-start">
          <div
            className="flex max-w-[120px] shrink-0 items-center gap-2"
            role="navigation"
            aria-label="Courses"
          >
            {courses.map((_, p) => (
              <button
                key={p}
                type="button"
                aria-current={p === activeDot ? 'page' : undefined}
                aria-label={`Course ${p + 1} of ${pageCount}`}
                onClick={() => {
                  setActiveDot(p);
                  scrollToCourseIndex(p);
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

const IBM_COURSE_COMPLETIONS_YTD = 145_567;

const PARTNER_TOP_SKILLS: Record<string, string[]> = {
  IBM: [
    'Python',
    'SQL',
    'Data Science',
    'Generative AI',
    'Machine Learning',
    'Cloud Computing',
    'Cybersecurity',
    'Data Visualization',
    'watsonx',
    'AI Engineering',
  ],
  'Andrew Ng': [
    'Machine Learning',
    'Deep Learning',
    'Generative AI',
    'Python',
    'AI',
    'Data Science',
    'Neural Networks',
    'Supervised Learning',
    'Prompt Engineering',
    'Agentic AI',
  ],
};

function getPartnerTopSkills(partnerName: string): string[] {
  if (PARTNER_TOP_SKILLS[partnerName]) return PARTNER_TOP_SKILLS[partnerName];
  const entry = findDirectoryEntry(partnerName);
  if (!entry) return [];
  const fromSpecs = entry.specializations.map((s) => s.replace(new RegExp(`^${partnerName}\\s+`, 'i'), '').trim());
  return [...new Set([...entry.topics, ...entry.tags, ...fromSpecs])].filter(Boolean);
}

/** Horizontally scrolling skill pills for the profile hero. */
const CreatorTopSkillsTags: React.FC<{ skills: string[] }> = ({ skills }) => {
  const reduceMotion = useReducedMotion();
  if (skills.length === 0) return null;

  const loop = [...skills, ...skills];

  return (
    <div
      className="relative mt-1 max-w-full overflow-hidden"
      aria-label="Top skills you can learn"
    >
      <div
        className={
          reduceMotion
            ? 'flex flex-wrap gap-1.5'
            : 'animate-creator-skills-marquee flex w-max gap-1.5'
        }
      >
        {(reduceMotion ? skills : loop).map((skill, index) => (
          <span
            key={`${skill}-${index}`}
            className="shrink-0 rounded-full border border-[var(--cds-color-blue-100)] bg-[var(--cds-color-white)] px-2.5 py-0.5 cds-body-tertiary text-[var(--cds-color-blue-800)]"
          >
            {skill}
          </span>
        ))}
      </div>
    </div>
  );
};

/** Animated YTD completions — compact in hero, large optional elsewhere. */
const IbmCourseCompletionsCounter: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const reduceMotion = useReducedMotion();
  const rootRef = useRef<HTMLElement | null>(null);
  const hasAnimatedRef = useRef(false);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reduceMotion) {
      setCount(IBM_COURSE_COMPLETIONS_YTD);
      return;
    }

    const root = rootRef.current;
    if (!root) return;

    let controls: ReturnType<typeof animate> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || hasAnimatedRef.current) return;
        hasAnimatedRef.current = true;
        controls = animate(0, IBM_COURSE_COMPLETIONS_YTD, {
          duration: 1.35,
          ease: [0.16, 1, 0.3, 1],
          onUpdate: (latest) => setCount(Math.round(latest)),
        });
        observer.disconnect();
      },
      { threshold: 0.25, rootMargin: '0px 0px -8% 0px' }
    );
    observer.observe(root);
    return () => {
      observer.disconnect();
      controls?.stop();
    };
  }, [reduceMotion]);

  if (compact) {
    return (
      <p
        ref={rootRef}
        className="cds-body-secondary leading-tight text-[var(--cds-color-grey-700)]"
        aria-live="polite"
      >
        <span className="cds-subtitle-sm tabular-nums text-[var(--cds-color-grey-975)]">
          {count.toLocaleString('en-US')}
        </span>{' '}
        people completed IBM courses this year
      </p>
    );
  }

  return (
    <div ref={rootRef} className="mb-8 px-6 py-8 text-center">
      <p
        className="tabular-nums text-[clamp(2.5rem,6vw,3.75rem)] font-semibold leading-none tracking-tight text-[var(--cds-color-grey-975)]"
        aria-live="polite"
      >
        {count.toLocaleString('en-US')}
      </p>
      <p className="mt-3 cds-body-secondary text-[var(--cds-color-grey-700)]">
        people have completed IBM courses this year
      </p>
    </div>
  );
};

/** Hero stat — total learners enrolled across the partner's courses. */
const HeroCourseEnrollmentsStat: React.FC<{ partnerName: string }> = ({ partnerName }) => {
  const reduceMotion = useReducedMotion();
  const target = useMemo(() => getHeroCourseEnrollmentsCount(partnerName), [partnerName]);
  const rootRef = useRef<HTMLParagraphElement | null>(null);
  const hasAnimatedRef = useRef(false);
  const [count, setCount] = useState(reduceMotion ? target : 0);

  useEffect(() => {
    setCount(reduceMotion ? target : 0);
    hasAnimatedRef.current = false;
  }, [target, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) return;
    const root = rootRef.current;
    if (!root) return;

    let controls: ReturnType<typeof animate> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || hasAnimatedRef.current) return;
        hasAnimatedRef.current = true;
        controls = animate(0, target, {
          duration: 1.35,
          ease: [0.16, 1, 0.3, 1],
          onUpdate: (latest) => setCount(Math.round(latest)),
        });
        observer.disconnect();
      },
      { threshold: 0.25, rootMargin: '0px 0px -8% 0px' }
    );
    observer.observe(root);
    return () => {
      observer.disconnect();
      controls?.stop();
    };
  }, [reduceMotion, target]);

  return (
    <p
      ref={rootRef}
      className="cds-body-secondary leading-tight text-[var(--cds-color-grey-700)]"
      aria-live="polite"
    >
      <span className="cds-subtitle-sm tabular-nums text-[var(--cds-color-grey-975)]">
        {count.toLocaleString('en-US')}
      </span>{' '}
      {heroEnrollmentsStatLabel(partnerName)}
    </p>
  );
};

const CHALLENGE_CAROUSEL_META: Record<string, { tag: string; coverImage: string }> = {
  'sql-streak': {
    tag: '#SQL',
    coverImage:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=720&h=480&q=80',
  },
  'portfolio-14': {
    tag: '#Career',
    coverImage:
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=720&h=480&q=80',
  },
  'ai-pms-may': {
    tag: '#AIpowered',
    coverImage:
      'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=720&h=480&q=80',
  },
};

function challengePrimaryBadge(startsAt: string): string {
  const daysAway = Math.round((new Date(startsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (daysAway > 0) return `${daysAway} DAYS LEFT`;
  if (daysAway === 0) return 'STARTS TODAY';
  return 'IN PROGRESS';
}

const ChallengesCarousel: React.FC<{
  challenges: ProfilePromoChallenge[];
  onJoin: (challenge: ProfilePromoChallenge) => void;
}> = ({ challenges, onJoin }) => {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeDot, setActiveDot] = useState(0);
  const challengesKey = useMemo(() => challenges.map((c) => c.id).join('\0'), [challenges]);

  const updateActiveFromScroll = useCallback(() => {
    const root = scrollerRef.current;
    if (!root || challenges.length === 0) return;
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
  }, [challenges.length]);

  const scrollToIndex = useCallback((i: number) => {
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
  }, [challengesKey]);

  if (challenges.length === 0) return null;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div
        ref={scrollerRef}
        className="grid min-w-0 grid-flow-col auto-cols-[calc((100%-1rem)/2)] gap-4 overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] snap-x snap-mandatory [&::-webkit-scrollbar]:hidden max-sm:auto-cols-[100%]"
      >
        {challenges.map((c) => {
          const meta = CHALLENGE_CAROUSEL_META[c.id];
          const coverImage = meta?.coverImage ?? c.thumbnailUrl;
          const tag = meta?.tag ?? '#Challenge';
          return (
            <article
              key={c.id}
              className="flex min-h-[220px] min-w-0 snap-start flex-col overflow-hidden rounded-[16px] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] shadow-[var(--cds-elevation-level1)] sm:min-h-[240px] sm:flex-row"
            >
              <div className="flex min-w-0 flex-[1.05] flex-col justify-between gap-5 bg-[var(--cds-color-blue-25)]/35 p-5 sm:p-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-[var(--cds-color-blue-25)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--cds-color-blue-800)]">
                      {challengePrimaryBadge(c.startsAt)}
                    </span>
                    <span className="inline-flex items-center rounded-full border border-[var(--cds-color-grey-200)] bg-[var(--cds-color-white)] px-2.5 py-1 text-[11px] font-medium text-[var(--cds-color-grey-700)]">
                      {tag}
                    </span>
                  </div>
                  <h3 className="cds-subtitle-lg mt-4 text-[var(--cds-color-grey-975)]">{c.name}</h3>
                  <p className="mt-2 cds-body-secondary text-[var(--cds-color-grey-700)]">{c.desc}</p>
                  <p className="mt-3 cds-body-tertiary text-[var(--cds-color-grey-600)]">
                    <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{c.joiners}</span> in this
                    challenge
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onJoin(c)}
                  className="cds-action-secondary self-start rounded-[var(--cds-border-radius-100)] border border-[var(--cds-color-grey-200)] bg-[var(--cds-color-white)] px-4 py-2 text-[var(--cds-color-grey-975)] transition-colors hover:border-[var(--cds-color-grey-300)] hover:bg-[var(--cds-color-grey-25)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cds-color-blue-700)] focus-visible:ring-offset-2"
                >
                  Join challenge
                </button>
              </div>
              <div className="relative min-h-[160px] w-full shrink-0 overflow-hidden sm:min-h-0 sm:w-[min(52%,340px)]">
                {coverImage ? (
                  <img
                    src={coverImage}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div
                    className="absolute inset-0 bg-gradient-to-br from-[var(--cds-color-blue-700)] to-[var(--cds-color-purple-950)]"
                    aria-hidden
                  />
                )}
              </div>
            </article>
          );
        })}
      </div>
      {challenges.length > 1 ? (
        <div className="flex h-5 w-full min-w-0 shrink-0 items-center justify-start">
          <div className="flex max-w-[120px] shrink-0 items-center gap-2" role="navigation" aria-label="Challenges">
            {challenges.map((_, p) => (
              <button
                key={p}
                type="button"
                aria-current={p === activeDot ? 'page' : undefined}
                aria-label={`Challenge ${p + 1} of ${challenges.length}`}
                onClick={() => {
                  setActiveDot(p);
                  scrollToIndex(p);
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


interface PartnerNewsArticle {
  id: string;
  title: string;
  source: string;
  publishedAt: string;
  url: string;
  imageUrl?: string;
}

const PARTNER_NEWS: Record<string, PartnerNewsArticle[]> = {
  IBM: [
    {
      id: 'ibm-watsonx-open',
      title: 'IBM unveils next chapter of watsonx with open-source AI models and gen AI assistance for code',
      source: 'IBM Newsroom',
      publishedAt: 'May 2024',
      url: 'https://newsroom.ibm.com/2024-05-21-ibm-unveils-next-chapter-of-watsonx-with-open-source-ai-models-and-genai-assistance-for-code',
      imageUrl:
        'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=320&h=200&q=80',
    },
    {
      id: 'ibm-cyber-assistant',
      title: 'IBM introduces new gen AI-powered cybersecurity assistant',
      source: 'IBM Newsroom',
      publishedAt: 'Jan 2025',
      url: 'https://newsroom.ibm.com/2025-01-13-ibm-introduces-new-gen-ai-powered-cybersecurity-assistant',
      imageUrl:
        'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=320&h=200&q=80',
    },
    {
      id: 'ibm-hybrid-cloud',
      title: 'IBM expands hybrid cloud portfolio for enterprise AI workloads',
      source: 'Reuters',
      publishedAt: 'Mar 2025',
      url: 'https://www.reuters.com/technology/ibm-expands-hybrid-cloud-ai-2025-03-12/',
      imageUrl:
        'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=320&h=200&q=80',
    },
  ],
  'Andrew Ng': [
    {
      id: 'ng-agentic-ai',
      title: 'Andrew Ng launches Agentic AI course to help teams build with autonomous agents',
      source: 'DeepLearning.AI',
      publishedAt: 'Feb 2025',
      url: 'https://www.deeplearning.ai/the-batch/how-agents-can-improve-llm-performance/',
      imageUrl:
        'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=320&h=200&q=80',
    },
    {
      id: 'ng-genai-everyone',
      title: 'Generative AI for Everyone with Andrew Ng surpasses 3 million enrollments on Coursera',
      source: 'Coursera Blog',
      publishedAt: 'Dec 2024',
      url: 'https://blog.coursera.org/introducing-generative-ai-for-everyone/',
      imageUrl:
        'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=320&h=200&q=80',
    },
    {
      id: 'ng-ai-workforce',
      title: 'Andrew Ng on why every professional needs an AI strategy—not just engineers',
      source: 'Fortune',
      publishedAt: 'Jan 2025',
      url: 'https://fortune.com/2025/01/15/andrew-ng-ai-strategy-workforce/',
      imageUrl:
        'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=320&h=200&q=80',
    },
  ],
};

function getPartnerNews(partnerName: string): PartnerNewsArticle[] {
  return PARTNER_NEWS[partnerName] ?? [];
}

const CreatorPartnerNewsSection: React.FC<{ partnerName: string }> = ({ partnerName }) => {
  const articles = getPartnerNews(partnerName);
  if (articles.length === 0) return null;

  return (
    <section className="mb-10" aria-labelledby="partner-news-heading">
      <h2 id="partner-news-heading" className="cds-subtitle-lg mb-4 text-[var(--cds-color-grey-975)]">
        In the news
      </h2>
      <p className="cds-body-secondary mb-4 text-[var(--cds-color-grey-700)]">
        Recent coverage about {partnerName} from around the web.
      </p>
      <ul className="flex flex-col gap-3">
        {articles.map((article) => (
          <li key={article.id}>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex gap-4 overflow-hidden rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-3 transition-all hover:border-[var(--cds-color-grey-200)] hover:shadow-[var(--cds-elevation-level1)]"
            >
              {article.imageUrl ? (
                <div className="relative hidden h-[72px] w-[108px] shrink-0 overflow-hidden rounded-[var(--cds-border-radius-100)] sm:block">
                  <img
                    src={article.imageUrl}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{article.source}</span>
                  <span className="cds-body-tertiary text-[var(--cds-color-grey-400)]" aria-hidden>
                    ·
                  </span>
                  <span className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{article.publishedAt}</span>
                </div>
                <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] group-hover:text-[var(--cds-color-blue-700)]">
                  {article.title}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 cds-body-tertiary text-[var(--cds-color-blue-700)]">
                  Read article
                  <span className="material-symbols-rounded text-[16px]" aria-hidden>
                    open_in_new
                  </span>
                </span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
};

/**
 * Return 4 creators recommended for this profile, weighted by topic + group
 * overlap with the active partner. Eliminates the "every profile shows the
 * same 3 creators" problem of the previous SHARED_RECOMMENDED_CREATORS list.
 */
function getRecommendedFor(name: string): DirectoryEntry[] {
  const self = findDirectoryEntry(name);
  if (!self) return DIRECTORY.slice(0, 4);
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
      .slice(0, 4);
  }
  return scored.slice(0, 4).map(({ entry }) => entry);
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

/** Deterministic learner enrollment total from directory reach (stable per partner). */
function getHeroCourseEnrollmentsCount(name: string): number {
  const entry = findDirectoryEntry(name);
  if (!entry) return stableHeroAudienceCount(name) * 2;
  let h = 2166136261;
  for (let i = 0; i < name.length; i += 1) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const jitter = (h >>> 0) % 400_000;
  const multiplier = entry.kind === 'people' ? 2.2 : 3.1;
  return Math.round(entry.followerCount * multiplier) + jitter;
}

function heroEnrollmentsStatLabel(partnerName: string): string {
  return findDirectoryEntry(partnerName)?.kind === 'people'
    ? 'learners enrolled in his courses'
    : 'learners enrolled in their courses';
}

export interface CreatorProfileProps {
  partnerName: string;
  onBack: () => void;
  onCourseClick?: (title: string) => void;
  /** When set, the user is logged out and follow / cohort actions should route to sign-in. */
  onRequireSignIn?: (prompt: string) => void;
  /** When set, "Recommended creators" entries route to that creator's profile. */
  onNavigateToCreator?: (name: string) => void;
  /** Opens Ask Coursera modal (end-of-page card). */
  onOpenAskModal?: () => void;
  /** Routes to the QA board (end-of-page card). */
  onNavigateToQABoard?: () => void;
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
  /** Thumbnail gradient hex pair (fallback when no cover image). */
  gradient: [string, string];
  /** Material symbol for the thumbnail glyph. */
  glyph: string;
  /** Unsplash cover for the card header. */
  coverImage: string;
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
    coverImage:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=560&h=224&q=80',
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
    coverImage:
      'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=560&h=224&q=80',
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
    coverImage:
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=560&h=224&q=80',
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
    coverImage:
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=560&h=224&q=80',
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
/** Vintage IBM computer room — Mission panel (About the company). */
const IBM_MISSION_IMAGE_SRC = '/ibm-mission-vintage-lab.jpg';
/** Andrew Ng — Mission panel (About Andrew). */
const ANDREW_MISSION_IMAGE_SRC =
  'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=800&h=600&q=80';

interface CompactCourseItem {
  title: string;
  provider: string;
  type: string;
  rating: number;
  image: string;
  providerLogoSrc?: string;
}

function partnerLogoSrc(partnerName: string): string | undefined {
  if (partnerName === 'IBM') return IBM_8BAR_LOGO_SRC;
  return REAL_CREATOR_LOGOS[partnerName];
}

function sampleProductsToCompactCourses(products: SampleProduct[], partnerName: string): CompactCourseItem[] {
  const logo = partnerLogoSrc(partnerName);
  return products.slice(0, 3).map((course) => ({
    title: course.title,
    provider: partnerName,
    type: course.kind,
    rating: course.rating,
    image: course.coverImage,
    providerLogoSrc: logo,
  }));
}

/** Compact course row — matches Home “Trending now” list cards. */
const CompactCourseCard: React.FC<{
  item: CompactCourseItem;
  onClick?: () => void;
}> = ({ item, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex w-full items-center gap-3 rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] p-2 text-left transition-colors hover:bg-[var(--cds-color-grey-25)] group"
  >
    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-grey-100)]">
      <img src={item.image} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
    </div>
    <div className="min-w-0 flex-1">
      <div className="mb-0.5 flex items-center gap-1">
        {item.providerLogoSrc ? (
          <img
            src={item.providerLogoSrc}
            alt=""
            className="h-[18px] w-[18px] shrink-0 rounded-[var(--cds-border-radius-50)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] object-contain p-0.5"
          />
        ) : (
          <span className="h-[18px] w-[18px] shrink-0 rounded-[var(--cds-border-radius-50)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)]" />
        )}
        <span className="cds-body-secondary text-[var(--cds-color-grey-600)]">{item.provider}</span>
      </div>
      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] group-hover:text-[var(--cds-color-blue-700)]">{item.title}</p>
      <div className="flex items-center gap-2 cds-body-tertiary text-[var(--cds-color-grey-600)]">
        <span>{item.type}</span>
        <span aria-hidden>·</span>
        <span className="flex items-center gap-0.5">
          <span
            className="material-symbols-rounded text-[var(--cds-color-grey-975)]"
            style={{ fontSize: '12px', fontVariationSettings: "'FILL' 1" }}
            aria-hidden
          >
            star
          </span>
          {item.rating}
        </span>
      </div>
    </div>
  </button>
);

interface PartnerReview {
  id: string;
  quote: string;
  learnerName: string;
  program: string;
  rating: number;
}

const IBM_PARTNER_REVIEWS: PartnerReview[] = [
  {
    id: 'ibm-review-1',
    quote:
      'Clear structure and hands-on labs—I finished the Data Analyst path in four months while working full time.',
    learnerName: 'Maria L.',
    program: 'IBM Data Analyst Professional Certificate',
    rating: 5,
  },
  {
    id: 'ibm-review-2',
    quote:
      'The Python and SQL modules were practical from day one. Projects mapped directly to what I do in analytics.',
    learnerName: 'James K.',
    program: 'Python for Data Analysis',
    rating: 5,
  },
  {
    id: 'ibm-review-3',
    quote:
      'Generative AI content was up to date and well paced. Instructors explained complex topics without jargon.',
    learnerName: 'Priya S.',
    program: 'Generative AI for Data Scientists',
    rating: 4,
  },
];

const ANDREW_PARTNER_REVIEWS: PartnerReview[] = [
  {
    id: 'ng-review-1',
    quote:
      'Andrew explains intuition before notation—finally understood backprop after years of fuzzy lectures.',
    learnerName: 'Chris T.',
    program: 'Machine Learning Specialization',
    rating: 5,
  },
  {
    id: 'ng-review-2',
    quote:
      'Generative AI for Everyone was the right pace for our team. Practical without dumbing down the ideas.',
    learnerName: 'Samira H.',
    program: 'Generative AI for Everyone',
    rating: 5,
  },
  {
    id: 'ng-review-3',
    quote:
      'Clear assignments and thoughtful feedback loops. I shipped a small model to production after the capstone.',
    learnerName: 'Daniel R.',
    program: 'Deep Learning Specialization',
    rating: 5,
  },
];

const MEET_REVIEWS_PANEL_COUNT = 2;

function getPartnerReviews(partnerName: string): PartnerReview[] {
  if (partnerName === 'IBM') return IBM_PARTNER_REVIEWS.slice(0, MEET_REVIEWS_PANEL_COUNT);
  if (partnerName === 'Andrew Ng') return ANDREW_PARTNER_REVIEWS.slice(0, MEET_REVIEWS_PANEL_COUNT);
  return [];
}

/** Org profiles and select creators use the Mission / Reviews / Instructors rail (IBM-style). */
function usesProfileAboutCarousel(partnerName: string): boolean {
  const entry = findDirectoryEntry(partnerName);
  return entry?.kind === 'orgs' || partnerName === 'Andrew Ng';
}

/** Compact learner review — white card for the Reviews panel. */
const CompactReviewCard: React.FC<{ review: PartnerReview }> = ({ review }) => (
  <figure className="rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] p-3 text-left shadow-sm">
    <div className="mb-1.5 flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          className={`material-symbols-rounded text-[14px] ${
            i < review.rating ? 'text-[var(--cds-color-grey-975)]' : 'text-[var(--cds-color-grey-300)]'
          }`}
          style={i < review.rating ? { fontVariationSettings: "'FILL' 1" } : undefined}
          aria-hidden
        >
          star
        </span>
      ))}
    </div>
    <blockquote className="cds-body-secondary line-clamp-3 text-[var(--cds-color-grey-700)]">
      &ldquo;{review.quote}&rdquo;
    </blockquote>
    <figcaption className="mt-2 cds-body-tertiary text-[var(--cds-color-grey-600)]">
      <span className="font-medium text-[var(--cds-color-grey-975)]">{review.learnerName}</span>
      <span aria-hidden> · </span>
      {review.program}
    </figcaption>
  </figure>
);

/** Unsplash portraits for Meet the creators (people). */
const MEET_CREATOR_PORTRAIT_POOL: readonly string[] = [
  'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=400&h=500&q=80',
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&h=500&q=80',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&h=500&q=80',
  'https://images.unsplash.com/photo-1580489944761-94719b6d93f8?auto=format&fit=crop&w=400&h=500&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&h=500&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&h=500&q=80',
];

const MEET_CREATOR_PORTRAIT_BY_NAME: Record<string, string> = {
  'Maya Chen':
    'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=400&h=500&q=80',
  'Felipe S.':
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&h=500&q=80',
  'Jordan K.':
    'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&h=500&q=80',
  'Anya P.':
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&h=500&q=80',
  'Priya Patel':
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&h=500&q=80',
  'Andrew Ng': MEET_CREATOR_PORTRAIT_POOL[1],
};

/** IBM profile: instructors on IBM learning paths (people only). */
const IBM_MEET_CREATORS: readonly string[] = [
  'Maya Chen',
  'Felipe S.',
  'Jordan K.',
  'Anya P.',
  'Priya Patel',
];

function portraitUrlForCreator(entry: DirectoryEntry): string | undefined {
  if (entry.kind === 'orgs') return undefined;
  if (MEET_CREATOR_PORTRAIT_BY_NAME[entry.name]) return MEET_CREATOR_PORTRAIT_BY_NAME[entry.name];
  let h = 0;
  for (let i = 0; i < entry.name.length; i += 1) h = (h * 31 + entry.name.charCodeAt(i)) >>> 0;
  return MEET_CREATOR_PORTRAIT_POOL[h % MEET_CREATOR_PORTRAIT_POOL.length];
}

const CreatorRailThumb: React.FC<{ entry: DirectoryEntry }> = ({ entry }) => {
  const portrait = portraitUrlForCreator(entry);
  const orgLogo = entry.kind === 'orgs' ? REAL_CREATOR_LOGOS[entry.name] : undefined;
  const theme = PARTNER_THEMES[entry.name] ?? { bg: 'bg-[var(--cds-color-blue-700)]', accent: '' };

  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--cds-color-grey-200)] bg-[var(--cds-color-grey-50)]">
      {orgLogo ? (
        <img src={orgLogo} alt="" className="h-6 w-6 object-contain" />
      ) : portrait ? (
        <img src={portrait} alt="" className="h-full w-full object-cover object-top" loading="lazy" decoding="async" />
      ) : (
        <span className={`flex h-full w-full items-center justify-center cds-body-tertiary font-semibold text-white ${theme.bg}`}>
          {entry.name.charAt(0)}
        </span>
      )}
    </span>
  );
};

const MEET_CREATORS_AUTO_ADVANCE_MS = 5000;

type CompanyAboutSectionId = 'mission' | 'courses' | 'reviews' | 'instructors' | 'socials';

interface CompanyAboutSection {
  id: CompanyAboutSectionId;
  label: string;
  title: string;
  body: string;
  eyebrow?: string;
  ctaLabel?: string;
  instructor?: DirectoryEntry;
  socialLinks?: { label: string; href: string }[];
  imageUrl?: string;
}

const COMPANY_SECTION_ICONS: Record<CompanyAboutSectionId, string> = {
  mission: 'flag',
  courses: 'menu_book',
  reviews: 'grade',
  instructors: 'groups',
  socials: 'share',
};

function profileAboutSocialLinks(partnerName: string): { label: string; href: string }[] {
  if (partnerName === 'Andrew Ng') {
    return [
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/andrewyng' },
      { label: 'X', href: 'https://x.com/AndrewYNg' },
      { label: 'YouTube', href: 'https://www.youtube.com/@DeepLearningAI' },
    ];
  }
  if (partnerName === 'IBM') {
    return [
      { label: 'LinkedIn', href: 'https://www.linkedin.com/company/ibm' },
      { label: 'X', href: 'https://x.com/IBM' },
      { label: 'YouTube', href: 'https://www.youtube.com/ibm' },
    ];
  }
  return [
    { label: 'LinkedIn', href: `https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(partnerName)}` },
    { label: 'X', href: `https://x.com/search?q=${encodeURIComponent(partnerName)}` },
  ];
}

function buildProfileAboutSections(partnerName: string): CompanyAboutSection[] {
  const entry = findDirectoryEntry(partnerName);
  const mission = entry?.editorialBio ?? getEditorialBio(partnerName);
  const programCount = getPlatformProgramCount(partnerName);
  const instructor =
    partnerName === 'Andrew Ng'
      ? entry ?? DIRECTORY.find((e) => e.name === 'Andrew Ng')
      : DIRECTORY.find((e) => e.name === 'Anya P.') ??
        DIRECTORY.find((e) => e.kind === 'people' && e.name !== partnerName);

  const missionImageUrl =
    partnerName === 'IBM'
      ? IBM_MISSION_IMAGE_SRC
      : partnerName === 'Andrew Ng'
        ? ANDREW_MISSION_IMAGE_SRC
        : undefined;

  const coursesBody =
    partnerName === 'Andrew Ng'
      ? `Explore ${programCount.toLocaleString()} courses and specializations — from Machine Learning and Deep Learning to Generative AI for Everyone and Agentic AI.`
      : `Explore ${programCount.toLocaleString()} courses and professional certificates — from data analytics and Python to generative AI and cloud.`;

  const instructorEyebrow =
    partnerName === 'Andrew Ng'
      ? 'Founder, DeepLearning.AI'
      : instructor
        ? `Teaches on Coursera with ${partnerName}`
        : undefined;

  return [
    {
      id: 'mission',
      label: 'Mission',
      title: 'Mission',
      body: mission,
      imageUrl: missionImageUrl,
    },
    {
      id: 'reviews',
      label: 'Reviews',
      title: 'Reviews',
      eyebrow: '4.8 average rating',
      body:
        partnerName === 'Andrew Ng'
          ? 'Learners consistently rate Andrew’s courses among the highest on Coursera — with millions of enrollments across ML, deep learning, and generative AI.'
          : `Learners consistently rate ${partnerName} programs among the top on Coursera — with strong completion rates on Professional Certificates and specializations.`,
    },
    {
      id: 'instructors',
      label: 'Instructors',
      title: instructor?.name ?? 'Instructors',
      body: instructor?.editorialBio ?? getEditorialBio(instructor?.name ?? partnerName),
      eyebrow: instructorEyebrow,
      ctaLabel: instructor ? 'View courses' : undefined,
      instructor,
    },
    {
      id: 'courses',
      label: 'Courses',
      title: 'Courses',
      eyebrow: `${programCount} on Coursera`,
      body: coursesBody,
      ctaLabel: 'View courses',
    },
    {
      id: 'socials',
      label: 'Socials',
      title: 'Socials',
      body: `Follow ${partnerName} for program launches, challenge windows, and what is shipping next on Coursera.`,
      socialLinks: profileAboutSocialLinks(partnerName),
    },
  ];
}

const MEET_CREATOR_CONTENT_SPRING = { type: 'spring' as const, stiffness: 360, damping: 32, mass: 0.85 };
const MEET_CREATOR_RAIL_SPRING = { type: 'spring' as const, stiffness: 440, damping: 38, mass: 0.75 };
const MEET_RAIL_SCROLL_SPRING = { type: 'spring' as const, stiffness: 200, damping: 28, mass: 0.95 };

/** About the company / meet creators — featured card + vertical selector rail. */
const MeetCreatorsCarousel: React.FC<{
  creators: DirectoryEntry[];
  partnerLabel: string;
  onViewCourse: (courseTitle: string) => void;
  onOpenCreator?: (name: string) => void;
}> = ({ creators, partnerLabel, onViewCourse, onOpenCreator }) => {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPaused, setAutoPaused] = useState(false);
  const reduceMotion = useReducedMotion();

  const usesAboutCarousel = usesProfileAboutCarousel(partnerLabel);

  const companySections = useMemo(
    () => (usesAboutCarousel ? buildProfileAboutSections(partnerLabel) : []),
    [usesAboutCarousel, partnerLabel]
  );

  const visibleCreators = useMemo(() => {
    if (usesAboutCarousel) return [];
    if (partnerLabel === 'IBM') {
      return IBM_MEET_CREATORS.map((name) => DIRECTORY.find((e) => e.name === name)).filter(
        (e): e is DirectoryEntry => e != null && e.kind === 'people'
      );
    }
    return creators.filter((e) => e.kind === 'people');
  }, [creators, partnerLabel, usesAboutCarousel]);

  const railItems = usesAboutCarousel ? companySections : visibleCreators;
  const railKey = useMemo(
    () =>
      usesAboutCarousel
        ? companySections.map((s) => s.id).join('\0')
        : visibleCreators.map((c) => c.name).join('\0'),
    [usesAboutCarousel, companySections, visibleCreators]
  );

  const safeIndex = railItems.length === 0 ? 0 : Math.min(activeIndex, railItems.length - 1);
  const selectedSection = usesAboutCarousel ? companySections[safeIndex] : undefined;
  const selectedCreator = !usesAboutCarousel ? visibleCreators[safeIndex] : undefined;
  const showCoursesPanelRight = usesAboutCarousel && selectedSection?.id === 'courses';
  const showReviewsPanelRight = usesAboutCarousel && selectedSection?.id === 'reviews';
  const missionImageSrc =
    usesAboutCarousel && selectedSection?.id === 'mission' ? selectedSection.imageUrl : undefined;
  const showMissionPanelRight = Boolean(missionImageSrc);
  const featuredCompactCourses = useMemo(
    () => (showCoursesPanelRight ? sampleProductsToCompactCourses(SAMPLE_COURSES, partnerLabel) : []),
    [showCoursesPanelRight, partnerLabel]
  );
  const partnerReviews = useMemo(
    () => (showReviewsPanelRight ? getPartnerReviews(partnerLabel) : []),
    [showReviewsPanelRight, partnerLabel]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [railKey]);

  useEffect(() => {
    const rail = railRef.current;
    const tile = rail?.children[safeIndex] as HTMLElement | undefined;
    if (!rail || !tile) return;

    if (reduceMotion) {
      tile.scrollIntoView({ block: 'nearest' });
      return;
    }

    const targetScroll = tile.offsetTop - (rail.clientHeight - tile.clientHeight) / 2;
    const clamped = Math.max(0, Math.min(targetScroll, rail.scrollHeight - rail.clientHeight));
    const from = rail.scrollTop;

    if (Math.abs(clamped - from) < 1) return;

    const controls = animate(from, clamped, {
      ...MEET_RAIL_SCROLL_SPRING,
      onUpdate: (latest) => {
        rail.scrollTop = latest;
      },
    });
    return () => controls.stop();
  }, [safeIndex, reduceMotion]);

  useEffect(() => {
    if (railItems.length <= 1 || autoPaused || reduceMotion) return;
    const id = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % railItems.length);
    }, MEET_CREATORS_AUTO_ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [railItems.length, railKey, autoPaused, reduceMotion]);

  if (railItems.length === 0) return null;
  if (usesAboutCarousel && !selectedSection) return null;
  if (!usesAboutCarousel && !selectedCreator) return null;

  const panelKey = usesAboutCarousel ? selectedSection!.id : selectedCreator!.name;
  const instructor = selectedSection?.instructor;
  const heroPortrait =
    !showCoursesPanelRight &&
    !showReviewsPanelRight &&
    !showMissionPanelRight &&
    usesAboutCarousel &&
    selectedSection?.id === 'instructors' &&
    instructor
      ? portraitUrlForCreator(instructor)
      : !usesAboutCarousel
        ? portraitUrlForCreator(selectedCreator!)
        : undefined;

  const instructorFeaturedCourse =
    instructor != null ? featuredCourseTitleForCreator(instructor) : SAMPLE_COURSES[0]?.title ?? 'Featured course';

  const handleSectionCta = () => {
    if (!selectedSection) return;
    if (selectedSection.id === 'courses') {
      onViewCourse(SAMPLE_COURSES[0]?.title ?? 'Featured course');
      return;
    }
    if (selectedSection.id === 'instructors' && instructor) {
      onViewCourse(instructorFeaturedCourse);
    }
  };

  return (
    <div
      className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-stretch"
      onMouseEnter={() => setAutoPaused(true)}
      onMouseLeave={() => setAutoPaused(false)}
      onFocusCapture={() => setAutoPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setAutoPaused(false);
      }}
    >
      <article className="flex h-[280px] min-h-[280px] min-w-0 flex-1 overflow-hidden rounded-[16px] border border-[var(--cds-color-grey-100)] shadow-[var(--cds-elevation-level1)]">
        <div
          className="flex min-w-0 flex-[1.15] flex-col justify-between gap-4 overflow-hidden p-5 text-white"
          style={{
            background: 'linear-gradient(145deg, #0056d2 0%, #0f172a 92%)',
          }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={panelKey}
              className="flex min-h-0 flex-1 flex-col justify-between gap-4"
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
              transition={MEET_CREATOR_CONTENT_SPRING}
            >
              {usesAboutCarousel && selectedSection ? (
                <>
                  <motion.div className="min-w-0">
                    {selectedSection.eyebrow ? (
                      <p className="cds-body-tertiary uppercase tracking-wide text-white/70">{selectedSection.eyebrow}</p>
                    ) : null}
                    {selectedSection.id === 'instructors' && instructor && onOpenCreator ? (
                      <button
                        type="button"
                        onClick={() => onOpenCreator(instructor.name)}
                        className="w-full text-left cds-subtitle-lg text-white hover:underline"
                      >
                        {selectedSection.title}
                      </button>
                    ) : (
                      <p className="cds-subtitle-lg text-white">{selectedSection.title}</p>
                    )}
                    <p className="mt-1 line-clamp-5 cds-body-secondary text-white/90">{selectedSection.body}</p>
                  </motion.div>
                  {selectedSection.socialLinks ? (
                    <ul className="flex flex-wrap gap-2">
                      {selectedSection.socialLinks.map((link) => (
                        <li key={link.label}>
                          <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="cds-action-secondary inline-flex items-center gap-1.5 rounded-[var(--cds-border-radius-100)] border border-white/60 bg-transparent px-3 py-2 text-white transition-colors hover:bg-white/10"
                          >
                            {link.label}
                            <span className="material-symbols-rounded text-[16px]" aria-hidden>
                              open_in_new
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : selectedSection.ctaLabel && selectedSection.id !== 'courses' ? (
                    <motion.div>
                      {selectedSection.id === 'instructors' ? (
                        <p className="mb-2 line-clamp-2 cds-subtitle-sm text-white/95">{instructorFeaturedCourse}</p>
                      ) : null}
                      <button
                        type="button"
                        onClick={handleSectionCta}
                        className="cds-action-secondary inline-flex items-center gap-2 rounded-[var(--cds-border-radius-100)] border border-white/60 bg-transparent px-3 py-2 text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                      >
                        {selectedSection.ctaLabel}
                        <Icons.ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
                      </button>
                    </motion.div>
                  ) : null}
                </>
              ) : (
                <>
                  <motion.div className="min-w-0">
                    {onOpenCreator ? (
                      <button
                        type="button"
                        onClick={() => onOpenCreator(selectedCreator!.name)}
                        className="w-full text-left cds-subtitle-lg text-white hover:underline"
                      >
                        {selectedCreator!.name}
                      </button>
                    ) : (
                      <p className="cds-subtitle-lg text-white">{selectedCreator!.name}</p>
                    )}
                    <p className="mt-1 line-clamp-4 cds-body-secondary text-white/90">
                      {selectedCreator!.editorialBio ?? getEditorialBio(selectedCreator!.name)}
                    </p>
                    <p className="mt-3 cds-body-tertiary text-white/70">Teaches on Coursera with {partnerLabel}</p>
                  </motion.div>
                  <motion.div>
                    <p className="mb-2 line-clamp-2 cds-subtitle-sm text-white/95">
                      {featuredCourseTitleForCreator(selectedCreator!)}
                    </p>
                    <button
                      type="button"
                      onClick={() => onViewCourse(featuredCourseTitleForCreator(selectedCreator!))}
                      className="cds-action-secondary inline-flex items-center gap-2 rounded-[var(--cds-border-radius-100)] border border-white/60 bg-transparent px-3 py-2 text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                    >
                      View courses
                      <Icons.ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
                    </button>
                  </motion.div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        {showMissionPanelRight && missionImageSrc ? (
          <div className="relative hidden w-[min(42%,300px)] shrink-0 overflow-hidden bg-black sm:block">
            <AnimatePresence mode="wait" initial={false}>
              <motion.img
                key="mission-panel"
                src={missionImageSrc}
                alt=""
                className="h-full min-h-[240px] w-full object-cover object-center grayscale"
                loading="lazy"
                decoding="async"
                initial={reduceMotion ? false : { opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0, scale: 1.02 }}
                transition={MEET_CREATOR_CONTENT_SPRING}
              />
            </AnimatePresence>
          </div>
        ) : showCoursesPanelRight ? (
          <div className="hidden min-w-0 w-[min(42%,300px)] shrink-0 flex-col justify-center gap-2 overflow-y-auto p-3 sm:flex">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key="courses-panel"
                className="flex flex-col gap-2"
                initial={reduceMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: -8 }}
                transition={MEET_CREATOR_CONTENT_SPRING}
              >
                {featuredCompactCourses.map((course) => (
                  <CompactCourseCard
                    key={course.title}
                    item={course}
                    onClick={() => onViewCourse(course.title)}
                  />
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        ) : showReviewsPanelRight && partnerReviews.length > 0 ? (
          <div className="hidden min-w-0 w-[min(42%,300px)] shrink-0 flex-col justify-center gap-2 overflow-hidden p-3 sm:flex">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key="reviews-panel"
                className="flex flex-col gap-2"
                initial={reduceMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: -8 }}
                transition={MEET_CREATOR_CONTENT_SPRING}
              >
                {partnerReviews.map((review) => (
                  <CompactReviewCard key={review.id} review={review} />
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        ) : heroPortrait ? (
          <div className="relative hidden w-[min(42%,300px)] shrink-0 overflow-hidden sm:block">
            <div className="absolute -right-4 top-6 h-28 w-28 rotate-12 rounded-3xl bg-sky-400/25" aria-hidden />
            <div className="absolute bottom-6 right-8 h-24 w-24 -rotate-6 rounded-3xl bg-blue-500/20" aria-hidden />
            <div className="absolute inset-0 flex items-center justify-center px-3 py-4">
              <AnimatePresence mode="wait" initial={false}>
                <motion.img
                  key={panelKey}
                  src={heroPortrait}
                  alt=""
                  className="h-[min(100%,240px)] w-[min(100%,180px)] min-h-[180px] min-w-[140px] rounded-2xl border-2 border-white object-cover object-top shadow-md"
                  loading="lazy"
                  decoding="async"
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.94, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, scale: 1.03, y: -6 }}
                  transition={MEET_CREATOR_CONTENT_SPRING}
                />
              </AnimatePresence>
            </div>
          </div>
        ) : !usesAboutCarousel && selectedCreator ? (
          <div className="relative hidden w-[min(42%,300px)] shrink-0 overflow-hidden sm:block">
            <div className="absolute inset-0 flex items-center justify-center px-3 py-4">
              <Avatar name={selectedCreator.name} size="xl" />
            </div>
          </div>
        ) : null}
      </article>

      <LayoutGroup id="meet-creators-rail">
        <div
          ref={railRef}
          className="flex max-h-[280px] min-h-[200px] w-full shrink-0 flex-col gap-1.5 overflow-y-auto rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-2 [-ms-overflow-style:none] [scrollbar-width:thin] lg:w-[min(100%,220px)] lg:max-h-none lg:self-stretch [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--cds-color-grey-300)]"
          role="listbox"
          aria-label={usesAboutCarousel ? 'Choose a section' : 'Choose a creator'}
        >
          {usesAboutCarousel
            ? companySections.map((section, i) => {
                const on = i === safeIndex;
                return (
                  <button
                    key={section.id}
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => setActiveIndex(i)}
                    className="relative flex w-full min-w-0 items-center gap-2.5 rounded-[var(--cds-border-radius-100)] px-2 py-2 text-left hover:bg-[var(--cds-color-grey-25)]/60"
                  >
                    {on ? (
                      <motion.span
                        layoutId="meet-creator-rail-selection"
                        className="absolute inset-0 rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-grey-25)] shadow-[var(--cds-elevation-level1)]"
                        transition={MEET_CREATOR_RAIL_SPRING}
                      />
                    ) : null}
                    <span className="relative z-10 flex min-w-0 flex-1 items-center gap-2.5">
                      {section.id === 'instructors' && section.instructor ? (
                        <CreatorRailThumb entry={section.instructor} />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--cds-color-grey-200)] bg-[var(--cds-color-grey-50)] text-[var(--cds-color-blue-800)]">
                          <span className="material-symbols-rounded text-[20px]" aria-hidden>
                            {COMPANY_SECTION_ICONS[section.id]}
                          </span>
                        </span>
                      )}
                      <motion.span
                        className="min-w-0 flex-1 truncate cds-body-secondary"
                        animate={{
                          color: on ? 'var(--cds-color-grey-975)' : 'var(--cds-color-grey-700)',
                          fontWeight: on ? 500 : 400,
                        }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      >
                        {section.label}
                      </motion.span>
                    </span>
                  </button>
                );
              })
            : visibleCreators.map((entry, i) => {
                const on = i === safeIndex;
                return (
                  <button
                    key={entry.name}
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => setActiveIndex(i)}
                    className="relative flex w-full min-w-0 items-center gap-2.5 rounded-[var(--cds-border-radius-100)] px-2 py-2 text-left hover:bg-[var(--cds-color-grey-25)]/60"
                  >
                    {on ? (
                      <motion.span
                        layoutId="meet-creator-rail-selection"
                        className="absolute inset-0 rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-grey-25)] shadow-[var(--cds-elevation-level1)]"
                        transition={MEET_CREATOR_RAIL_SPRING}
                      />
                    ) : null}
                    <span className="relative z-10 flex min-w-0 flex-1 items-center gap-2.5">
                      <CreatorRailThumb entry={entry} />
                      <motion.span
                        className="min-w-0 flex-1 truncate cds-body-secondary"
                        animate={{
                          color: on ? 'var(--cds-color-grey-975)' : 'var(--cds-color-grey-700)',
                          fontWeight: on ? 500 : 400,
                        }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      >
                        {entry.name}
                      </motion.span>
                    </span>
                  </button>
                );
              })}
        </div>
      </LayoutGroup>
    </div>
  );
};

const IBMLogoHero: React.FC = () => (
  <img
    src={IBM_8BAR_LOGO_SRC}
    alt=""
    role="presentation"
    className="mb-2 block h-[24pt] w-auto max-w-full object-contain object-left"
  />
);

/** Org profile hero — logo image when available, else brand wordmark. */
const OrgLogoHero: React.FC<{ partnerName: string }> = ({ partnerName }) => {
  const logo = partnerLogoSrc(partnerName);
  if (logo) {
    return (
      <img
        src={logo}
        alt=""
        role="presentation"
        className="mb-2 block h-[24pt] w-auto max-w-full object-contain object-left"
      />
    );
  }
  const entry = findDirectoryEntry(partnerName);
  return (
    <p
      className="mb-2 cds-title-md leading-none"
      style={{ color: entry?.brand ?? 'var(--cds-color-grey-975)' }}
    >
      {entry?.logoLabel ?? partnerName}
    </p>
  );
};

const Avatar: React.FC<{ name: string; size?: 'xl' | 'lg' | 'md' | 'sm'; photoUrl?: string }> = ({
  name,
  size = 'lg',
  photoUrl,
}) => {
  const theme = PARTNER_THEMES[name] ?? { bg: 'bg-[var(--cds-color-blue-700)]', accent: '' };
  const sizeCls =
    size === 'xl'
      ? 'h-[min(100%,220px)] w-[min(100%,168px)] min-h-[168px] min-w-[132px] cds-title-md'
      : size === 'lg'
        ? 'h-24 w-24 cds-title-md'
        : size === 'md'
          ? 'h-12 w-12 cds-subtitle-md'
          : 'h-9 w-9 cds-subtitle-sm';
  const photoShapeCls = size === 'xl' ? 'rounded-2xl' : 'rounded-full';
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
        className={`flex shrink-0 items-center justify-center overflow-hidden border-2 border-white shadow-md ring-1 ring-black/5 ${photoShapeCls} ${sizeCls}`}
      >
        <img src={photoUrl} alt="" className="h-full w-full object-cover object-top" loading="lazy" decoding="async" />
      </span>
    );
  }
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full text-[var(--cds-color-white)] ${theme.bg} ${sizeCls}`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
};

const PROFILE_VIDEO_FEED_PARTNERS = new Set(['IBM', 'Andrew Ng']);

/** Re-label a feed video card so the profile partner reads as the publisher (e.g. IBM’s feed). */
function videoPlaceholderAttributedToPartner(item: FeedPlaceholderItem, partner: string): FeedPlaceholderItem {
  if (item.type !== 'video') return item;
  const prev = item.clipCreatorName;
  const subtitle =
    prev && item.subtitle.includes(prev) ? item.subtitle.split(prev).join(partner) : item.subtitle;

  let title = prev && item.title.includes(prev) ? item.title.split(prev).join(partner) : item.title;
  const segs = title.split(' · ').map((s) => s.trim()).filter(Boolean);
  const clipHeads = new Set(['Course clip', 'Instructor tip', 'Q&A session', 'Project walkthrough']);
  if (segs.length >= 2 && clipHeads.has(segs[0]!)) {
    title =
      segs.length >= 3
        ? `${segs[0]} · ${partner} · ${segs[segs.length - 1]}`
        : `${segs[0]} · ${partner}`;
  }

  return { ...item, clipCreatorName: partner, subtitle, title };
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
  videoSrc?: string;
  onOpen?: () => void;
}> = ({ partnerName, brandHex, videoSrc, onOpen }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [unmuted, setUnmuted] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !videoSrc) return;
    v.muted = !unmuted;
    if (paused) v.pause();
    else void v.play().catch(() => {});
  }, [paused, unmuted, videoSrc]);

  const controlBtnClass =
    'inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/35 bg-black/55 text-white shadow-sm backdrop-blur-[2px] transition-colors hover:bg-black/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-white';

  return (
  <div
    role={onOpen ? 'button' : undefined}
    tabIndex={onOpen ? 0 : undefined}
    onClick={onOpen}
    onKeyDown={(e) => {
      if (!onOpen) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onOpen();
      }
    }}
    className={`group relative w-full overflow-hidden rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-grey-900)] shadow-[var(--cds-elevation-level2)] aspect-video transition-shadow hover:shadow-[var(--cds-elevation-level3)] ${
      onOpen ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cds-color-blue-700)] focus-visible:ring-offset-2' : ''
    }`}
    aria-label={onOpen ? `Play preview videos for ${partnerName}` : `Preview video for ${partnerName}`}
  >
    {videoSrc ? (
      <video
        ref={videoRef}
        src={videoSrc}
        className="absolute inset-0 h-full w-full object-cover"
        muted
        loop
        playsInline
        autoPlay
        preload="metadata"
        aria-hidden
      />
    ) : (
      <>
        <div
          className="absolute inset-0 opacity-90"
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
      </>
    )}

    {onOpen ? (
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
        aria-hidden
      >
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/50 bg-black/45 text-white shadow-md backdrop-blur-[2px]">
          <span className="material-symbols-rounded text-[36px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            play_arrow
          </span>
        </span>
      </div>
    ) : null}

    {videoSrc ? (
      <div className="absolute right-2 top-2 z-10 flex items-center gap-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
        <button
          type="button"
          className={controlBtnClass}
          aria-label={paused ? 'Play preview' : 'Pause preview'}
          onClick={(e) => {
            e.stopPropagation();
            setPaused((p) => !p);
          }}
        >
          <span className="material-symbols-rounded" style={{ fontSize: 22 }} aria-hidden>
            {paused ? 'play_arrow' : 'pause'}
          </span>
        </button>
        <button
          type="button"
          className={controlBtnClass}
          aria-label={unmuted ? 'Mute preview' : 'Unmute preview'}
          onClick={(e) => {
            e.stopPropagation();
            setUnmuted((u) => !u);
          }}
        >
          <span className="material-symbols-rounded" style={{ fontSize: 22 }} aria-hidden>
            {unmuted ? 'volume_up' : 'volume_off'}
          </span>
        </button>
      </div>
    ) : null}
  </div>
  );
};


// (RecommendedCreator / RecommendedChallenge / SHARED_RECOMMENDED_CREATORS /
//  SHARED_RECOMMENDED_CHALLENGES / RecommendedByCreator removed — the
//  active profile uses getRecommendedFor(name) now.)


export const CreatorProfile: React.FC<CreatorProfileProps> = ({
  partnerName,
  onBack,
  onCourseClick,
  onRequireSignIn,
  onNavigateToCreator,
  onOpenAskModal,
  onNavigateToQABoard,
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

  /** IBM / Andrew Ng: same first four video placeholders as Home MiniFeed, attributed to the partner. */
  const profileFeedItems = useMemo(() => {
    if (!PROFILE_VIDEO_FEED_PARTNERS.has(partnerName)) return createdByItems;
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
        startsAt: '2026-05-20T00:00:00Z',
        thumbnailUrl:
          'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=120&h=120&q=80',
      },
      {
        id: 'portfolio-14',
        name: 'Build a portfolio in 14 days',
        desc: 'Ship a public data project — guided checkpoints daily.',
        joiners: '1,072',
        kind: 'Hosted',
        startsAt: '2026-05-26T00:00:00Z',
        thumbnailUrl:
          'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=120&h=120&q=80',
      },
      {
        id: 'ai-pms-may',
        name: 'AI for PMs (May cohort)',
        desc: 'Reading + discussion thread, peer review at week 2.',
        joiners: '634',
        kind: 'Hosted',
        startsAt: '2026-06-02T00:00:00Z',
        thumbnailUrl:
          'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=120&h=120&q=80',
      },
    ],
    []
  );

  const meetCreators = useMemo(() => {
    if (partnerName === 'IBM') {
      return IBM_MEET_CREATORS.map((name) => DIRECTORY.find((e) => e.name === name)).filter(
        (e): e is DirectoryEntry => e != null && e.kind === 'people'
      );
    }

    const primary = getRecommendedFor(partnerName).filter((e) => e.kind === 'people');
    const seen = new Set<string>([partnerName]);
    const out: DirectoryEntry[] = [];
    for (const e of primary) {
      if (seen.has(e.name)) continue;
      seen.add(e.name);
      out.push(e);
    }
    const filler = [...DIRECTORY]
      .filter((e) => e.kind === 'people' && !seen.has(e.name))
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
      for (const e of [...DIRECTORY]
        .filter((d) => d.kind === 'people')
        .sort((a, b) => b.followerCount - a.followerCount)) {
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
  const heroTopSkills = useMemo(() => getPartnerTopSkills(partnerName), [partnerName]);
  const meetSectionHeading =
    partnerName === 'Andrew Ng'
      ? 'About Andrew'
      : findDirectoryEntry(partnerName)?.kind === 'orgs'
        ? 'About the company'
        : 'Meet the creators';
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
  const directoryEntry = findDirectoryEntry(partnerName);
  const isOrgProfile = directoryEntry?.kind === 'orgs';
  const brandHex = useMemo(() => directoryEntry?.brand ?? '#0056d2', [directoryEntry]);
  const heroVideoSrc =
    getProfileHeroPreviewVideoSrc(partnerName) ??
    (isOrgProfile ? getOrgHeroPreviewVideoSrc(partnerName) : undefined);
  const heroCourseVideos = useMemo(
    () =>
      getHeroCourseVideos(
        partnerName,
        SAMPLE_COURSES.map((course) => ({
          title: course.title,
          rating: course.rating,
          reviews: course.reviews,
          learners: course.learners,
          coverImage: course.coverImage,
        }))
      ),
    [partnerName]
  );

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
      {/* Hero — matches LiveEventTopBanner wash (blue-25). */}
      <section className="relative border-b border-[var(--cds-color-blue-100,var(--cds-color-grey-100))] bg-[var(--cds-color-blue-25)]">
        {/* Brand-colored top accent stripe — 6px tall, full bleed. */}
        <div className="absolute top-0 left-0 right-0 h-1.5 profile-accent-stripe-animated" aria-hidden />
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
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="min-w-0 flex-1">
                {isOrgProfile ? (
                  partnerName === 'IBM' ? <IBMLogoHero /> : <OrgLogoHero partnerName={partnerName} />
                ) : null}
                {isOrgProfile ? (
                  <h1 className="sr-only">{partnerName}</h1>
                ) : (
                  <h1 className="cds-title-lg text-[var(--cds-color-grey-975)] mb-2">{partnerName}</h1>
                )}
                <p className="cds-body-tertiary uppercase tracking-wide text-[var(--cds-color-grey-600)] mb-2">
                  {directoryEntry?.kind === 'people' ? 'Creator' : partnerName}
                </p>
                <p className="cds-body-secondary text-[var(--cds-color-grey-700)] max-w-2xl mb-4 font-normal leading-relaxed">
                  {editorialBio}
                </p>
                {/* Follow + audience / catalog stats — stacked so the control
                    does not run into long numeric copy on narrow viewports. */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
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
                  <div className="flex min-w-0 flex-col gap-1 border-t border-[var(--cds-color-grey-100)] pt-2 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                    <p className="cds-body-secondary leading-tight text-[var(--cds-color-grey-700)]">
                      <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)] tabular-nums">
                        {heroAudienceCount.toLocaleString()}
                      </span>{' '}
                      followers
                    </p>
                    <p className="cds-body-secondary leading-tight text-[var(--cds-color-grey-700)]">
                      <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)] tabular-nums">
                        {platformProgramCount.toLocaleString()}
                      </span>{' '}
                      courses and programs on Coursera
                    </p>
                    <HeroCourseEnrollmentsStat partnerName={partnerName} />
                    {partnerName === 'IBM' ? <IbmCourseCompletionsCounter compact /> : null}
                  </div>
                </div>
              </div>
            </div>
            <div className="mx-auto w-full max-w-md shrink-0 lg:mx-0 lg:mt-0 lg:w-[min(100%,380px)]">
              <HeroVideoPreviewCard
                partnerName={partnerName}
                brandHex={brandHex}
                videoSrc={heroVideoSrc}
                onOpen={heroCourseVideos.length > 0 ? () => setVideoPreviewOpen(true) : undefined}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-10">
        {usesProfileAboutCarousel(partnerName) || meetCreators.length > 0 ? (
          <section className="mb-10" aria-labelledby="partner-spotlight-heading">
            <h2 id="partner-spotlight-heading" className="cds-subtitle-lg mb-4 text-[var(--cds-color-grey-975)]">
              {meetSectionHeading}
            </h2>
            {heroTopSkills.length > 0 ? (
              <div className="mb-4">
                <CreatorTopSkillsTags skills={heroTopSkills} />
              </div>
            ) : null}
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
          <h2 className="cds-subtitle-lg mb-4 text-[var(--cds-color-grey-975)]">Courses by {partnerName}</h2>
          <CoursesCatalogCarousel
            courses={SAMPLE_COURSES}
            partnerName={partnerName}
            enrolledCourses={enrolledCourses}
            onCourseClick={onCourseClick}
            onEnroll={(title) =>
              requireAuth(`Sign in to enroll in ${title}.`, () => toggleCourseEnrolled(title))
            }
          />
        </section>

        {/* Item 2B reorder: partner feed follows courses. */}
        <section className="mb-10">
          <h2 className="cds-subtitle-lg mb-4 text-[var(--cds-color-grey-975)]">{`${partnerName}'s feed`}</h2>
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

        {/* Challenges — featured carousel after feed. */}
        {profileChallenges.length > 0 ? (
          <section className="mb-10" aria-labelledby="challenges-heading">
            <h2 id="challenges-heading" className="cds-subtitle-lg mb-4 text-[var(--cds-color-grey-975)]">
              Challenges by {isOrgProfile ? partnerName : partnerName.split(' ')[0]}
            </h2>
            <ChallengesCarousel
              challenges={profileChallenges}
              onJoin={(c) => requireAuth(`Sign in to join the ${c.name} challenge.`, () => {})}
            />
          </section>
        ) : null}


        {hostedLiveEvents.length > 0 ? (
          <section className="mb-10" aria-labelledby="live-events-heading">
            <h2 id="live-events-heading" className="cds-subtitle-lg mb-4 text-[var(--cds-color-grey-975)]">
              Live events
            </h2>
            <div className="flex flex-col gap-3">
              {hostedLiveEvents.map((event) => (
                <LiveEventBlock
                  key={event.id}
                  event={event}
                  onRSVP={() => requireAuth(`Sign in to save your seat for ${event.title}.`, () => {})}
                  onCreatorClick={onNavigateToCreator}
                />
              ))}
            </div>
          </section>
        ) : null}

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

        <CreatorPartnerNewsSection partnerName={partnerName} />

        {/* Similar creators — Items 2D + 2E consolidated.
            Replaces the previous "Recommended creators" (always-same-3) and
            "Also viewed" (duplicate). Now per-creator via getRecommendedFor,
            weighted by topic + group + specialization overlap. */}
        {onNavigateToCreator && (
          <section className="mb-10 border-t border-[var(--cds-color-grey-100)] pt-10">
            <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-1">Similar creators</h2>
            <p className="cds-body-secondary text-[var(--cds-color-grey-700)] mb-4">
              Other creators learners following {partnerName} also follow.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {getRecommendedFor(partnerName).map((e) => {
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
                    <button
                      type="button"
                      onClick={() => onNavigateToCreator(e.name)}
                      className="cds-action-secondary shrink-0 rounded-[var(--cds-border-radius-100)] border border-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] px-3 py-1.5 text-[var(--cds-color-blue-700)] transition-colors hover:bg-[var(--cds-color-blue-25)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cds-color-blue-700)] focus-visible:ring-offset-2"
                      aria-label={`View ${e.name} profile`}
                    >
                      View
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {onOpenAskModal && onNavigateToQABoard ? (
          <AskEndOfFeedCard onOpenAskModal={onOpenAskModal} onNavigateToQABoard={onNavigateToQABoard} />
        ) : null}

      </div>
    </div>
    <HeroVideoPlayerModal
      open={videoPreviewOpen}
      onClose={() => setVideoPreviewOpen(false)}
      partnerName={partnerName}
      partnerLogoSrc={isOrgProfile ? partnerLogoSrc(partnerName) : undefined}
      videos={heroCourseVideos}
      onTryFree={
        onCourseClick
          ? (courseTitle) => {
              onCourseClick(courseTitle);
              setVideoPreviewOpen(false);
            }
          : undefined
      }
    />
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
