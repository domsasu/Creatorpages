import React, { useMemo, useState } from 'react';
import { Icons } from './Icons';
import { useAuth } from '../AuthContext';
import { useFeature } from '../VersionContext';
import { useFollowedCreators } from './feed/followedCreators';
import { FollowButton } from './FollowButton';

export interface CreatorsDirectoryProps {
  onBack?: () => void;
  onOpenCreator: (name: string) => void;
  onRequireSignIn?: (prompt: string) => void;
  /** When `'following'`, directory opens with the Following filter selected (e.g. Home ingress). */
  initialFilter?: 'all' | 'people' | 'orgs' | 'following';
}

export interface DirectoryEntry {
  name: string;
  kind: 'people' | 'orgs';
  blurb: string;
  topics: string[];
  tags: string[];
  /** Hashtags about WHO follows / WHAT communities engage. */
  groups: string[];
  /** Specialization paths the creator anchors. */
  specializations: string[];
  trending?: boolean;
  followerCount: number;
  contentCount: number;
  recommended?: boolean;
  topVoice?: boolean;
  recentItem?: string;
  /** Brand-color hex for the small logo chip (orgs) or accent (people). */
  brand: string;
  /** Override for the logo chip text (defaults to first letter). */
  logoLabel?: string;
  /** Editorial one-liner used on the creator profile hero. When absent, the
   * profile falls back to a template derived from `kind` + `topics`. */
  editorialBio?: string;
}

