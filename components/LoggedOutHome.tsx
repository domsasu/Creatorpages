import React, { useEffect, useRef, useState } from 'react';
import { Icons } from './Icons';
import { MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX } from './feed/feedMiniLayoutConstants';

export interface LoggedOutHomeProps {
  onSignIn: () => void;
  onJoin: () => void;
}

const PARTNERS = [
  'Google',
  'IBM',
  'Microsoft',
  'OpenAI',
  'Anthropic',
  'DeepLearning.AI',
  'Stanford',
  'University of Illinois',
  'Penn',
  'Michigan',
];

const CATEGORIES = [
  'Business',
  'AI',
  'Data Science',
  'Computer Science',
  'Information Technology',
  'Personal Development',
  'Healthcare',
  'Language Learning',
  'Social Sciences',
  'Arts & Humanities',
  'Physical Science & Engineering',
  'Math & Logic',
];

const CAREER_PATHS = [
  { label: 'Business Roles', desc: 'PM, marketing, ops, strategy, finance', icon: 'briefcase' },
  { label: 'Data Roles', desc: 'Analyst, scientist, engineer, ML', icon: 'chart' },
  { label: 'Tech Roles', desc: 'Software, cloud, DevOps, security', icon: 'code' },
];

const INTENT_OPTIONS = [
  { id: 'start', label: 'Start my career', sub: "I'm new to working life — show me a path." },
  { id: 'switch', label: 'Change my career', sub: "I want to move into a new role or field." },
  { id: 'grow', label: 'Grow in my current role', sub: 'Sharpen what I already do.' },
  { id: 'explore', label: 'Explore topics outside of work', sub: 'I learn for curiosity.' },
];

interface PopularItem {
  partner: string;
  title: string;
  rating: string;
  reviews: string;
  level: string;
}

const POPULAR_TABS: { id: string; label: string; items: PopularItem[] }[] = [
  {
    id: 'popular',
    label: 'Most popular',
    items: [
      { partner: 'Google', title: 'Google Data Analytics Professional Certificate', rating: '4.8', reviews: '147K', level: 'Beginner' },
      { partner: 'IBM', title: 'IBM Data Science Professional Certificate', rating: '4.6', reviews: '110K', level: 'Beginner' },
      { partner: 'Stanford', title: 'Machine Learning Specialization', rating: '4.9', reviews: '78K', level: 'Intermediate' },
      { partner: 'Meta', title: 'Meta Front-End Developer Professional Certificate', rating: '4.7', reviews: '24K', level: 'Beginner' },
    ],
  },
  {
    id: 'new',
    label: 'Hot new releases',
    items: [
      { partner: 'OpenAI', title: 'GPT-5 for Application Builders', rating: '4.9', reviews: '1.2K', level: 'Intermediate' },
      { partner: 'DeepLearning.AI', title: 'Generative AI Engineering Specialization', rating: '4.8', reviews: '4.7K', level: 'Intermediate' },
      { partner: 'Microsoft', title: 'Microsoft Project Management Professional Certificate', rating: '4.7', reviews: '0.7K', level: 'Beginner' },
      { partner: 'Anthropic', title: 'Building Safe AI Agents', rating: '4.8', reviews: '0.4K', level: 'Advanced' },
    ],
  },
  {
    id: 'trending',
    label: 'Trending now',
    items: [
      { partner: 'Andrew Ng', title: 'AI for Everyone', rating: '4.8', reviews: '52K', level: 'Beginner' },
      { partner: 'Google', title: 'Google Cybersecurity Professional Certificate', rating: '4.8', reviews: '21K', level: 'Beginner' },
      { partner: 'IBM', title: 'IBM AI Engineering Professional Certificate', rating: '4.6', reviews: '18K', level: 'Intermediate' },
      { partner: 'Yale', title: 'The Science of Well-Being', rating: '4.9', reviews: '38K', level: 'Beginner' },
    ],
  },
];

interface TopVoiceHighlight {
  title: string;
  meta: string;
  type: 'video' | 'article' | 'podcast';
  views?: string;
}

interface TopVoiceTease {
  name: string;
  kind: 'people' | 'orgs';
  blurb: string;
  followers: string;
  brand: string;
  logoLabel?: string;
  trending?: boolean;
  /** Featured creator gets a longer bio + 2-3 highlights inline + video. */
  featured?: boolean;
  longBio?: string;
  highlights?: TopVoiceHighlight[];
  /** Key topic focuses — shown as chips instead of recentItem. */
  keyFocuses: string[];
  tags: string[];
}

