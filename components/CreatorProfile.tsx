import React, { useMemo, useState } from 'react';
import { Icons } from './Icons';
import { useAuth } from '../AuthContext';
import { useFollowedCreators } from './feed/followedCreators';
import {
  JOINABLE_FEED_COHORT_IDS,
  JOINED_FEED_COHORT_IDS,
  getAllStreamFeedPlaceholderItems,
  type FeedCohortId,
  type FeedPlaceholderItem,
} from '../constants/feedCohorts';
import { LiveEventBlock, SAMPLE_LIVE_EVENTS } from './feed/LiveEventBlock';
import { DIRECTORY, type DirectoryEntry } from './CreatorsDirectory';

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

/**
 * Honest stats block — replaces the templated 4-testimonial section.
 * Values are derived from the partner's DirectoryEntry where possible;
 * mocked-but-stable where not (rating, recommendation rate are hashed
 * from name so they don't shift on re-render).
 */
function buildProfileStats(name: string): Array<{ label: string; value: string; sub?: string }> {
  const entry = findDirectoryEntry(name);
  // Stable hash for the two mocked stats.
  let h = 2166136261;
  for (let i = 0; i < name.length; i += 1) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rating = (4.5 + ((h >>> 0) % 5) / 10).toFixed(1); // 4.5 – 4.9
  const recPct = 92 + ((h >>> 8) % 7); // 92 – 98
  const followers = entry ? entry.followerCount : 50_000;
  const programs = entry ? entry.contentCount : 0;
  const followersLabel =
    followers >= 1_000_000 ? `${(followers / 1_000_000).toFixed(1).replace(/\.0$/, '')}M` :
    followers >= 1_000 ? `${Math.round(followers / 1_000)}K` : `${followers}`;
  return [
    { label: 'avg rating', value: `${rating}★`, sub: 'across content' },
    { label: 'followers', value: followersLabel },
    { label: 'programs', value: `${programs}`, sub: programs === 1 ? 'on Coursera' : 'on Coursera' },
    { label: 'would recommend', value: `${recPct}%`, sub: 'of learners' },
  ];
}

