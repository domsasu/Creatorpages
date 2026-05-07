import React, { useMemo, useState } from 'react';
import { useConcept } from '../VersionContext';
import { Icons } from './Icons';
import { useUserAskedQuestions } from './feed/userAskedQuestions';

/** Mock catalog of existing content the JIT helper can match against. */
interface CatalogMatch {
  type: 'video' | 'course' | 'article';
  title: string;
  partner: string;
  keywords: string[];
}

const JIT_CATALOG: CatalogMatch[] = [
  { type: 'course', title: 'IBM Data Analyst Professional Certificate', partner: 'IBM', keywords: ['data analyst', 'analytics', 'sql', 'excel', 'python'] },
  { type: 'video', title: 'A/B testing in Python — end-to-end walkthrough', partner: 'Maya Chen', keywords: ['a/b', 'ab test', 'python', 'statsmodels', 'experiment'] },
  { type: 'video', title: "Andrew Ng — What's next for Generative AI", partner: 'Andrew Ng', keywords: ['ai', 'genai', 'machine learning', 'ml', 'generative'] },
  { type: 'course', title: 'Microsoft Power BI Data Analyst', partner: 'Microsoft', keywords: ['power bi', 'powerbi', 'dax', 'analytics', 'excel'] },
  { type: 'article', title: 'How to land your first analytics job without a degree', partner: 'Coursera', keywords: ['analytics', 'career', 'job', 'portfolio'] },
  { type: 'video', title: 'SQL window functions, paced for 6-month learners', partner: 'Google', keywords: ['sql', 'window function', 'interview'] },
  { type: 'course', title: 'Microsoft Project Management Professional Certificate', partner: 'Microsoft', keywords: ['project management', 'pmp', 'agile', 'scrum', 'pm'] },
];

function findJitMatches(query: string, max = 3): CatalogMatch[] {
  const q = query.trim().toLowerCase();
  if (q.length < 4) return [];
  const tokens = q.split(/\s+/).filter((t) => t.length >= 3);
  if (tokens.length === 0) return [];
  const scored = JIT_CATALOG.map((m) => {
    const hay = `${m.title} ${m.keywords.join(' ')}`.toLowerCase();
    let score = 0;
    for (const t of tokens) if (hay.includes(t)) score += 1;
    // Boost when explicit keyword matches.
    for (const kw of m.keywords) if (q.includes(kw)) score += 2;
    return { m, score };
  })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
  return scored.map(({ m }) => m);
}

const JitMatchPanel: React.FC<{
  query: string;
  onMatchClick?: (match: CatalogMatch) => void;
}> = ({ query, onMatchClick }) => {
  const matches = useMemo(() => findJitMatches(query), [query]);
  if (matches.length === 0) return null;
  return (
    <div className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-blue-100,var(--cds-color-blue-25))] bg-[var(--cds-color-blue-25)] p-3 mb-4">
      <p className="cds-body-tertiary text-[var(--cds-color-blue-800)] uppercase tracking-wide mb-2">
        Coursera already has this
      </p>
      <ul className="space-y-1.5">
        {matches.map((m) => (
          <li key={m.title}>
            <button
              type="button"
              onClick={() => onMatchClick?.(m)}
              className="w-full text-left flex items-start gap-2 hover:underline cursor-pointer"
            >
              <span className="px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-white text-[var(--cds-color-grey-900)] shrink-0 mt-0.5">
                {m.type}
              </span>
              <span className="cds-body-secondary text-[var(--cds-color-grey-975)]">
                {m.title} <span className="text-[var(--cds-color-grey-700)]">· {m.partner}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="cds-body-tertiary text-[var(--cds-color-grey-700)] mt-2">
        Found something close? Tap to open instead of asking.
      </p>
    </div>
  );
};

interface AskItem {
  id: string;
  text: string;
  author: string;
  votes: number;
  status: 'open' | 'in-progress' | 'made';
  category?: string;
}

const SEED_ASKS: AskItem[] = [
  { id: 'a1', text: 'Walkthrough on running A/B tests in Python with statsmodels', author: 'Priya', votes: 142, status: 'in-progress', category: 'Data Science' },
  { id: 'a2', text: 'Career switch story: bootcamp grad → senior PM at a Series-B startup', author: 'Marcus', votes: 98, status: 'open', category: 'Career switching' },
  { id: 'a3', text: 'How to actually evaluate AI features as a product manager', author: 'Anya', votes: 87, status: 'open', category: 'AI' },
  { id: 'a4', text: 'Interview prep: SQL window functions, paced for someone with 6 months experience', author: 'Jordan', votes: 64, status: 'made', category: 'Data Science' },
  { id: 'a5', text: 'Building a portfolio site without a JS framework', author: 'Lee', votes: 41, status: 'open', category: 'Engineering' },
  { id: 'a6', text: 'Power BI for someone who only knows Excel', author: 'Mai', votes: 32, status: 'open', category: 'Data Science' },
];

const POLL_OPTIONS = [
  { id: 'p1', label: 'A/B testing in Python — end-to-end walkthrough', votes: 142 },
  { id: 'p2', label: 'Career-switch story: bootcamp grad → senior PM', votes: 98 },
  { id: 'p3', label: 'How PMs actually evaluate AI features', votes: 87 },
  { id: 'p4', label: 'SQL window functions for 6-mo learners', votes: 64 },
  { id: 'p5', label: 'Building a portfolio site, no JS framework', votes: 41 },
  { id: 'p6', label: 'Power BI for Excel users', votes: 32 },
];

export interface QABoardProps {
  onBack?: () => void;
  /** When set, the user is logged out and submit/vote actions should route to sign-in instead. */
  onRequireSignIn?: (prompt: string) => void;
  /** Navigate home — used by Submit concept after confirmation. */
  onGoHome?: () => void;
}

const StatusPill: React.FC<{ status: AskItem['status'] }> = ({ status }) => {
  const map = {
    open: { label: 'Open', cls: 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)]' },
    'in-progress': { label: 'In progress', cls: 'bg-[var(--cds-color-yellow-50)] text-[var(--cds-color-yellow-700)]' },
    made: { label: 'Made', cls: 'bg-[var(--cds-color-green-100)] text-[var(--cds-color-green-700)]' },
  };
  const m = map[status];
  return (
    <span className={`px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] ${m.cls}`}>
      {m.label}
    </span>
  );
};