const TOP_VOICES: TopVoiceTease[] = [
  {
    name: 'Andrew Ng', kind: 'people',
    blurb: 'Founder DeepLearning.AI · ML researcher · Stanford',
    followers: '4.3M', brand: '#5B2D9E',
    trending: true, featured: true,
    longBio: "Founder of DeepLearning.AI and adjunct professor at Stanford. Andrew has taught over four million learners on Coursera — including the original Machine Learning course that launched the field's modern teaching playbook.",
    highlights: [
      { title: "What's next for Generative AI", meta: 'Video · 4:12', type: 'video', views: '1.2M views' },
      { title: 'AI for Everyone — refreshed for 2026', meta: 'Video · 8:34', type: 'video', views: '840K views' },
      { title: 'On agents, evals, and what real reasoning looks like', meta: 'Video · 12:05', type: 'video', views: '390K views' },
    ],
    keyFocuses: ['Machine Learning', 'GenAI', 'AI Safety'],
    tags: ['#AI', '#ML', '#DeepLearning'],
  },
  {
    name: 'Google', kind: 'orgs', blurb: 'Career certificates and applied tutorials from Google engineers', followers: '2.4M', brand: '#1A73E8', logoLabel: 'Google', trending: true,
    keyFocuses: ['Data Analytics', 'Cybersecurity', 'UX Design'],
    tags: ['#Career', '#Analytics', '#Cloud'],
  },
  {
    name: 'IBM', kind: 'orgs', blurb: 'Data science, AI engineering, and enterprise tooling', followers: '1.2M', brand: '#0F62FE', logoLabel: 'IBM',
    keyFocuses: ['Data Science', 'AI Engineering', 'Data Analyst'],
    tags: ['#AI', '#Enterprise', '#Data'],
  },
  {
    name: 'Microsoft', kind: 'orgs', blurb: 'Cloud, Power Platform, and professional certifications', followers: '980K', brand: '#0067C5', logoLabel: 'Microsoft', trending: true,
    keyFocuses: ['Power BI', 'Azure', 'Project Management'],
    tags: ['#PowerBI', '#Azure', '#Cert'],
  },
];

// ── Live / upcoming events tease ──────────────────────────────────────────────

type LiveTeaseKind = 'fireside' | 'live-course' | 'speaker' | 'new-release';

interface LiveTeaseItem {
  kind: LiveTeaseKind;
  title: string;
  host: string;
  /** ISO date for upcoming events; omit for new-release / on-demand */
  date?: string;
  /** Short descriptor shown under the title, e.g. "Live · May 22" or "New release · 8 min" */
  meta: string;
  /** Number of people who RSVPed / are attending */
  attendees?: number;
  /** View count for new-release items */
  views?: string;
}

const LIVE_TEASE: LiveTeaseItem[] = [
  {
    kind: 'fireside',
    title: 'Andrew Ng on what changed in AI this year',
    host: 'Andrew Ng',
    date: '2026-05-22T17:00:00Z',
    meta: 'Fireside chat · May 22',
    attendees: 4218,
  },
  {
    kind: 'new-release',
    title: 'Building with LLMs: from prototype to production',
    host: 'DeepLearning.AI',
    meta: 'New release · 8 min',
    views: '94K views',
  },
  {
    kind: 'speaker',
    title: 'Career-switch panel: 3 analysts, 3 paths',
    host: 'Google',
    date: '2026-05-15T18:00:00Z',
    meta: 'Speaker session · May 15',
    attendees: 2104,
  },
  {
    kind: 'live-course',
    title: 'IBM Data Analyst — cohort kickoff workshop',
    host: 'IBM',
    date: '2026-06-02T15:00:00Z',
    meta: 'Live course · Jun 2',
    attendees: 1180,
  },
  {
    kind: 'new-release',
    title: 'Python crash course for absolute beginners',
    host: 'IBM',
    meta: 'New release · 7 min',
    views: '211K views',
  },
];

const LIVE_KIND_CONFIG: Record<LiveTeaseKind, { label: string; bg: string; text: string; icon: string }> = {
  fireside: {
    label: 'Fireside chat',
    bg: 'bg-[var(--cds-color-purple-950)]',
    text: 'text-white',
    icon: 'local_fire_department',
  },
  'live-course': {
    label: 'Live course',
    bg: 'bg-[var(--cds-color-blue-700)]',
    text: 'text-white',
    icon: 'live_tv',
  },
  speaker: {
    label: 'Speaker session',
    bg: 'bg-[var(--cds-color-pink-700)]',
    text: 'text-white',
    icon: 'mic',
  },
  'new-release': {
    label: 'New release',
    bg: 'bg-[var(--cds-color-green-700)]',
    text: 'text-white',
    icon: 'new_releases',
  },
};

const LiveTeaseCard: React.FC<{ item: LiveTeaseItem; onJoin: () => void }> = ({ item, onJoin }) => {
  const cfg = LIVE_KIND_CONFIG[item.kind];
  const isLive = item.kind !== 'new-release';
  return (
    <article className="flex flex-col rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] w-[240px] shrink-0 overflow-hidden hover:shadow-[var(--cds-elevation-level2)] transition-shadow">
      {/* Colored header band */}
      <div className={`${cfg.bg} px-4 py-3 flex items-center gap-2`}>
        <span className="material-symbols-rounded text-white" style={{ fontSize: '18px' }}>{cfg.icon}</span>
        <span className="cds-body-tertiary text-white/90 font-semibold">{cfg.label}</span>
        {isLive && (
          <span className="ml-auto flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
            <span className="cds-body-tertiary text-white/75">Live</span>
          </span>
        )}
      </div>

      {/* Card body */}
      <div className="p-4 flex flex-col gap-2 flex-1">
        <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] line-clamp-3 flex-1">{item.title}</p>
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
          by <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{item.host}</span>
        </p>
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{item.meta}</p>
        {isLive && item.attendees ? (
          <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
            <span className="material-symbols-rounded align-middle mr-0.5" style={{ fontSize: '12px' }}>group</span>
            {item.attendees.toLocaleString()} attending
          </p>
        ) : item.views ? (
          <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
            <span className="material-symbols-rounded align-middle mr-0.5" style={{ fontSize: '12px' }}>play_circle</span>
            {item.views}
          </p>
        ) : null}
        <button
          type="button"
          onClick={onJoin}
          className={`mt-1 w-full px-3 py-1.5 cds-action-secondary rounded-[var(--cds-border-radius-100)] transition-colors text-white ${cfg.bg} hover:opacity-90`}
        >
          {isLive ? 'Save my seat' : 'Watch free preview'}
        </button>
      </div>
    </article>
  );
};

