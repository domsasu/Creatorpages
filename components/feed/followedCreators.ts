import { useCallback, useEffect, useState } from 'react';

const LS_KEY = 'contentfeed-followed-creators-v1';

/** Default seed list — preloaded so the Following feed shows something on first run. */
const DEFAULT_FOLLOWED: readonly string[] = [
  'Andrew Ng',
  'Google',
  'IBM',
  'University of London',
];

function readFollowed(): string[] {
  if (typeof localStorage === 'undefined') return [...DEFAULT_FOLLOWED];
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [...DEFAULT_FOLLOWED];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_FOLLOWED];
    return parsed.filter((x): x is string => typeof x === 'string');
  } catch {
    return [...DEFAULT_FOLLOWED];
  }
}

function writeFollowed(list: string[]) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(list));
  } catch {
    /* quota */
  }
}

/**
 * Persists the set of creators / partners the user follows. Used by the splashy
 * Creator profile (follow button) and the feed's "Following" segment filter.
 */
export function useFollowedCreators() {
  const [followed, setFollowed] = useState<string[]>(() => readFollowed());

  useEffect(() => {
    writeFollowed(followed);
  }, [followed]);

  const isFollowed = useCallback(
    (name: string) => followed.includes(name),
    [followed]
  );

  const toggleFollow = useCallback((name: string) => {
    setFollowed((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  }, []);

  return { followed, isFollowed, toggleFollow };
}
