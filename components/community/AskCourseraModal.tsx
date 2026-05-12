import React, { useEffect, useState } from 'react';
import { useUserAskedQuestions } from '../feed/userAskedQuestions';

export interface AskCourseraModalProps {
  open: boolean;
  onClose: () => void;
  /** Sign-in gate when logged out — passes the prompt copy. */
  onRequireSignIn?: (prompt: string) => void;
  /** Whether the user is currently logged in (otherwise submit routes to sign-in). */
  isLoggedIn?: boolean;
  /** Pre-fills the textarea when the modal opens. Used by creator-profile
   * "Suggest more content from {partner}" CTA so requests land with context. */
  initialDraft?: string;
}

/** Modal-form Ask Coursera composer. Replaces the old Q&A "submit" sub-tab — the Ask ingress on
 * Home / sticky pill always opens this regardless of which Q&A concept is selected (the concepts
 * still drive the in-page Q&A board UI when that surface is visited). */
export const AskCourseraModal: React.FC<AskCourseraModalProps> = ({
  open,
  onClose,
  onRequireSignIn,
  isLoggedIn = true,
  initialDraft = '',
}) => {
  const { ask } = useUserAskedQuestions();
  const [draft, setDraft] = useState(initialDraft);
  const [subscribe, setSubscribe] = useState(true);
  const [confirmed, setConfirmed] = useState<{ text: string; subscribed: boolean } | null>(null);

  // Reset on close so reopening starts fresh.
  useEffect(() => {
    if (!open) return;
    // When opening, seed the draft with any provided initialDraft (e.g.
    // "More from Andrew Ng: " from the creator-profile CTA).
    setDraft(initialDraft);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose, initialDraft]);

  useEffect(() => {
    if (open) return;
    // small delay so the close animation isn't reset mid-frame
    const t = window.setTimeout(() => {
      setDraft('');
      setConfirmed(null);
    }, 200);
    return () => window.clearTimeout(t);
  }, [open]);

  if (!open) return null;

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    if (!isLoggedIn && onRequireSignIn) {
      onRequireSignIn('Sign in to submit your question.');
      return;
    }
    ask(text, subscribe);
    setConfirmed({ text, subscribed: subscribe });
    setDraft('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-10"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ask-coursera-title"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-[var(--cds-color-utility-overlay,rgba(0,0,0,0.5))]"
      />
      <div className="relative w-full max-w-[568px] rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] shadow-[var(--cds-elevation-level3)] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-2">
          <div className="flex items-start gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]">
              <span className="material-symbols-rounded" style={{ fontSize: '20px' }} aria-hidden>
                auto_awesome
              </span>
            </span>
            <div className="min-w-0">
              <h2 id="ask-coursera-title" className="cds-title-xs text-[var(--cds-color-grey-975)]">
                Ask Coursera
              </h2>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
                What do you want us to make next? Stays between you and the team.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--cds-color-grey-700)] hover:bg-[var(--cds-color-grey-50)]"
          >
            <span className="material-symbols-rounded" style={{ fontSize: '20px' }} aria-hidden>
              close
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 pb-6 pt-3">
          {confirmed ? (
            <div>
              <div className="rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-blue-25)] p-4 mb-4">
                <div className="flex items-start gap-3 mb-3">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--cds-color-blue-700)] text-white"
                    aria-hidden
                  >
                    ✓
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-0.5">Got it.</p>
                    <p className="cds-body-tertiary text-[var(--cds-color-grey-700)]">
                      {confirmed.subscribed
                        ? "We'll let you know if we make this — it'll show up on your home with a “you asked for this” tag."
                        : "Notifications are off for this one."}
                    </p>
                  </div>
                </div>
                <div className="rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] p-3">
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-0.5">Your question</p>
                  <p className="cds-body-secondary text-[var(--cds-color-grey-975)]">"{confirmed.text}"</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="cds-action-secondary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-4 py-2"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmed(null);
                    setDraft('');
                  }}
                  className="cds-action-secondary text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-4 py-2 hover:bg-[var(--cds-color-blue-25)]"
                >
                  Ask another
                </button>
              </div>
            </div>
          ) : (
            <div>
              <textarea
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Suggest a topic, person, or specific question…"
                className="w-full p-3 min-h-[140px] border border-[var(--cds-color-grey-400)] rounded-[var(--cds-border-radius-100)] cds-body-primary text-[var(--cds-color-grey-975)] placeholder:text-[var(--cds-color-grey-600)] resize-y hover:bg-[var(--cds-color-blue-25)] hover:border-[var(--cds-color-blue-800)] focus:outline-none focus:border-[var(--cds-color-blue-700)]"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
                <label className="inline-flex items-center gap-2 cds-body-secondary text-[var(--cds-color-grey-900)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={subscribe}
                    onChange={(e) => setSubscribe(e.target.checked)}
                    className="h-4 w-4 accent-[var(--cds-color-blue-700)]"
                  />
                  Notify me if Coursera makes this
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="cds-action-secondary text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-grey-975)] px-3 py-2"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={submit}
                    disabled={!draft.trim()}
                    className="cds-action-secondary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-4 py-2 disabled:bg-[var(--cds-color-grey-200)] disabled:cursor-not-allowed"
                  >
                    Submit
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/** Small floating pill that re-opens the modal after a submission. Shows recent draft preview. */
export const AskCourseraPill: React.FC<{
  onClick: () => void;
  /** Most recent question text — shown as preview. */
  lastQuestion?: string;
}> = ({ onClick, lastQuestion }) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-800)] hover:bg-[var(--cds-color-blue-100,var(--cds-color-blue-25))] cds-body-tertiary"
    title={lastQuestion ? `Last asked: "${lastQuestion}"` : 'Ask Coursera again'}
  >
    <span className="material-symbols-rounded" style={{ fontSize: '14px' }} aria-hidden>
      auto_awesome
    </span>
    Ask Coursera
    {lastQuestion ? (
      <span className="material-symbols-rounded text-[var(--cds-color-blue-700)]" style={{ fontSize: '14px' }} aria-hidden>
        check_circle
      </span>
    ) : null}
  </button>
);