interface FeedTeaseItem {
  type: 'video' | 'article' | 'podcast';
  title: string;
  subtitle: string;
  partner: string;
  meta: string;
  reactions: number;
  /** Tags shown as chips on the card (hashtags and/or trending labels) */
  tags?: string[];
  /** Video source (used by `type: 'video'` items) */
  videoSrc?: string;
  /** Inline article excerpt for `type: 'article'` */
  excerpt?: string;
  /** Audio source (or null to fake a player) for `type: 'podcast'` */
  audioSrc?: string;
}

const FEED_TEASE: FeedTeaseItem[] = [
  {
    type: 'video',
    title: "What's next for Generative AI",
    subtitle: 'A 4-min crash on where the field is heading.',
    partner: 'Andrew Ng',
    meta: '4:12',
    reactions: 318,
    tags: ['trending in AI', '#GenAI'],
    videoSrc: MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[0],
  },
  {
    type: 'video',
    title: 'Career switch: from teacher to data analyst',
    subtitle: "Mara's 6-month path, the projects that mattered.",
    partner: 'Google',
    meta: '6:48',
    reactions: 489,
    tags: ['#DataAnalytics', '#CareerSwitch'],
    videoSrc: MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[2] ?? MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[0],
  },
  {
    type: 'video',
    title: 'Building real products with LLMs in 2025',
    subtitle: 'From prompt engineering to production pipelines.',
    partner: 'DeepLearning.AI',
    meta: '8:05',
    reactions: 274,
    tags: ['trending in AI', '#LLMs'],
    videoSrc: MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[1] ?? MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[0],
  },
  {
    type: 'video',
    title: 'Python for absolute beginners — first 30 minutes',
    subtitle: 'No experience needed. Variables, loops, and your first function.',
    partner: 'IBM',
    meta: '7:22',
    reactions: 611,
    tags: ['#Python', '#Beginner'],
    videoSrc: MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[0],
  },
];

const TESTIMONIALS = [
  { name: 'Mara L.', quote: "Coursera's flexible structure made it possible to switch careers while parenting full-time. I'm a data analyst now.", role: 'Data Analyst · 2024' },
  { name: 'Daniel R.', quote: "I needed to up-skill on AI fast. The Generative AI specialization was exactly the right depth.", role: 'Senior PM · 2025' },
  { name: 'Anita P.', quote: "My current employer paid for the certificate. I moved into a reporting analyst role internally three months in.", role: 'BI Analyst · 2024' },
  { name: 'Felipe S.', quote: "Took it part-time around a full-time job. The cohort discussion threads kept me unstuck.", role: 'Software Engineer · 2023' },
];

const FAQS = [
  { q: 'Is Coursera accredited?', a: 'Coursera partners with accredited universities and recognized industry leaders. Many programs offer college credit; some lead to fully-accredited degrees.' },
  { q: 'Are Coursera certificates worth it?', a: "Hiring managers regularly see Coursera credentials on candidate resumes. The Professional Certificate programs in particular are co-built with employers and aligned to real job roles." },
  { q: 'What is Coursera Plus?', a: 'Coursera Plus is a subscription giving you unlimited access to over 10,000 courses, projects, and certificates from top universities and companies.' },
  { q: 'Are there free courses?', a: 'Many courses are free to audit. Certificates and graded assignments typically require enrollment or a Plus subscription.' },
  { q: 'What are popular programs right now?', a: 'Google Data Analytics, IBM Data Science, Andrew Ng\'s Machine Learning, Microsoft Project Management, and AI for Everyone are consistently among the most enrolled.' },
  { q: 'Can Coursera advance my career?', a: '91% of learners report a positive career outcome (new job, promotion, or pay raise) after completing a Coursera program.' },
];

const PARTNER_BRAND: Record<string, string> = {
  Google: '#1A73E8',
  IBM: '#0F62FE',
  Microsoft: '#0067C5',
  OpenAI: '#0F1419',
  Anthropic: '#C96442',
  'DeepLearning.AI': '#5B2D9E',
  Stanford: '#8C1515',
  'University of Illinois': '#13294B',
  Penn: '#011F5B',
  Michigan: '#00274C',
};

const REAL_PARTNER_LOGOS: Record<string, string> = {
  Google: '/google-logo-9822%201.svg',
  'UC Davis': '/course2/UC-Davis-Emblem.png',
};

const PartnerChip: React.FC<{ name: string }> = ({ name }) => {
  const realLogo = REAL_PARTNER_LOGOS[name];
  if (realLogo) {
    return (
      <span className="inline-flex items-center justify-center px-3 h-10 rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] shadow-sm">
        <img src={realLogo} alt={`${name} logo`} className="h-6 w-auto object-contain" />
      </span>
    );
  }
  const brand = PARTNER_BRAND[name] ?? '#0F1419';
  return (
    <span
      className="inline-flex items-center justify-center px-3 h-10 rounded-[var(--cds-border-radius-100)] cds-subtitle-sm text-white whitespace-nowrap shadow-sm"
      style={{ backgroundColor: brand }}
    >
      {name}
    </span>
  );
};

