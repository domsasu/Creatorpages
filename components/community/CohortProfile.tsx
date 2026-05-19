import React, { useMemo, useState } from 'react';
import { Icons } from '../Icons';
import {
  FEED_COHORT_META,
  JOINED_FEED_COHORT_IDS,
  type FeedCohortId,
} from '../../constants/feedCohorts';
import { buildCohortDetail } from '../../constants/cohortContent';
import { appendFollowNotificationCta } from '../../constants/pageCopy';
import { SAMPLE_LIVE_EVENTS, LiveEventBlock } from '../feed/LiveEventBlock';

export interface CohortProfileProps {
  cohortId: FeedCohortId;
  onBack: () => void;
  onRequireSignIn?: (prompt: string) => void;
  /** When set, clicking another cohort name routes there. */
  onOpenCohort?: (id: FeedCohortId) => void;
}

function formatMembers(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return `${n}`;
}

const KIND_ICON: Record<string, string> = {
  shared: 'share',
  completed: 'check_circle',
  milestone: 'workspace_premium',
  question: 'help',
};

/**
 * Cohort detail page — mirrors the structure of CreatorProfile but for a
 * cohort/community. Sections in priority order:
 *   1. Hero (name + member count + join CTA)
 *   2. Stats strip (members / posts this week / your rank)
 *   3. Leaderboard (top 8 by weekly XP)
 *   4. Activity feed (recent posts)
 *   5. New members (recent joiners + intro snippets)
 *   6. Live events tagged with this cohort
 */
