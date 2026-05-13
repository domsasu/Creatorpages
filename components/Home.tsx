
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Icons } from './Icons';
import { CourseData, Status, ContentType } from '../types';
import { PlanType } from './PersonalizeLearningModal';
import {
  aggregateSkillPoints,
  courseCompletionDisplayPercent,
  SKILL_SUBSKILLS,
  buildDailyGoalLessonIds,
  sumLessonPoints,
} from '../skills';
import { useVersion, useFeature } from '../VersionContext';
import { FeedHero } from './feed/FeedHero';
import { MiniFeed } from './MiniFeed';
import { AskEndOfFeedCard } from './feed/AskEndOfFeedCard';
import { FollowButton } from './FollowButton';
import { LiveEventBlock, SAMPLE_LIVE_EVENTS } from './feed/LiveEventBlock';
import { DIRECTORY, type DirectoryEntry } from './CreatorsDirectory';
import { useFollowedCreators } from './feed/followedCreators';
import { getAllStreamFeedPlaceholderItems, JOINED_FEED_COHORT_IDS, type FeedPlaceholderItem } from '../constants/feedCohorts';

// Assessment sub-skill results type - matches App.tsx
interface AssessmentSubSkillResults {
  "Prepare Datasets in Power BI": number;
  "Connecting and Importing Data": number;
  "Preparing and Cleaning Data": number;
  "Visualizing and Reporting Clean Data": number;
}

interface HomeProps {
  onResume: () => void;
  currentSP: number;
  courseData: CourseData;
  dailySP: number;
  dailyGoalSP: number;
  learningItemsCompleted: number;
  assignmentItemsCompleted: number;
  learningPlan?: PlanType | null;
  dailyGoalCompletions?: number;
  assessmentResults?: AssessmentSubSkillResults | null;
  onNavigateToDashboard?: () => void;
  onNavigateToFeed?: () => void;
  onTakeSkillAssessment?: () => void;
  /** V3: route to the Q&A board (Submit-a-Q ingress). */
  onNavigateToQABoard?: () => void;
  /** V3: open the global Ask Coursera modal directly (used by the end-of-feed Ask card). */
  onOpenAskModal?: () => void;
  /** V3: open a creator profile (used by Live event host link). */
  onNavigateToCreator?: (name: string) => void;
  /** V3: open a course / content XDP page. */
  onNavigateToCourseXDP?: (courseTitle: string, partnerName: string | null) => void;
  dailyTimeGoal?: number;
  introModalClosed?: boolean;
  enrolledCoursesLoading?: boolean;
  /** Shown in MiniFeed (e.g. role title); falls back to cohort pill if omitted. */
  careerGoalTitle?: string;
}

// Calculate career progress based on skills XP (matches MyLearning.tsx logic)
const calculateCareerProgress = (assessmentComplete: boolean, dataAcquisitionProgress: number): { earned: number; total: number; percentage: number } => {
  const maxTotalPoints = 100; // Each skill totals 100
  
  const skillsProgress = [
    assessmentComplete ? maxTotalPoints : dataAcquisitionProgress, // Data Acquisition and Preparation
    0,                       // Data Transformation and Manipulation
    100,                     // Data Analysis and Exploration (verified)
    0,                       // Data Visualization and Reporting
    0,                       // Statistical Modeling and Inference
    0,                       // Database Operations for Data Analysis
    0,                       // GenAI Assistance
  ];
  
  const totalEarned = skillsProgress.reduce((sum, p) => sum + p, 0);
  const totalPossible = skillsProgress.length * maxTotalPoints;
  const percentage = Math.round((totalEarned / totalPossible) * 100);
  
  return { earned: totalEarned, total: totalPossible, percentage };
};

type CourseCohort =
  | { style: 'enrolled'; hashtag: '#AIpowered' | '#Careerswitchers'; count: number }
  | { style: 'trending'; hashtag: '#AIpowered' | '#Careerswitchers' };

// Placeholder course card data
const recommendedCourses: Array<{
  id: number;
  title: string;
  provider: string;
  skills: string[];
  rating: number;
  reviews: string;
  level: string;
  duration: string;
  image: string;
  isTopRecommendation: boolean;
  cohort: CourseCohort;
}> = [
  {
    id: 1,
    title: "Generative AI for Data Scientists",
    provider: "IBM",
    skills: ["Python Programming", "Microsoft Excel", "Data Visualization"],
    rating: 4.8,
    reviews: "147K",
    level: "Beginner",
    duration: "6 months",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=400",
    isTopRecommendation: true,
    cohort: { style: 'enrolled', hashtag: '#AIpowered', count: 12 },
  },
  {
    id: 2,
    title: "Generative AI for Data Scientists",
    provider: "IBM",
    skills: ["Python Programming", "Microsoft Excel", "Data Visualization"],
    rating: 4.8,
    reviews: "147K",
    level: "Beginner",
    duration: "6-4 months",
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=400",
    isTopRecommendation: false,
    cohort: { style: 'trending', hashtag: '#Careerswitchers' },
  },
  {
    id: 3,
    title: "Generative AI for Data Scientists",
    provider: "IBM",
    skills: ["Python Programming", "Microsoft Excel", "Data Visualization"],
    rating: 4.8,
    reviews: "147K",
    level: "Beginner",
    duration: "6-6 months",
    image: "https://images.unsplash.com/photo-1504868584819-f8e8b4b6d7e3?auto=format&fit=crop&q=80&w=400",
    isTopRecommendation: false,
    cohort: { style: 'enrolled', hashtag: '#Careerswitchers', count: 8 },
  },
  {
    id: 4,
    title: "Generative AI",
    provider: "IBM",
    skills: ["Python Programming", "Microsoft Excel", "Data Visualization"],
    rating: 4.8,
    reviews: "147K",
    level: "Beginner",
    duration: "Profess...",
    image: "https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&q=80&w=400",
    isTopRecommendation: false,
    cohort: { style: 'trending', hashtag: '#AIpowered' },
  },
];

function cohortStatusFullText(cohort: CourseCohort): string {
  if (cohort.style === 'enrolled') {
    return `${cohort.count} in ${cohort.hashtag} enrolled`;
  }
  return `Trending in ${cohort.hashtag}`;
}

const COHORT_LINE_TYPE_MS = 32;

