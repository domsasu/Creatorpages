import type { FeedCohortId } from './feedCohorts';

/**
 * Mock content per cohort — member roster, leaderboard, activity feed,
 * new joiners. Used by the new CohortsDirectory + CohortProfile pages.
 *
 * Everything here is stable-mock data (hashes from the cohort id) so the
 * prototype feels populated without needing a real backend.
 */

export interface CohortMember {
  name: string;
  /** Short role/specialty for the member row. */
  role: string;
  /** Brand-color hex used for the avatar. */
  brand: string;
  /** XP earned this week — drives the leaderboard ordering. */
  weeklyXp: number;
  /** Days into the cohort (streak proxy). */
  daysActive: number;
  /** Whether this is "you" in the prototype. */
  isYou?: boolean;
}

export interface CohortActivityPost {
  id: string;
  author: string;
  authorBrand: string;
  postedAtLabel: string; // e.g. "2h ago", "Yesterday"
  /** What the user did — short, ambient. */
  kind: 'shared' | 'completed' | 'milestone' | 'question';
  text: string;
  /** Optional reference (course name, milestone count, etc.). */
  ref?: string;
  reactions: number;
  replies: number;
}

export interface CohortNewMember {
  name: string;
  role: string;
  brand: string;
  joinedAtLabel: string; // "Today", "Yesterday", "2d ago"
  /** Optional intro post the new member wrote on join. */
  introSnippet?: string;
}

export interface CohortDetail {
  /** Mock leaderboard top-N — keyed by cohort id. */
  leaderboard: CohortMember[];
  /** Recent activity feed in the cohort. */
  activity: CohortActivityPost[];
  /** Recently joined members. */
  newMembers: CohortNewMember[];
  /** Total posts in the cohort this week (mocked). */
  postsThisWeek: number;
  /** User's rank in this cohort, if they're a member. */
  yourRank: number;
}

/* ── Tiny stable-hash so mocked numbers don't shift on re-render. ───── */
function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/* ── Member name + role pool ────────────────────────────────────────── */
const MEMBER_POOL: Array<{ name: string; role: string; brand: string }> = [
  { name: 'Priya P.', role: 'Aspiring data analyst', brand: '#5B2D9E' },
  { name: 'Maya C.', role: 'Senior data scientist', brand: '#7E22CE' },
  { name: 'Jordan K.', role: 'Product manager', brand: '#1F6FEB' },
  { name: 'Felipe S.', role: 'Engineer · AI features', brand: '#15803D' },
  { name: 'Anya P.', role: 'Designer · creative coding', brand: '#DB2777' },
  { name: 'Daniel R.', role: 'Marketing analyst', brand: '#CA8A04' },
  { name: 'Maya L.', role: 'Career-switching learner', brand: '#0E7490' },
  { name: 'Lee W.', role: 'Frontend engineer', brand: '#BE185D' },
  { name: 'Marcus J.', role: 'PM, fintech', brand: '#0F4D92' },
  { name: 'Sofia D.', role: 'Healthcare analyst', brand: '#A82036' },
  { name: 'Tariq B.', role: 'Operations researcher', brand: '#0067C5' },
  { name: 'Naomi R.', role: 'Education program lead', brand: '#7C3AED' },
];

const ACTIVITY_TEMPLATES: Array<{ kind: CohortActivityPost['kind']; text: string; ref?: string }> = [
  { kind: 'completed', text: 'finished a course', ref: 'Foundations: Data, Data, Everywhere' },
  { kind: 'milestone', text: 'hit a 7-day learning streak' },
  { kind: 'shared', text: 'shared a clip', ref: "Andrew Ng — What's next for Generative AI" },
  { kind: 'question', text: 'asked a question about A/B testing in Python' },
  { kind: 'completed', text: 'completed week 2', ref: 'Google Data Analytics Professional Certificate' },
  { kind: 'milestone', text: 'earned the "Consistent learner" badge' },
  { kind: 'shared', text: 'shared a podcast clip', ref: "PM frameworks cheat sheet · 7 min" },
  { kind: 'question', text: 'asked about choosing between IBM and Google Data Analyst paths' },
];

const NEW_MEMBER_INTROS: string[] = [
  'Switching from healthcare ops to data — hello!',
  '6 months until I want to be hireable as an analyst. Here for the daily push.',
  'PM at a startup, here to level up on AI fundamentals.',
  'Returning to learning after a 3-year gap. Hi 👋',
  'Started the IBM cert last week. Hoping to meet others in the same spot.',
];

/* ── Build a cohort detail block deterministically from its id ───────── */
export function buildCohortDetail(id: FeedCohortId): CohortDetail {
  const h = hash(id);
  // Leaderboard — 8 members, sorted by weeklyXp desc.
  const leaderboard: CohortMember[] = MEMBER_POOL.slice(0, 8).map((m, i) => {
    const baseXp = 240 + ((h >>> (i * 3)) & 0xff);
    return {
      name: m.name,
      role: m.role,
      brand: m.brand,
      weeklyXp: baseXp + (8 - i) * 18,
      daysActive: ((h >>> (i * 5)) & 0x3f) + 12,
      isYou: m.name === 'Priya P.',
    };
  }).sort((a, b) => b.weeklyXp - a.weeklyXp);

  // Activity — 5 recent posts.
  const labels = ['2h ago', '4h ago', 'Yesterday', '2d ago', '3d ago'];
  const activity: CohortActivityPost[] = labels.map((label, i) => {
    const author = MEMBER_POOL[(h + i) % MEMBER_POOL.length];
    const tpl = ACTIVITY_TEMPLATES[(h + i * 3) % ACTIVITY_TEMPLATES.length];
    return {
      id: `${id}-act-${i}`,
      author: author.name,
      authorBrand: author.brand,
      postedAtLabel: label,
      kind: tpl.kind,
      text: tpl.text,
      ref: tpl.ref,
      reactions: 4 + ((h >>> (i * 7)) & 0x1f),
      replies: ((h >>> (i * 11)) & 0x0f),
    };
  });

  // New members — 3 recent joiners.
  const newMembers: CohortNewMember[] = ['Today', 'Yesterday', '2d ago'].map((label, i) => {
    const m = MEMBER_POOL[(h + i + 4) % MEMBER_POOL.length];
    return {
      name: m.name,
      role: m.role,
      brand: m.brand,
      joinedAtLabel: label,
      introSnippet: NEW_MEMBER_INTROS[(h + i * 2) % NEW_MEMBER_INTROS.length],
    };
  });

  return {
    leaderboard,
    activity,
    newMembers,
    postsThisWeek: 24 + ((h >>> 8) & 0x3f),
    yourRank: leaderboard.findIndex((m) => m.isYou) + 1,
  };
}
