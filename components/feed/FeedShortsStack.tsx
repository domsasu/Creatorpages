import React, { useEffect, useRef, useState } from 'react';
import type { FeedCohortId, FeedPlaceholderItem } from '../../constants/feedCohorts';
import {
  DATA_SCIENCE_DISCIPLINE_SLUG,
  FEED_DATA_SCIENCE_PREVIEW_VIDEOS,
} from '../../constants/feedPreviewVideos';
import { FollowButton } from '../FollowButton';
import { Icons } from '../Icons';

/**
 * Vertical Shorts-style feed treatment. Each "short" is a tall 9:16-shaped
 * tile with a centered video (autoplay on intersection), title + creator
 * attribution overlaid at the bottom, and a right-rail of engagement actions
 * (like, save, share). Center-column on desktop (max-w-[420px]),
 * full-width on mobile.
 *
 * Note: this is a "video-only" surface. Mixed mode (articles, podcasts,
 * etc.) lives in `<FeedTimeline>` and is driven by the `feedMode` toggle
 * in `<FeedPage>`. Sponsored creator suggestions are not currently
 * surfaced in Shorts (they live as cards in mixed mode).
 */

interface FeedShortsStackProps {
  items: FeedPlaceholderItem[];
  /** Optional cohort tag (used downstream by intersection / id stability) */
  cohortId?: FeedCohortId | 'all';
  /** When the data-science discipline is active, the first two videos use
   * real preview MOV assets. Matches the FeedTimeline behavior. */
  activeDisciplineSlugs?: string[];
  /** Persistence helpers, threaded through from <FeedPage>. */
  feedClipStableId?: (item: FeedPlaceholderItem, clipSrc: string) => string;
  isClipSaved?: (id: string) => boolean;
  onToggleSave?: (item: FeedPlaceholderItem, clipSrc: string) => void;
  isClipBookmarked?: (id: string) => boolean;
  onToggleBookmark?: (item: FeedPlaceholderItem, clipSrc: string) => void;
  onShareItem?: (item: FeedPlaceholderItem, clipSrc: string) => void;
  onCreatorClick?: (name: string) => void;
  isCreatorFollowed?: (name: string) => boolean;
  onToggleFollow?: (name: string) => void;
}

// Stable hash for thumbnail-tint fallback colors.
function stableHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const FALLBACK_TINTS: Array<[string, string]> = [
  ['#0056d2', '#5b6cff'],
  ['#5b3cff', '#a855f7'],
  ['#0e7490', '#22d3ee'],
  ['#15803d', '#65a30d'],
  ['#be185d', '#f59e0b'],
  ['#0f172a', '#7c3aed'],
];

interface ShortTileProps {
  item: FeedPlaceholderItem;
  videoSrc?: string;
  isLiked: boolean;
  isBookmarked: boolean;
  isCreatorFollowed: boolean;
  onToggleLike: () => void;
  onToggleBookmark: () => void;
  onShare: () => void;
  onCreatorClick: () => void;
  onToggleFollow: () => void;
}