function RecommendedCourseCard({
  course,
}: {
  course: (typeof recommendedCourses)[number];
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const fullText = cohortStatusFullText(course.cohort);
  const [typed, setTyped] = useState('');
  const [shouldType, setShouldType] = useState(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const checkFullyInView = (entry: IntersectionObserverEntry) => {
      if (!entry.isIntersecting) return false;
      const br = entry.boundingClientRect;
      const vh = window.innerHeight || document.documentElement.clientHeight;
      return br.top >= -2 && br.bottom <= vh + 2 && br.height > 0;
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const ratioOk = entry.intersectionRatio >= 0.985;
          const h = entry.boundingClientRect.height;
          const visibleFrac =
            h > 0 ? entry.intersectionRect.height / h : 0;
          const mostlyVisible = visibleFrac >= 0.92;
          if (ratioOk || checkFullyInView(entry) || mostlyVisible) {
            setShouldType(true);
            io.disconnect();
            return;
          }
        }
      },
      {
        threshold: Array.from({ length: 21 }, (_, i) => i / 20),
        rootMargin: '0px',
      }
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldType) return;
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      setTyped(fullText.slice(0, i));
      if (i >= fullText.length) window.clearInterval(timer);
    }, COHORT_LINE_TYPE_MS);
    return () => window.clearInterval(timer);
  }, [shouldType, fullText]);

  return (
    <div
      ref={cardRef}
      className="bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] rounded-[var(--cds-border-radius-200)] overflow-hidden hover:shadow-[var(--cds-elevation-level2)] transition-shadow group flex-1 min-w-0 flex flex-col"
    >
      {/* Thumbnail */}
      <div className="relative h-[130px] overflow-hidden rounded-[var(--cds-border-radius-100)] m-2">
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105 rounded-[var(--cds-border-radius-100)]"
          style={{ backgroundImage: `url("${course.image}")` }}
        />
        {course.isTopRecommendation && (
          <div className="absolute top-2 left-2 bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] cds-subtitle-sm text-[var(--cds-color-grey-975)] px-2 py-0.5 rounded-[var(--cds-border-radius-400)]">
            Top recommendation
          </div>
        )}
      </div>

      <div className="px-3 pb-3 pt-1 flex flex-col flex-1">
        {/* Partner label */}
        <div className="flex items-center gap-1.5 mb-2">
          <div className="w-5 h-5 border border-[var(--cds-color-grey-100)] rounded-[var(--cds-border-radius-50)] flex items-center justify-center shrink-0 bg-[var(--cds-color-white)]">
            <span className="cds-body-tertiary text-[var(--cds-color-grey-975)] leading-none" style={{ fontSize: '8px' }}>{course.provider.slice(0, 3)}</span>
          </div>
          <span className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{course.provider}</span>
        </div>

        {/* Title */}
        <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)] mb-2 line-clamp-2">
          {course.title}
        </h3>

        {/* Skills */}
        <p className="cds-body-secondary text-[var(--cds-color-grey-600)] mb-2 line-clamp-2">
          <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">Skills you&apos;ll gain: </span>
          {course.skills.join(', ')}
        </p>

        {/* Rating */}
        <div className="flex items-center gap-1 cds-body-secondary text-[var(--cds-color-grey-600)] mb-1.5">
          <span className="material-symbols-rounded text-[var(--cds-color-grey-975)]" style={{ fontSize: '16px', fontVariationSettings: "'FILL' 1" }}>star</span>
          <span className="text-[var(--cds-color-grey-975)]">{course.rating}</span>
          <span>· {course.reviews} reviews</span>
        </div>

        {/* Meta */}
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-2">
          {course.level} · Professional Certificate · {course.duration}
        </p>

        {/* Social proof */}
        <div
          className="mb-2 flex items-start gap-1.5"
          role="status"
          aria-label={fullText}
        >
          <span
            className="material-symbols-rounded shrink-0 text-[var(--cds-color-green-700)]"
            aria-hidden
            style={{ fontSize: '16px' }}
          >
            {course.cohort.style === 'enrolled' ? 'groups' : 'trending_up'}
          </span>
          <div className="relative flex-1 min-w-0">
            <p className="cds-body-tertiary invisible whitespace-pre-wrap break-words" aria-hidden>
              {fullText}
            </p>
            <p className="cds-body-tertiary text-[var(--cds-color-green-700)] absolute left-0 top-0 whitespace-pre-wrap break-words">
              {typed}
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}