const PopularCard: React.FC<{ item: PopularItem; onJoin: () => void }> = ({ item, onJoin }) => (
  <button
    type="button"
    onClick={onJoin}
    className="text-left rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-5 hover:border-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)] transition-colors flex flex-col gap-2"
  >
    <span className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{item.partner}</span>
    <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)] line-clamp-3">{item.title}</h3>
    <div className="flex items-center flex-wrap gap-x-3 gap-y-1 cds-body-tertiary text-[var(--cds-color-grey-700)] mt-auto">
      <span className="inline-flex items-center gap-1">
        <span className="text-[var(--cds-color-yellow-700)]">★</span>
        <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{item.rating}</span>
        <span>({item.reviews})</span>
      </span>
      <span>·</span>
      <span>{item.level}</span>
    </div>
  </button>
);

const CtaCard: React.FC<{ icon: string; title: string; sub: string; cta: string; onClick: () => void }> = ({ icon, title, sub, cta, onClick }) => (
  <article className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-6 flex flex-col gap-3">
    <span className="material-symbols-rounded text-[var(--cds-color-blue-700)]" style={{ fontSize: '36px' }}>
      {icon}
    </span>
    <h3 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">{title}</h3>
    <p className="cds-body-secondary text-[var(--cds-color-grey-700)] flex-1">{sub}</p>
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 cds-action-secondary text-[var(--cds-color-blue-700)] hover:underline self-start"
    >
      {cta}
      <Icons.ChevronDown className="w-4 h-4 -rotate-90" />
    </button>
  </article>
);

const HighlightTypeIcon: React.FC<{ type: TopVoiceHighlight['type'] }> = ({ type }) => {
  if (type === 'video') return <span aria-hidden>▶</span>;
  if (type === 'podcast') return <span aria-hidden>🎧</span>;
  return <span aria-hidden>📄</span>;
};

const VoiceLogo: React.FC<{ voice: TopVoiceTease; size: 'lg' | 'md' }> = ({ voice, size }) => {
  const dim = size === 'lg' ? 'h-20 w-20 cds-subtitle-md' : 'h-12 w-12 cds-subtitle-sm';
  if (voice.kind === 'orgs') {
    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-[var(--cds-border-radius-100)] text-white text-center px-1.5 leading-tight ${dim}`}
        style={{ backgroundColor: voice.brand }}
      >
        <span className="font-semibold tracking-tight">{voice.logoLabel ?? voice.name}</span>
      </span>
    );
  }
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full text-white ${dim}`}
      style={{ backgroundColor: voice.brand }}
    >
      {voice.name.charAt(0)}
    </span>
  );
};

