import React from 'react';
import { useFollowedCreators } from '../feed/followedCreators';
import { useCommunityProfile, ALL_COMMUNITY_GROUPS } from './communityProfile';

/** Lightweight activity entry (placeholder copy). Mirrors a "what's happening with people you follow" stream. */
interface ActivityEntry {
  id: string;
  actor: string;
  /** Logo / avatar text used in the round chip. */
  initials: string;
  tint: string; // background tint var
  fg: string; // text/icon var
  verb: string;
  target: string;
  /** Material symbol icon for the verb. */
  icon: string;
  ts: string;
}

/** Pseudonymous learner activity — these are stand-ins shown when the user has community on. */
const LEARNER_ACTIVITY: ActivityEntry[] = [
  {
    id: 'la-1',
    actor: 'BraveOtter18',
    initials: 'BO',
    tint: 'bg-[var(--cds-color-blue-50)]',
    fg: 'text-[var(--cds-color-blue-800)]',
    verb: 'asked',
    target: '"What\'s the fastest way to get hands-on with Power BI without a license?"',
    icon: 'help',
    ts: '12m',
  },
  {
    id: 'la-2',
    actor: 'CleverWillow42',
    initials: 'CW',
    tint: 'bg-[var(--cds-color-purple-50)]',
    fg: 'text-[var(--cds-color-purple-950)]',
    verb: 'celebrated',
    target: 'a milestone in #DataScience — finished 5 hands-on projects this month.',
    icon: 'celebration',
    ts: '1h',
  },
  {
    id: 'la-3',
    actor: 'QuietHeron33',
    initials: 'QH',
    tint: 'bg-[var(--cds-color-green-50)]',
    fg: 'text-[var(--cds-color-green-700)]',
    verb: 'joined',
    target: '#PowerBI',
    icon: 'group_add',
    ts: '3h',
  },
];

/** Creator-side activity — for the "Following" stream. */
const CREATOR_ACTIVITY_TEMPLATES: Array<{
  verb: string;
  target: string;
  icon: string;
  ts: string;
}> = [
  { verb: 'posted a new clip', target: '"3 SQL window function patterns I use weekly"', icon: 'play_circle', ts: '2h' },
  { verb: 'replied in', target: '#AIpowered — answered a community question', icon: 'forum', ts: '5h' },
  { verb: 'announced a live event', target: 'Fireside: Career switching at 30+ — May 8', icon: 'event', ts: '1d' },
  { verb: 'released a new course', target: 'Foundations of Generative AI (3.5 hrs)', icon: 'workspace_premium', ts: '2d' },
];

const CREATOR_INITIALS: Record<string, { initials: string; tint: string; fg: string }> = {
  'Andrew Ng': { initials: 'AN', tint: 'bg-[var(--cds-color-blue-50)]', fg: 'text-[var(--cds-color-blue-800)]' },
  'Google': { initials: 'G', tint: 'bg-[var(--cds-color-green-50)]', fg: 'text-[var(--cds-color-green-700)]' },
  'IBM': { initials: 'IBM', tint: 'bg-[var(--cds-color-grey-100)]', fg: 'text-[var(--cds-color-grey-975)]' },
  'University of London': { initials: 'UoL', tint: 'bg-[var(--cds-color-purple-50)]', fg: 'text-[var(--cds-color-purple-950)]' },
  'Microsoft': { initials: 'MS', tint: 'bg-[var(--cds-color-blue-50)]', fg: 'text-[var(--cds-color-blue-800)]' },
  'UC Davis': { initials: 'UCD', tint: 'bg-[var(--cds-color-yellow-100,var(--cds-color-yellow-700))]', fg: 'text-[var(--cds-color-yellow-700)]' },
};

const fallbackBadge = { initials: '★', tint: 'bg-[var(--cds-color-grey-100)]', fg: 'text-[var(--cds-color-grey-975)]' };

export interface CommunityActivityProps {
  /** Open a creator profile when clicking through. */
  onOpenCreator?: (name: string) => void;
  /** Sign-in gate for logged-out users trying to follow / interact. */
  onRequireSignIn?: (prompt: string) => void;
  isLoggedIn?: boolean;
}