const trendingItems = {
  mostPopular: [
    { title: "Google AI Essentials", provider: "Google", type: "Specialization", rating: 4.9, image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&q=80&w=128&h=128" },
    { title: "Agentic AI and AI Agents", provider: "Microsoft", type: "Course", rating: 4.9, image: "https://images.unsplash.com/photo-1515879218367-8466d910auj7?auto=format&fit=crop&q=80&w=128&h=128" },
    { title: "Agentic AI and AI Agents", provider: "Meta", type: "Course", rating: 4.9, image: "https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?auto=format&fit=crop&q=80&w=128&h=128" },
  ],
  weeklySpotlight: [
    { title: "Successful Negotiation: Essential", provider: "IBM", type: "Specialization", rating: 4.9, image: "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&q=80&w=128&h=128" },
    { title: "Successful Negotiation: Essential", provider: "IBM", type: "Professional Certificate", rating: 4.9, image: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80&w=128&h=128" },
    { title: "Successful Negotiation: Essential", provider: "Google", type: "Professional Certificate", rating: 4.9, image: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&q=80&w=128&h=128" },
  ],
  earnDegree: [
    { title: "Excel Skills for Business", provider: "University of Illinois", type: "Specialization", rating: 4.9, image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=128&h=128" },
    { title: "Prompt Engineering for ChatGPT", provider: "IBM", type: "Course", rating: 4.9, image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=128&h=128" },
    { title: "Strategic Leadership and...", provider: "Macquarie University", type: "Course", rating: 4.9, image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=128&h=128" },
  ]
};

const inDemandSkills = [
  "Natural Language", "Prompt Engineering", "Python", "Generative AI", 
  "Computer Vision", "SQL", "Responsible AI", "Prompt Engineering",
  "Computer Vision", "Computer Vision", "Computer Vision"
];

const collectionCourses = [
  {
    id: 1,
    title: "English for Career Development",
    provider: "University of Pennsylvania",
    description: "Skills you'll gain: Business communication, Human Resources, Interviewing Skills, Verbal Communication Skills, Language Learning",
    rating: 4.8,
    reviews: "16K",
    level: "Beginner",
    duration: "1-3 months",
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: 2,
    title: "English for Career Development",
    provider: "University of Pennsylvania",
    description: "Skills you'll gain: Business communication, Human Resources, Interviewing Skills, Verbal Communication Skills, Language Learning",
    rating: 4.8,
    reviews: "16K",
    level: "Beginner",
    duration: "1-3 months",
    image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: 3,
    title: "English for Career Development",
    provider: "University of Pennsylvania",
    description: "Skills you'll gain: Business communication, Human Resources, Interviewing Skills, Verbal Communication Skills, Language Learning",
    rating: 4.8,
    reviews: "16K",
    level: "Beginner",
    duration: "1-3 months",
    image: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: 4,
    title: "English for Career Development",
    provider: "University of Pennsylvania",
    description: "Skills you'll gain: Business communication, Human Resources, Interviewing Skills, Verbal Communication Skills, Language Learning",
    rating: 4.8,
    reviews: "16K",
    level: "Beginner",
    duration: "1-3 months",
    image: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80&w=400"
  }
];

// ─── Creator discovery card (used in HomeCreatorsCarousel) ───────────────────
const CreatorDiscoveryCard: React.FC<{
  entry: DirectoryEntry;
  isFollowed: boolean;
  onOpen: () => void;
  onToggleFollow: () => void;
}> = ({ entry, isFollowed, onOpen, onToggleFollow }) => {
  const initials = entry.logoLabel ?? entry.name.slice(0, 2).toUpperCase();
  // Teaser thumbnail gradient — stable per brand color
  const brandHex = entry.brand;
  return (
    <article className="flex flex-col rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] hover:shadow-[var(--cds-elevation-level2)] transition-shadow w-[200px] shrink-0 overflow-hidden">
      {/* Card body */}
      <div className="p-3 flex flex-col gap-2.5 flex-1">
        <button type="button" onClick={onOpen} className="flex items-center gap-2.5 text-left group">
          <div
            className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center text-white cds-body-tertiary font-semibold"
            style={{ backgroundColor: entry.brand }}
            aria-hidden
          >
            {initials}
          </div>
          <div className="min-w-0">
            <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] line-clamp-1 group-hover:text-[var(--cds-color-blue-700)] transition-colors">{entry.name}</p>
            <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] line-clamp-1">
              {entry.specializations[0] ?? (entry.kind === 'people' ? 'Educator' : 'Organization')}
            </p>
          </div>
        </button>

        {/* Tags */}
        <div className="flex flex-wrap gap-1">
          {entry.trending ? (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-green-25,var(--cds-color-grey-50))] text-[var(--cds-color-green-700)]">
              <span className="material-symbols-rounded" style={{ fontSize: '10px' }}>trending_up</span>
              trending
            </span>
          ) : null}
          {entry.tags.slice(0, 2).map((t) => (
            <span key={t} className="px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)]">
              #{t}
            </span>
          ))}
        </div>

        <FollowButton
          isFollowed={isFollowed}
          onClick={onToggleFollow}
          size="md"
          fullWidth
          ariaLabel={`${isFollowed ? 'Unfollow' : 'Follow'} ${entry.name}`}
        />
      </div>
    </article>
  );
};

// ─── Content card for the "From creators you follow" strip ───────────────────
// Shows a media preview tile matching the feed style: gradient thumbnail, type badge,
// social tags, title, clickable creator name.
// `featured` = first card gets a larger width + taller thumbnail.
const FollowingContentCard: React.FC<{
  item: FeedPlaceholderItem;
  onOpenCreator: (name: string) => void;
  featured?: boolean;
}> = ({ item, onOpenCreator, featured = false }) => {
  // Stable gradient tint + reaction count derived from title hash
  const h = useMemo(() => {
    let n = 2166136261;
    for (let i = 0; i < item.title.length; i++) {
      n ^= item.title.charCodeAt(i);
      n = Math.imul(n, 16777619);
    }
    return n >>> 0;
  }, [item.title]);

  const tints = [
    'from-[var(--cds-color-blue-700)] to-[var(--cds-color-purple-950)]',
    'from-[var(--cds-color-pink-700)] to-[var(--cds-color-yellow-700)]',
    'from-[var(--cds-color-green-700)] to-[var(--cds-color-blue-700)]',
    'from-[var(--cds-color-purple-950)] to-[var(--cds-color-pink-700)]',
    'from-[var(--cds-color-yellow-700)] to-[var(--cds-color-red-700)]',
  ];
  const tint = tints[h % tints.length];
  const reactions = 18 + (h & 0x1ff);

  const typeBadgeClass =
    item.type === 'video'
      ? 'bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-800)]'
      : item.type === 'article'
        ? 'bg-[var(--cds-color-green-100)] text-[var(--cds-color-green-700)]'
        : 'bg-[var(--cds-color-yellow-50)] text-[var(--cds-color-yellow-700)]';
  const typeLabel = item.type === 'video' ? 'Video' : item.type === 'article' ? 'Article' : 'Podcast';

  const socialTags = (item.socialContextTags ?? []).slice(0, 2);

  // Portrait card — matches the MiniFeed "Catch the latest" tile proportions
  return (
    <article
      className={`relative flex flex-col rounded-[var(--cds-border-radius-200)] overflow-hidden shrink-0 hover:shadow-[var(--cds-elevation-level2)] transition-shadow cursor-pointer ${featured ? 'w-[210px]' : 'w-[185px]'}`}
      style={{ height: '370px' }}
    >
      {/* Full-card gradient background */}
      <div className={`absolute inset-0 bg-gradient-to-br ${tint}`}>
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage: 'radial-gradient(circle at 30% 50%, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
      </div>

      {/* Type badge top-left */}
      <span className={`absolute top-2 left-2 z-10 px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] ${typeBadgeClass}`}>
        {typeLabel}
      </span>

      {/* Play button center */}
      {item.type !== 'article' && (
        <span className="absolute inset-0 flex items-center justify-center z-10" aria-hidden>
          <span className={`flex items-center justify-center rounded-full bg-white/90 text-[var(--cds-color-grey-975)] shadow-sm ${featured ? 'h-11 w-11 text-base' : 'h-9 w-9 text-sm'}`}>
            ▶
          </span>
        </span>
      )}

      {/* Bottom overlay — tags + title + creator */}
      <div className="absolute bottom-0 left-0 right-0 z-10 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3 pt-8">
        {socialTags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-1.5">
            {socialTags.map((tag) => {
              const isTrending = tag.startsWith('trending in');
              return (
                <span
                  key={tag}
                  className={`inline-flex items-center rounded-[var(--cds-border-radius-400)] px-1.5 py-0.5 cds-body-tertiary bg-black/30 backdrop-blur-[2px] ${isTrending ? 'text-[var(--cds-color-green-300,#86efac)]' : 'text-white/90'}`}
                >
                  {isTrending && (
                    <span className="material-symbols-rounded mr-0.5" style={{ fontSize: '10px' }}>trending_up</span>
                  )}
                  {tag}
                </span>
              );
            })}
          </div>
        )}
        <p className="cds-subtitle-sm text-white line-clamp-2 mb-1">{item.title}</p>
        <div className="flex items-center justify-between gap-1">
          {item.clipCreatorName ? (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onOpenCreator(item.clipCreatorName!); }}
              className="cds-body-tertiary text-white/80 hover:text-white truncate text-left"
            >
              {item.clipCreatorName}
            </button>
          ) : null}
          <span className="cds-body-tertiary text-white/70 shrink-0 inline-flex items-center gap-0.5">
            <span aria-hidden>🙂</span>
            <span className="tabular-nums">{reactions}</span>
          </span>
        </div>
      </div>
    </article>
  );
};