export const DIRECTORY: DirectoryEntry[] = [
  {
    name: 'Andrew Ng', kind: 'people',
    blurb: 'Founder DeepLearning.AI · ML researcher · Stanford',
    topics: ['Data Science', 'Computer Science'],
    tags: ['AI', 'ML', 'GenAI'],
    groups: ['AIpowered', 'Career-switchers'],
    specializations: ['Machine Learning', 'Deep Learning', 'GenAI'],
    trending: true,
    followerCount: 4_320_000, contentCount: 18, recommended: true, topVoice: true,
    recentItem: "What's next for Generative AI · 4 min",
    brand: '#5B2D9E',
    editorialBio: "Andrew's lectures land because he refuses to skip the messy intuition — most ML teachers race to the formula; he stays a beat longer.",
  },
  {
    name: 'Google', kind: 'orgs',
    blurb: 'Career certificates and applied tutorials',
    topics: ['Data Science', 'Information Technology'],
    tags: ['Career', 'Analytics', 'Cloud'],
    groups: ['Career-switchers', 'AIpowered', 'Coursera community'],
    specializations: ['Google Data Analytics', 'Google Cybersecurity', 'Google UX Design'],
    trending: true,
    followerCount: 2_410_000, contentCount: 64, recommended: true, topVoice: true,
    recentItem: 'Google Data Analytics · 6-month path',
    brand: '#1A73E8', logoLabel: 'Google',
    editorialBio: "Career-first content built around what hiring managers actually open — portfolio-grade projects over abstract theory.",
  },
  {
    name: 'IBM', kind: 'orgs',
    blurb: 'Data, AI, and enterprise tooling',
    topics: ['Data Science', 'Computer Science'],
    tags: ['AI', 'Enterprise', 'Data'],
    groups: ['AIpowered', 'Coursera community'],
    specializations: ['IBM Data Analyst', 'IBM Data Science', 'IBM AI Engineering'],
    followerCount: 1_180_000, contentCount: 52, recommended: true, topVoice: true,
    recentItem: 'IBM Data Analyst · 4-month path',
    brand: '#0F62FE', logoLabel: 'IBM',
    editorialBio:
      "IBM's mission is to help clients and partners build smarter businesses—embedding AI in core systems and workflows, and scaling trusted innovation across hybrid cloud environments worldwide.",
  },
  {
    name: 'Maya Chen', kind: 'people',
    blurb: 'Senior data scientist · career-switch advocate',
    topics: ['Data Science', 'Personal Development'],
    tags: ['Career', 'Analytics', 'Mentorship'],
    groups: ['Career-switchers', 'AIpowered'],
    specializations: ['Career switching', 'Interview prep'],
    followerCount: 87_400, contentCount: 9, recommended: true,
    recentItem: 'Career switch in 6 months · video',
    brand: '#7E22CE',
    editorialBio: "Maya teaches the part most data scientists skip: the messy first weeks of a new role, when nobody tells you what the dashboards mean.",
  },
  {
    name: 'Microsoft', kind: 'orgs',
    blurb: 'Cloud, Power Platform, and certification paths',
    topics: ['Information Technology', 'Business'],
    tags: ['Azure', 'Power BI', 'Cert'],
    groups: ['Coursera community', 'AIpowered'],
    specializations: ['Microsoft Power BI', 'Microsoft Project Management', 'Azure Fundamentals'],
    trending: true,
    followerCount: 980_000, contentCount: 48, recommended: true, topVoice: true,
    recentItem: 'Microsoft Project Management Cert',
    brand: '#0067C5', logoLabel: 'Microsoft',
    editorialBio: "Cert-track content tied to roles Microsoft is hiring for — Power BI, Azure, PM frameworks, all paced for working professionals.",
  },
  {
    name: 'Stanford', kind: 'orgs',
    blurb: 'Foundational courses from world-class faculty',
    topics: ['Computer Science', 'Math and Logic'],
    tags: ['Foundations', 'ML', 'Research'],
    groups: ['AIpowered', 'Coursera community'],
    specializations: ['Machine Learning', 'Algorithms', 'Game Theory'],
    followerCount: 870_000, contentCount: 31, topVoice: true,
    recentItem: 'Machine Learning · 3-mo specialization',
    brand: '#8C1515', logoLabel: 'Stanford',
    editorialBio: "Stanford brings the same faculty that teach on campus — expect long-form thinking and proofs, not bite-sized takes.",
  },
  {
    name: 'Meta', kind: 'orgs',
    blurb: 'Front-end, marketing analytics, and product',
    topics: ['Computer Science', 'Business'],
    tags: ['Frontend', 'Marketing', 'Product'],
    groups: ['Coursera community'],
    specializations: ['Meta Front-End', 'Meta Back-End', 'Meta Marketing Analytics'],
    followerCount: 612_000, contentCount: 24,
    recentItem: 'Meta Front-End Developer Cert',
    brand: '#1877F2', logoLabel: 'Meta',
    editorialBio: "Production-quality engineering content from the team that ships consumer products at scale — opinionated, current, and never theoretical.",
  },
  {
    name: 'University of London', kind: 'orgs',
    blurb: 'Research-led programs across disciplines',
    topics: ['Arts and Humanities', 'Social Sciences'],
    tags: ['Research', 'Foundations'],
    groups: ['Coursera community'],
    specializations: ['Computer Science', 'Modern Foreign Languages'],
    followerCount: 290_000, contentCount: 19,
    recentItem: 'How to read a research paper · 12 min',
    brand: '#A82036', logoLabel: 'U. London',
    editorialBio: "Research-led courses that treat learners as readers — slower paced, more reading, fewer videos. Best for the deep-diver.",
  },
  {
    name: 'University of Michigan', kind: 'orgs',
    blurb: 'Applied data science and statistics',
    topics: ['Data Science', 'Math and Logic'],
    tags: ['Statistics', 'Python'],
    groups: ['AIpowered'],
    specializations: ['Applied Data Science with Python', 'Statistics with Python'],
    followerCount: 218_000, contentCount: 16,
    recentItem: 'Applied Data Science with Python',
    brand: '#00274C', logoLabel: 'U. Michigan',
    editorialBio: "Applied statistics and data science taught the way working analysts actually use it — Python-first, less proof-heavy.",
  },
  {
    name: 'Yale', kind: 'orgs',
    blurb: 'Liberal-arts-anchored online courses',
    topics: ['Arts and Humanities', 'Social Sciences'],
    tags: ['Foundations', 'Critical thinking'],
    groups: ['Coursera community'],
    specializations: ['Science of Well-Being', 'Financial Markets'],
    followerCount: 184_000, contentCount: 12,
    recentItem: 'The Science of Well-Being',
    brand: '#0F4D92', logoLabel: 'Yale',
    editorialBio: "Liberal-arts-anchored courses for learners who want to think, not just upskill. The Science of Well-Being is what put them on this map.",
  },
  {
    name: 'Jordan K.', kind: 'people',
    blurb: 'Product manager teaching practical PM frameworks',
    topics: ['Business', 'Personal Development'],
    tags: ['PM', 'Frameworks'],
    groups: ['Career-switchers'],
    specializations: ['Product Management', 'Frameworks'],
    followerCount: 62_900, contentCount: 12,
    recentItem: 'PM frameworks cheat sheet · 7 min',
    brand: '#1F6FEB',
    editorialBio: "Jordan teaches PM the way he managed it: frameworks first, then the messy reality of executing them inside real product teams.",
  },
  {
    name: 'Felipe S.', kind: 'people',
    blurb: 'Engineer · tutorials on shipping AI features',
    topics: ['Computer Science', 'Data Science'],
    tags: ['AI', 'Shipping', 'Eng'],
    groups: ['AIpowered'],
    specializations: ['Generative AI for Engineers'],
    trending: true,
    followerCount: 41_300, contentCount: 7,
    recentItem: 'Shipping AI features · 12 min',
    brand: '#15803D',
    editorialBio: "Felipe's videos show actual shipping engineers building actual features — no curated polish, just what's on the screen at 11pm Friday.",
  },
  {
    name: 'Anya P.', kind: 'people',
    blurb: 'Designer + creative coding educator',
    topics: ['Arts and Humanities', 'Computer Science'],
    tags: ['Design', 'Creative coding'],
    groups: ['Coursera community'],
    specializations: ['Creative Coding', 'Visual Design'],
    followerCount: 34_200, contentCount: 5,
    recentItem: 'Creative coding starter pack',
    brand: '#DB2777',
    editorialBio: "Anya teaches design like an art teacher would: less software-tutorial, more why-this-shape-not-that. Pairs creative coding with traditional craft.",
  },
  {
    name: 'Priya Patel', kind: 'people',
    blurb: 'Program lead · interview prep + portfolio coaching',
    topics: ['Personal Development', 'Business'],
    tags: ['Interview', 'Career', 'Mentorship'],
    groups: ['Career-switchers'],
    specializations: ['Career Switching', 'Interview Prep'],
    followerCount: 22_100, contentCount: 4,
    recentItem: 'Portfolio project hiring managers open',
    brand: '#CA8A04',
    editorialBio: "Priya runs interview prep the way hiring managers wish candidates would prepare: portfolio first, talking points second, behavioral last.",
  },
];