export const CohortProfile: React.FC<CohortProfileProps> = ({
  cohortId,
  onBack,
  onRequireSignIn,
  onOpenCohort,
}) => {
  const meta = FEED_COHORT_META[cohortId];
  const detail = useMemo(() => buildCohortDetail(cohortId), [cohortId]);
  const isJoinedByDefault = JOINED_FEED_COHORT_IDS.includes(cohortId);
  const [joined, setJoined] = useState<boolean>(isJoinedByDefault);

  const otherJoinedCohorts = useMemo(
    () => JOINED_FEED_COHORT_IDS.filter((id) => id !== cohortId).slice(0, 3),
    [cohortId]
  );

  const handleJoinToggle = () => {
    if (!joined && onRequireSignIn) {
      // No-op: in prototype we just toggle. Sign-in gate retained for later.
    }
    setJoined((j) => !j);
  };

  // Live events that mention this cohort's label-stem in their blurb/title.
  const cohortEvents = SAMPLE_LIVE_EVENTS.filter(() => true).slice(0, 1);

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--cds-color-white)]">
      {/* Hero — white surface with a colored top accent stripe (same pattern
          as CreatorProfile post-Item-3). */}
      <section className="relative bg-[var(--cds-color-white)] border-b border-[var(--cds-color-grey-100)]">
        <div
          className="absolute top-0 left-0 right-0 h-1.5 bg-[var(--cds-color-blue-700)]"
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
          <p className="cds-body-tertiary uppercase tracking-wide text-[var(--cds-color-grey-600)] mb-2">Cohort</p>
          <h1 className="cds-title-lg text-[var(--cds-color-grey-975)] mb-1">{meta.label}</h1>
          <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-3">{meta.pillLabel}</p>
          <p className="cds-subtitle-lg text-[var(--cds-color-grey-900)] max-w-2xl mb-4 font-normal">
            {appendFollowNotificationCta(meta.shortDescription)}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleJoinToggle}
              aria-pressed={joined}
              className={`inline-flex items-center gap-1.5 cds-action-secondary rounded-[var(--cds-border-radius-100)] px-4 py-2 transition-colors ${
                joined
                  ? 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] border border-[var(--cds-color-grey-100)] hover:bg-[var(--cds-color-grey-100)]'
                  : 'bg-[var(--cds-color-blue-700)] text-white hover:bg-[var(--cds-color-blue-800)]'
              }`}
            >
              <span className="material-symbols-rounded" style={{ fontSize: '16px' }} aria-hidden>
                {joined ? 'check' : 'add'}
              </span>
              {joined ? 'Joined' : 'Join cohort'}
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-10 space-y-10">
        {/* Stats strip — same anchor-stat pattern as creator profile.
            Lead = your rank (or member count if not joined). Followups = others. */}
        <section>
          <div className="grid grid-cols-1 md:grid-cols-[auto,1fr] gap-4 items-stretch">
            <div className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-5 md:min-w-[220px]">
              <p className="cds-title-md text-[var(--cds-color-grey-975)] mb-1">
                {joined ? `#${detail.yourRank}` : formatMembers(meta.memberCount)}
              </p>
              <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">
                {joined ? 'Your rank this week' : 'Total members'}
              </p>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
                {joined ? `out of ${formatMembers(meta.memberCount)}` : 'across all programs'}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4">
                <p className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-1">{detail.postsThisWeek}</p>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-700)]">posts this week</p>
              </div>
              <div className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4">
                <p className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-1">{detail.leaderboard.length}</p>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-700)]">active members</p>
              </div>
              <div className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4">
                <p className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-1">{detail.newMembers.length}</p>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-700)]">new this week</p>
              </div>
            </div>
          </div>
        </section>

        {/* Leaderboard */}
        <section>
          <div className="flex items-end justify-between gap-3 mb-3">
            <div>
              <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">Weekly leaderboard</h2>
              <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                Top {detail.leaderboard.length} learners by XP earned this week.
              </p>
            </div>
          </div>
          <ol className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] divide-y divide-[var(--cds-color-grey-50)]">
            {detail.leaderboard.map((m, i) => (
              <li
                key={`${cohortId}-lb-${m.name}-${i}`}
                className={`flex items-center gap-3 px-4 py-3 ${
                  m.isYou ? 'bg-[var(--cds-color-blue-25)]' : ''
                }`}
              >
                <span
                  className={`shrink-0 w-7 text-center cds-subtitle-sm ${
                    i < 3 ? 'text-[var(--cds-color-yellow-700)]' : 'text-[var(--cds-color-grey-600)]'
                  }`}
                >
                  {i + 1}
                </span>
                <span
                  className="shrink-0 h-9 w-9 rounded-full flex items-center justify-center text-white cds-body-tertiary font-semibold"
                  style={{ backgroundColor: m.brand }}
                  aria-hidden
                >
                  {m.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] truncate">
                    {m.name}{m.isYou ? <span className="text-[var(--cds-color-blue-700)] ml-1">(you)</span> : null}
                  </p>
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] truncate">{m.role}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] tabular-nums">{m.weeklyXp.toLocaleString()} XP</p>
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{m.daysActive}d active</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Activity feed */}
        <section>
          <div className="flex items-end justify-between gap-3 mb-3">
            <div>
              <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">Recent activity</h2>
              <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                What members are doing right now.
              </p>
            </div>
          </div>
          <ul className="space-y-2">
            {detail.activity.map((post) => (
              <li
                key={post.id}
                className="flex items-start gap-3 rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4"
              >
                <span
                  className="shrink-0 h-9 w-9 rounded-full flex items-center justify-center text-white cds-body-tertiary font-semibold"
                  style={{ backgroundColor: post.authorBrand }}
                  aria-hidden
                >
                  {post.author.slice(0, 2).toUpperCase()}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="cds-body-secondary text-[var(--cds-color-grey-900)]">
                    <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{post.author}</span>{' '}
                    <span className="text-[var(--cds-color-grey-700)]">{post.text}</span>
                    {post.ref ? (
                      <>
                        {' '}
                        <span className="text-[var(--cds-color-grey-975)]">— {post.ref}</span>
                      </>
                    ) : null}
                  </p>
                  <div className="mt-1 flex items-center gap-3 cds-body-tertiary text-[var(--cds-color-grey-600)]">
                    <span className="inline-flex items-center gap-1">
                      <span className="material-symbols-rounded" style={{ fontSize: '14px' }} aria-hidden>
                        {KIND_ICON[post.kind] ?? 'circle'}
                      </span>
                      {post.postedAtLabel}
                    </span>
                    <span>· {post.reactions} reactions</span>
                    {post.replies > 0 ? <span>· {post.replies} replies</span> : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* New members */}
        <section>
          <div className="flex items-end justify-between gap-3 mb-3">
            <div>
              <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)]">New members</h2>
              <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                Welcomes go a long way — say hi.
              </p>
            </div>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {detail.newMembers.map((m, i) => (
              <li
                key={`${cohortId}-new-${m.name}-${i}`}
                className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 flex flex-col gap-2"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="shrink-0 h-10 w-10 rounded-full flex items-center justify-center text-white cds-body-secondary font-semibold"
                    style={{ backgroundColor: m.brand }}
                    aria-hidden
                  >
                    {m.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] truncate">{m.name}</p>
                    <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] truncate">{m.role}</p>
                  </div>
                  <span className="shrink-0 cds-body-tertiary text-[var(--cds-color-grey-600)]">{m.joinedAtLabel}</span>
                </div>
                {m.introSnippet ? (
                  <p className="cds-body-secondary italic text-[var(--cds-color-grey-700)] line-clamp-2">
                    "{m.introSnippet}"
                  </p>
                ) : null}
                <button
                  type="button"
                  className="self-start cds-body-tertiary text-[var(--cds-color-blue-700)] hover:underline"
                >
                  Say hi
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Live events tagged with the cohort (or first sample event as a placeholder) */}
        {cohortEvents.length > 0 ? (
          <section>
            <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-3">Live with this cohort</h2>
            <div className="space-y-3">
              {cohortEvents.map((event) => (
                <LiveEventBlock key={event.id} event={event} />
              ))}
            </div>
          </section>
        ) : null}

        {/* Cross-link to other cohorts */}
        {onOpenCohort && otherJoinedCohorts.length > 0 ? (
          <section>
            <h2 className="cds-subtitle-md text-[var(--cds-color-grey-975)] mb-3">Your other cohorts</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {otherJoinedCohorts.map((id) => {
                const m = FEED_COHORT_META[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onOpenCohort(id)}
                    className="text-left rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 hover:border-[var(--cds-color-grey-200)] hover:shadow-[var(--cds-elevation-level1)] transition-all"
                  >
                    <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-1">{m.label}</p>
                    <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] line-clamp-2">{m.shortDescription}</p>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
};