export const Home: React.FC<HomeProps> = ({
    onResume, 
    currentSP, 
    courseData, 
    dailySP, 
    dailyGoalSP, 
    learningItemsCompleted, 
    assignmentItemsCompleted,
    learningPlan,
    dailyGoalCompletions = 0,
    assessmentResults,
    onNavigateToDashboard,
    onNavigateToFeed,
    onOpenAskModal,
    onTakeSkillAssessment,
    onNavigateToQABoard,
    onNavigateToCreator,
    onNavigateToCourseXDP,
    dailyTimeGoal = 60,
    introModalClosed = true,
    enrolledCoursesLoading = false,
    careerGoalTitle,
}) => {
  const { version } = useVersion();
  const homeHeroExtraClass = (useFeature('homeHeroExtraClass') as string | undefined) ?? '';
  // Splashy hero video preview at top of Home (V1 only). When on, FeedHero
  // takes the top slot and MiniFeed moves down into the white content area
  // above "Creators to follow". V2 keeps MiniFeed at top.
  const splashyHeroVideoOn = useFeature('splashyHeroVideo') === true;
  const streakHoursCompletedToday = 0;

  const [selectedChip, setSelectedChip] = useState('chip1');

  // Intro video: muted by default, end state for "Continue watching"
  const [introVideoMuted, setIntroVideoMuted] = useState(true);
  const [introVideoEnded, setIntroVideoEnded] = useState(false);
  const introVideoRef = useRef<HTMLVideoElement>(null);
  /** Mini-feed reel previews below — pause hero when they’re active on screen. */
  const [miniFeedPreviewVideosActive, setMiniFeedPreviewVideosActive] = useState(false);

  // ─── Creator following state (shared between both carousels) ───────────────
  const { followed, isFollowed, toggleFollow } = useFollowedCreators();

  // Creators sorted: topVoice first, then recommended, then rest — cap at 12
  const discoverCreators = useMemo(() => {
    const tv = DIRECTORY.filter((e) => e.topVoice);
    const rec = DIRECTORY.filter((e) => !e.topVoice && e.recommended);
    const rest = DIRECTORY.filter((e) => !e.topVoice && !e.recommended);
    return [...tv, ...rec, ...rest].slice(0, 12);
  }, []);

  // Content from creators the learner follows — videos only (like the old feed)
  const followingContent = useMemo<FeedPlaceholderItem[]>(() => {
    if (followed.length === 0) return [];
    const all = getAllStreamFeedPlaceholderItems(JOINED_FEED_COHORT_IDS);
    return all
      .filter((it) => it.clipCreatorName && followed.includes(it.clipCreatorName) && it.type === 'video')
      .slice(0, 10);
  }, [followed]);

  useEffect(() => {
    const v = introVideoRef.current;
    if (!v) return;
    if (miniFeedPreviewVideosActive) {
      v.pause();
    } else if (!introVideoEnded) {
      void v.play().catch(() => {});
    }
  }, [miniFeedPreviewVideosActive, introVideoEnded]);
  
  // Animated percentage counter state
  const [displayedPercentage, setDisplayedPercentage] = useState(0);
  const [isBreathing, setIsBreathing] = useState(false);
  
  // Calculate career progress percentage
  const isAssessmentComplete = !!assessmentResults;
  
  const completedLessonsForSkills = courseData.modules
    .flatMap((m) => m.lessons)
    .filter((lesson) => lesson.status === Status.COMPLETED);
  const earnedSkillPoints = aggregateSkillPoints(completedLessonsForSkills);
  const maxSubSkillPoints = 25;
  const subSkillPoints = SKILL_SUBSKILLS.reduce<Record<string, number>>((acc, name) => {
    acc[name] = Math.min(maxSubSkillPoints, earnedSkillPoints[name] || 0);
    return acc;
  }, {});
  const dataAcquisitionProgress = SKILL_SUBSKILLS.reduce((sum, name) => sum + subSkillPoints[name], 0);

  const careerProgress = calculateCareerProgress(isAssessmentComplete, dataAcquisitionProgress);

  // Course completion: completed lessons / total lessons
  const totalLessons = courseData.modules.reduce((acc, m) => acc + m.lessons.length, 0);
  const completedLessons = courseData.modules.reduce((acc, m) => acc + m.lessons.filter(l => l.status === Status.COMPLETED).length, 0);
  const completionPercentage = courseCompletionDisplayPercent(
    completedLessons,
    totalLessons
  );

  // Animate course completion percentage when intro modal closes or when returning to homepage
  useEffect(() => {
    // Don't start animation until intro modal is closed
    if (!introModalClosed) return;
    
    // Reset to 0 when animation should start
    setDisplayedPercentage(0);
    setIsBreathing(false);
    
    let intervalId: NodeJS.Timeout | null = null;
    
    // Start animation after a small delay (target = course completion, not career progress)
    const startDelay = setTimeout(() => {
      const targetPercentage = completionPercentage;
      const duration = 1500; // 1.5 seconds
      const steps = targetPercentage;
      const stepDuration = duration / Math.max(steps, 1);
      
      let currentStep = 0;
      intervalId = setInterval(() => {
        currentStep++;
        setDisplayedPercentage(Math.min(currentStep, targetPercentage));
        
        if (currentStep >= targetPercentage) {
          if (intervalId) clearInterval(intervalId);
          // Trigger breathing animation
          setIsBreathing(true);
          setTimeout(() => setIsBreathing(false), 600);
        }
      }, stepDuration);
    }, 300);
    
    return () => {
      clearTimeout(startDelay);
      if (intervalId) clearInterval(intervalId);
    };
  }, [introModalClosed, completionPercentage]); // Trigger when modal closes or course completion changes

  // Calculate today's learning plan based on recommended 30 min option
  const todaysPlan = useMemo(() => {
    // Use recommended 30 minutes for home page display
    const recommendedMinutes = 30;
    
    // Find first incomplete lesson to use as start
    const allLessons = courseData.modules.flatMap(m => m.lessons);
    const firstIncomplete = allLessons.find(l => l.status !== Status.COMPLETED);
    const startLessonId = firstIncomplete?.id || allLessons[0]?.id || null;
    
    const dailyGoalLessonIds = buildDailyGoalLessonIds(courseData, startLessonId, recommendedMinutes);
    const dailyGoalLessons = dailyGoalLessonIds
      .map(id => allLessons.find(l => l.id === id))
      .filter((l): l is NonNullable<typeof l> => Boolean(l));
    
    const totalXP = sumLessonPoints(dailyGoalLessons);
    const lessonCount = dailyGoalLessons.length;
    
    // Get lesson titles for the description
    const lessonTitles = dailyGoalLessons.map(l => l.title);
    
    // Create a dynamic description based on lesson topics
    const topicKeywords = lessonTitles.flatMap(title => {
      const keywords: string[] = [];
      if (title.toLowerCase().includes('chart')) keywords.push('charts');
      if (title.toLowerCase().includes('visual')) keywords.push('visualizations');
      if (title.toLowerCase().includes('data')) keywords.push('data analysis');
      if (title.toLowerCase().includes('clean')) keywords.push('data cleaning');
      if (title.toLowerCase().includes('practice') || title.toLowerCase().includes('best')) keywords.push('best practices');
      return keywords;
    });
    const uniqueTopics = [...new Set(topicKeywords)].slice(0, 3);
    
    const description = uniqueTopics.length > 0 
      ? `Today you'll explore ${uniqueTopics.join(', ')}.`
      : `Build your data visualization skills.`;
    
    const firstLesson = dailyGoalLessons[0];
    return {
      skillName: "Visualizing and Reporting Clean Data",
      totalXP,
      lessonCount,
      timeLabel: "30 min",
      lessonTitles,
      description: `${description} Complete your daily goal and keep your streak going!`,
      firstLesson: firstLesson ? { title: firstLesson.title, type: firstLesson.type, duration: firstLesson.duration || '' } : null
    };
  }, [courseData]);

  // Typewriter animation state for today's plan description
  const [typedText, setTypedText] = useState('');
  const [isTypingComplete, setIsTypingComplete] = useState(false);
  
  useEffect(() => {
    if (!introModalClosed) return;
    
    const text = todaysPlan.description;
    let index = 0;
    setTypedText('');
    setIsTypingComplete(false);
    
    const typeInterval = setInterval(() => {
      if (index < text.length) {
        setTypedText(text.slice(0, index + 1));
        index++;
      } else {
        setIsTypingComplete(true);
        clearInterval(typeInterval);
      }
    }, 25);
    
    return () => clearInterval(typeInterval);
  }, [todaysPlan.description, introModalClosed]);

  return (
    <div className="flex-1 bg-[var(--cds-color-white)] overflow-y-auto custom-scrollbar">
      
      {/* ── FULL-BLEED BLUE SECTION ──────────────────────────────────────────── */}
      {/* Runs from under the top nav to below the Submit Q card */}
        <div
          className={`relative ${courseData.theme === 'yellow' ? 'bg-[var(--cds-color-yellow-25)]' : 'bg-[var(--cds-color-emphasis-primary-bg-weak)]'} ${homeHeroExtraClass}`}
          data-prototype-version={version}
        >
          <div
            aria-hidden
            className="absolute inset-0 bg-no-repeat bg-[right_top] bg-[length:min(85%,900px)_auto] opacity-[0.55] pointer-events-none"
            style={{ backgroundImage: `url("${courseData.theme === 'yellow' ? '/course2/Yellow BG.png' : '/BG image C.png'}")` }}
          />
          <div className="relative z-10 max-w-[1440px] mx-auto px-6 py-8 space-y-6">
            {/* Issue 7: "Hi Priya!" greeting removed — was a filler h1 with
                hardcoded text. The hero IS the greeting; the splash video +
                the right-rail "Continue your course" card already establish
                personal context. */}

            {/* Top hero — V1 (splashyHeroVideo on): FeedHero left + Continue
                /Goals/Streak stacked to its right. The 3 cards used to sit
                in a horizontal row below the hero; moving them to the right
                shrinks the hero's footprint and pulls action items above
                the fold. V2 falls back to MiniFeed at top, 3 cards below. */}
            {splashyHeroVideoOn ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                <div className="lg:col-span-2">
                  <FeedHero onCourseClick={onNavigateToCourseXDP} />
                </div>
                {/* Issue 4: All three right-rail cards share the same internal
                    grid now — small icon + uppercase eyebrow + headline +
                    meta — so the column reads as "your daily anchor" instead
                    of three different products. */}
                <div className="flex flex-col gap-3">
                  {/* Continue your course */}
                  <button
                    type="button"
                    onClick={onResume}
                    className="bg-[var(--cds-color-white)] rounded-[var(--cds-border-radius-200)] p-4 text-left hover:shadow-[var(--cds-elevation-level2)] transition-shadow flex items-start gap-3"
                  >
                    <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]">
                      <span className="material-symbols-rounded" style={{ fontSize: '22px' }}>play_circle</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="cds-body-tertiary uppercase tracking-wide text-[var(--cds-color-grey-600)] mb-0.5">Continue your course</p>
                      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] truncate mb-1">{courseData.title}</p>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-[var(--cds-color-grey-100)] overflow-hidden">
                          <div
                            className="h-full bg-[var(--cds-color-blue-700)]"
                            style={{ width: `${displayedPercentage}%` }}
                          />
                        </div>
                        <p className="cds-body-tertiary text-[var(--cds-color-grey-700)] tabular-nums shrink-0">{displayedPercentage}%</p>
                      </div>
                    </div>
                  </button>

                  {/* Today's goals — Issue 4: same internal grid as Continue (icon + eyebrow + headline + meta) */}
                  <div className="bg-[var(--cds-color-white)] rounded-[var(--cds-border-radius-200)] p-4 flex items-start gap-3">
                    <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-purple-25)] text-[var(--cds-color-purple-700)]">
                      <span className="material-symbols-rounded" style={{ fontSize: '22px', fontVariationSettings: "'FILL' 1" }}>flag</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="cds-body-tertiary uppercase tracking-wide text-[var(--cds-color-grey-600)] mb-0.5">Today's goals</p>
                      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-1">12 XP to next badge</p>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-[var(--cds-color-grey-100)] overflow-hidden">
                          <div className="h-full bg-[var(--cds-color-purple-700)]" style={{ width: '40%' }} />
                        </div>
                        <p className="cds-body-tertiary text-[var(--cds-color-grey-700)] tabular-nums shrink-0">2 / 5</p>
                      </div>
                    </div>
                  </div>

                  {/* 1 week streak — Issue 4: same internal grid; day cells are a meta accessory below the headline */}
                  <div className="bg-[var(--cds-color-white)] rounded-[var(--cds-border-radius-200)] p-4 flex items-start gap-3">
                    <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-yellow-50)] text-[var(--cds-color-yellow-700)]">
                      <span className="material-symbols-rounded" style={{ fontSize: '22px', fontVariationSettings: "'FILL' 1" }}>local_fire_department</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="cds-body-tertiary uppercase tracking-wide text-[var(--cds-color-grey-600)] mb-0.5">Streak</p>
                      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-1.5">4 days · keep it alive</p>
                      <div className="flex gap-1">
                        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => {
                          const status: 'checked' | 'today' | 'future' = i === 4 ? 'today' : i < 4 ? 'checked' : 'future';
                          return (
                            <div
                              key={`${day}-${i}`}
                              className={`w-5 h-5 rounded-[var(--cds-border-radius-50)] flex items-center justify-center ${
                                status === 'checked'
                                  ? 'bg-[var(--cds-color-yellow-50)] text-[var(--cds-color-yellow-700)]'
                                  : status === 'today'
                                  ? 'bg-[var(--cds-color-grey-975)] text-white'
                                  : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-600)]'
                              }`}
                            >
                              {status === 'checked' ? (
                                <span className="material-symbols-rounded" style={{ fontSize: '14px', fontVariationSettings: "'FILL' 1" }} aria-hidden>check</span>
                              ) : (
                                <span className="cds-body-tertiary">{day}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {onNavigateToFeed && (
                  <MiniFeed
                    onOpenFeed={onNavigateToFeed}
                    onMiniFeedClipPlayingChange={setMiniFeedPreviewVideosActive}
                    onCreatorClick={onNavigateToCreator}
                    careerGoalTitle={careerGoalTitle}
                  />
                )}
                {/* V2 original layout — 3-up row below MiniFeed */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <button
                    type="button"
                    onClick={onResume}
                    className="bg-[var(--cds-color-white)] rounded-[var(--cds-border-radius-200)] p-4 text-left hover:shadow-[var(--cds-elevation-level2)] transition-shadow flex items-center gap-3"
                  >
                    <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]">
                      <span className="material-symbols-rounded" style={{ fontSize: '22px' }}>play_circle</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="cds-body-tertiary uppercase tracking-wide text-[var(--cds-color-blue-800)] mb-0.5">Continue your course</p>
                      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] truncate">{courseData.title}</p>
                      <p className="cds-body-tertiary text-[var(--cds-color-grey-700)]">{displayedPercentage}% complete</p>
                    </div>
                  </button>
                  <div className="bg-[var(--cds-color-white)] rounded-[var(--cds-border-radius-200)] p-4">
                    <h3 className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-2">Today&apos;s goals</h3>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2 py-1">
                        <Icons.TodoStarDone className="w-6 h-6 shrink-0" />
                        <p className="cds-body-secondary text-[var(--cds-color-grey-600)]">Gain 12XP for completing learning items</p>
                      </div>
                      <div className="flex items-center gap-2 py-1">
                        <Icons.TodoStarUndone className="w-6 h-6 shrink-0" />
                        <p className="cds-body-secondary text-[var(--cds-color-grey-600)]">Unlock daily goal stats on <span className="underline">My Learning</span></p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-[var(--cds-color-white)] rounded-[var(--cds-border-radius-200)] p-4">
                    <h3 className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-2">1 week streak</h3>
                    <div className="flex gap-2 mb-1">
                      {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((day, i) => {
                        const status: 'checked' | 'today' | 'future' = i === 4 ? 'today' : i < 4 ? 'checked' : 'future';
                        return (
                          <div key={day} className={`w-8 h-8 rounded-[var(--cds-border-radius-100)] flex items-center justify-center border ${status === 'checked' ? 'bg-[var(--cds-color-purple-25)] border-[var(--cds-color-purple-200)]' : 'bg-[var(--cds-color-white)] border-[var(--cds-color-grey-100)]'}`}>
                            {status === 'checked'
                              ? <span className="material-symbols-rounded text-[var(--cds-color-purple-700)]" style={{ fontSize: '22px' }}>done</span>
                              : <span className={`cds-body-secondary ${status === 'today' ? 'text-[var(--cds-color-grey-975)]' : 'text-[var(--cds-color-grey-600)]'}`}>{day}</span>}
                          </div>
                        );
                      })}
                    </div>
                    <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{streakHoursCompletedToday} hr today · 6.5h learned total</p>
                  </div>
                </div>
              </>
            )}

            {/* Live events carousel — was a single LiveEventBlock; now a
                horizontal swipe across upcoming events so users can see
                multiple at once, including a Diamond-exclusive entry. The
                inner LiveEventBlock handles its own Diamond visual. */}
            <section>
              <div className="flex items-center justify-between mb-2">
                <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Live this week</h3>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{SAMPLE_LIVE_EVENTS.length} upcoming</p>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x snap-mandatory">
                {SAMPLE_LIVE_EVENTS.map((event) => (
                  <div key={event.id} className="shrink-0 w-full md:w-[560px] snap-start">
                    <LiveEventBlock event={event} onCreatorClick={onNavigateToCreator} />
                  </div>
                ))}
              </div>
            </section>

            {/* (Item 1: the mid-page "Submit a Q" card was consolidated into the
                single end-of-MiniFeed AskEndOfFeedCard above.) */}
          </div>
        </div>

      {/* White Content Area */}
      <div className="max-w-[1440px] mx-auto px-6 py-10 space-y-12">

        {/* MiniFeed — moved here from top when FeedHero takes the splash slot.
            Sits above "Creators to follow" so users see content before
            being asked to follow people. */}
        {splashyHeroVideoOn && onNavigateToFeed ? (
          <section>
            <MiniFeed
              onOpenFeed={onNavigateToFeed}
              onMiniFeedClipPlayingChange={setMiniFeedPreviewVideosActive}
              onCreatorClick={onNavigateToCreator}
              careerGoalTitle={careerGoalTitle}
            />
          </section>
        ) : null}

        {/* Creators to follow — separate carousel */}
        {onNavigateToCreator && discoverCreators.length > 0 && (
          <section className="animate-widget-slide-up">
            <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Creators to follow</h2>
            <div className="flex gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {discoverCreators.map((entry) => (
                <CreatorDiscoveryCard
                  key={entry.name}
                  entry={entry}
                  isFollowed={isFollowed(entry.name)}
                  onOpen={() => onNavigateToCreator!(entry.name)}
                  onToggleFollow={() => toggleFollow(entry.name)}
                />
              ))}
            </div>
          </section>
        )}



        {/* Course Recommendations - loads in after top section */}
        <div className="animate-widget-slide-up-content">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">
              Master SQL as a <span className="underline">data analyst</span>
            </h2>
            <button className="flex items-center gap-1 cds-action-secondary text-[var(--cds-color-blue-700)] hover:underline">
              <span className="material-symbols-rounded" style={{ fontSize: '16px' }}>auto_awesome</span>
              Edit
            </button>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
            {recommendedCourses.map((course) => (
              <RecommendedCourseCard key={course.id} course={course} />
            ))}
          </div>

          {/* Pagination dots */}
          <div className="flex gap-2 mt-4">
            <div className="w-6 h-2 bg-[var(--cds-color-grey-975)] rounded-full"></div>
            <div className="w-2 h-2 bg-[var(--cds-color-grey-200)] rounded-full"></div>
            <div className="w-2 h-2 bg-[var(--cds-color-grey-200)] rounded-full"></div>
          </div>
        </div>

        {/* Trending Now */}
        <div>
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-3">Trending now</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Most Popular */}
            <div className="bg-[var(--cds-color-grey-25)] rounded-[var(--cds-border-radius-200)] p-4">
              <div className="flex items-center gap-2 mb-3">
                <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Most popular</h3>
                <span className="material-symbols-rounded text-[var(--cds-color-grey-600)]" style={{ fontSize: '20px' }}>arrow_forward</span>
              </div>
              <div className="flex flex-col gap-2">
                {trendingItems.mostPopular.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-[var(--cds-color-white)] rounded-[var(--cds-border-radius-100)] p-2 cursor-pointer group">
                    <div className="w-16 h-16 rounded-[var(--cds-border-radius-50)] shrink-0 overflow-hidden bg-[var(--cds-color-grey-100)]">
                      <img src={item.image} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 mb-0.5">
                        <div className="w-[18px] h-[18px] border border-[var(--cds-color-grey-100)] rounded-[var(--cds-border-radius-50)] shrink-0 bg-[var(--cds-color-white)]" />
                        <span className="cds-body-secondary text-[var(--cds-color-grey-600)]">{item.provider}</span>
                      </div>
                      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] group-hover:text-[var(--cds-color-blue-700)]">{item.title}</p>
                      <div className="flex items-center gap-2 cds-body-tertiary text-[var(--cds-color-grey-600)]">
                        <span>{item.type}</span>
                        <span>·</span>
                        <span className="flex items-center gap-0.5">
                          <span className="material-symbols-rounded text-[var(--cds-color-grey-975)]" style={{ fontSize: '12px', fontVariationSettings: "'FILL' 1" }}>star</span>
                          {item.rating}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Weekly Spotlight */}
            <div className="bg-[var(--cds-color-grey-25)] rounded-[var(--cds-border-radius-200)] p-4">
              <div className="flex items-center gap-2 mb-3">
                <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Weekly spotlight</h3>
                <span className="material-symbols-rounded text-[var(--cds-color-grey-600)]" style={{ fontSize: '20px' }}>arrow_forward</span>
              </div>
              <div className="flex flex-col gap-2">
                {trendingItems.weeklySpotlight.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-[var(--cds-color-white)] rounded-[var(--cds-border-radius-100)] p-2 cursor-pointer group">
                    <div className="w-16 h-16 rounded-[var(--cds-border-radius-50)] shrink-0 overflow-hidden bg-[var(--cds-color-grey-100)]">
                      <img src={item.image} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 mb-0.5">
                        <div className="w-[18px] h-[18px] border border-[var(--cds-color-grey-100)] rounded-[var(--cds-border-radius-50)] shrink-0 bg-[var(--cds-color-white)]" />
                        <span className="cds-body-secondary text-[var(--cds-color-grey-600)]">{item.provider}</span>
                      </div>
                      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] group-hover:text-[var(--cds-color-blue-700)]">{item.title}</p>
                      <div className="flex items-center gap-2 cds-body-tertiary text-[var(--cds-color-grey-600)]">
                        <span>{item.type}</span>
                        <span>·</span>
                        <span className="flex items-center gap-0.5">
                          <span className="material-symbols-rounded text-[var(--cds-color-grey-975)]" style={{ fontSize: '12px', fontVariationSettings: "'FILL' 1" }}>star</span>
                          {item.rating}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Earn a degree */}
            <div className="bg-[var(--cds-color-grey-25)] rounded-[var(--cds-border-radius-200)] p-4">
              <div className="flex items-center gap-2 mb-3">
                <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Earn a degree</h3>
                <span className="material-symbols-rounded text-[var(--cds-color-grey-600)]" style={{ fontSize: '20px' }}>arrow_forward</span>
              </div>
              <div className="flex flex-col gap-2">
                {trendingItems.earnDegree.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-[var(--cds-color-white)] rounded-[var(--cds-border-radius-100)] p-2 cursor-pointer group">
                    <div className="w-16 h-16 rounded-[var(--cds-border-radius-50)] shrink-0 overflow-hidden bg-[var(--cds-color-grey-100)]">
                      <img src={item.image} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 mb-0.5">
                        <div className="w-[18px] h-[18px] border border-[var(--cds-color-grey-100)] rounded-[var(--cds-border-radius-50)] shrink-0 bg-[var(--cds-color-white)]" />
                        <span className="cds-body-secondary text-[var(--cds-color-grey-600)]">{item.provider}</span>
                      </div>
                      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] group-hover:text-[var(--cds-color-blue-700)]">{item.title}</p>
                      <div className="flex items-center gap-2 cds-body-tertiary text-[var(--cds-color-grey-600)]">
                        <span>{item.type}</span>
                        <span>·</span>
                        <span className="flex items-center gap-0.5">
                          <span className="material-symbols-rounded text-[var(--cds-color-grey-975)]" style={{ fontSize: '12px', fontVariationSettings: "'FILL' 1" }}>star</span>
                          {item.rating}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* In-demand Skills */}
        <div>
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">In-demand skills</h2>
          <div className="flex items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {inDemandSkills.map((skill, idx) => (
                <button
                  key={idx}
                  className="px-3 py-2 bg-[var(--cds-color-blue-25)] rounded-full cds-body-secondary text-[var(--cds-color-grey-975)] hover:bg-[var(--cds-color-blue-50)] transition-colors"
                >
                  {skill}
                </button>
              ))}
            </div>
            <button className="bg-[var(--cds-color-white)] rounded-[var(--cds-border-radius-100)] p-2 flex items-center justify-center shrink-0">
              <span className="material-symbols-rounded" style={{ fontSize: '20px' }}>chevron_right</span>
            </button>
          </div>
        </div>

        {/* Collection Title */}
        <div>
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-2">Collection Title</h2>

          {/* Filter Chips */}
          <div className="flex flex-wrap gap-1 mb-4">
            {['Chip 1', 'Chip 2', 'Chip 3'].map((chip, idx) => (
              <button
                key={chip}
                onClick={() => setSelectedChip(`chip${idx + 1}`)}
                className={`cds-body-secondary h-8 rounded-[var(--cds-border-radius-400)] px-3 py-1 transition-colors ${
                  selectedChip === `chip${idx + 1}`
                    ? 'bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] text-[var(--cds-color-grey-975)]'
                    : 'bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] text-[var(--cds-color-grey-975)] hover:bg-[var(--cds-color-grey-25)]'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Collection Cards */}
          <div className="flex gap-4">
            {collectionCourses.map((course) => (
              <div key={course.id} className="bg-[var(--cds-color-white)] border-2 border-[var(--cds-color-grey-100)] rounded-[var(--cds-border-radius-200)] overflow-hidden hover:shadow-[var(--cds-elevation-level2)] transition-shadow group flex-1 min-w-0 flex flex-col">
                {/* Course Image */}
                <div className="relative h-[171px] overflow-hidden rounded-[var(--cds-border-radius-100)] m-2">
                  <div className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105 rounded-[var(--cds-border-radius-100)]" style={{ backgroundImage: `url("${course.image}")` }}></div>
                </div>

                {/* Course Content */}
                <div className="px-3 pb-3 pt-1 flex flex-col flex-1">
                  {/* Partner */}
                  <div className="flex items-center gap-1.5 mb-2">
                    <div className="w-6 h-6 border border-[var(--cds-color-grey-100)] rounded-[var(--cds-border-radius-50)] flex items-center justify-center shrink-0 bg-[var(--cds-color-white)]">
                      <span className="cds-body-tertiary text-[var(--cds-color-grey-975)] leading-none" style={{ fontSize: '8px' }}>UP</span>
                    </div>
                    <span className="cds-body-secondary text-[var(--cds-color-grey-600)]">{course.provider}</span>
                  </div>

                  {/* Title */}
                  <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)] mb-2">{course.title}</h3>

                  {/* Description */}
                  <p className="cds-body-secondary text-[var(--cds-color-grey-600)] mb-4 line-clamp-3">
                    {course.description}
                  </p>

                  <div className="flex-1" />

                  {/* Rating */}
                  <div className="flex items-center gap-1 mb-1">
                    <span className="material-symbols-rounded text-[var(--cds-color-grey-975)]" style={{ fontSize: '20px', fontVariationSettings: "'FILL' 1" }}>star</span>
                    <span className="cds-subtitle-md text-[var(--cds-color-grey-975)]">{course.rating}</span>
                    <span className="cds-body-secondary text-[var(--cds-color-grey-600)] ml-1">{course.reviews} reviews</span>
                  </div>

                  {/* Meta */}
                  <p className="cds-body-secondary text-[var(--cds-color-grey-600)]">
                    {course.level} · Course · {course.duration}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Show more button */}
          <div className="mt-4">
            <button className="cds-action-secondary px-4 py-2 border border-[var(--cds-color-blue-700)] text-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] hover:bg-[var(--cds-color-blue-25)] transition-colors">
              Show more
            </button>
          </div>
        </div>

        {/* Bottom-of-feed Ask card — single canonical "Ask" ingress on Home (Item 1).
            Concept-aware (submit/slido/polls/adjacent). Hides itself when
            `askQuestionBoard` feature is off (e.g. V2). */}
        {onOpenAskModal && onNavigateToQABoard ? (
          <AskEndOfFeedCard
            onOpenAskModal={onOpenAskModal}
            onNavigateToQABoard={onNavigateToQABoard}
          />
        ) : null}

      </div>
    </div>
  );
};