const TOPICS = Array.from(new Set(DIRECTORY.flatMap((e) => e.topics))).sort();

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toLocaleString();
}

/** Real logo assets in /public. Other orgs use the colored brand chip. Exported for Home discovery cards. */
export const REAL_LOGOS: Record<string, string> = {
  Google: '/google-logo-9822%201.svg',
  IBM: '/ibm-8bar.svg',
  Microsoft: '/creator-logos/microsoft-logo.svg',
  Meta: '/creator-logos/meta-logo.svg',
  Stanford: '/creator-logos/stanford-logo.svg',
  Yale: '/creator-logos/yale-logo.svg',
  'University of London': '/creator-logos/university-of-london-logo.svg',
  'University of Michigan': '/creator-logos/university-of-michigan-logo.svg',
  'University of California, Davis': '/course2/UC-Davis-Emblem.png',
  'UC Davis': '/course2/UC-Davis-Emblem.png',
};

const LogoMark: React.FC<{ entry: DirectoryEntry; size?: 'lg' | 'md' | 'sm' }> = ({ entry, size = 'md' }) => {
  const dim =
    size === 'lg'
      ? 'h-14 w-14 cds-subtitle-md ring-4 ring-[var(--cds-color-white)] shadow-[var(--cds-elevation-level1)]'
      : size === 'md'
        ? 'h-12 w-12 cds-subtitle-sm'
        : 'h-9 w-9 cds-body-tertiary';
  const realLogo = REAL_LOGOS[entry.name];
  if (entry.kind === 'orgs') {
    if (realLogo) {
      return (
        <span className={`flex shrink-0 items-center justify-center rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] p-1 ${dim}`}>
          <img src={realLogo} alt={`${entry.name} logo`} className="h-full w-full object-contain" />
        </span>
      );
    }
    // Square brand chip with partner name (mimics a logo lockup)
    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-[var(--cds-border-radius-100)] text-white text-center px-1 leading-tight ${dim}`}
        style={{ backgroundColor: entry.brand }}
      >
        <span className="font-semibold tracking-tight">{entry.logoLabel ?? entry.name}</span>
      </span>
    );
  }
  // People: round circle with initial in brand color
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full text-white ${dim}`}
      style={{ backgroundColor: entry.brand }}
    >
      {entry.name.charAt(0).toUpperCase()}
    </span>
  );
};