const TopVoicesTease: React.FC<{ voices: TopVoiceTease[]; onJoin: () => void }> = ({ voices, onJoin }) => {
  const featured = voices.find((v) => v.featured) ?? voices[0];
  const others = voices.filter((v) => v !== featured).slice(0, 3);
  const featuredVideoSrc = MINI_FEED_CLIP_SRC_BY_VIDEO_INDEX[0];

  return (
    <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-12">
      <div className="mb-6">
        <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">Top Voices on Coursera</h2>
        <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
          Follow and see their content in your feed.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Featured spotlight — video preview on top, bio + highlights below */}
        <article className="lg:col-span-2 rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] overflow-hidden flex flex-col">
          {/* Video preview — aspect-video, same proportion as feed preview cards */}
          <div className="relative aspect-video bg-black overflow-hidden">
            <video
              src={featuredVideoSrc}
              muted
              loop
              playsInline
              autoPlay
              className="absolute inset-0 w-full h-full object-cover"
            />
            {/* Play button */}
            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[var(--cds-color-grey-975)] shadow-sm">▶</span>
            </div>
            {/* View count overlay */}
            <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-black/55 backdrop-blur-[2px] rounded-[var(--cds-border-radius-50)] px-2 py-1">
              <span className="material-symbols-rounded text-white" style={{ fontSize: '14px' }}>play_circle</span>
              <span className="cds-body-tertiary text-white">1.2M views</span>
            </div>
          </div>

          {/* Creator info */}
          <div className="flex-1 p-5 flex flex-col gap-3 min-w-0">
            <div className="flex items-start gap-4">
              <VoiceLogo voice={featured} size="md" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  {featured.trending ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-green-25,var(--cds-color-grey-50))] text-[var(--cds-color-green-700)]">
                      <span className="material-symbols-rounded" style={{ fontSize: '11px' }}>trending_up</span>
                      trending
                    </span>
                  ) : null}
                </div>
                <h3 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">{featured.name}</h3>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
                  {featured.kind === 'people' ? 'Person' : 'Organization'} · {featured.followers} followers
                </p>
              </div>
            </div>

            <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
              {featured.longBio ?? featured.blurb}
            </p>

            {/* Tags */}
            <div className="flex flex-wrap gap-1.5">
              {featured.tags.map((t) => (
                <span key={t} className="px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-purple-25,var(--cds-color-grey-50))] text-[var(--cds-color-purple-700,var(--cds-color-grey-700))]">
                  {t}
                </span>
              ))}
              {featured.keyFocuses.map((f) => (
                <span key={f} className="px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]">
                  {f}
                </span>
              ))}
            </div>

            {/* Highlights with view counts */}
            {featured.highlights && featured.highlights.length > 0 ? (
              <ul className="divide-y divide-[var(--cds-color-grey-100)] border-t border-[var(--cds-color-grey-100)]">
                {featured.highlights.map((h) => (
                  <li key={h.title}>
                    <button
                      type="button"
                      onClick={onJoin}
                      className="w-full text-left flex items-center gap-3 py-2.5 hover:bg-[var(--cds-color-blue-25)] -mx-1 px-1 rounded-[var(--cds-border-radius-50)] transition-colors"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)]">
                        <span aria-hidden>▶</span>
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)] block truncate">{h.title}</span>
                        <span className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{h.meta}{h.views ? ` · ${h.views}` : ''}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            <button
              type="button"
              onClick={onJoin}
              className="cds-action-primary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-5 py-2.5 self-start mt-auto"
            >
              Sign up to follow {featured.name}
            </button>
          </div>
        </article>

        {/* Smaller cards — tags + description, no "Recent" */}
        <div className="flex flex-col gap-3">
          {others.map((v) => (
            <article
              key={v.name}
              className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 flex flex-col gap-2"
            >
              <div className="flex items-start gap-3">
                <VoiceLogo voice={v} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] truncate">{v.name}</p>
                    {v.trending ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-green-25,var(--cds-color-grey-50))] text-[var(--cds-color-green-700)]">
                        <span className="material-symbols-rounded" style={{ fontSize: '10px' }}>trending_up</span>
                      </span>
                    ) : null}
                  </div>
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
                    {v.followers} followers
                  </p>
                </div>
              </div>

              {/* Description */}
              <p className="cds-body-tertiary text-[var(--cds-color-grey-700)] line-clamp-2">{v.blurb}</p>

              {/* Key focus tags */}
              <div className="flex flex-wrap gap-1">
                {v.keyFocuses.slice(0, 2).map((f) => (
                  <span key={f} className="px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]">
                    {f}
                  </span>
                ))}
                {v.tags.slice(0, 1).map((t) => (
                  <span key={t} className="px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-purple-25,var(--cds-color-grey-50))] text-[var(--cds-color-purple-700,var(--cds-color-grey-700))]">
                    {t}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={onJoin}
                className="mt-1 w-full px-3 py-1.5 cds-body-tertiary rounded-[var(--cds-border-radius-100)] border border-[var(--cds-color-grey-200)] text-[var(--cds-color-grey-900)] hover:bg-[var(--cds-color-grey-50)]"
              >
                Sign up to follow
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

/** Video tease card — matches the "From creators you follow" card style on logged-in Home */
const VideoTeaseCard: React.FC<{ item: FeedTeaseItem; onJoin: () => void }> = ({ item, onJoin }) => {
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (playing) {
      videoRef.current?.play().catch(() => {});
    } else {
      videoRef.current?.pause();
      if (videoRef.current) videoRef.current.currentTime = 0;
    }
  }, [playing]);

  const tags = item.tags ?? [];

  return (
    <article className="flex flex-col rounded-[var(--cds-border-radius-200)] overflow-hidden bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] w-[220px] shrink-0 hover:shadow-[var(--cds-elevation-level2)] transition-shadow">
      {/* Thumbnail / video area */}
      <div className="relative aspect-video bg-black overflow-hidden group">
        {item.videoSrc ? (
          <>
            {/* Background muted preview always running */}
            <video
              src={item.videoSrc}
              muted
              loop
              playsInline
              autoPlay
              className="absolute inset-0 h-full w-full object-cover opacity-90"
            />
            {/* Full-audio player overlay when playing */}
            {playing && (
              <video
                ref={videoRef}
                src={item.videoSrc}
                controls
                autoPlay
                playsInline
                className="absolute inset-0 h-full w-full object-cover z-10"
              />
            )}
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[var(--cds-color-blue-700)] to-[var(--cds-color-purple-950)]" />
        )}

        {/* Video badge top-left */}
        <span className="absolute top-2 left-2 px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-800)] z-20">
          Video
        </span>

        {/* Play button (hidden while player is open) */}
        {!playing && (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/35 transition-colors z-20"
            aria-label={`Play ${item.title}`}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[var(--cds-color-grey-975)] shadow-sm text-sm">
              ▶
            </span>
          </button>
        )}

        {/* Duration bottom-right */}
        {!playing && (
          <span className="absolute bottom-2 right-2 cds-body-tertiary text-white bg-black/45 backdrop-blur-[2px] px-2 py-0.5 rounded-[var(--cds-border-radius-50)] z-20">
            {item.meta}
          </span>
        )}
      </div>

      {/* Card body */}
      <div className="p-3 flex flex-col gap-1 flex-1">
        {/* Tags */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-0.5">
            {tags.map((tag) => {
              const isTrending = tag.startsWith('trending in');
              const isHashtag = tag.startsWith('#');
              return (
                <span
                  key={tag}
                  className={`inline-flex items-center rounded-[var(--cds-border-radius-400)] px-2 py-0.5 cds-body-tertiary ${
                    isTrending
                      ? 'bg-[var(--cds-color-green-25,var(--cds-color-grey-50))] text-[var(--cds-color-green-700)]'
                      : isHashtag
                        ? 'bg-[var(--cds-color-purple-25,var(--cds-color-grey-50))] text-[var(--cds-color-purple-700,var(--cds-color-grey-700))]'
                        : 'bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]'
                  }`}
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

        <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] line-clamp-2 flex-1">{item.title}</p>

        <div className="flex items-center justify-between gap-2 mt-auto pt-1">
          <span className="cds-body-tertiary text-[var(--cds-color-grey-700)] truncate">{item.partner}</span>
          <span className="cds-body-tertiary text-[var(--cds-color-grey-600)] shrink-0 inline-flex items-center gap-0.5">
            <span aria-hidden>🙂</span>
            <span className="tabular-nums">{item.reactions}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onJoin}
          className="cds-body-tertiary text-[var(--cds-color-blue-700)] hover:underline self-start mt-0.5"
        >
          Sign in to react or save ▸
        </button>
      </div>
    </article>
  );
};

export const LoggedOutHome: React.FC<LoggedOutHomeProps> = ({ onSignIn, onJoin }) => {
  const [popularTab, setPopularTab] = useState<string>(POPULAR_TABS[0].id);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const activeTab = POPULAR_TABS.find((t) => t.id === popularTab) ?? POPULAR_TABS[0];

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--cds-color-white)]">
      {/* HERO — compact */}
      <section className="relative bg-[var(--cds-color-emphasis-primary-bg-weak)] border-b border-[var(--cds-color-grey-100)]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 pt-6 pb-8 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-2">
            <h1 className="cds-title-md text-[var(--cds-color-grey-975)] mb-1">Learn without limits</h1>
            <p className="cds-body-primary text-[var(--cds-color-grey-700)] mb-4 max-w-xl">
              Start, switch, or advance your career. <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">142M+ learners</span> · 350+ universities and companies.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onJoin}
                className="cds-action-primary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-5 py-2.5"
              >
                Join for Free
              </button>
              <button
                type="button"
                onClick={onSignIn}
                className="cds-action-primary text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-5 py-2.5 hover:bg-[var(--cds-color-blue-25)]"
              >
                Sign in
              </button>
            </div>
          </div>
          <div className="hidden lg:block">
            <div className="rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] shadow-[var(--cds-elevation-level1)] p-4 flex flex-col gap-2">
              <p className="cds-body-tertiary uppercase tracking-wide text-[var(--cds-color-grey-600)]">Featured</p>
              <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Google Data Analytics</h3>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-700)]">
                Earn a credential from Google. No prior experience required.
              </p>
              <div className="grid grid-cols-3 gap-2 cds-body-tertiary text-[var(--cds-color-grey-700)] mt-1">
                <div>
                  <div className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">4.8★</div>
                  <div>147K reviews</div>
                </div>
                <div>
                  <div className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">75%</div>
                  <div>new role</div>
                </div>
                <div>
                  <div className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">6 mo</div>
                  <div>10 hrs/wk</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* NEW & POPULAR with tabs — pulled up above partnership banners so content lands first */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 pt-8 pb-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">New &amp; popular</h2>
          <div role="tablist" aria-label="Popular content view" className="flex gap-1">
            {POPULAR_TABS.map((t) => {
              const active = popularTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPopularTab(t.id)}
                  className={`px-3 py-1.5 cds-body-secondary rounded-[var(--cds-border-radius-400)] transition-colors ${
                    active
                      ? 'bg-[var(--cds-color-grey-975)] text-[var(--cds-color-white)]'
                      : 'bg-[var(--cds-color-white)] text-[var(--cds-color-grey-700)] border border-[var(--cds-color-grey-200)] hover:border-[var(--cds-color-grey-400)]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {activeTab.items.map((item) => (
            <PopularCard key={item.title} item={item} onJoin={onJoin} />
          ))}
        </div>
      </section>

      {/* FEATURED BANNER (partnership callout) — moved below New & Popular */}
      <section className="bg-[var(--cds-color-grey-25)] border-y border-[var(--cds-color-grey-100)]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] p-5 flex flex-col gap-2">
            <p className="cds-body-tertiary text-[var(--cds-color-blue-700)] uppercase tracking-wide">Google DeepMind</p>
            <h2 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">
              Start building production-ready AI agents with Gemini
            </h2>
            <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
              A new specialization for engineers who want to ship AI features in production.
            </p>
            <button
              type="button"
              onClick={onJoin}
              className="cds-action-secondary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-4 py-2 self-start"
            >
              Enroll now
            </button>
          </div>
          <div className="rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] p-5 flex flex-col gap-2">
            <p className="cds-body-tertiary text-[var(--cds-color-purple-950)] uppercase tracking-wide">AI for Professionals</p>
            <h2 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Become an AI power user</h2>
            <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
              Integrate AI into your workflow — for marketers, PMs, designers, and analysts.
            </p>
            <button
              type="button"
              onClick={onJoin}
              className="cds-action-secondary text-[var(--cds-color-white)] bg-[var(--cds-color-purple-950)] hover:opacity-90 rounded-[var(--cds-border-radius-100)] px-4 py-2 self-start"
            >
              Start learning skills
            </button>
          </div>
        </div>
      </section>

      {/* PARTNER LOGOS */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-12">
        <p className="cds-body-secondary text-[var(--cds-color-grey-700)] text-center mb-6">
          Learn from <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">350+ leading universities and companies</span>
        </p>
        <div className="flex flex-wrap justify-center gap-x-10 gap-y-4">
          {PARTNERS.map((p) => (
            <PartnerChip key={p} name={p} />
          ))}
        </div>
      </section>

      {/* TOP VOICES TEASE — featured spotlight + a few smaller cards */}
      <TopVoicesTease voices={TOP_VOICES} onJoin={onJoin} />

      {/* LIVE EVENTS & NEW RELEASES — horizontal scroll strip */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-10">
        <div className="flex items-end justify-between mb-5 flex-wrap gap-2">
          <div>
            <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">Live on Coursera</h2>
            <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
              Fireside chats, speaker panels, live cohort kicks, and new releases — sign in to save your seat or watch.
            </p>
          </div>
          <button
            type="button"
            onClick={onJoin}
            className="cds-action-secondary text-[var(--cds-color-blue-700)] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            Sign in to see all
            <Icons.ChevronDown className="w-4 h-4 -rotate-90" />
          </button>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1" style={{ scrollbarWidth: 'none' }}>
          {LIVE_TEASE.map((item) => (
            <LiveTeaseCard key={item.title} item={item} onJoin={onJoin} />
          ))}
        </div>
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={onJoin}
            className="cds-action-secondary text-[var(--cds-color-white)] bg-[var(--cds-color-purple-950)] hover:opacity-90 rounded-[var(--cds-border-radius-100)] px-5 py-3"
          >
            Join free to attend live events
          </button>
        </div>
      </section>

      {/* INSIDE THE FEED TEASE — watchable preview cards */}
      <section className="bg-[var(--cds-color-grey-25)] border-y border-[var(--cds-color-grey-100)]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-12">
          <div className="flex items-end justify-between mb-4 flex-wrap gap-2">
            <div>
              <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">Inside the feed</h2>
              <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                Free previews — watch, listen, and read without an account. Sign in to react, save, or follow.
              </p>
            </div>
            <button
              type="button"
              onClick={onJoin}
              className="cds-action-secondary text-[var(--cds-color-blue-700)] hover:underline inline-flex items-center gap-1"
            >
              Sign in to see more
              <Icons.ChevronDown className="w-4 h-4 -rotate-90" />
            </button>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1" style={{ scrollbarWidth: 'none' }}>
            {FEED_TEASE.filter((item) => item.type === 'video').map((item) => (
              <VideoTeaseCard key={item.title} item={item} onJoin={onJoin} />
            ))}
          </div>
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={onJoin}
              className="cds-action-secondary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-5 py-3"
            >
              Join free to unlock the full feed
            </button>
          </div>
        </div>
      </section>

      {/* CAREER PATHWAYS */}
      <section className="bg-[var(--cds-color-grey-25)] border-y border-[var(--cds-color-grey-100)]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-12">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-2">Prepare for an in-demand career</h2>
          <p className="cds-body-secondary text-[var(--cds-color-grey-700)] mb-6">
            Pick your direction. Each path includes recommended credentials, salary data, and job availability.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {CAREER_PATHS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={onJoin}
                className="text-left rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] p-6 hover:border-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)] transition-colors flex flex-col gap-2"
              >
                <span className="material-symbols-rounded text-[var(--cds-color-blue-700)]" style={{ fontSize: '32px' }}>
                  {p.icon === 'briefcase' ? 'work' : p.icon === 'chart' ? 'monitoring' : 'code'}
                </span>
                <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">{p.label}</h3>
                <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">{p.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* INTENT PICKER — "What brings you to Coursera today?" */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-12">
        <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">What brings you to Coursera today?</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {INTENT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={onJoin}
              className="text-left rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-5 hover:border-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)] transition-colors"
            >
              <p className="cds-subtitle-md text-[var(--cds-color-grey-975)] mb-1">{opt.label}</p>
              <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">{opt.sub}</p>
            </button>
          ))}
        </div>
      </section>

      {/* OUTCOMES STAT */}
      <section className="bg-[var(--cds-color-emphasis-primary-bg-weak)]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2">
            <p className="cds-title-md text-[var(--cds-color-grey-975)] mb-2">
              <span className="text-[var(--cds-color-blue-700)]">91%</span> of learners achieved a positive career outcome
            </p>
            <p className="cds-body-primary text-[var(--cds-color-grey-700)] max-w-2xl mb-4">
              That includes new jobs, promotions, raises, knowledge gains, and improved on-the-job performance.
              Source: 2024 Coursera learner outcomes survey.
            </p>
            <button
              type="button"
              onClick={onJoin}
              className="cds-action-secondary text-[var(--cds-color-blue-700)] hover:underline inline-flex items-center gap-1"
            >
              Learn more
              <Icons.ChevronDown className="w-4 h-4 -rotate-90" />
            </button>
          </div>
          <div className="rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] p-5 grid grid-cols-3 gap-4 shadow-[var(--cds-elevation-level1)]">
            {[
              { stat: '67%', label: 'New job opportunity' },
              { stat: '88%', label: 'Knowledge gain' },
              { stat: '72%', label: 'Better at current job' },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <div className="cds-title-xs text-[var(--cds-color-grey-975)]">{s.stat}</div>
                <div className="cds-body-tertiary text-[var(--cds-color-grey-700)]">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-12">
        <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Why people choose Coursera</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.name}
              className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-5"
            >
              <p className="cds-body-secondary text-[var(--cds-color-grey-900)] italic mb-4">"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)] flex items-center justify-center cds-subtitle-sm">
                  {t.name.charAt(0)}
                </div>
                <div>
                  <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{t.name}</p>
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* THREE CTA CARDS — moved below testimonials */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <CtaCard
            icon="workspace_premium"
            title="Launch a new career"
            sub="Earn a Professional Certificate from Google, IBM, Microsoft, or Meta in under a year."
            cta="See certificates"
            onClick={onJoin}
          />
          <CtaCard
            icon="trending_up"
            title="Try Coursera for Business"
            sub="Train your team with on-demand learning content from world-class instructors."
            cta="Get a demo"
            onClick={onJoin}
          />
          <CtaCard
            icon="school"
            title="Earn a degree"
            sub="Complete a fully-accredited online degree from a top university — flexible and affordable."
            cta="Explore degrees"
            onClick={onJoin}
          />
        </div>
      </section>

      {/* BROWSE CATEGORIES — moved below CTAs */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 pt-2 pb-8">
        <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Explore categories</h2>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={onJoin}
              className="px-3 py-1.5 cds-body-secondary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)] hover:bg-[var(--cds-color-grey-100,var(--cds-color-grey-50))]"
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* COURSERA PLUS + COURSERA FOR BUSINESS — moved low for closer-to-conversion placement */}
      <section className="bg-[var(--cds-color-grey-25)] border-y border-[var(--cds-color-grey-100)]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] p-6 flex flex-col gap-3 shadow-[var(--cds-elevation-level1)]">
            <p className="cds-body-tertiary uppercase tracking-wide text-[var(--cds-color-blue-700)]">Coursera Plus</p>
            <h3 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">
              Unlock 10,000+ courses with one subscription
            </h3>
            <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
              Unlimited access to learning programs from leading universities and companies. Cancel anytime.
            </p>
            <button
              type="button"
              onClick={onJoin}
              className="cds-action-secondary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-4 py-2 self-start"
            >
              Start 7-day free trial
            </button>
          </div>
          <div className="rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] p-6 flex flex-col gap-3 shadow-[var(--cds-elevation-level1)]">
            <p className="cds-body-tertiary uppercase tracking-wide text-[var(--cds-color-grey-600)]">Coursera for Business</p>
            <h3 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">
              Drive your business forward and empower your teams
            </h3>
            <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
              Upskill at scale. Used by 3,400+ global companies including Petrobras, TATA, P&G, L'Oreal.
            </p>
            <button
              type="button"
              className="cds-action-secondary text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-4 py-2 self-start hover:bg-[var(--cds-color-blue-25)]"
            >
              Try Coursera for Business
            </button>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-12">
        <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Frequently asked questions</h2>
        <ul className="divide-y divide-[var(--cds-color-grey-100)] border-y border-[var(--cds-color-grey-100)] max-w-3xl">
          {FAQS.map((f, i) => {
            const open = openFaq === i;
            return (
              <li key={f.q}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : i)}
                  className="w-full flex items-center justify-between gap-4 text-left py-4 cds-subtitle-sm text-[var(--cds-color-grey-975)] hover:text-[var(--cds-color-blue-700)]"
                >
                  <span>{f.q}</span>
                  <span aria-hidden className={`transition-transform ${open ? 'rotate-180' : ''}`}>
                    <Icons.ChevronDown className="w-4 h-4" />
                  </span>
                </button>
                {open ? (
                  <p className="pb-4 cds-body-primary text-[var(--cds-color-grey-700)]">{f.a}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      {/* FOOTER */}
      <footer className="bg-[var(--cds-color-grey-25)] border-t border-[var(--cds-color-grey-100)]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-12">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 mb-10">
            {[
              { title: 'Skills', links: ['Accounting', 'AI', 'Cybersecurity', 'Data Analytics', 'Digital Marketing', 'HR', 'Excel', 'Project Management', 'Python', 'SQL'] },
              { title: 'Professional Certificates', links: ['Google Data Analytics', 'Google IT Support', 'Google Project Management', 'Google UX Design', 'IBM Data Science', 'IBM Data Analyst', 'IBM AI Engineering', 'Microsoft Power BI', 'Microsoft Azure', 'Meta Front-End'] },
              { title: 'Courses', links: ['Machine Learning', 'Deep Learning', 'AI for Everyone', 'Generative AI', 'Cloud Computing', 'Statistics', 'SQL', 'Python', 'JavaScript', 'Excel'] },
              { title: 'Career Resources', links: ['Career Guide', 'Resume Builder', 'Interview Prep', 'Salary Guide', 'Job Trends', 'Career Switching', 'Mentorship', 'Portfolio Tips', 'Networking', 'Cert Requirements'] },
              { title: 'Coursera', links: ['About', 'Leadership', 'Careers', 'Catalog', 'Coursera Plus', 'Degrees', 'Enterprise', 'Government', 'Partnerships', 'Social Impact', 'Free Courses', 'ECTS Credits', 'Press', 'Investors', 'Affiliates', 'Modern Slavery Statement', 'Articles', 'Directory'] },
            ].map((col) => (
              <div key={col.title}>
                <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-3">{col.title}</p>
                <ul className="space-y-2">
                  {col.links.map((l) => (
                    <li key={l}>
                      <a href="#" className="cds-body-secondary text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-blue-700)]">
                        {l}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 cds-body-tertiary text-[var(--cds-color-grey-600)] border-t border-[var(--cds-color-grey-100)] pt-6">
            <span>© 2026 Coursera Inc. All rights reserved.</span>
            <a href="#" className="hover:text-[var(--cds-color-blue-700)]">Terms</a>
            <a href="#" className="hover:text-[var(--cds-color-blue-700)]">Privacy</a>
            <a href="#" className="hover:text-[var(--cds-color-blue-700)]">Help</a>
            <a href="#" className="hover:text-[var(--cds-color-blue-700)]">Accessibility</a>
            <a href="#" className="hover:text-[var(--cds-color-blue-700)]">Contact</a>
            <span className="ml-auto inline-flex items-center gap-3">
              <a href="#" className="hover:text-[var(--cds-color-blue-700)]" aria-label="Facebook">Facebook</a>
              <a href="#" className="hover:text-[var(--cds-color-blue-700)]" aria-label="LinkedIn">LinkedIn</a>
              <a href="#" className="hover:text-[var(--cds-color-blue-700)]" aria-label="Twitter">X</a>
              <a href="#" className="hover:text-[var(--cds-color-blue-700)]" aria-label="YouTube">YouTube</a>
              <a href="#" className="hover:text-[var(--cds-color-blue-700)]" aria-label="Instagram">Instagram</a>
              <a href="#" className="hover:text-[var(--cds-color-blue-700)]" aria-label="TikTok">TikTok</a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
