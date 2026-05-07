import { useCallback, useEffect, useState } from 'react';

const LS_KEY = 'contentfeed-community-profile-v1';

/** Available groups in the catalog. Keyed by hashtag. */
export interface CommunityGroup {
  id: string;
  hashtag: string;
  members: number;
  /** Material symbol icon name. */
  icon: string;
  iconTint: string;
  blurb: string;
}

export const ALL_COMMUNITY_GROUPS: CommunityGroup[] = [
  { id: 'datascience', hashtag: 'DataScience', members: 2841, icon: 'monitoring', iconTint: 'text-[var(--cds-color-blue-700)]', blurb: 'Analysts, scientists, engineers learning together.' },
  { id: 'google', hashtag: 'Google', members: 1205, icon: 'workspace_premium', iconTint: 'text-[var(--cds-color-green-700)]', blurb: 'Google certs · Google Cloud · applied tutorials.' },
  { id: 'powerbi', hashtag: 'PowerBI', members: 968, icon: 'analytics', iconTint: 'text-[var(--cds-color-yellow-700)]', blurb: 'Microsoft Power BI dashboards and modeling.' },
  { id: 'aipowered', hashtag: 'AIpowered', members: 4318, icon: 'auto_awesome', iconTint: 'text-[var(--cds-color-purple-950)]', blurb: 'Practical AI for product, marketing, and engineering.' },
  { id: 'careerswitchers', hashtag: 'CareerSwitchers', members: 3127, icon: 'route', iconTint: 'text-[var(--cds-color-pink-700)]', blurb: 'Switching jobs, fields, or industries — together.' },
  { id: 'frontend', hashtag: 'Frontend', members: 814, icon: 'code', iconTint: 'text-[var(--cds-color-blue-800)]', blurb: 'React, design systems, and shipping UIs.' },
  { id: 'pmcommunity', hashtag: 'PMCommunity', members: 1742, icon: 'work', iconTint: 'text-[var(--cds-color-blue-700)]', blurb: 'Product managers — frameworks, interview prep, war stories.' },
  { id: 'sql', hashtag: 'SQL', members: 1093, icon: 'database', iconTint: 'text-[var(--cds-color-aqua-700,var(--cds-color-blue-700))]', blurb: 'From SELECT to window functions.' },
];

/** Pool of adjective+noun+number pieces for the pseudonym generator. */
const ADJECTIVES = ['Swift', 'Curious', 'Quiet', 'Eager', 'Clever', 'Brave', 'Bright', 'Calm', 'Bold', 'Lively', 'Mellow', 'Hardy', 'Witty', 'Gentle', 'Steady'];
const NOUNS = ['Cedar', 'Otter', 'Falcon', 'Maple', 'Penguin', 'Heron', 'Pine', 'Robin', 'Fox', 'Lynx', 'Sage', 'Crow', 'Hare', 'Wren', 'Birch', 'Sparrow', 'Willow', 'Beaver', 'Owl'];

export function generatePseudonym(): string {
  const a = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const n = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(Math.random() * 90) + 10;
  return `${a}${n}${num}`;
}

interface CommunityProfile {
  pseudonym: string;
  /** Whether the user has opted in to community visibility (leaderboards, profile, follows). Default: false. */
  optedIn: boolean;
  /** Group ids the user has joined. */
  joinedGroups: string[];
  /**
   * The group the user has starred as their leaderboard default.
   * Their rank in this group shows on their public profile. Defaults to first joined group.
   */
  leaderboardGroupId: string | null;
}

const DEFAULT_PROFILE: CommunityProfile = {
  pseudonym: 'SwiftCedar72', // initial sample; user can regenerate
  optedIn: false, // opt-out by default
  joinedGroups: ['datascience', 'google', 'powerbi'],
  leaderboardGroupId: 'datascience',
};

function read(): CommunityProfile {
  if (typeof localStorage === 'undefined') return DEFAULT_PROFILE;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw);
    const joinedGroups = Array.isArray(parsed.joinedGroups)
      ? parsed.joinedGroups.filter((x: unknown) => typeof x === 'string')
      : DEFAULT_PROFILE.joinedGroups;
    // leaderboardGroupId: must be a joined group; default to first joined group
    const storedLbId = typeof parsed.leaderboardGroupId === 'string' ? parsed.leaderboardGroupId : null;
    const leaderboardGroupId =
      storedLbId && joinedGroups.includes(storedLbId)
        ? storedLbId
        : joinedGroups[0] ?? null;
    return {
      pseudonym: typeof parsed.pseudonym === 'string' && parsed.pseudonym ? parsed.pseudonym : DEFAULT_PROFILE.pseudonym,
      optedIn: Boolean(parsed.optedIn),
      joinedGroups,
      leaderboardGroupId,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function write(p: CommunityProfile) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(p));
  } catch {
    /* quota */
  }
}

/**
 * Persists the user's community profile: auto-generated pseudonym, opt-in status, joined groups.
 * Default is opt-out (private until they choose to participate).
 */
export function useCommunityProfile() {
  const [profile, setProfile] = useState<CommunityProfile>(() => read());

  useEffect(() => {
    write(profile);
  }, [profile]);

  const setOptedIn = useCallback((optedIn: boolean) => {
    setProfile((p) => ({ ...p, optedIn }));
  }, []);

  const regeneratePseudonym = useCallback(() => {
    setProfile((p) => ({ ...p, pseudonym: generatePseudonym() }));
  }, []);

  const setPseudonym = useCallback((pseudonym: string) => {
    setProfile((p) => ({ ...p, pseudonym }));
  }, []);

  const toggleGroup = useCallback((groupId: string) => {
    setProfile((p) => {
      const isJoined = p.joinedGroups.includes(groupId);
      const nextGroups = isJoined
        ? p.joinedGroups.filter((id) => id !== groupId)
        : [...p.joinedGroups, groupId];
      // If the leaderboard group was just removed, fall back to first remaining group
      const nextLbId =
        isJoined && p.leaderboardGroupId === groupId
          ? nextGroups[0] ?? null
          : p.leaderboardGroupId;
      return { ...p, joinedGroups: nextGroups, leaderboardGroupId: nextLbId };
    });
  }, []);

  const setLeaderboardGroup = useCallback((groupId: string) => {
    setProfile((p) => ({
      ...p,
      leaderboardGroupId: p.joinedGroups.includes(groupId) ? groupId : p.leaderboardGroupId,
    }));
  }, []);

  const isInGroup = useCallback(
    (groupId: string) => profile.joinedGroups.includes(groupId),
    [profile.joinedGroups]
  );

  return {
    profile,
    setOptedIn,
    regeneratePseudonym,
    setPseudonym,
    toggleGroup,
    setLeaderboardGroup,
    isInGroup,
  };
}