/**
 * Item 4 + 10 of design critique consolidated the badge taxonomy.
 * Two semantic axes: Editor's pick (Quality) + Trending (Momentum).
 * The "Recommended" / "Top Voice" / "Top Pick" badges were dropped.
 */
const TrendingBadge: React.FC = () => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-yellow-50)] text-[var(--cds-color-yellow-700)]">
    <span aria-hidden>↑</span>
    Trending
  </span>
);

const EditorsPickBadge: React.FC = () => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-purple-25,var(--cds-color-grey-50))] text-[var(--cds-color-purple-700,var(--cds-color-grey-700))]">
    <span aria-hidden>✦</span>
    Editor's pick
  </span>
);

// (HashtagRow removed — no longer rendered on directory cards after the
// Item 9 density trim. Hashtags live on the creator profile now.)

/**
 * Polished V2 — adds a tinted cover gradient using the entry's brand color, larger logo + name treatment,
 * stat row instead of a long meta line, and a more confident Follow CTA. Behind `creatorCardsPolished` so
 * the original DirectoryCard remains side-by-side for comparison.
 */
const DirectoryCardPolished: React.FC<{
  entry: DirectoryEntry;
  isFollowed: boolean;
  onOpen: () => void;
  onToggleFollow: () => void;
}> = ({ entry, isFollowed, onOpen, onToggleFollow }) => {
  const brand = entry.brand;
  return (
    <article className="group relative rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] overflow-hidden hover:shadow-[var(--cds-elevation-level1)] transition-shadow">
      {/* Brand-tinted cover — Item 9: shorter (h-10) to tighten the card.
          A directory's job is triage; the cover earns its place as brand
          recognition but doesn't need to be a header billboard. */}
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${entry.name}`}
        className="block w-full text-left"
      >
        <div
          className="relative h-10"
          style={{
            background: `linear-gradient(135deg, ${brand}24 0%, ${brand}10 60%, transparent 100%)`,
          }}
          aria-hidden
        />
      </button>

      <div className="px-4 pb-4 -mt-6">
        {/* Logo + name row with followers on right */}
        <button
          type="button"
          onClick={onOpen}
          className="block text-left mb-2 w-full"
          aria-label={`Open ${entry.name}`}
        >
          <div className="flex items-end justify-between gap-2">
            <LogoMark entry={entry} size="lg" />
            <div className="shrink-0 text-right pb-1">
              <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{formatCount(entry.followerCount)}</p>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">followers</p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1.5 flex-wrap">
            <span className="cds-subtitle-md text-[var(--cds-color-grey-975)] truncate">{entry.name}</span>
            {/* Item 9: one badge max on the card (Editor's pick wins over
                Trending). Multi-badge stacks moved to the profile. */}
            {entry.topVoice ? (
              <EditorsPickBadge />
            ) : entry.trending ? (
              <TrendingBadge />
            ) : null}
          </div>
        </button>

        {/* One-line specialty (was clamp-2 with min-h padding; Item 9
            trims to clamp-1 so the card scans faster). Hashtag chips +
            "Recent: ..." line removed — those live on the profile now. */}
        <p className="cds-body-secondary text-[var(--cds-color-grey-700)] line-clamp-1 mb-3">
          {entry.blurb}
        </p>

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

/**
 * Issue 6: Featured carousel card.
 * The same DirectoryCardPolished at a narrower width felt like a cropped
 * grid card, not a curated "magazine cover" worthy of carousel placement.
 * DirectoryCardFeatured is media-forward: taller brand cover, full
 * editorial bio (clamp-3), and a more confident layout. Used by the
 * Creators you follow + Trending carousels; the grid below keeps the compact
 * DirectoryCardPolished.
 */
const DirectoryCardFeatured: React.FC<{
  entry: DirectoryEntry;
  isFollowed: boolean;
  onOpen: () => void;
  onToggleFollow: () => void;
  /** When false, omits Editor's pick / Trending chips (e.g. "Creators you follow" rail). */
  showSpotlightBadges?: boolean;
}> = ({ entry, isFollowed, onOpen, onToggleFollow, showSpotlightBadges = true }) => {
  const brand = entry.brand;
  return (
    <article className="group relative rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] overflow-hidden hover:shadow-[var(--cds-elevation-level2)] transition-shadow h-full flex flex-col">
      {/* Taller brand cover — a real magazine-cover feel for the featured slot. */}
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${entry.name}`}
        className="block w-full text-left"
      >
        <div
          className="relative h-24"
          style={{
            background: `linear-gradient(135deg, ${brand}38 0%, ${brand}18 60%, ${brand}05 100%)`,
          }}
          aria-hidden
        >
          {/* Subtle dot pattern overlay so the cover doesn't look flat. */}
          <div
            className="absolute inset-0 opacity-[0.15] mix-blend-multiply pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(circle at 25% 50%, rgba(0,0,0,0.4) 1px, transparent 1px), radial-gradient(circle at 75% 30%, rgba(0,0,0,0.3) 1px, transparent 1px)',
              backgroundSize: '28px 28px, 20px 20px',
            }}
          />
        </div>
      </button>

      <div className="px-4 pb-4 -mt-8 flex flex-col flex-1">
        <button
          type="button"
          onClick={onOpen}
          className="block text-left w-full"
          aria-label={`Open ${entry.name}`}
        >
          <div className="flex items-end justify-between gap-2">
            <LogoMark entry={entry} size="lg" />
            <div className="shrink-0 text-right pb-1">
              <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{formatCount(entry.followerCount)}</p>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">followers</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 flex-wrap">
            <span className="cds-subtitle-md text-[var(--cds-color-grey-975)] truncate">{entry.name}</span>
            {showSpotlightBadges ? (
              <>
                {entry.topVoice ? (
                  <EditorsPickBadge />
                ) : entry.trending ? (
                  <TrendingBadge />
                ) : null}
              </>
            ) : null}
          </div>
        </button>

        {/* Full editorial bio (clamp-3) — the carousel is a "convince me to
            follow" surface, so it earns more bio space than the grid. */}
        <p className="cds-body-secondary text-[var(--cds-color-grey-900)] line-clamp-3 mt-2 mb-4 flex-1">
          {entry.editorialBio ?? entry.blurb}
        </p>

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