const PageShell: React.FC<{
  title: string;
  subtitle: string;
  onBack?: () => void;
  children: React.ReactNode;
}> = ({ title, subtitle, onBack, children }) => (
  <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--cds-color-white)]">
    <div className="max-w-[960px] mx-auto px-4 md:px-8 pt-6 pb-12">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 cds-body-secondary text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-blue-700)] mb-6"
        >
          <Icons.ChevronDown className="w-4 h-4 rotate-90" />
          Back
        </button>
      ) : null}
      <h1 className="cds-title-md text-[var(--cds-color-grey-975)] mb-2">{title}</h1>
      <p className="cds-body-primary text-[var(--cds-color-grey-700)] mb-8 max-w-2xl">{subtitle}</p>
      {children}
    </div>
  </div>
);

const QABoardSubmit: React.FC<QABoardProps> = ({ onBack, onRequireSignIn, onGoHome }) => {
  const { ask } = useUserAskedQuestions();
  const [draft, setDraft] = useState('');
  const [subscribe, setSubscribe] = useState(true); // opt-out
  const [confirmed, setConfirmed] = useState<{ text: string; subscribed: boolean } | null>(null);

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    if (onRequireSignIn) {
      onRequireSignIn('Sign in to submit your question.');
      return;
    }
    ask(text, subscribe);
    setConfirmed({ text, subscribed: subscribe });
    setDraft('');
  };

  if (confirmed) {
    return (
      <PageShell
        title="Submitted — thanks"
        subtitle="The team reads every request. We'll keep this between us."
        onBack={onBack}
      >
        <div className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-blue-100,var(--cds-color-blue-25))] bg-[var(--cds-color-blue-25)] p-6 mb-4">
          <div className="flex items-start gap-3 mb-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--cds-color-blue-700)] text-white" aria-hidden>
              ✓
            </span>
            <div className="flex-1 min-w-0">
              <p className="cds-subtitle-md text-[var(--cds-color-grey-975)] mb-1">Got it.</p>
              <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                {confirmed.subscribed
                  ? "We'll notify you if we make this — it'll show up on your home with a “you asked for this” tag."
                  : "Notifications are off for this one. You won't be alerted if we make it."}
              </p>
            </div>
          </div>
          <div className="rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] p-4">
            <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-1">Your question</p>
            <p className="cds-body-primary text-[var(--cds-color-grey-975)]">"{confirmed.text}"</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onGoHome?.()}
            disabled={!onGoHome}
            className="cds-action-primary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-5 py-3 disabled:opacity-60"
          >
            Back to home
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmed(null);
              setDraft('');
            }}
            className="cds-action-secondary text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-5 py-3 hover:bg-[var(--cds-color-blue-25)]"
          >
            Ask another
          </button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Submit a question"
      subtitle="What do you want Coursera to make next? Just you and the team — your request stays private."
      onBack={onBack}
    >
      <div className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] p-5 mb-4 bg-[var(--cds-color-white)] shadow-[var(--cds-elevation-level1)]">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Suggest a topic, person, or specific question…"
          className="w-full p-3 min-h-[120px] border border-[var(--cds-color-grey-400)] rounded-[var(--cds-border-radius-100)] cds-body-primary text-[var(--cds-color-grey-975)] placeholder:text-[var(--cds-color-grey-600)] resize-y hover:bg-[var(--cds-color-blue-25)] hover:border-[var(--cds-color-blue-800)] focus:outline-none focus:border-[var(--cds-color-blue-700)]"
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
          <button
            type="button"
            onClick={submit}
            disabled={!draft.trim()}
            className="cds-action-primary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-5 py-2.5 disabled:bg-[var(--cds-color-grey-200)] disabled:cursor-not-allowed"
          >
            Submit
          </button>
        </div>
      </div>
      <JitMatchPanel query={draft} />
    </PageShell>
  );
};

