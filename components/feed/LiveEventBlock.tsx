import React from 'react';

export interface LiveEvent {
  id: string;
  kind: 'fireside' | 'live-course' | 'speaker';
  title: string;
  host: string;
  startsAt: string; // ISO date
  durationMin: number;
  blurb: string;
  rsvpCount: number;
  /** Membership-tier gate. When set, the event is exclusive to that tier
   * (TBD on Diamond / Gold / etc. leaderboard tiering). Currently the only
   * supported value is `'diamond'`; render a disclosure pill and pulse the
   * Save-my-seat CTA differently. */
  exclusive?: 'diamond';
}

export const SAMPLE_LIVE_EVENTS: LiveEvent[] = [
  {
    id: 'live-2026-andrew-genai',
    kind: 'fireside',
    title: 'Fireside: Andrew Ng on what changed in AI this year',
    host: 'Andrew Ng',
    startsAt: '2026-05-22T17:00:00Z',
    durationMin: 60,
    blurb: 'Live Q&A — bring questions, vote on others. Recording available after if you can\'t make it.',
    rsvpCount: 4218,
  },
  {
    id: 'live-2026-ibm-data',
    kind: 'live-course',
    title: 'IBM Data Analyst — first cohort kickoff',
    host: 'IBM',
    startsAt: '2026-06-02T15:00:00Z',
    durationMin: 90,
    blurb: 'Hands-on workshop opening the new cohort. First exercise live, debrief with instructors.',
    rsvpCount: 1180,
  },
  {
    id: 'live-2026-google-careerswitch',
    kind: 'speaker',
    title: 'Career-switch panel: 3 analysts, 3 paths',
    host: 'Google',
    startsAt: '2026-05-15T18:00:00Z',
    durationMin: 45,
    blurb: 'Three Google Data Analytics grads share what worked, what didn\'t, and what they\'d do differently.',
    rsvpCount: 2104,
  },
  {
    id: 'live-2026-stanford-deepdive',
    kind: 'speaker',
    title: 'Stanford deep-dive: ML research patterns that scaled',
    host: 'Stanford',
    startsAt: '2026-05-29T16:00:00Z',
    durationMin: 75,
    blurb: 'Exclusive cohort session for top-tier members. Pre-submitted questions, intimate format.',
    rsvpCount: 312,
    exclusive: 'diamond',
  },
];

function formatEventDate(iso: string): { dateLabel: string; timeLabel: string; daysAway: number } {
  const d = new Date(iso);
  const now = new Date();
  const daysAway = Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const dateLabel = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const timeLabel = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return { dateLabel, timeLabel, daysAway };
}

const KIND_LABEL: Record<LiveEvent['kind'], string> = {
  fireside: 'Fireside chat',
  'live-course': 'Live course',
  speaker: 'Speaker session',
};

const KIND_TINT: Record<LiveEvent['kind'], string> = {
  fireside: 'bg-[var(--cds-color-purple-950)]',
  'live-course': 'bg-[var(--cds-color-blue-700)]',
  speaker: 'bg-[var(--cds-color-pink-700)]',
};

interface LiveEventBlockProps {
  event: LiveEvent;
  onRSVP?: () => void;
  /** When set, clicking the host name routes to their creator profile. */
  onCreatorClick?: (name: string) => void;
}

/**
 * Promotes an upcoming live event (fireside / live course / speaker session).
 * Used on home and creator profile.
 */
export const LiveEventBlock: React.FC<LiveEventBlockProps> = ({ event, onRSVP, onCreatorClick }) => {
  const { dateLabel, timeLabel, daysAway } = formatEventDate(event.startsAt);
  const whenLabel = daysAway > 0 ? `${daysAway}d away` : daysAway === 0 ? 'Today' : 'Past';
  const isDiamond = event.exclusive === 'diamond';
  return (
    /* Slim live-event block.
       Issue #5 of the second critique: switched from full brand-saturated
       background (bg-purple-950 / bg-blue-700 / bg-pink-700) to a light
       tinted treatment (bg-blue-25 with grey-975 text). The block stays
       attention-grabbing because of the LIVE pill and the colored CTA, but
       no longer outshouts the surrounding hero on the creator profile.
       Diamond-exclusive variant adds an aqua "Diamond exclusive" pill in
       the date-line + an aqua-tinted bg overlay. */
    <article
      className={`relative overflow-hidden rounded-[var(--cds-border-radius-200)] border ${
        isDiamond
          ? 'bg-[var(--cds-color-aqua-25,var(--cds-color-blue-25))] border-[var(--cds-color-aqua-300,var(--cds-color-blue-100))]'
          : 'bg-[var(--cds-color-blue-25)] border-[var(--cds-color-blue-100,var(--cds-color-grey-100))]'
      }`}
    >
      <div className="relative px-4 py-3 flex items-center gap-3 flex-wrap md:flex-nowrap">
        {/* Date/time block */}
        <div className="shrink-0 inline-flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-red-700)] text-white tracking-wide">
            LIVE
          </span>
          {isDiamond ? (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-aqua-700,var(--cds-color-blue-800))] text-white tracking-wide"
              title="This event is exclusive to Diamond-tier members."
            >
              <span className="material-symbols-rounded" style={{ fontSize: '12px', fontVariationSettings: "'FILL' 1" }} aria-hidden>
                diamond
              </span>
              Diamond exclusive
            </span>
          ) : null}
          <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{dateLabel}</span>
          <span className="cds-body-tertiary text-[var(--cds-color-grey-700)]">{timeLabel}</span>
          <span className="cds-body-tertiary text-[var(--cds-color-grey-600)]">· {whenLabel}</span>
        </div>

        {/* Title + host */}
        <div className="min-w-0 flex-1">
          <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] truncate">
            {event.title}
            <span className="text-[var(--cds-color-grey-700)] font-normal">
              {' · with '}
              {onCreatorClick ? (
                <button
                  type="button"
                  onClick={() => onCreatorClick(event.host)}
                  className="hover:underline text-[var(--cds-color-blue-700)]"
                >
                  {event.host}
                </button>
              ) : (
                event.host
              )}
            </span>
          </p>
        </div>

        {/* RSVP — primary blue button (or aqua for diamond) so the CTA reads
            as the action even after the bg toned down. */}
        <button
          type="button"
          onClick={onRSVP}
          className={`shrink-0 cds-action-secondary text-white rounded-[var(--cds-border-radius-100)] px-3 py-1.5 transition-colors ${
            isDiamond
              ? 'bg-[var(--cds-color-aqua-700,var(--cds-color-blue-800))] hover:bg-[var(--cds-color-aqua-800,var(--cds-color-blue-900))]'
              : 'bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)]'
          }`}
          title={isDiamond ? 'Diamond-tier members can save their seat for this event.' : undefined}
        >
          {isDiamond ? 'Save my seat — Diamond' : 'Save my seat'}
        </button>
      </div>
    </article>
  );
};