export interface CreatorProfileProps {
  partnerName: string;
  onBack: () => void;
  onCourseClick?: (title: string) => void;
  /** When set, the user is logged out and follow / cohort actions should route to sign-in. */
  onRequireSignIn?: (prompt: string) => void;
  /** When set, "Recommended creators" entries route to that creator's profile. */
  onNavigateToCreator?: (name: string) => void;
  /** When set, renders a "Suggest more content from {partner}" CTA that opens
   * the global AskCourseraModal pre-filled with the partner as context.
   * Replaced the previous onNavigateToQABoard prop after Item 1's Ask
   * consolidation (creator profile no longer routes to a separate Q&A page). */
  onSuggestContentFor?: (partnerName: string) => void;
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

interface Testimonial {
  who: string;
  role: string;
  quote: string;
  type: 'learner' | 'creator';
}

function buildTestimonials(partnerName: string): Testimonial[] {
  return [
    {
      who: 'Maya Lin',
      role: `${partnerName} learner · 2024`,
      quote: `${partnerName}'s Data Analytics path got me job-ready in six months. Mock interviews were the most useful part.`,
      type: 'learner',
    },
    {
      who: 'Andrew Ng',
      role: `Collaborator · ${partnerName}`,
      quote: `What I love about ${partnerName}'s teaching style is they don't shy away from messy real data — they use it.`,
      type: 'creator',
    },
    {
      who: 'Daniel R.',
      role: `${partnerName} learner · 2023`,
      quote: `Took it part-time around a full-time job. The cohort discussion threads kept me unstuck.`,
      type: 'learner',
    },
    {
      who: 'Priya Patel',
      role: `${partnerName} program lead`,
      quote: `Our goal is to give learners a portfolio that hiring managers actually open. The capstone is built around that.`,
      type: 'creator',
    },
  ];
}

const REAL_CREATOR_LOGOS: Record<string, string> = {
  Google: '/google-logo-9822%201.svg',
  'University of California, Davis': '/course2/UC-Davis-Emblem.png',
  'UC Davis': '/course2/UC-Davis-Emblem.png',
};

const Avatar: React.FC<{ name: string; size?: 'lg' | 'md' | 'sm' }> = ({ name, size = 'lg' }) => {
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
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full text-[var(--cds-color-white)] ${theme.bg} ${sizeCls}`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
};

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
                      ? 'bg-[var(--cds-color-purple-25,var(--cds-color-grey-50))] text-[var(--cds-color-purple-700,var(--cds-color-grey-700))]'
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

/** Mock data for "Recommended by {partnerName}" — peer creators / challenges they endorse. */
interface RecommendedCreator {
  name: string;
  blurb: string;
  why: string;
  initials: string;
  /** Brand tint (background). */
  tint: string;
  /** Brand foreground (text/icon). */
  fg: string;
}

interface RecommendedChallenge {
  name: string;
  desc: string;
  joiners: string;
  durationLabel: string;
  /** Material symbol glyph. */
  glyph: string;
  glyphTint: string;
}

const SHARED_RECOMMENDED_CREATORS: RecommendedCreator[] = [
  {
    name: 'Andrew Ng',
    blurb: 'Founder DeepLearning.AI · ML researcher · Stanford',
    why: 'Required reading if you go deeper into ML — clear, no hype.',
    initials: 'AN',
    tint: 'bg-[var(--cds-color-purple-50)]',
    fg: 'text-[var(--cds-color-purple-950)]',
  },
  {
    name: 'Maya Chen',
    blurb: 'Senior Data Scientist · A/B testing in Python',
    why: 'Best practical walkthroughs of experimentation I\'ve seen.',
    initials: 'MC',
    tint: 'bg-[var(--cds-color-blue-50)]',
    fg: 'text-[var(--cds-color-blue-800)]',
  },
  {
    name: 'University of London',
    blurb: 'Specializations + degrees · long-form learning',
    why: 'My pick when learners want a more structured path after our intro.',
    initials: 'UoL',
    tint: 'bg-[var(--cds-color-yellow-100,var(--cds-color-yellow-700))]',
    fg: 'text-[var(--cds-color-yellow-700)]',
  },
];

const SHARED_RECOMMENDED_CHALLENGES: RecommendedChallenge[] = [
  {
    name: '7-day SQL streak',
    desc: 'One real query a day, paced for working analysts.',
    joiners: '2,418 in cohort',
    durationLabel: '7 days',
    glyph: 'database',
    glyphTint: 'text-[var(--cds-color-blue-700)]',
  },
  {
    name: 'Build a portfolio in 14 days',
    desc: 'Ship a public project — daily checkpoints, peer review at week 2.',
    joiners: '1,072 in cohort',
    durationLabel: '14 days',
    glyph: 'rocket_launch',
    glyphTint: 'text-[var(--cds-color-pink-700)]',
  },
];

const RecommendedByCreator: React.FC<{
  partnerName: string;
  theme: { bg: string; accent: string };
  items: FeedPlaceholderItem[];
  onCourseClick?: (title: string) => void;
  onCreatorClick?: (name: string) => void;
}> = ({ partnerName, theme, items, onCourseClick, onCreatorClick }) => {
  const recommendedContent = items.slice(0, 4);
  const highlights = items.slice(4, 8);

  return (
    <div className="space-y-8">
      {/* Recommended content */}
      <section>
        <div className="flex items-end justify-between gap-3 mb-3">
          <div>
            <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Recommended content</h3>
            <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">Videos, articles, and podcasts {partnerName} routinely sends learners to.</p>
          </div>
        </div>
        {recommendedContent.length === 0 ? (
          <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">No recommendations yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {recommendedContent.map((item, i) => (
              <ContentCard
                key={`rc-${item.title}-${i}`}
                item={item}
                onClick={() => onCourseClick?.(item.title)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recommended creators */}
      <section>
        <div className="flex items-end justify-between gap-3 mb-3">
          <div>
            <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Recommended creators</h3>
            <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">People & orgs {partnerName} routinely points learners to.</p>
          </div>
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {SHARED_RECOMMENDED_CREATORS.filter((c) => c.name !== partnerName).slice(0, 3).map((c) => (
            <li key={c.name}>
              <button
                type="button"
                onClick={() => onCreatorClick?.(c.name)}
                disabled={!onCreatorClick}
                className="w-full text-left rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 hover:border-[var(--cds-color-grey-200)] hover:shadow-[var(--cds-elevation-level1)] transition-all disabled:cursor-default"
              >
                <div className="flex items-start gap-3 mb-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--cds-border-radius-100)] ${c.tint} ${c.fg} cds-subtitle-sm`}>
                    {c.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] truncate">{c.name}</p>
                    <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] line-clamp-1">{c.blurb}</p>
                  </div>
                </div>
                <p className={`cds-body-tertiary uppercase tracking-wide ${theme.accent} mb-1`} style={{ textTransform: 'none' }}>
                  Why {partnerName} recommends them
                </p>
                <p className="cds-body-secondary italic text-[var(--cds-color-grey-900)] line-clamp-2">"{c.why}"</p>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Recommended challenges */}
      <section>
        <div className="flex items-end justify-between gap-3 mb-3">
          <div>
            <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Recommended challenges</h3>
            <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">Time-boxed practice {partnerName} likes pairing with their content.</p>
          </div>
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SHARED_RECOMMENDED_CHALLENGES.map((c) => (
            <li
              key={c.name}
              className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 flex items-start gap-3"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-grey-50)] ${c.glyphTint}`}>
                <span className="material-symbols-rounded" style={{ fontSize: '20px' }} aria-hidden>
                  {c.glyph}
                </span>
              </span>
              <div className="flex-1 min-w-0">
                <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{c.name}</p>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-1">
                  {c.durationLabel} · {c.joiners}
                </p>
                <p className="cds-body-secondary text-[var(--cds-color-grey-900)] line-clamp-2">{c.desc}</p>
              </div>
              <button
                type="button"
                className="shrink-0 cds-action-secondary text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-3 py-1.5 hover:bg-[var(--cds-color-blue-25)]"
              >
                Join
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Highlights — deeper picks with creator's note */}
      {highlights.length > 0 ? (
        <section>
          <div className="flex items-end justify-between gap-3 mb-3">
            <div>
              <h3 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Highlights</h3>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">Personal picks {partnerName} keeps coming back to.</p>
            </div>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {highlights.map((item, i) => {
              const whys = [
                'Sends this to anyone preparing for an interview in this space.',
                "Personal favorite from this cohort.",
                'Pairs perfectly with the intro material.',
                'Best storytelling I\'ve seen on this topic.',
              ];
              const why = whys[i % whys.length];
              return (
                <li
                  key={`h-${item.title}-${i}`}
                  className={`relative rounded-[var(--cds-border-radius-200)] border-l-4 ${theme.bg.replace('bg-', 'border-l-')} bg-[var(--cds-color-grey-25)] p-4 flex flex-col gap-2`}
                >
                  <div className="flex items-start gap-3">
                    <Avatar name={partnerName} size="sm" />
                    <p className="cds-body-secondary italic text-[var(--cds-color-grey-900)] flex-1 min-w-0">"{why}"</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCourseClick?.(item.title)}
                    className="text-left rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] p-3 hover:border-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <FormatBadge type={item.type} />
                      <span className="cds-body-tertiary text-[var(--cds-color-grey-600)] truncate">{item.meta}</span>
                    </div>
                    <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] line-clamp-2">{item.title}</p>
                    {item.clipCreatorName ? (
                      <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mt-1">by {item.clipCreatorName}</p>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
};

export const CreatorProfile: React.FC<CreatorProfileProps> = ({
  partnerName,
  onBack,
  onCourseClick,
  onRequireSignIn,
  onNavigateToCreator,
  onSuggestContentFor,
}) => {
  const theme = PARTNER_THEMES[partnerName] ?? { bg: 'bg-[var(--cds-color-blue-700)]', accent: 'text-[var(--cds-color-blue-700)]' };
  const { isLoggedIn } = useAuth();
  const { isFollowed, toggleFollow } = useFollowedCreators();
  const [showCohortPrompt, setShowCohortPrompt] = useState(false);
  const [cohortJoined, setCohortJoined] = useState<Record<string, boolean>>({});
  const [savedCourses, setSavedCourses] = useState<Set<string>>(new Set());
  const [enrolledCourses, setEnrolledCourses] = useState<Set<string>>(new Set());
  const toggleCourseSaved = (title: string) =>
    setSavedCourses((prev) => {
      const next = new Set(prev);
      next.has(title) ? next.delete(title) : next.add(title);
      return next;
    });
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

  const highlightedItems = useMemo(() => {
    return allStreamItems.filter((it) => it.clipCreatorName !== partnerName).slice(0, 8);
  }, [allStreamItems, partnerName]);

  // visibleItems retained for potential future use (currently shows createdByItems only)
  // const visibleItems = createdByItems;
  const isFollowing = isFollowed(partnerName);
  // Stable simulated follower count derived from the partner name length
  const followerBaseline = 50_000 + partnerName.length * 7_300;
  const followerCount = followerBaseline + (isFollowing ? 1 : 0);
  const followerCountLabel = followerCount.toLocaleString();
  const cohortName = `#${partnerName.replace(/\s+/g, '')}-learners`;

  // Multiple cohorts for this creator
  const creatorCohorts = [
    { id: 'main', name: cohortName, members: '12,418', focus: 'Latest content & updates' },
    { id: 'aipowered', name: '#AIpowered', members: '8,204', focus: 'AI & ML exploration' },
    { id: 'career', name: '#CareerSwitchers', members: '5,671', focus: 'Career switching paths' },
  ];

  // Item 2C: `testimonials` (was useMemo(() => buildTestimonials(partnerName)))
  // removed. Replaced by buildProfileStats — see the "By the numbers" section.

  const requireAuth = (prompt: string, fn: () => void) => {
    if (!isLoggedIn && onRequireSignIn) {
      onRequireSignIn(prompt);
      return;
    }
    fn();
  };

  const editorialBio = getEditorialBio(partnerName);

  return (
    <>
    <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--cds-color-white)]">
      {/* Hero — white surface, brand color used only as a top accent stripe + logo + Follow accent.
          Item 3 of design critique: prior treatment used full brand-color bg which failed WCAG AA
          on light brands (yellow, pink). Keeping brand presence via the top stripe + logo. */}
      <section className="relative bg-[var(--cds-color-white)] border-b border-[var(--cds-color-grey-100)]">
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
            <Icons.ChevronDown className="w-4 h-4 rotate-90" />
            Back
          </button>
          <div className="flex flex-col md:flex-row md:items-end gap-6 mb-2">
            <Avatar name={partnerName} size="lg" />
            <div className="flex-1 min-w-0">
              <p className="cds-body-tertiary uppercase tracking-wide text-[var(--cds-color-grey-600)] mb-2">
                {findDirectoryEntry(partnerName)?.kind === 'people' ? 'Creator' : 'Partner'}
              </p>
              <h1 className="cds-title-lg text-[var(--cds-color-grey-975)] mb-2">{partnerName}</h1>
              <p className="cds-body-primary text-[var(--cds-color-grey-900)] max-w-2xl mb-4">
                {editorialBio}
              </p>
              {/* Quick action row: Follow + social icon links */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => requireAuth(`Sign in to follow ${partnerName}.`, () => {
                    if (!isFollowing) {
                      toggleFollow(partnerName);
                      setShowCohortPrompt(true);
                    } else {
                      toggleFollow(partnerName);
                    }
                  })}
                  aria-pressed={isFollowing}
                  className={`cds-action-secondary rounded-[var(--cds-border-radius-100)] px-4 py-2 transition-colors ${
                    isFollowing
                      ? 'text-[var(--cds-color-grey-700)] bg-[var(--cds-color-grey-50)] hover:bg-[var(--cds-color-grey-100)] border border-[var(--cds-color-grey-100)]'
                      : 'text-white bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)]'
                  }`}
                >
                  {isFollowing ? 'Following ✓' : 'Follow'}
                </button>
                <span className="h-6 w-px bg-[var(--cds-color-grey-100)] mx-1" aria-hidden />
                {/* Social icon links — symbols only, no text */}
                <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] border border-[var(--cds-color-grey-100)] hover:bg-[var(--cds-color-grey-100)] hover:text-[var(--cds-color-grey-975)] transition-colors">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 00-.79-.05A6.34 6.34 0 002.15 15.3a6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.94a8.18 8.18 0 004.77 1.52V7a4.85 4.85 0 01-1-.31z"/>
                  </svg>
                </a>
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] border border-[var(--cds-color-grey-100)] hover:bg-[var(--cds-color-grey-100)] hover:text-[var(--cds-color-grey-975)] transition-colors">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
                  </svg>
                </a>
                <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] border border-[var(--cds-color-grey-100)] hover:bg-[var(--cds-color-grey-100)] hover:text-[var(--cds-color-grey-975)] transition-colors">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </a>
                <a href="https://example.com" target="_blank" rel="noopener noreferrer" aria-label="Website" className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] border border-[var(--cds-color-grey-100)] hover:bg-[var(--cds-color-grey-100)] hover:text-[var(--cds-color-grey-975)] transition-colors">
                  <span className="material-symbols-rounded" style={{ fontSize: '18px' }} aria-hidden>language</span>
                </a>
              </div>
            </div>
          </div>
          {/* Follower line removed — stats strip below now shows followers
              alongside rating / programs / recommend %. */}
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-10">
        {/* By the numbers — decision-shaping stats land immediately after the
            hero so learners can size up the creator before scrolling. Item 2C
            originally placed this near the bottom; moved up for triage value. */}
        <section className="mb-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {buildProfileStats(partnerName).map((stat) => (
              <div
                key={stat.label}
                className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4"
              >
                <p className="cds-title-xs text-[var(--cds-color-grey-975)] mb-1">{stat.value}</p>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-700)]">{stat.label}</p>
                {stat.sub ? (
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{stat.sub}</p>
                ) : null}
              </div>
            ))}
          </div>
        </section>

        {/* Item 2B reorder: "Created by {partner}" leads — the question users land
            with is "who is this and what do they make?" Cohorts/credentials follow
            once content has established context. */}
        <section className="mb-10">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-2">Created by {partnerName}</h2>
          <p className="cds-body-secondary text-[var(--cds-color-grey-700)] mb-4">
            Original videos, articles, and podcast episodes from {partnerName}.
          </p>
          {createdByItems.length === 0 ? (
            <div className="rounded-[var(--cds-border-radius-200)] border border-dashed border-[var(--cds-color-grey-200)] p-8 text-center">
              <p className="cds-body-primary text-[var(--cds-color-grey-700)]">No original content yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {createdByItems.map((item, i) => (
                <ContentCard key={`${item.title}-${i}`} item={item} />
              ))}
            </div>
          )}
        </section>

        {/* Credentials catalog — second priority, the certification path */}
        <section className="mb-10">
          <div className="flex items-end justify-between gap-3 mb-4">
            <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">Credentials from {partnerName}</h2>
            <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{SAMPLE_COURSES.length} programs</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {SAMPLE_COURSES.map((course) => {
              const saved = savedCourses.has(course.title);
              const enrolled = enrolledCourses.has(course.title);
              return (
                <div key={course.title} className="flex flex-col rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] overflow-hidden hover:border-[var(--cds-color-grey-200)] hover:shadow-[var(--cds-elevation-level1)] transition-all">
                  <button type="button" onClick={() => onCourseClick?.(course.title)} className="flex-1 text-left">
                    <div className="relative h-28 flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${course.gradient[0]} 0%, ${course.gradient[1]} 100%)` }}>
                      <div className="absolute inset-0 opacity-25 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 25% 30%, rgba(255,255,255,0.4) 1.5px, transparent 1.5px), radial-gradient(circle at 75% 70%, rgba(255,255,255,0.3) 1.5px, transparent 1.5px)', backgroundSize: '28px 28px, 20px 20px' }} aria-hidden />
                      <span className="material-symbols-rounded text-white relative" style={{ fontSize: '40px' }} aria-hidden>{course.glyph}</span>
                      <span className="absolute top-2 left-2 inline-flex items-center px-2 py-0.5 rounded-[var(--cds-border-radius-50)] bg-white text-[var(--cds-color-grey-975)] cds-body-tertiary">{course.kind}</span>
                    </div>
                    <div className="p-4 pb-2">
                      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] line-clamp-2 mb-1 min-h-[2.6em]">{course.title}</p>
                      <p className="cds-body-tertiary text-[var(--cds-color-grey-700)] mb-2 truncate">{partnerName}</p>
                      <div className="flex items-center gap-1 cds-body-tertiary text-[var(--cds-color-grey-900)] mb-1">
                        <span className="material-symbols-rounded text-[var(--cds-color-yellow-700)]" style={{ fontSize: '14px' }} aria-hidden>star</span>
                        <span className="cds-subtitle-sm">{course.rating.toFixed(1)}</span>
                        <span className="text-[var(--cds-color-grey-600)]">({course.reviews} reviews)</span>
                      </div>
                      <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{course.level} · {course.length} · {course.learners} learners</p>
                    </div>
                  </button>
                  <div className="flex items-center gap-2 px-4 pb-4 pt-2 border-t border-[var(--cds-color-grey-50)]">
                    <button type="button" onClick={() => requireAuth(`Sign in to enroll in ${course.title}.`, () => toggleCourseEnrolled(course.title))} aria-pressed={enrolled} className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-[var(--cds-border-radius-100)] px-3 py-2 cds-action-secondary transition-colors ${enrolled ? 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] border border-[var(--cds-color-grey-200)]' : 'bg-[var(--cds-color-blue-700)] text-white hover:bg-[var(--cds-color-blue-800)]'}`}>
                      <span className="material-symbols-rounded" style={{ fontSize: '15px' }}>{enrolled ? 'check_circle' : 'school'}</span>
                      {enrolled ? 'Enrolled' : 'Enroll'}
                    </button>
                    <button type="button" onClick={() => requireAuth(`Sign in to save ${course.title}.`, () => toggleCourseSaved(course.title))} aria-pressed={saved} aria-label={saved ? 'Remove from saved' : 'Save for later'} className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--cds-border-radius-100)] border transition-colors ${saved ? 'border-[var(--cds-color-blue-700)] bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]' : 'border-[var(--cds-color-grey-200)] text-[var(--cds-color-grey-700)] hover:border-[var(--cds-color-grey-400)] hover:bg-[var(--cds-color-grey-50)]'}`}>
                      <span className="material-symbols-rounded" style={{ fontSize: '18px' }}>{saved ? 'bookmark' : 'bookmark_border'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Challenges this creator is in or runs */}
        <section className="mb-10">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-3">Challenges from {partnerName}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { name: '7-day SQL streak', desc: 'Run one SQL query a day for a week.', joiners: '2,418', kind: 'Hosted' as const },
              { name: 'Build a portfolio in 14 days', desc: 'Ship a public data project — guided checkpoints daily.', joiners: '1,072', kind: 'Hosted' as const },
              { name: 'AI for PMs (May cohort)', desc: 'Reading + discussion thread, peer review at week 2.', joiners: '634', kind: 'Member' as const },
            ].map((c) => (
              <article key={c.name} className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 flex flex-col gap-2">
                <span className={`self-start px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] ${c.kind === 'Hosted' ? 'bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-800)]' : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)]'}`}>
                  {c.kind === 'Hosted' ? `Hosted by ${partnerName}` : `${partnerName} is participating`}
                </span>
                <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{c.name}</p>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{c.desc}</p>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-700)] mt-auto">
                  <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{c.joiners}</span> in this challenge
                </p>
                <button type="button" onClick={() => requireAuth(`Sign in to join the ${c.name} challenge.`, () => {})} className="cds-action-secondary text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-3 py-1.5 self-start hover:bg-[var(--cds-color-blue-25)]">
                  Join challenge
                </button>
              </article>
            ))}
          </div>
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

        {/* Live event(s) with this creator — only render when *this* creator is the host. */}
        {(() => {
          const hosted = SAMPLE_LIVE_EVENTS.filter((e) => e.host === partnerName);
          if (hosted.length === 0) return null;
          return (
            <section className="mb-10">
              <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-3">
                Live with {partnerName}
              </h2>
              <div className="space-y-3">
                {hosted.map((event) => (
                  <LiveEventBlock key={event.id} event={event} />
                ))}
              </div>
            </section>
          );
        })()}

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
                    <button
                      type="button"
                      onClick={() => requireAuth(`Sign in to follow ${e.name}.`, () => toggleFollow(e.name))}
                      aria-pressed={sim}
                      className={`shrink-0 px-3 py-1.5 cds-action-secondary rounded-[var(--cds-border-radius-100)] transition-colors ${sim ? 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] border border-[var(--cds-color-grey-100)]' : 'border border-[var(--cds-color-blue-700)] text-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)]'}`}
                    >
                      {sim ? 'Following ✓' : '+ Follow'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* (Stats strip moved to the top of the content area — see "By the
            numbers" section just below the hero.) */}
        {/* Suggest more content CTA — opens AskCourseraModal pre-filled with
            "More from {partner}: " so the request lands with creator context.
            Item 1 follow-up: previous "Have a question for {partner}?" CTA
            routed to the public Q&A board, which contradicted the consolidated
            private-suggest-to-team model. Now routes to the single canonical
            Ask surface with the creator pre-tagged. */}
        {onSuggestContentFor && (
          <section className="mb-6">
            <div className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-blue-100,var(--cds-color-grey-100))] bg-[var(--cds-color-blue-25)] p-5 flex items-center gap-4">
              <span className="shrink-0 flex h-12 w-12 items-center justify-center rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-blue-100,var(--cds-color-blue-25))] text-[var(--cds-color-blue-700)] border border-[var(--cds-color-blue-200,var(--cds-color-grey-200))]">
                <span className="material-symbols-rounded" style={{ fontSize: '24px' }}>auto_awesome</span>
              </span>
              <div className="flex-1 min-w-0">
                <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Want more from {partnerName}?</p>
                <p className="cds-body-secondary text-[var(--cds-color-grey-600)]">Suggest a topic, a question, or content you'd like to see — your request goes to the team.</p>
              </div>
              <button
                type="button"
                onClick={() => onSuggestContentFor(partnerName)}
                className="shrink-0 cds-action-secondary bg-[var(--cds-color-blue-700)] text-white px-4 py-2 rounded-[var(--cds-border-radius-100)] hover:bg-[var(--cds-color-blue-800)] transition-colors"
              >
                Suggest content
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
    {/* Follow → cohort prompt modal */}
    {showCohortPrompt && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--cds-color-utility-overlay,rgba(0,0,0,0.5))]" role="dialog" aria-modal="true" aria-label="Join cohort">
        <div className="bg-[var(--cds-color-white)] rounded-[var(--cds-border-radius-200)] shadow-[var(--cds-elevation-level3)] p-6 max-w-sm w-full mx-4">
          <div className="flex items-center gap-3 mb-3">
            <Avatar name={partnerName} size="md" />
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