type Vote = 'up' | 'down' | 'none';

const QABoardSlido: React.FC<QABoardProps> = ({ onBack, onRequireSignIn }) => {
  const [draft, setDraft] = useState('');
  const [items, setItems] = useState<AskItem[]>(
    [...SEED_ASKS].sort((a, b) => b.votes - a.votes)
  );
  const [votes, setVotes] = useState<Record<string, Vote>>({});
  const [subscribed, setSubscribed] = useState<Set<string>>(new Set());

  const setVote = (id: string, next: Vote) => {
    if (onRequireSignIn) {
      onRequireSignIn('Sign in to vote on questions.');
      return;
    }
    const prev = votes[id] ?? 'none';
    if (prev === next) next = 'none'; // toggle off
    const delta = (next === 'up' ? 1 : next === 'down' ? -1 : 0) - (prev === 'up' ? 1 : prev === 'down' ? -1 : 0);
    setVotes({ ...votes, [id]: next });
    setItems((arr) =>
      [...arr]
        .map((it) => (it.id === id ? { ...it, votes: it.votes + delta } : it))
        .sort((a, b) => b.votes - a.votes)
    );
  };

  const toggleSubscribe = (id: string) => {
    if (onRequireSignIn) {
      onRequireSignIn('Sign in to subscribe to questions.');
      return;
    }
    setSubscribed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    if (onRequireSignIn) {
      onRequireSignIn('Sign in to ask a question.');
      return;
    }
    setItems([
      { id: `local-${Date.now()}`, text, author: 'You', votes: 1, status: 'open' },
      ...items,
    ]);
    setDraft('');
  };

  return (
    <PageShell
      title="Ask Coursera"
      subtitle="Vote up what you want, vote down what you don't, subscribe to get notified when it ships."
      onBack={onBack}
    >
      <div className="flex gap-2 mb-3">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask anything…"
          className="flex-1 p-3 border border-[var(--cds-color-grey-400)] rounded-[var(--cds-border-radius-100)] cds-body-primary text-[var(--cds-color-grey-975)] placeholder:text-[var(--cds-color-grey-600)] hover:bg-[var(--cds-color-blue-25)] hover:border-[var(--cds-color-blue-800)] focus:outline-none focus:border-[var(--cds-color-blue-700)]"
        />
        <button
          type="button"
          onClick={submit}
          disabled={!draft.trim()}
          className="cds-action-primary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-5 py-3 disabled:bg-[var(--cds-color-grey-200)] disabled:cursor-not-allowed"
        >
          Ask
        </button>
      </div>
      <JitMatchPanel query={draft} />

      <ul className="space-y-2">
        {items.map((q) => {
          const v = votes[q.id] ?? 'none';
          const isSubscribed = subscribed.has(q.id);
          return (
            <li
              key={q.id}
              className="flex items-start gap-3 p-4 rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)]"
            >
              <div className="flex flex-col items-center gap-0.5 min-w-[44px]">
                <button
                  type="button"
                  onClick={() => setVote(q.id, 'up')}
                  aria-pressed={v === 'up'}
                  aria-label={v === 'up' ? 'Remove upvote' : 'Upvote question'}
                  className={`flex h-8 w-8 items-center justify-center rounded-[var(--cds-border-radius-50)] transition-colors ${
                    v === 'up'
                      ? 'bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]'
                      : 'text-[var(--cds-color-grey-700)] hover:bg-[var(--cds-color-grey-50)]'
                  }`}
                >
                  ▲
                </button>
                <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{q.votes}</span>
                <button
                  type="button"
                  onClick={() => setVote(q.id, 'down')}
                  aria-pressed={v === 'down'}
                  aria-label={v === 'down' ? 'Remove downvote' : 'Downvote question'}
                  className={`flex h-8 w-8 items-center justify-center rounded-[var(--cds-border-radius-50)] transition-colors ${
                    v === 'down'
                      ? 'bg-[var(--cds-color-red-50,var(--cds-color-grey-50))] text-[var(--cds-color-red-700)]'
                      : 'text-[var(--cds-color-grey-700)] hover:bg-[var(--cds-color-grey-50)]'
                  }`}
                >
                  ▼
                </button>
              </div>
              <div className="flex-1">
                <p className="cds-body-primary text-[var(--cds-color-grey-975)]">{q.text}</p>
                <div className="flex items-center gap-2 mt-1.5 cds-body-tertiary text-[var(--cds-color-grey-600)]">
                  <span>{q.author}</span>
                  {q.category ? <span>· {q.category}</span> : null}
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => toggleSubscribe(q.id)}
                    aria-pressed={isSubscribed}
                    className={`cds-body-tertiary transition-colors ${
                      isSubscribed
                        ? 'text-[var(--cds-color-blue-700)]'
                        : 'text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-blue-700)]'
                    }`}
                  >
                    {isSubscribed ? '✓ Subscribed' : 'Subscribe'}
                  </button>
                </div>
              </div>
              <StatusPill status={q.status} />
            </li>
          );
        })}
      </ul>
    </PageShell>
  );
};