export const CommunityActivity: React.FC<CommunityActivityProps> = ({
  onOpenCreator,
  onRequireSignIn,
  isLoggedIn = true,
}) => {
  const { followed } = useFollowedCreators();
  const { profile } = useCommunityProfile();

  // Build creator activity from the user's actual follow list, cycling through templates.
  const creatorActivity = followed.map((name, idx) => {
    const tpl = CREATOR_ACTIVITY_TEMPLATES[idx % CREATOR_ACTIVITY_TEMPLATES.length];
    const badge = CREATOR_INITIALS[name] ?? fallbackBadge;
    return { name, badge, ...tpl, id: `ca-${idx}-${name}` };
  });

  const joinedGroups = ALL_COMMUNITY_GROUPS.filter((g) => profile.joinedGroups.includes(g.id));

  if (!profile.optedIn) {
    return (
      <div className="rounded-[var(--cds-border-radius-200)] border border-dashed border-[var(--cds-color-grey-200)] p-8 text-center">
        <span className="material-symbols-rounded text-[var(--cds-color-grey-600)] block mb-2" style={{ fontSize: '32px' }} aria-hidden>
          shield_person
        </span>
        <p className="cds-subtitle-md text-[var(--cds-color-grey-975)] mb-1">Activity is private right now</p>
        <p className="cds-body-secondary text-[var(--cds-color-grey-700)] max-w-md mx-auto">
          Turn on community participation in your profile to see what people you follow and learners in your groups are up to.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* People you follow */}
      <section>
        <div className="flex items-end justify-between gap-3 mb-3">
          <div>
            <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">From people you follow</p>
            <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
              {followed.length === 0 ? 'Follow a few creators to start filling this up.' : `${followed.length} followed`}
            </p>
          </div>
        </div>
        {creatorActivity.length === 0 ? (
          <div className="rounded-[var(--cds-border-radius-200)] border border-dashed border-[var(--cds-color-grey-200)] p-6 cds-body-secondary text-[var(--cds-color-grey-700)]">
            Once you follow a creator, their new clips, courses, and live events show up here.
          </div>
        ) : (
          <ul className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] divide-y divide-[var(--cds-color-grey-100)]">
            {creatorActivity.map((a) => (
              <li key={a.id} className="flex items-start gap-3 p-4">
                <button
                  type="button"
                  onClick={() => onOpenCreator?.(a.name)}
                  className={`shrink-0 flex h-10 w-10 items-center justify-center rounded-[var(--cds-border-radius-100)] ${a.badge.tint} ${a.badge.fg} cds-subtitle-sm`}
                  aria-label={`Open ${a.name}'s profile`}
                >
                  {a.badge.initials}
                </button>
                <div className="flex-1 min-w-0">
                  <p className="cds-body-primary text-[var(--cds-color-grey-975)]">
                    <button
                      type="button"
                      onClick={() => onOpenCreator?.(a.name)}
                      className="cds-subtitle-sm text-[var(--cds-color-grey-975)] hover:text-[var(--cds-color-blue-700)] hover:underline"
                    >
                      {a.name}
                    </button>{' '}
                    <span className="text-[var(--cds-color-grey-700)]">{a.verb}</span>{' '}
                    <span className="text-[var(--cds-color-grey-975)]">{a.target}</span>
                  </p>
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mt-0.5 inline-flex items-center gap-1">
                    <span className="material-symbols-rounded" style={{ fontSize: '14px' }} aria-hidden>
                      {a.icon}
                    </span>
                    {a.ts} ago
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Group activity */}
      <section>
        <div className="flex items-end justify-between gap-3 mb-3">
          <div>
            <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">In your groups</p>
            <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
              {joinedGroups.length === 0
                ? 'Join groups in your profile to follow topical activity.'
                : `${joinedGroups.length} group${joinedGroups.length === 1 ? '' : 's'}`}
            </p>
          </div>
        </div>
        {joinedGroups.length === 0 ? (
          <div className="rounded-[var(--cds-border-radius-200)] border border-dashed border-[var(--cds-color-grey-200)] p-6 cds-body-secondary text-[var(--cds-color-grey-700)]">
            Activity from #DataScience, #AIpowered, and other groups you join shows up here.
          </div>
        ) : (
          <ul className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] divide-y divide-[var(--cds-color-grey-100)]">
            {LEARNER_ACTIVITY.map((a) => (
              <li key={a.id} className="flex items-start gap-3 p-4">
                <span
                  className={`shrink-0 flex h-10 w-10 items-center justify-center rounded-full ${a.tint} ${a.fg} cds-subtitle-sm`}
                  aria-hidden
                >
                  {a.initials}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="cds-body-primary text-[var(--cds-color-grey-975)]">
                    <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{a.actor}</span>{' '}
                    <span className="text-[var(--cds-color-grey-700)]">{a.verb}</span>{' '}
                    <span className="text-[var(--cds-color-grey-975)]">{a.target}</span>
                  </p>
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mt-0.5 inline-flex items-center gap-1">
                    <span className="material-symbols-rounded" style={{ fontSize: '14px' }} aria-hidden>
                      {a.icon}
                    </span>
                    {a.ts} ago
                  </p>
                </div>
                {!isLoggedIn ? (
                  <button
                    type="button"
                    onClick={() => onRequireSignIn?.('Sign in to react to community activity.')}
                    className="cds-action-secondary text-[var(--cds-color-blue-700)] hover:underline shrink-0"
                  >
                    React
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