/**
 * Sticky top strip: horizontally scrolling live-event copy with a fixed
 * “Save my seat” CTA on the right (creator profile).
 */
export const LiveEventTopBanner: React.FC<{
  events: LiveEvent[];
  partnerName: string;
  onSaveSeat: () => void;
}> = ({ events, partnerName, onSaveSeat }) => {
  if (events.length === 0) return null;
  const primary = events[0];
  const isDiamond = primary.exclusive === 'diamond';

  const TickerCopy: React.FC<{ idSuffix: string; ariaHidden?: boolean }> = ({ idSuffix, ariaHidden }) => (
    <div className="flex items-center gap-6 pr-10 md:pr-14" aria-hidden={ariaHidden}>
      <span className="shrink-0 cds-body-tertiary uppercase tracking-wide text-[var(--cds-color-grey-600)]">
        Live with {partnerName}
      </span>
      <div className="flex items-center gap-8">
        {events.map((event) => {
          const { dateLabel, timeLabel, daysAway } = formatEventDate(event.startsAt);
          const whenLabel = daysAway > 0 ? `${daysAway}d away` : daysAway === 0 ? 'Today' : 'Past';
          const evDiamond = event.exclusive === 'diamond';
          return (
            <span
              key={`${event.id}-${idSuffix}`}
              className="inline-flex items-center gap-2 whitespace-nowrap text-[var(--cds-color-grey-975)]"
            >
              <span className="inline-flex items-center px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-red-700)] text-white tracking-wide">
                LIVE
              </span>
              {evDiamond ? (
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-aqua-700,var(--cds-color-blue-800))] text-white tracking-wide"
                  title="This event is exclusive to Diamond-tier members."
                >
                  <span className="material-symbols-rounded" style={{ fontSize: '12px', fontVariationSettings: "'FILL' 1" }} aria-hidden>
                    diamond
                  </span>
                  Diamond
                </span>
              ) : null}
              <span className="cds-subtitle-sm">{dateLabel}</span>
              <span className="cds-body-tertiary text-[var(--cds-color-grey-700)]">{timeLabel}</span>
              <span className="cds-body-tertiary text-[var(--cds-color-grey-600)]">· {whenLabel}</span>
              <span className="cds-subtitle-sm font-medium">{event.title}</span>
              <span className="cds-body-tertiary text-[var(--cds-color-grey-700)]">· with {event.host}</span>
            </span>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className="sticky top-0 z-20 flex w-full items-stretch border-b border-[var(--cds-color-blue-100,var(--cds-color-grey-100))] bg-[var(--cds-color-blue-25)]"
      role="region"
      aria-label={`Live events with ${partnerName}`}
    >
      <div className="group relative min-h-[48px] min-w-0 flex-1 overflow-hidden py-2 pl-4 md:pl-8">
        <div className="flex w-max animate-live-banner-marquee motion-reduce:animate-none group-hover:[animation-play-state:paused]">
          <TickerCopy idSuffix="a" />
          <TickerCopy idSuffix="b" ariaHidden />
        </div>
      </div>
      <div className="flex shrink-0 items-center border-l border-[var(--cds-color-blue-200,var(--cds-color-grey-200))] bg-[var(--cds-color-blue-25)] px-3 py-2 md:px-4">
        <button
          type="button"
          onClick={onSaveSeat}
          className={`cds-action-secondary whitespace-nowrap rounded-[var(--cds-border-radius-100)] px-3 py-1.5 text-white transition-colors ${
            isDiamond
              ? 'bg-[var(--cds-color-aqua-700,var(--cds-color-blue-800))] hover:bg-[var(--cds-color-aqua-800,var(--cds-color-blue-900))]'
              : 'bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)]'
          }`}
          title={isDiamond ? 'Diamond-tier members can save their seat for this event.' : undefined}
        >
          {isDiamond ? 'Save my seat — Diamond' : 'Save my seat'}
        </button>
      </div>
    </div>
  );
};
