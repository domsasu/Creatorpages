import React, { useMemo } from 'react';
import {
  FEED_COHORT_META,
  JOINED_FEED_COHORT_IDS,
  JOINABLE_FEED_COHORT_IDS,
  type FeedCohortId,
} from '../../constants/feedCohorts';

export interface CohortsDirectoryProps {
  onOpenCohort: (id: FeedCohortId) => void;
}

function formatMembers(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return `${n}`;
}

/** Cohort card — used in both Joined + Discover rows. */
const CohortCard: React.FC<{
  id: FeedCohortId;
  variant: 'joined' | 'discover';
  onOpen: () => void;
}> = ({ id, variant, onOpen }) => {
  const meta = FEED_COHORT_META[id];
  return (
    <button
      type="button"
      onClick={onOpen}
      className="text-left rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] p-4 flex flex-col gap-2 hover:border-[var(--cds-color-grey-200)] hover:shadow-[var(--cds-elevation-level1)] transition-all"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)]">
          {meta.pillLabel}
        </span>
        {meta.activityPill ? (
          <span className="inline-flex items-center gap-1 cds-body-tertiary text-[var(--cds-color-green-700)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--cds-color-green-700)]" />
            {meta.activityPill}
          </span>
        ) : null}
      </div>
      <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">{meta.label}</p>
      <p className="cds-body-secondary text-[var(--cds-color-grey-700)] line-clamp-2 flex-1">
        {meta.shortDescription}
      </p>
      <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mt-1">
        <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{formatMembers(meta.memberCount)}</span> members
        {variant === 'joined' ? ' · You\'re in' : null}
      </p>
    </button>
  );
};

/**
 * Cohort directory — mirrors the Creators directory shape but for the
 * community/learning cohorts. Two main groups: cohorts you've joined,
 * and cohorts to discover. Featured (active) cohorts get an activity
 * pill in the corner.
 */
export const CohortsDirectory: React.FC<CohortsDirectoryProps> = ({ onOpenCohort }) => {
  const joined = useMemo(() => JOINED_FEED_COHORT_IDS, []);
  const discover = useMemo(() => JOINABLE_FEED_COHORT_IDS, []);
  const featured = useMemo(
    () => discover.filter((id) => FEED_COHORT_META[id].activityPill),
    [discover]
  );

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--cds-color-grey-25)]">
      <div className="max-w-[1200px] mx-auto px-4 md:px-8 pt-6 pb-12">
        <header className="mb-6">
          <h1 className="cds-title-md text-[var(--cds-color-grey-975)] mb-2">Cohorts</h1>
          <p className="cds-body-secondary text-[var(--cds-color-grey-700)] max-w-2xl">
            Communities of learners pursuing the same skills, certificates, or career switch.
            Join one to see their activity in your feed and place on the weekly leaderboard.
          </p>
        </header>

        {/* Featured (active) cohorts carousel */}
        {featured.length > 0 ? (
          <section className="mb-8">
            <div className="flex items-end justify-between gap-3 mb-3">
              <div>
                <h2 className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Active right now</h2>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">Cohorts with recent posts and discussion.</p>
              </div>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {featured.map((id) => (
                <div key={id} className="shrink-0 w-[300px]">
                  <CohortCard id={id} variant="discover" onOpen={() => onOpenCohort(id)} />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Joined cohorts */}
        {joined.length > 0 ? (
          <section className="mb-8">
            <h2 className="cds-subtitle-md text-[var(--cds-color-grey-975)] mb-3">Your cohorts ({joined.length})</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {joined.map((id) => (
                <CohortCard key={id} id={id} variant="joined" onOpen={() => onOpenCohort(id)} />
              ))}
            </div>
          </section>
        ) : null}

        {/* Discover cohorts */}
        <section>
          <h2 className="cds-subtitle-md text-[var(--cds-color-grey-975)] mb-3">Discover ({discover.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {discover.map((id) => (
              <CohortCard key={id} id={id} variant="discover" onOpen={() => onOpenCohort(id)} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
