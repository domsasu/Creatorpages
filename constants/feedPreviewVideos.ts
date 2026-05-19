/** Coursera browse slug — when active, first N feed / mini-feed videos use `FEED_DATA_SCIENCE_PREVIEW_VIDEOS`. */
export const DATA_SCIENCE_DISCIPLINE_SLUG = 'data-science';

/**
 * First Data Science preview (`FeedAutoplayPreviewVideo` on Community + MiniFeed).
 * On disk: `public/videos/data-science-1.mov` — update from Sprint 2 `data science 1.mov`.
 */
export const DATA_SCIENCE_PRIMARY_PREVIEW_MOV = '/videos/data-science-1.mov';

/** Sprint 2 preview clips used on Community timeline and Home mini-feed when Data Science is selected. */
export const FEED_DATA_SCIENCE_PREVIEW_VIDEOS: readonly [string, string] = [
  DATA_SCIENCE_PRIMARY_PREVIEW_MOV,
  '/videos/data-science-2.mov',
];

/** IBM creator profile hero preview (`public/videos/ibm-hero-preview.mov`). */
export const IBM_HERO_PREVIEW_VIDEO_SRC = '/videos/ibm-hero-preview.mov';

/** Andrew Ng creator profile hero preview (`public/videos/andrew-ng-hero-preview.mov`). */
export const ANDREW_NG_HERO_PREVIEW_VIDEO_SRC = '/videos/andrew-ng-hero-preview.mov';

export interface HeroCourseVideo {
  id: string;
  /** Course name shown on thumbnails and in the CTA. */
  title: string;
  duration: string;
  src: string;
  poster: string;
  rating: number;
  reviews: string;
  learners: string;
}

/** Playlist for the IBM profile hero mini player (thumbnails + modal). */
export const IBM_HERO_COURSE_VIDEOS: readonly HeroCourseVideo[] = [
  {
    id: 'ibm-foundations',
    title: 'Foundations: Data, Data, Everywhere',
    duration: '4:32',
    src: IBM_HERO_PREVIEW_VIDEO_SRC,
    poster:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=480&h=270&q=80',
    rating: 4.8,
    reviews: '142K',
    learners: '2.1M',
  },
  {
    id: 'ibm-python',
    title: 'Python for Data Analysis',
    duration: '9:08',
    src: '/videos/data-science-1.mov',
    poster:
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=480&h=270&q=80',
    rating: 4.9,
    reviews: '92K',
    learners: '1.4M',
  },
  {
    id: 'ibm-genai',
    title: 'Generative AI for Data Scientists',
    duration: '4:59',
    src: '/videos/career-change-mini.mov',
    poster:
      'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=480&h=270&q=80',
    rating: 4.7,
    reviews: '38K',
    learners: '624K',
  },
] as const;

const HERO_PREVIEW_VIDEO_SOURCES = [
  IBM_HERO_PREVIEW_VIDEO_SRC,
  '/videos/data-science-1.mov',
  '/videos/career-change-mini.mov',
] as const;

const HERO_PREVIEW_DURATIONS = ['4:32', '9:08', '4:59'] as const;

export interface HeroCourseVideoSourceCourse {
  title: string;
  rating: number;
  reviews: string;
  learners: string;
  coverImage: string;
}

/** Hero mini-player playlist for org profiles (IBM uses curated list; others from catalog slice). */
export function getHeroCourseVideos(
  partnerName: string,
  catalogCourses: readonly HeroCourseVideoSourceCourse[] = []
): readonly HeroCourseVideo[] {
  if (partnerName === 'IBM') return IBM_HERO_COURSE_VIDEOS;
  if (catalogCourses.length === 0) return [];

  const videoSources =
    partnerName === 'Andrew Ng'
      ? [ANDREW_NG_HERO_PREVIEW_VIDEO_SRC, ...HERO_PREVIEW_VIDEO_SOURCES.slice(1)]
      : HERO_PREVIEW_VIDEO_SOURCES;

  return catalogCourses.slice(0, 3).map((course, index) => ({
    id: `${partnerName.toLowerCase().replace(/\s+/g, '-')}-hero-${index}`,
    title: course.title,
    duration: HERO_PREVIEW_DURATIONS[index] ?? '5:00',
    src: videoSources[index] ?? videoSources[0],
    poster: course.coverImage,
    rating: course.rating,
    reviews: course.reviews,
    learners: course.learners,
  }));
}

export function getOrgHeroPreviewVideoSrc(partnerName: string): string {
  if (partnerName === 'IBM') return IBM_HERO_PREVIEW_VIDEO_SRC;
  return '/videos/coursera-video-mini.mov';
}

/** Hero preview video for a creator/org profile, when one is configured. */
export function getProfileHeroPreviewVideoSrc(partnerName: string): string | undefined {
  if (partnerName === 'IBM') return IBM_HERO_PREVIEW_VIDEO_SRC;
  if (partnerName === 'Andrew Ng') return ANDREW_NG_HERO_PREVIEW_VIDEO_SRC;
  return undefined;
}
