import { useCallback, useEffect, useState } from 'react';

const LS_KEY = 'contentfeed-asked-questions-v1';

export type AskedQuestion = {
  id: string;
  text: string;
  subscribed: boolean;
  askedAt: number;
};

function read(): AskedQuestion[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is AskedQuestion =>
        x != null && typeof x.id === 'string' && typeof x.text === 'string'
    );
  } catch {
    return [];
  }
}

function write(questions: AskedQuestion[]) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(questions));
  } catch {
    /* quota */
  }
}

/**
 * Persists the user's submitted "Ask Coursera" questions, used by:
 *  - The inline feed composer (FeedAskQuestion)
 *  - The Q&A board Submit concept
 *  - The home hero "Made because you asked" badge
 */
export function useUserAskedQuestions() {
  const [questions, setQuestions] = useState<AskedQuestion[]>(() => read());

  useEffect(() => {
    write(questions);
  }, [questions]);

  const ask = useCallback((text: string, subscribed: boolean) => {
    const trimmed = text.trim();
    if (!trimmed) return null;
    const q: AskedQuestion = {
      id: `q-${Date.now()}`,
      text: trimmed,
      subscribed,
      askedAt: Date.now(),
    };
    setQuestions((prev) => [q, ...prev]);
    return q;
  }, []);

  return {
    questions,
    ask,
    hasAsked: questions.length > 0,
  };
}
