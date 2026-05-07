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
  const tint = KIND_TINT[event.kind];
  return (
    <article className={`relative overflow-hidden rounded-[var(--cds-border-radius-200)] ${tint} text-white shadow-[var(--cds-elevation-level1)]`}>
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.4) 1.5px, transparent 1.5px), radial-gradient(circle at 70% 70%, rgba(255,255,255,0.3) 1.5px, transparent 1.5px)',
          backgroundSize: '32px 32px, 24px 24px',
        }}
      />
      <div className="relative p-5 grid grid-cols-1 md:grid-cols-[auto,1fr,auto] gap-5 items-center">
        <div className="flex md:flex-col items-center gap-3 md:gap-1 md:min-w-[88px]">
          <div className="cds-body-tertiary uppercase tracking-wide text-white/80">Live</div>
          <div className="cds-title-xs text-white">{dateLabel}</div>
          <div className="cds-body-tertiary text-white/85">{timeLabel}</div>
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-white/15 text-white">
              {KIND_LABEL[event.kind]}
            </span>
            <span className="cds-body-tertiary text-white/85">
              with{' '}
              {onCreatorClick ? (
                <button
                  type="button"
                  onClick={() => onCreatorClick(event.host)}
                  className="cds-subtitle-sm text-white hover:underline"
                >
                  {event.host}
                </button>
              ) : (
                <span className="cds-subtitle-sm text-white">{event.host}</span>
              )}
            </span>
          </div>
          <h3 className="cds-subtitle-lg text-white mb-1 line-clamp-2">{event.title}</h3>
          <p className="cds-body-secondary text-white/90 line-clamp-2">{event.blurb}</p>
          <p className="cds-body-tertiary text-white/85 mt-1">
            {event.rsvpCount.toLocaleString()} attending · {event.durationMin} min · {daysAway > 0 ? `${daysAway} days away` : daysAway === 0 ? 'today' : 'past'}
          </p>
        </div>
        <div className="flex md:flex-col gap-2 md:items-end">
          <button
            type="button"
            onClick={onRSVP}
            className="cds-action-primary text-[var(--cds-color-grey-975)] bg-white hover:bg-[var(--cds-color-blue-25)] rounded-[var(--cds-border-radius-100)] px-4 py-2"
          >
            Save my seat
          </button>
          <button
            type="button"
            className="cds-action-secondary text-white border border-white/40 rounded-[var(--cds-border-radius-100)] px-4 py-2 hover:bg-white/10"
          >
            Add to calendar
          </button>
        </div>
      </div>
    </article>
  );
};