const DirectoryCard: React.FC<{
  entry: DirectoryEntry;
  isFollowed: boolean;
  onOpen: () => void;
  onToggleFollow: () => void;
}> = ({ entry, isFollowed, onOpen, onToggleFollow }) => (
  <article className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 flex flex-col gap-3 hover:border-[var(--cds-color-grey-200)] transition-colors">
    {/* Header row: logo + name on left, follower count on right */}
    <button type="button" onClick={onOpen} className="text-left flex items-center gap-3 w-full">
      <LogoMark entry={entry} size="md" />
      <div className="flex-1 min-w-0">
        <p className="cds-subtitle-md text-[var(--cds-color-grey-975)] truncate">{entry.name}</p>
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] truncate">{entry.blurb}</p>
      </div>
      <div className="shrink-0 text-right ml-2">
        <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{formatCount(entry.followerCount)}</p>
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">followers</p>
      </div>
    </button>
    {/* Item 9: single badge max (Editor's pick wins over Trending).
        Hashtag chips + "Recent: ..." line removed — those live on the
        profile now. */}
    {(entry.topVoice || entry.trending) ? (
      <div className="flex flex-wrap gap-1.5">
        {entry.topVoice ? <EditorsPickBadge /> : <TrendingBadge />}
      </div>
    ) : null}
    <FollowButton
      isFollowed={isFollowed}
      onClick={onToggleFollow}
      size="md"
      fullWidth
      ariaLabel={`${isFollowed ? 'Unfollow' : 'Follow'} ${entry.name}`}
    />
  </article>
);

const TopVoiceRow: React.FC<{
  entry: DirectoryEntry;
  isFollowed: boolean;
  onOpen: () => void;
  onToggleFollow: () => void;
}> = ({ entry, isFollowed, onOpen, onToggleFollow }) => (
  <li className="flex items-center gap-3 py-3">
    <button type="button" onClick={onOpen} aria-label={`Open ${entry.name}`} className="flex items-center gap-3 flex-1 min-w-0 text-left">
      <LogoMark entry={entry} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] truncate">{entry.name}</p>
          {entry.trending ? <TrendingBadge /> : null}
        </div>
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] line-clamp-1">
          {entry.recentItem ?? entry.blurb}
        </p>
      </div>
    </button>
    <FollowButton
      isFollowed={isFollowed}
      onClick={onToggleFollow}
      size="sm"
      className="shrink-0"
      ariaLabel={`${isFollowed ? 'Unfollow' : 'Follow'} ${entry.name}`}
    />
  </li>
);

