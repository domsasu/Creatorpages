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
  const whenLabel = daysAway > 0 ? `${daysAway}d away` : daysAway === 0 ? 'Today' : 'Past';
  return (
    /* Slimmer fireside / live-event block — was a hero-sized banner with
       a dot pattern, big two-line title, blurb, meta line, and stacked
       primary + secondary CTAs (≈ 200px tall). Tightened to a single-row
       compact card (~88px tall) with a LIVE pill + date | title + host
       | RSVP button. Decorative dot pattern dropped. Blurb + "X attending
       · Y min" meta line removed — context lives on the event detail
       page, not the inline banner. */
    <article className={`relative overflow-hidden rounded-[var(--cds-border-radius-200)] ${tint} text-white shadow-[var(--cds-elevation-level1)]`}>
      <div className="relative px-4 py-3 flex items-center gap-3 flex-wrap md:flex-nowrap">
        {/* Date/time block */}
        <div className="shrink-0 inline-flex items-center gap-2">
          <span className="inline-flex items-center px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-white/20 text-white tracking-wide">
            LIVE
          </span>
          <span className="cds-subtitle-sm text-white">{dateLabel}</span>
          <span className="cds-body-tertiary text-white/80">{timeLabel}</span>
          <span className="cds-body-tertiary text-white/70">· {whenLabel}</span>
        </div>

        {/* Title + host */}
        <div className="min-w-0 flex-1">
          <p className="cds-subtitle-sm text-white truncate">
            {event.title}
            <span className="text-white/80 font-normal">
              {' · with '}
              {onCreatorClick ? (
                <button
                  type="button"
                  onClick={() => onCreatorClick(event.host)}
                  className="hover:underline"
                >
                  {event.host}
                </button>
              ) : (
                event.host
              )}
            </span>
          </p>
        </div>

        {/* RSVP */}
        <button
          type="button"
          onClick={onRSVP}
          className="shrink-0 cds-action-secondary text-[var(--cds-color-grey-975)] bg-white hover:bg-[var(--cds-color-blue-25)] rounded-[var(--cds-border-radius-100)] px-3 py-1.5"
        >
          Save my seat
        </button>
      </div>
    </article>
  );
};
