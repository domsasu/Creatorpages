import React, { useEffect, useMemo, useState } from 'react';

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

/** Challenge card mirrored in the creator profile grid + top highlight strip. */
export interface ProfilePromoChallenge {
  id: string;
  name: string;
  desc: string;
  joiners: string;
  kind: 'Hosted' | 'Member';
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
       attention-grabbing because of the Upcoming pill and the colored CTA, but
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
          <span className="inline-flex items-center px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-green-700,#15803d)] text-white tracking-wide">
            Upcoming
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

type StripEntry =
  | { key: string; slide: 'event'; event: LiveEvent }
  | { key: string; slide: 'challenge'; challenge: ProfilePromoChallenge };

const STRIP_ROTATE_MS = 8000;

/**
 * Sticky top “news” strip on creator profile: fades between upcoming live events
 * and challenge previews. CTA is Save my seat (events) or Join challenge (challenges).
 */
export const LiveEventTopBanner: React.FC<{
  events: LiveEvent[];
  challenges?: ProfilePromoChallenge[];
  partnerName: string;
  onSaveSeat: (event: LiveEvent) => void;
  onJoinChallenge: (challenge: ProfilePromoChallenge) => void;
}> = ({ events, challenges = [], partnerName, onSaveSeat, onJoinChallenge }) => {
  const items: StripEntry[] = useMemo(() => {
    const ev: StripEntry[] = events.map((event) => ({
      key: `event:${event.id}`,
      slide: 'event' as const,
      event,
    }));
    const ch: StripEntry[] = challenges.map((challenge) => ({
      key: `challenge:${challenge.id}`,
      slide: 'challenge' as const,
      challenge,
    }));
    return [...ev, ...ch];
  }, [events, challenges]);

  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const itemsKey = useMemo(() => items.map((x) => x.key).join('\0'), [items]);

  useEffect(() => {
    setActive((i) => (items.length === 0 ? 0 : Math.min(i, items.length - 1)));
  }, [items.length, itemsKey]);

  useEffect(() => {
    if (items.length <= 1 || paused) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;
    const id = window.setInterval(() => {
      setActive((a) => (a + 1) % items.length);
    }, STRIP_ROTATE_MS);
    return () => window.clearInterval(id);
  }, [items.length, paused, itemsKey]);

  const safeActive = items.length === 0 ? 0 : Math.min(Math.max(0, active), items.length - 1);
  const current: StripEntry | null = items.length === 0 ? null : items[safeActive] ?? null;

  const liveLabel =
    current?.slide === 'event'
      ? (() => {
          const e = current.event;
          const fd = formatEventDate(e.startsAt);
          return `${e.title}. ${fd.dateLabel} ${fd.timeLabel}.`;
        })()
      : current?.slide === 'challenge'
        ? `${current.challenge.name}. Challenge.`
        : '';

  if (items.length === 0 || !current) return null;

  const activeEvent = current.slide === 'event' ? current.event : null;
  const isDiamond = activeEvent?.exclusive === 'diamond';

  return (
    <div
      className="sticky top-0 z-20 flex w-full items-stretch border-b border-[var(--cds-color-blue-100,var(--cds-color-grey-100))] bg-[var(--cds-color-blue-25)]"
      role="region"
      aria-label={`Events and challenges from ${partnerName}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {liveLabel}
      </span>
      <div className="flex min-h-[52px] min-w-0 flex-1 flex-col gap-2 px-4 py-2 md:px-8 md:py-3">
        <div className="relative min-h-[4.75rem] w-full">
          {items.map((entry, i) => {
            const on = i === safeActive;
            return (
              <div
                key={entry.key}
                className={`absolute left-0 right-0 top-0 transition-opacity duration-500 ease-in-out motion-reduce:transition-none ${
                  on ? 'z-10 opacity-100' : 'z-0 opacity-0 pointer-events-none'
                }`}
                aria-hidden={!on}
              >
                {entry.slide === 'event' ? (
                  <StripEventPreview event={entry.event} />
                ) : (
                  <StripChallengePreview challenge={entry.challenge} partnerName={partnerName} />
                )}
              </div>
            );
          })}
        </div>
        {items.length > 1 ? (
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Highlight pages">
            {items.map((entry, i) => (
              <button
                key={entry.key}
                type="button"
                role="tab"
                aria-selected={i === safeActive}
                aria-label={entry.slide === 'event' ? `Live event: ${entry.event.title}` : `Challenge: ${entry.challenge.name}`}
                className={`h-1.5 rounded-full transition-all motion-reduce:transition-none ${
                  i === safeActive
                    ? 'w-6 bg-[var(--cds-color-blue-700)]'
                    : 'w-1.5 bg-[var(--cds-color-grey-300)] hover:bg-[var(--cds-color-grey-400)]'
                }`}
                onClick={() => setActive(i)}
              />
            ))}
          </div>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center border-l border-[var(--cds-color-blue-200,var(--cds-color-grey-200))] bg-[var(--cds-color-blue-25)] px-3 py-2 md:px-4">
        {current.slide === 'event' ? (
          <button
            type="button"
            onClick={() => onSaveSeat(current.event)}
            className={`cds-action-secondary whitespace-nowrap rounded-[var(--cds-border-radius-100)] px-3 py-1.5 text-white transition-colors ${
              isDiamond
                ? 'bg-[var(--cds-color-aqua-700,var(--cds-color-blue-800))] hover:bg-[var(--cds-color-aqua-800,var(--cds-color-blue-900))]'
                : 'bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)]'
            }`}
            title={isDiamond ? 'Diamond-tier members can save their seat for this event.' : undefined}
          >
            {isDiamond ? 'Save my seat — Diamond' : 'Save my seat'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onJoinChallenge(current.challenge)}
            className="cds-action-secondary whitespace-nowrap rounded-[var(--cds-border-radius-100)] border border-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] px-3 py-1.5 text-[var(--cds-color-blue-700)] transition-colors hover:bg-[var(--cds-color-blue-25)]"
          >
            Join challenge
          </button>
        )}
      </div>
    </div>
  );
};

function StripEventPreview({ event }: { event: LiveEvent }) {
  const { dateLabel, timeLabel, daysAway } = formatEventDate(event.startsAt);
  const whenLabel = daysAway > 0 ? `${daysAway}d away` : daysAway === 0 ? 'Today' : 'Past';
  const evDiamond = event.exclusive === 'diamond';
  return (
    <div className="flex min-w-0 flex-col gap-1.5 pr-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="inline-flex items-center px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-green-700,#15803d)] text-white tracking-wide">
          Upcoming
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
        <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{dateLabel}</span>
        <span className="cds-body-tertiary text-[var(--cds-color-grey-700)]">{timeLabel}</span>
        <span className="cds-body-tertiary text-[var(--cds-color-grey-600)]">· {whenLabel}</span>
        <span className="cds-body-tertiary text-[var(--cds-color-grey-600)]">· {KIND_LABEL[event.kind]}</span>
      </div>
      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] line-clamp-2">{event.title}</p>
      <p className="cds-body-tertiary text-[var(--cds-color-grey-700)] line-clamp-2">{event.blurb}</p>
      <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">with {event.host}</p>
    </div>
  );
}

function StripChallengePreview({
  challenge,
  partnerName,
}: {
  challenge: ProfilePromoChallenge;
  partnerName: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 pr-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="inline-flex items-center px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-purple-700,#6d28d9)] text-white tracking-wide">
          Challenge
        </span>
        <span
          className={`inline-flex items-center px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] ${
            challenge.kind === 'Hosted'
              ? 'bg-[var(--cds-color-blue-100,var(--cds-color-grey-100))] text-[var(--cds-color-blue-800)]'
              : 'bg-[var(--cds-color-grey-100)] text-[var(--cds-color-grey-700)]'
          }`}
        >
          {challenge.kind === 'Hosted' ? `Hosted by ${partnerName}` : `${partnerName} is participating`}
        </span>
      </div>
      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] line-clamp-2">{challenge.name}</p>
      <p className="cds-body-tertiary text-[var(--cds-color-grey-700)] line-clamp-2">{challenge.desc}</p>
      <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
        <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{challenge.joiners}</span> in this challenge
      </p>
    </div>
  );
}