const ShortTile: React.FC<ShortTileProps> = ({
  item,
  videoSrc,
  isLiked,
  isBookmarked,
  isCreatorFollowed,
  onToggleLike,
  onToggleBookmark,
  onShare,
  onCreatorClick,
  onToggleFollow,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);

  // Autoplay when the tile is mostly in view; pause when it scrolls out.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setActive(entry.intersectionRatio >= 0.6),
      { root: null, threshold: [0, 0.3, 0.6, 1] }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active && !paused) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [active, paused]);

  const tint = FALLBACK_TINTS[stableHash(item.title) % FALLBACK_TINTS.length];
  const fallbackBg = `linear-gradient(135deg, ${tint[0]} 0%, ${tint[1]} 100%)`;

  return (
    <article
      ref={rootRef}
      className="relative w-full max-w-[420px] mx-auto rounded-[var(--cds-border-radius-200)] overflow-hidden bg-black"
      style={{ aspectRatio: '9 / 16' }}
    >
      {/* Background — video when we have one, gradient + thumbnail fallback otherwise */}
      {videoSrc ? (
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          src={videoSrc}
          poster={item.thumbnailUrl}
          playsInline
          muted
          loop
          preload="auto"
          onClick={() => setPaused((p) => !p)}
          aria-label={item.title}
        />
      ) : (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: fallbackBg }}
          aria-hidden
        >
          {item.thumbnailUrl ? (
            <img
              src={item.thumbnailUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-60"
            />
          ) : null}
          <span
            className="material-symbols-rounded text-white relative z-10"
            style={{ fontSize: '64px', fontVariationSettings: "'FILL' 1" }}
            aria-hidden
          >
            play_arrow
          </span>
        </div>
      )}

      {/* Bottom gradient + content */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent p-4 pb-5">
        {/* Creator row */}
        {item.clipCreatorName ? (
          <div className="flex items-center gap-2 mb-2">
            <button
              type="button"
              onClick={onCreatorClick}
              className="cds-subtitle-sm text-white hover:underline text-left truncate"
            >
              {item.clipCreatorName}
            </button>
            <FollowButton
              isFollowed={isCreatorFollowed}
              onClick={onToggleFollow}
              size="sm"
              tone="onDark"
              ariaLabel={`${isCreatorFollowed ? 'Unfollow' : 'Follow'} ${item.clipCreatorName}`}
            />
          </div>
        ) : null}

        {/* Title */}
        <p className="cds-subtitle-md text-white line-clamp-2 mb-1">{item.title}</p>

        {/* Subtitle + meta */}
        <p className="cds-body-tertiary text-white/80 line-clamp-1">
          {item.meta ? <>{item.meta} · </> : null}
          {item.subtitle}
        </p>
      </div>

      {/* Right rail — engagement actions */}
      <div className="absolute right-3 bottom-24 flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={onToggleLike}
          aria-pressed={isLiked}
          aria-label={isLiked ? 'Unlike' : 'Like'}
          className="flex flex-col items-center gap-0.5 text-white"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur-[2px] hover:bg-white/25 transition-colors">
            <span
              className="material-symbols-rounded"
              style={{
                fontSize: '24px',
                color: isLiked ? '#ff4f6d' : 'white',
                fontVariationSettings: isLiked ? "'FILL' 1" : undefined,
              }}
              aria-hidden
            >
              favorite
            </span>
          </span>
          <span className="cds-body-tertiary">Like</span>
        </button>
        <button
          type="button"
          onClick={onToggleBookmark}
          aria-pressed={isBookmarked}
          aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
          className="flex flex-col items-center gap-0.5 text-white"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur-[2px] hover:bg-white/25 transition-colors">
            <span
              className="material-symbols-rounded"
              style={{
                fontSize: '24px',
                color: 'white',
                fontVariationSettings: isBookmarked ? "'FILL' 1" : undefined,
              }}
              aria-hidden
            >
              bookmark
            </span>
          </span>
          <span className="cds-body-tertiary">Save</span>
        </button>
        <button
          type="button"
          onClick={onShare}
          aria-label="Share"
          className="flex flex-col items-center gap-0.5 text-white"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur-[2px] hover:bg-white/25 transition-colors">
            <span className="material-symbols-rounded" style={{ fontSize: '22px' }} aria-hidden>
              ios_share
            </span>
          </span>
          <span className="cds-body-tertiary">Share</span>
        </button>
      </div>

      {/* Paused indicator (only when video paused) */}
      {videoSrc && paused ? (
        <button
          type="button"
          onClick={() => setPaused(false)}
          aria-label="Resume video"
          className="absolute inset-0 flex items-center justify-center bg-black/20"
        >
          <span
            className="material-symbols-rounded text-white"
            style={{ fontSize: '64px', fontVariationSettings: "'FILL' 1" }}
            aria-hidden
          >
            play_arrow
          </span>
        </button>
      ) : null}
    </article>
  );
};

export const FeedShortsStack: React.FC<FeedShortsStackProps> = ({
  items,
  activeDisciplineSlugs = [],
  feedClipStableId,
  isClipSaved,
  onToggleSave,
  isClipBookmarked,
  onToggleBookmark,
  onShareItem,
  onCreatorClick,
  isCreatorFollowed,
  onToggleFollow,
}) => {
  const dataScienceActive = activeDisciplineSlugs.includes(DATA_SCIENCE_DISCIPLINE_SLUG);
  let videoOrdinal = 0;

  // Only render videos in Shorts mode.
  const videoItems = items.filter((it) => it.type === 'video');

  if (videoItems.length === 0) {
    return (
      <div className="my-8 rounded-[var(--cds-border-radius-200)] border border-dashed border-[var(--cds-color-grey-200)] p-8 text-center max-w-md mx-auto">
        <p className="cds-subtitle-md text-[var(--cds-color-grey-700)] mb-1">No videos here</p>
        <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
          Switch to Mixed mode to see articles and podcasts, or clear filters.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 pb-12">
      {videoItems.map((item, i) => {
        let previewSrc: string | undefined;
        if (dataScienceActive && videoOrdinal < FEED_DATA_SCIENCE_PREVIEW_VIDEOS.length) {
          previewSrc = FEED_DATA_SCIENCE_PREVIEW_VIDEOS[videoOrdinal];
        }
        videoOrdinal += 1;

        const clipSrc = previewSrc ?? `shorts::${item.title}`;
        const clipId = feedClipStableId ? feedClipStableId(item, clipSrc) : '';
        const liked = isClipSaved && clipId ? isClipSaved(clipId) : false;
        const bookmarked = isClipBookmarked && clipId ? isClipBookmarked(clipId) : false;
        const followed =
          isCreatorFollowed && item.clipCreatorName ? isCreatorFollowed(item.clipCreatorName) : false;

        return (
          <ShortTile
            key={`short-${i}-${item.title}`}
            item={item}
            videoSrc={previewSrc}
            isLiked={liked}
            isBookmarked={bookmarked}
            isCreatorFollowed={followed}
            onToggleLike={() => onToggleSave?.(item, clipSrc)}
            onToggleBookmark={() => onToggleBookmark?.(item, clipSrc)}
            onShare={() => onShareItem?.(item, clipSrc)}
            onCreatorClick={() => item.clipCreatorName && onCreatorClick?.(item.clipCreatorName)}
            onToggleFollow={() => item.clipCreatorName && onToggleFollow?.(item.clipCreatorName)}
          />
        );
      })}
    </div>
  );
};