const QABoardPolls: React.FC<QABoardProps> = ({ onBack, onRequireSignIn }) => {
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const togglePick = (id: string) => {
    if (onRequireSignIn) {
      onRequireSignIn('Sign in to vote on next-week picks.');
      return;
    }
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <PageShell
      title="Want to see more of…"
      subtitle="Pick what you want Coursera to make next week. We'll produce the top three."
      onBack={onBack}
    >
      <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-3">
        {picked.size} selected · resets every Monday
      </p>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {POLL_OPTIONS.map((opt) => {
          const isPicked = picked.has(opt.id);
          return (
            <li key={opt.id}>
              <button
                type="button"
                onClick={() => togglePick(opt.id)}
                aria-pressed={isPicked}
                className={`w-full text-left p-4 rounded-[var(--cds-border-radius-200)] border transition-colors ${
                  isPicked
                    ? 'border-[var(--cds-color-blue-700)] bg-[var(--cds-color-blue-25)]'
                    : 'border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] hover:border-[var(--cds-color-blue-700)]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--cds-border-radius-50)] border-2 ${
                      isPicked
                        ? 'bg-[var(--cds-color-blue-700)] border-[var(--cds-color-blue-700)] text-white'
                        : 'border-[var(--cds-color-grey-400)] bg-white'
                    }`}
                    aria-hidden
                  >
                    {isPicked ? <Icons.Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                  </span>
                  <span className="flex-1">
                    <span className="cds-body-primary text-[var(--cds-color-grey-975)] block mb-1">
                      {opt.label}
                    </span>
                    <span className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
                      {opt.votes} community picks
                    </span>
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-8 p-5 rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-grey-25)]">
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-1">
          Have something else in mind?
        </p>
        <p className="cds-body-secondary text-[var(--cds-color-grey-900)]">
          Suggestions for next week's poll close <span className="cds-subtitle-sm">Friday at 5pm</span>. Drop a note via the help icon.
        </p>
      </div>
    </PageShell>
  );
};

export const QABoard: React.FC<QABoardProps> = (props) => {
  const concept = useConcept('qa') ?? 'submit';
  if (concept === 'slido') return <QABoardSlido {...props} />;
  if (concept === 'polls') return <QABoardPolls {...props} />;
  if (concept === 'adjacent') {
    return (
      <PageShell
        title="Adjacent questions"
        subtitle='This concept lives inline next to videos in the feed — open any clip to see "Got a follow-up?" under the title.'
        onBack={props.onBack}
      >
        <div className="rounded-[var(--cds-border-radius-200)] border border-dashed border-[var(--cds-color-grey-200)] p-8 text-center">
          <p className="cds-subtitle-md text-[var(--cds-color-grey-700)] mb-2">No standalone page</p>
          <p className="cds-body-primary text-[var(--cds-color-grey-700)]">
            Head to the Feed and click any video — you'll see the question entry inline.
          </p>
        </div>
      </PageShell>
    );
  }
  return <QABoardSubmit {...props} />;
};