export const CreatorsDirectory: React.FC<CreatorsDirectoryProps> = ({
  onBack,
  onOpenCreator,
  onRequireSignIn,
  initialFilter = 'all',
}) => {
  const { isLoggedIn } = useAuth();
  const { isFollowed, toggleFollow, followed } = useFollowedCreators();

  const [filter, setFilter] = useState<'all' | 'people' | 'orgs' | 'following'>(initialFilter);
  const [topic, setTopic] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const polishedCardsOn = useFeature('creatorCardsPolished') === true;
  const activeFilterCount = (filter !== 'all' ? 1 : 0) + (topic ? 1 : 0);

  const handleFollowToggle = (name: string) => {
    if (!isLoggedIn && onRequireSignIn) {
      onRequireSignIn(`Sign in to follow ${name}.`);
      return;
    }
    toggleFollow(name);
  };

  const creatorsYouFollow = useMemo(() => {
    const out: DirectoryEntry[] = [];
    for (const name of followed) {
      const e = DIRECTORY.find((d) => d.name === name);
      if (e) out.push(e);
    }
    return out;
  }, [followed]);
  const trending = useMemo(() => DIRECTORY.filter((e) => e.trending), []);
  /** When the user is searching or has a filter set, hide the curated
   * carousels — they're full-set views that contradict filtered intent. */
  const hasActiveFiltersOrSearch = !!search.trim() || filter !== 'all' || !!topic;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DIRECTORY.filter((e) => {
      if (filter === 'people' && e.kind !== 'people') return false;
      if (filter === 'orgs' && e.kind !== 'orgs') return false;
      if (filter === 'following' && !isFollowed(e.name)) return false;
      if (topic && !e.topics.includes(topic)) return false;
      if (q) {
        const hay = `${e.name} ${e.blurb} ${e.topics.join(' ')} ${e.tags.join(' ')} ${e.specializations.join(' ')} ${e.groups.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filter, topic, search, isFollowed]);

  const youFollowCount = followed.length;

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--cds-color-grey-25)]">
      <div className="max-w-[1200px] mx-auto px-4 md:px-8 pt-6 pb-12">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 cds-body-secondary text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-blue-700)] mb-4"
          >
            <Icons.ChevronDown className="w-4 h-4 rotate-90" />
            Back
          </button>
        ) : null}

        {/* So-what header */}
        <header className="mb-6">
          <h1 className="cds-title-md text-[var(--cds-color-grey-975)] mb-2">Follow people and orgs</h1>
        </header>

        {/* Single search + filter bar — options expand beneath when toggled. */}
        <section className="mb-5">
          <div className="flex items-center gap-2 max-w-xl">
            <div className="relative flex-1">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search creators, orgs, topics…"
                className="w-full pl-10 pr-3 py-2.5 border border-[var(--cds-color-grey-200)] rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] cds-body-primary text-[var(--cds-color-grey-975)] placeholder:text-[var(--cds-color-grey-600)] focus:outline-none focus:border-[var(--cds-color-grey-900)]"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cds-color-grey-600)]">
                <Icons.Search className="w-4 h-4" />
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              aria-pressed={filtersOpen}
              aria-expanded={filtersOpen}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 cds-body-secondary rounded-[var(--cds-border-radius-100)] border transition-colors ${
                filtersOpen || activeFilterCount > 0
                  ? 'border-[var(--cds-color-blue-700)] text-[var(--cds-color-blue-700)] bg-[var(--cds-color-blue-25)]'
                  : 'border-[var(--cds-color-grey-200)] text-[var(--cds-color-grey-900)] bg-[var(--cds-color-white)] hover:border-[var(--cds-color-grey-400)]'
              }`}
            >
              <span aria-hidden className="block w-4 h-4">
                <span className="block h-[2px] w-full bg-current mb-1 rounded-full" />
                <span className="block h-[2px] w-3/4 bg-current mb-1 rounded-full" />
                <span className="block h-[2px] w-1/2 bg-current rounded-full" />
              </span>
              Filter
              {activeFilterCount > 0 ? (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--cds-color-blue-700)] text-white cds-body-tertiary">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
          </div>
          {filtersOpen ? (
            <div className="mt-3 max-w-3xl rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="cds-body-tertiary text-[var(--cds-color-grey-600)] mr-1">Type:</span>
                {([
                  { id: 'all' as const, label: 'All' },
                  { id: 'people' as const, label: 'People' },
                  { id: 'orgs' as const, label: 'Orgs' },
                  { id: 'following' as const, label: 'Following only' },
                ]).map((f) => {
                  const active = filter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilter(f.id)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] transition-colors ${
                        active
                          ? 'bg-[var(--cds-color-blue-700)] text-white'
                          : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)] hover:bg-[var(--cds-color-grey-100,var(--cds-color-grey-50))]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="cds-body-tertiary text-[var(--cds-color-grey-600)] mr-1">Topic:</span>
                <button
                  type="button"
                  onClick={() => setTopic(null)}
                  aria-pressed={topic === null}
                  className={`px-3 py-1.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] transition-colors ${
                    topic === null
                      ? 'bg-[var(--cds-color-blue-700)] text-white'
                      : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)] hover:bg-[var(--cds-color-grey-100,var(--cds-color-grey-50))]'
                  }`}
                >
                  All
                </button>
                {TOPICS.map((t) => {
                  const active = topic === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTopic(active ? null : t)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] transition-colors ${
                        active
                          ? 'bg-[var(--cds-color-blue-700)] text-white'
                          : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)] hover:bg-[var(--cds-color-grey-100,var(--cds-color-grey-50))]'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
              {(topic || filter !== 'all' || search) ? (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setFilter('all');
                      setTopic(null);
                      setSearch('');
                    }}
                    className="cds-body-tertiary text-[var(--cds-color-blue-700)] hover:underline"
                  >
                    Clear all filters
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        {/* Curated carousels — only shown when there are no active filters or
            search query, so the curation doesn't fight the user's intent.
            First rail is followed creators; second is trending discovery. */}
        {!hasActiveFiltersOrSearch ? (
          <>
            {creatorsYouFollow.length > 0 ? (
              <section className="mb-8">
                <div className="flex items-end justify-between gap-3 mb-3">
                  <div>
                    <h2 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Creators you follow</h2>
                    <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
                      Profiles you follow — same order as in your Following list.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {creatorsYouFollow.map((e) => (
                    <div key={e.name} className="shrink-0 w-[300px]">
                      <DirectoryCardFeatured
                        entry={e}
                        isFollowed={isFollowed(e.name)}
                        onOpen={() => onOpenCreator(e.name)}
                        onToggleFollow={() => handleFollowToggle(e.name)}
                        showSpotlightBadges={false}
                      />
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {trending.length > 0 ? (
              <section className="mb-8">
                <div className="flex items-end justify-between gap-3 mb-3">
                  <div>
                    <h2 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Trending this week</h2>
                    <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">Creators learners are following the most right now.</p>
                  </div>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {trending.map((e) => (
                    <div key={e.name} className="shrink-0 w-[300px]">
                      <DirectoryCardFeatured
                        entry={e}
                        isFollowed={isFollowed(e.name)}
                        onOpen={() => onOpenCreator(e.name)}
                        onToggleFollow={() => handleFollowToggle(e.name)}
                      />
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        ) : null}

        {/* Full-width creators grid — now positioned as the "all creators"
            fallback after the curated carousels, OR as the primary view when
            the user is filtering / searching. */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">
              {filter === 'following'
                ? `Creators you follow (${visible.length})`
                : hasActiveFiltersOrSearch
                ? `Results (${visible.length})`
                : `All creators (${visible.length})`}
            </h2>
          </div>
          {visible.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {visible.map((e) => {
                const Card = polishedCardsOn ? DirectoryCardPolished : DirectoryCard;
                return (
                  <Card
                    key={e.name}
                    entry={e}
                    isFollowed={isFollowed(e.name)}
                    onOpen={() => onOpenCreator(e.name)}
                    onToggleFollow={() => handleFollowToggle(e.name)}
                  />
                );
              })}
            </div>
          ) : (
            <div className="rounded-[var(--cds-border-radius-200)] border border-dashed border-[var(--cds-color-grey-200)] p-8 text-center bg-[var(--cds-color-white)]">
              <p className="cds-subtitle-md text-[var(--cds-color-grey-700)] mb-1">No matches</p>
              <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                Try clearing some filters or broadening the search.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
