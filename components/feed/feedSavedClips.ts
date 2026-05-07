import { useCallback, useEffect, useState } from 'react';
import type { FeedPlaceholderItem } from '../../constants/feedCohorts';

const LIKED_LS_KEY = 'contentfeed-saved-feed-clips-v1';
const BOOKMARKED_LS_KEY = 'contentfeed-bookmarked-feed-clips-v1';
const CELEBRATED_LS_KEY = 'contentfeed-celebrated-feed-clips-v1';

export type SavedFeedClip = {
  id: string;
  item: FeedPlaceholderItem;
  clipSrc: string;
  savedAt: number;
};

export function feedClipStableId(item: FeedPlaceholderItem, clipSrc: string): string {
  const raw = `${item.title}\0${item.meta}\0${clipSrc}`;
  let h = 0;
  for (let i = 0; i < raw.length; i += 1) {
    h = (Math.imul(31, h) + raw.charCodeAt(i)) | 0;
  }
  return `fc${(h >>> 0).toString(16)}`;
}

function readClips(key: string): SavedFeedClip[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is SavedFeedClip =>
        x != null &&
        typeof (x as SavedFeedClip).id === 'string' &&
        (x as SavedFeedClip).item != null &&
        typeof (x as SavedFeedClip).clipSrc === 'string'
    );
  } catch {
    return [];
  }
}

function writeClips(key: string, clips: SavedFeedClip[]) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(clips));
  } catch {
    /* quota */
  }
}

function useClipCollection(key: string) {
  const [saved, setSaved] = useState<SavedFeedClip[]>(() => readClips(key));

  useEffect(() => {
    writeClips(key, saved);
  }, [key, saved]);

  const isSaved = useCallback(
    (id: string) => saved.some((s) => s.id === id),
    [saved]
  );

  const toggleSave = useCallback((item: FeedPlaceholderItem, clipSrc: string) => {
    const id = feedClipStableId(item, clipSrc);
    setSaved((prev) => {
      const exists = prev.find((p) => p.id === id);
      if (exists) {
        return prev.filter((p) => p.id !== id);
      }
      return [...prev, { id, item, clipSrc, savedAt: Date.now() }];
    });
  }, []);

  return { saved, isSaved, toggleSave };
}

/**
 * Persists *liked* feed clips (thumbs-up). Powers the Liked videos library.
 */
export function useFeedSavedClips() {
  const c = useClipCollection(LIKED_LS_KEY);
  return { ...c, feedClipStableId };
}

/**
 * V2: persists *bookmarked* (save-for-later) feed clips. Separate from likes.
 */
export function useFeedBookmarkedClips() {
  const c = useClipCollection(BOOKMARKED_LS_KEY);
  return { ...c, feedClipStableId };
}

/**
 * V2: persists *celebrated* (🎉) feed clips. Separate signal from like.
 */
export function useCelebratedClips() {
  const c = useClipCollection(CELEBRATED_LS_KEY);
  return { ...c, feedClipStableId };
}
