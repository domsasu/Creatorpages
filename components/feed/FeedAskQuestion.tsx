import React, { useState } from 'react';
import { Icons } from '../Icons';
import { useUserAskedQuestions } from './userAskedQuestions';

const EXAMPLE_PROMPTS: string[] = [
  'A career switch story from a teacher → data analyst, with the projects that worked',
  'More from Andrew Ng on AI agents in production',
  "Beginner SQL — window functions explained simply",
  'How to negotiate salary on a junior PM offer',
];

export interface FeedAskQuestionProps {
  /** When set, the user is logged out and submission should route to sign-in. */
  onRequireSignIn?: (prompt: string) => void;
}

type Mode = 'collapsed' | 'composing' | 'confirmed';

export const FeedAskQuestion: React.FC<FeedAskQuestionProps> = ({ onRequireSignIn }) => {
  const { ask } = useUserAskedQuestions();
  const [mode, setMode] = useState<Mode>('collapsed');
  const [draft, setDraft] = useState('');
  const [subscribe, setSubscribe] = useState(true);
  const [lastAsked, setLastAsked] = useState<{ text: string; subscribed: boolean } | null>(null);

  const expand = () => {
    if (onRequireSignIn) {
      onRequireSignIn('Sign in to ask Coursera what to make next.');
      return;
    }
    setMode('composing');
  };

  const submit = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (onRequireSignIn) {
      onRequireSignIn('Sign in to submit your question.');
      return;
    }
    ask(trimmed, subscribe);
    setLastAsked({ text: trimmed, subscribed: subscribe });
    setDraft('');
    setMode('confirmed');
  };

  const askAnother = () => {
    setMode('composing');
  };

  if (mode === 'collapsed') {
    return (
      <button
        type="button"
        onClick={expand}
        className="w-full mb-4 rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 flex items-center justify-between gap-4 text-left hover:border-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]" aria-hidden>
            ✦
          </span>
          <span className="min-w-0">
            <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)] block">Ask Coursera what to make next</span>
            <span className="cds-body-tertiary text-[var(--cds-color-grey-600)] block">
              Suggest a topic, a person, or a specific question. We review every one.
            </span>
          </span>
        </div>
        <span className="cds-body-tertiary text-[var(--cds-color-blue-700)] shrink-0">Open ▸</span>
      </button>
    );
  }

  if (mode === 'confirmed' && lastAsked) {
    return (
      <div className="w-full mb-4 rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-blue-100,var(--cds-color-blue-25))] bg-[var(--cds-color-blue-25)] p-4">
        <div className="flex items-start gap-3 mb-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cds-color-blue-700)] text-white" aria-hidden>
            ✓
          </span>
          <div className="flex-1 min-w-0">
            <p className="cds-subtitle-md text-[var(--cds-color-grey-975)] mb-1">Got it — thanks for asking.</p>
            <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
              We review every request. {lastAsked.subscribed
                ? "If we make it, you'll get a notification and it'll show up in your feed marked “you asked for this.”"
                : "Subscribe next time and we'll let you know if we make it."}
            </p>
          </div>
        </div>
        <div className="rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] p-3 mb-3">
          <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-1">Your question</p>
          <p className="cds-body-primary text-[var(--cds-color-grey-975)]">"{lastAsked.text}"</p>
          <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mt-2">
            {lastAsked.subscribed ? '✓ You\'ll be notified' : 'Notifications off'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={askAnother}
            className="cds-action-secondary text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-4 py-2 hover:bg-[var(--cds-color-blue-25)]"
          >
            Ask another
          </button>
          <button
            type="button"
            onClick={() => setMode('collapsed')}
            className="cds-action-secondary text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-blue-700)] px-2 py-2"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  // composing
  return (
    <div className="w-full mb-4 rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Ask Coursera what to make next</p>
          <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
            Just you and Coursera — your request stays private.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMode('collapsed')}
          aria-label="Close ask box"
          className="text-[var(--cds-color-grey-600)] hover:text-[var(--cds-color-grey-975)]"
        >
          ✕
        </button>
      </div>
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="What do you want to learn? Suggest a topic, a person, or a specific question…"
        rows={3}
        className="w-full p-3 border border-[var(--cds-color-grey-400)] rounded-[var(--cds-border-radius-100)] cds-body-primary text-[var(--cds-color-grey-975)] placeholder:text-[var(--cds-color-grey-600)] resize-y hover:bg-[var(--cds-color-blue-25)] hover:border-[var(--cds-color-blue-800)] focus:outline-none focus:border-[var(--cds-color-blue-700)]"
      />
      <div className="mt-2">
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-1.5">Need ideas?</p>
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLE_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setDraft(p)}
              className="px-2.5 py-1 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)] hover:bg-[var(--cds-color-blue-25)] hover:text-[var(--cds-color-blue-700)]"
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 flex-wrap">
        <label className="inline-flex items-center gap-2 cds-body-secondary text-[var(--cds-color-grey-900)] cursor-pointer">
          <input
            type="checkbox"
            checked={subscribe}
            onChange={(e) => setSubscribe(e.target.checked)}
            className="h-4 w-4 accent-[var(--cds-color-blue-700)]"
          />
          Notify me if Coursera makes this
        </label>
        <button
          type="button"
          onClick={submit}
          disabled={!draft.trim()}
          className="cds-action-primary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-5 py-2.5 disabled:bg-[var(--cds-color-grey-200)] disabled:cursor-not-allowed inline-flex items-center gap-2"
        >
          <Icons.CoachSparkle className="h-4 w-4" aria-hidden />
          Submit question
        </button>
      </div>
    </div>
  );
};
