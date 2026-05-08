import React from 'react';
import { useConcept, useFeature } from '../../VersionContext';
import { useUserAskedQuestions } from './userAskedQuestions';

/**
 * Single canonical "Ask" ingress on Home — sits at the end of MiniFeed.
 *
 * Item 1 of the design critique consolidated four+ Ask surfaces into this one card.
 * The card is concept-aware: copy + destination both shift based on the active `qa`
 * concept variant, so the user only ever sees ONE Ask treatment at a time, but the
 * version dropdown can swap which treatment that is.
 *
 * Concept dispatch:
 *   submit   → opens AskCourseraModal (private suggest-to-team)
 *   slido    → navigates to QA board page (public Q&A, vote)
 *   polls    → navigates to QA board page (this-week's-picks)
 *   adjacent → falls back to opening AskCourseraModal (the inline-under-clip flow
 *              doesn't fit a global CTA, so we route to the safe submit path)
 *
 * Returns null when `askQuestionBoard` feature is off (e.g. V2) so the card never
 * appears in versions that don't have an Ask story.
 */
export interface AskEndOfFeedCardProps {
  /** Triggers the global AskCourseraModal — used for `submit` / `adjacent`. */
  onOpenAskModal: () => void;
  /** Routes to the full QA board view — used for `slido` / `polls`. */
  onNavigateToQABoard: () => void;
}

interface VariantCopy {
  icon: string;
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  action: 'modal' | 'page';
}

const VARIANT_COPY: Record<string, VariantCopy> = {
  submit: {
    icon: 'auto_awesome',
    eyebrow: 'End of your feed',
    title: "Want something we haven't made yet?",
    body: 'Tell us what to make next — every request goes straight to the team.',
    cta: 'Ask Coursera',
    action: 'modal',
  },
  slido: {
    icon: 'forum',
    eyebrow: 'End of your feed',
    title: 'Have something to ask?',
    body: 'Post a question to the community and vote on what others want next.',
    cta: 'Ask the community',
    action: 'page',
  },
  polls: {
    icon: 'how_to_vote',
    eyebrow: 'End of your feed',
    title: 'Want more of something specific?',
    body: "Pick what we make next week. We'll produce the top three.",
    cta: 'Pick next week',
    action: 'page',
  },
  adjacent: {
    icon: 'auto_awesome',
    eyebrow: 'End of your feed',
    title: "Want something we haven't made yet?",
    body: 'Tell us what to make next — every request goes straight to the team.',
    cta: 'Ask Coursera',
    action: 'modal',
  },
};

export const AskEndOfFeedCard: React.FC<AskEndOfFeedCardProps> = ({
  onOpenAskModal,
  onNavigateToQABoard,
}) => {
  const askQuestionBoardOn = useFeature('askQuestionBoard') === true;
  const qaConcept = useConcept('qa') ?? 'submit';
  const { questions, hasAsked } = useUserAskedQuestions();

  if (!askQuestionBoardOn) return null;

  const copy = VARIANT_COPY[qaConcept] ?? VARIANT_COPY.submit;
  const lastAsked = hasAsked ? questions[0] : null;

  const handleClick = () => {
    if (copy.action === 'modal') {
      onOpenAskModal();
    } else {
      onNavigateToQABoard();
    }
  };

  // Single-row "thin" card: icon · title (+ optional recently-asked hint) · CTA.
  // Drops the dev-y "End of your feed" eyebrow + the body subline so the card
  // reads as a quiet inline interlude instead of a hero panel.
  return (
    <section
      aria-label="Ask Coursera"
      className="rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] px-3 py-2"
    >
      <div className="flex items-center gap-3">
        {/* Icon — small */}
        <span
          className="shrink-0 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]"
          aria-hidden
        >
          <span className="material-symbols-rounded" style={{ fontSize: '16px' }}>
            {copy.icon}
          </span>
        </span>

        {/* Single-line copy + optional recently-asked hint */}
        <div className="flex-1 min-w-0">
          <p className="cds-body-secondary text-[var(--cds-color-grey-975)] truncate">
            {copy.title}
            {hasAsked && lastAsked ? (
              <span className="text-[var(--cds-color-grey-600)]">
                {' · '}
                <span className="cds-body-tertiary">Recently asked</span>
              </span>
            ) : null}
          </p>
        </div>

        {/* CTA — text link, not button */}
        <button
          type="button"
          onClick={handleClick}
          className="shrink-0 cds-body-secondary text-[var(--cds-color-blue-700)] hover:text-[var(--cds-color-blue-800)] hover:underline inline-flex items-center gap-1"
        >
          {hasAsked ? 'Ask another' : copy.cta}
          <span className="material-symbols-rounded" style={{ fontSize: '14px' }} aria-hidden>
            arrow_forward
          </span>
        </button>
      </div>
    </section>
  );
};
