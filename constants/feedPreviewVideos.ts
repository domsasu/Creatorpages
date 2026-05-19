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

export interface HeroCourseVideo {
  id: string;
  title: string;
  duration: string;
  src: string;
  poster: string;
}

/** Playlist for the IBM profile hero mini player (thumbnails + modal). */
export const IBM_HERO_COURSE_VIDEOS: readonly HeroCourseVideo[] = [
  {
    id: 'ibm-overview',
    title: 'Course overview',
    duration: '4:32',
    src: IBM_HERO_PREVIEW_VIDEO_SRC,
    poster:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=480&h=270&q=80',
  },
  {
    id: 'ibm-hands-on',
    title: 'Hands-on learning',
    duration: '9:08',
    src: '/videos/data-science-1.mov',
    poster:
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=480&h=270&q=80',
  },
  {
    id: 'ibm-career',
    title: 'Career paths',
    duration: '4:59',
    src: '/videos/career-change-mini.mov',
    poster:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=480&h=270&q=80',
  },
] as const;

export function getHeroCourseVideos(partnerName: string): readonly HeroCourseVideo[] {
  if (partnerName === 'IBM') return IBM_HERO_COURSE_VIDEOS;
  return [];
}
